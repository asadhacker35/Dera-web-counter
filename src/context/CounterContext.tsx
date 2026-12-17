import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  buildFirestoreErrorInfo,
  db,
  googleProvider,
  isOwnerEmail,
  OperationType,
  reconnectFirestoreNetwork,
  testConnection,
} from '../firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_FLOORS,
  DEFAULT_MENU_ITEMS,
  DEFAULT_SETTINGS,
  DEFAULT_TABLES,
} from '../data/defaultData';
import type {
  AppLanguage,
  CustomerRecord,
  FloorRecord,
  KhataTransaction,
  MenuCategory,
  MenuItem,
  OrderRecord,
  OrderStatus,
  PaperWidth,
  PaymentMethod,
  PrinterConfig,
  PrinterConnectionMode,
  PrintJobRecord,
  RestaurantSettings,
  RiderAssignment,
  RiderRecord,
  TableRecord,
  ThemeMode,
  ToastMessage,
} from '../types/pos';
import {
  calculatePaymentSummary,
  generateOrderId,
  normalizePakistanPhone,
} from '../utils/posLogic';
import {
  buildEscPosFromText,
  buildEscPosTestTicket,
  buildEscPosTicket,
  DEFAULT_PRINTER_CONFIG,
  disconnectBluetoothPrinter,
  dispatchThermalPrint,
  encodeBytesToBase64,
  getConnectedBluetoothName,
  pairBluetoothPrinter,
} from '../utils/printerEngine';

const LS_KEYS = {
  theme: 'dera_theme_mode_v1',
  lang: 'dera_lang_v1',
  paperWidth: 'dera_printer_width_v1',
  printerConfig: 'dera_printer_config_v2',
  cashierName: 'dera_active_cashier_v1',
  localOrders: 'dera_counter_orders_v2',
  localTables: 'dera_counter_tables_v2',
  localCustomers: 'dera_counter_customers_v2',
  localPrints: 'dera_counter_prints_v2',
  syncQueue: 'dera_counter_sync_queue_v2',
};

interface PendingSyncOp {
  id: string;
  collectionName: string;
  docId: string;
  op: 'set' | 'update';
  payload: Record<string, unknown>;
  createdAt: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted browsers
  }
}

function getDeviceId(): string {
  try {
    const existing = localStorage.getItem('dera_device_id_v1');
    if (existing) return existing;
    const next = `counter_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('dera_device_id_v1', next);
    return next;
  } catch {
    return 'counter_web';
  }
}

interface CounterContextValue {
  user: User | null;
  authReady: boolean;
  isAuthorized: boolean;
  staffRole: string;
  authError: string | null;
  cashierName: string;
  setCashierName: (name: string) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  paperWidth: PaperWidth;
  setPaperWidth: (w: PaperWidth) => void;
  printerConfig: PrinterConfig;
  updatePrinterConfig: (patch: Partial<PrinterConfig>) => void;
  bluetoothConnectedName: string | null;
  connectBluetoothPrinter: () => Promise<void>;
  disconnectBluetooth: () => void;
  activeBrowserPrintText: string | null;

  isOnline: boolean;
  isSyncing: boolean;
  pendingSyncCount: number;
  flushSyncQueue: () => Promise<void>;

  settings: RestaurantSettings;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  floors: FloorRecord[];
  tables: TableRecord[];
  orders: OrderRecord[];
  customers: CustomerRecord[];
  riders: RiderRecord[];
  riderAssignments: RiderAssignment[];
  printJobs: PrintJobRecord[];
  khataTransactions: KhataTransaction[];

  placeOrder: (order: OrderRecord) => Promise<void>;
  advanceOrderStatus: (order: OrderRecord, nextStatus: OrderStatus) => Promise<void>;
  collectPayment: (
    order: OrderRecord,
    method: PaymentMethod,
    amountPkr: number,
    options?: { transactionId?: string; note?: string; completeOrder?: boolean },
  ) => Promise<void>;
  confirmCodHandover: (order: OrderRecord) => Promise<void>;
  assignRider: (order: OrderRecord, rider: RiderRecord) => Promise<void>;
  flagOrderIssue: (order: OrderRecord, reason: string, note: string) => Promise<void>;
  updateTableStatus: (tableId: string, status: TableRecord['status'], activeOrderId?: string, guestCount?: number) => Promise<void>;
  recordKhataRepayment: (customer: CustomerRecord, amountPkr: number, method: PaymentMethod, note?: string) => Promise<void>;
  triggerPrint: (
    order: OrderRecord,
    jobType: 'customer_receipt' | 'kitchen_ticket',
    isReprint?: boolean,
    overrideMode?: PrinterConnectionMode,
  ) => Promise<string>;
  retryPrintJob: (job: PrintJobRecord) => Promise<void>;
  triggerTestPrint: () => Promise<void>;

  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
}

const CounterContext = createContext<CounterContextValue | null>(null);

export function CounterProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [staffRole, setStaffRole] = useState('counter');
  const [authError, setAuthError] = useState<string | null>(null);

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(LS_KEYS.theme) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      return localStorage.getItem(LS_KEYS.lang) === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });

  const [printerConfig, setPrinterConfigState] = useState<PrinterConfig>(() => {
    const saved = readJson<Partial<PrinterConfig>>(LS_KEYS.printerConfig, {});
    let legacyWidth: PaperWidth | undefined;
    try {
      const w = localStorage.getItem(LS_KEYS.paperWidth);
      if (w === '58mm' || w === '80mm') legacyWidth = w;
    } catch {
      // ignore
    }
    return {
      ...DEFAULT_PRINTER_CONFIG,
      ...(legacyWidth ? { paperWidth: legacyWidth } : {}),
      ...saved,
      wifiPort: typeof saved.wifiPort === 'number' && saved.wifiPort > 0 ? saved.wifiPort : DEFAULT_PRINTER_CONFIG.wifiPort,
    };
  });
  const [bluetoothConnectedName, setBluetoothConnectedName] = useState<string | null>(() => getConnectedBluetoothName());
  const [activeBrowserPrintText, setActiveBrowserPrintText] = useState<string | null>(null);

  const paperWidth = printerConfig.paperWidth;

  const [cashierName, setCashierNameState] = useState<string>(() => {
    try {
      return localStorage.getItem(LS_KEYS.cashierName) || 'Cashier 1';
    } catch {
      return 'Cashier 1';
    }
  });

  const [isOnline, setIsOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncQueue, setSyncQueue] = useState<PendingSyncOp[]>(() => readJson<PendingSyncOp[]>(LS_KEYS.syncQueue, []));

  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<MenuCategory[]>(DEFAULT_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(DEFAULT_MENU_ITEMS);
  const [floors, setFloors] = useState<FloorRecord[]>(DEFAULT_FLOORS);

  const [localTables, setLocalTables] = useState<TableRecord[]>(() =>
    readJson<TableRecord[]>(LS_KEYS.localTables, DEFAULT_TABLES),
  );
  const [remoteTables, setRemoteTables] = useState<TableRecord[] | null>(null);

  const [localOrders, setLocalOrders] = useState<OrderRecord[]>(() =>
    readJson<OrderRecord[]>(LS_KEYS.localOrders, []),
  );
  const [remoteOrders, setRemoteOrders] = useState<OrderRecord[] | null>(null);

  const [localCustomers, setLocalCustomers] = useState<CustomerRecord[]>(() =>
    readJson<CustomerRecord[]>(LS_KEYS.localCustomers, []),
  );
  const [remoteCustomers, setRemoteCustomers] = useState<CustomerRecord[] | null>(null);

  const [riders, setRiders] = useState<RiderRecord[]>([]);
  const [riderAssignments, setRiderAssignments] = useState<RiderAssignment[]>([]);
  const [localPrints, setLocalPrints] = useState<PrintJobRecord[]>(() =>
    readJson<PrintJobRecord[]>(LS_KEYS.localPrints, []),
  );
  const [remotePrints, setRemotePrints] = useState<PrintJobRecord[] | null>(null);
  const [khataTransactions, setKhataTransactions] = useState<KhataTransaction[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toastTimers = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = toastTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (type: ToastMessage['type'], text: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
      toastTimers.current.set(id, timer);
    },
    [dismissToast],
  );

  // Sync theme to <html> cleanly without CSS !important conflicts
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.dataset.theme = 'dark';
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.dataset.theme = 'light';
      root.style.colorScheme = 'light';
    }
    try {
      localStorage.setItem(LS_KEYS.theme, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Sync language + RTL direction to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ur' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(LS_KEYS.lang, language);
    } catch {
      // ignore
    }
  }, [language]);

  const setTheme = useCallback((mode: ThemeMode) => setThemeState(mode), []);
  const setLanguage = useCallback((lang: AppLanguage) => setLanguageState(lang), []);

  const updatePrinterConfig = useCallback((patch: Partial<PrinterConfig>) => {
    setPrinterConfigState((prev) => {
      const next: PrinterConfig = { ...prev, ...patch };
      writeJson(LS_KEYS.printerConfig, next);
      try {
        localStorage.setItem(LS_KEYS.paperWidth, next.paperWidth);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setPaperWidth = useCallback(
    (w: PaperWidth) => {
      updatePrinterConfig({ paperWidth: w });
    },
    [updatePrinterConfig],
  );

  const connectBluetoothPrinter = useCallback(async () => {
    const res = await pairBluetoothPrinter();
    if (res.ok && res.deviceName) {
      setBluetoothConnectedName(res.deviceName);
      updatePrinterConfig({ bluetoothDeviceName: res.deviceName, connectionMode: 'bluetooth' });
      pushToast('success', `Bluetooth connected: ${res.deviceName}`);
    } else {
      pushToast('warning', res.error || 'Bluetooth pairing failed');
    }
  }, [updatePrinterConfig, pushToast]);

  const disconnectBluetooth = useCallback(() => {
    disconnectBluetoothPrinter();
    setBluetoothConnectedName(null);
    updatePrinterConfig({ bluetoothDeviceName: undefined });
    pushToast('info', 'Bluetooth printer disconnected');
  }, [updatePrinterConfig, pushToast]);

  const setCashierName = useCallback((name: string) => {
    const trimmed = name.trim() || 'Cashier 1';
    setCashierNameState(trimmed);
    try {
      localStorage.setItem(LS_KEYS.cashierName, trimmed);
    } catch {
      // ignore
    }
  }, []);

  const [catalogBootReady, setCatalogBootReady] = useState(false);

  // Network listeners + Firestore startup connectivity test
  useEffect(() => {
    let active = true;
    void testConnection().finally(() => {
      if (active) setCatalogBootReady(true);
    });
    const handleOnline = () => {
      setIsOnline(true);
      void reconnectFirestoreNetwork().then(() => testConnection());
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Auth listener & RBAC authorization check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (!nextUser || !nextUser.emailVerified) {
        setIsAuthorized(false);
        setStaffRole('counter');
        setAuthReady(true);
        return;
      }

      const emailLower = (nextUser.email || '').trim().toLowerCase();
      if (isOwnerEmail(emailLower)) {
        setIsAuthorized(true);
        setStaffRole('owner');
        if (nextUser.displayName) setCashierNameState(nextUser.displayName);
        setAuthReady(true);
        return;
      }

      try {
        const authDoc = await getDoc(doc(db, 'authorizedEmails', emailLower));
        if (authDoc.exists()) {
          const d = authDoc.data();
          if (d.active === true && d.status === 'active' && ['owner', 'manager', 'cashier', 'counter', 'accountant', 'kitchen'].includes(String(d.role))) {
            setIsAuthorized(true);
            setStaffRole(String(d.role));
            if (d.name) setCashierNameState(String(d.name));
            setAuthReady(true);
            return;
          }
        }
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        if (adminDoc.exists() && adminDoc.data().active === true) {
          setIsAuthorized(true);
          setStaffRole(String(adminDoc.data().role || 'counter'));
          setAuthReady(true);
          return;
        }
        setIsAuthorized(false);
        setAuthError('Signed-in email is not authorized for Counter POS. Running in local counter mode.');
      } catch (err) {
        console.warn('Role check skipped:', buildFirestoreErrorInfo(err, OperationType.GET, 'authorizedEmails'));
        setIsAuthorized(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Public Firestore listeners (menu + settings) — attached right after startup probe settles
  // so 100+ menu item docs never starve the initial connection handshake on slower mobile networks.
  useEffect(() => {
    if (!catalogBootReady) return;

    const unsubSettings = onSnapshot(
      query(collection(db, 'restaurantSettings'), limit(5)),
      (snap) => {
        if (!snap.empty) {
          const data = snap.docs[0].data() as Partial<RestaurantSettings>;
          setSettings((prev) => ({
            ...prev,
            ...data,
            taxPercent: typeof data.taxPercent === 'number' ? data.taxPercent : prev.taxPercent,
            defaultDeliveryFeePkr:
              typeof data.defaultDeliveryFeePkr === 'number' ? data.defaultDeliveryFeePkr : prev.defaultDeliveryFeePkr,
          }));
        }
      },
      (error) => {
        console.warn('restaurantSettings listener fallback:', buildFirestoreErrorInfo(error, OperationType.LIST, 'restaurantSettings'));
      },
    );

    const unsubCategories = onSnapshot(
      query(collection(db, 'menuCategories'), limit(50)),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<MenuCategory, 'id'>) }))
            .filter((c) => c.active !== false)
            .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
          if (list.length > 0) setCategories(list);
        }
      },
      (error) => {
        console.warn('menuCategories listener fallback:', buildFirestoreErrorInfo(error, OperationType.LIST, 'menuCategories'));
      },
    );

    const unsubItems = onSnapshot(
      query(collection(db, 'menuItems'), limit(250)),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<MenuItem, 'id'>) }))
            .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
          if (list.length > 0) setMenuItems(list);
        }
      },
      (error) => {
        console.warn('menuItems listener fallback:', buildFirestoreErrorInfo(error, OperationType.LIST, 'menuItems'));
      },
    );

    return () => {
      unsubSettings();
      unsubCategories();
      unsubItems();
    };
  }, [catalogBootReady]);

  // Authenticated operational Firestore listeners
  useEffect(() => {
    if (!authReady || !isAuthorized) {
      setRemoteOrders(null);
      setRemoteTables(null);
      setRemoteCustomers(null);
      setRemotePrints(null);
      return;
    }

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(120)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }));
          setRemoteOrders(list);
        },
        (error) => {
          console.error('Firestore orders listener error:', buildFirestoreErrorInfo(error, OperationType.LIST, 'orders'));
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'floors'), limit(20)),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<FloorRecord, 'id'>) }))
              .filter((f) => f.active !== false)
              .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
            if (list.length > 0) setFloors(list);
          }
        },
        (error) => {
          console.warn('floors listener:', buildFirestoreErrorInfo(error, OperationType.LIST, 'floors'));
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'tables'), limit(100)),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TableRecord, 'id'>) }));
            setRemoteTables(list);
          }
        },
        (error) => {
          console.warn('tables listener:', buildFirestoreErrorInfo(error, OperationType.LIST, 'tables'));
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'customers'), limit(150)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerRecord, 'id'>) }));
          setRemoteCustomers(list);
        },
        (error) => {
          console.warn('customers listener:', buildFirestoreErrorInfo(error, OperationType.LIST, 'customers'));
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'riders'), limit(50)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<RiderRecord, 'id'>) }))
            .filter((r) => r.status === 'approved');
          setRiders(list);
        },
        (error) => {
          console.warn('riders listener:', buildFirestoreErrorInfo(error, OperationType.LIST, 'riders'));
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'riderAssignments'), limit(100)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RiderAssignment, 'id'>) }));
          setRiderAssignments(list);
        },
        (error) => {
          console.warn('riderAssignments listener:', buildFirestoreErrorInfo(error, OperationType.LIST, 'riderAssignments'));
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'printJobs'), limit(80)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PrintJobRecord, 'id'>) }));
          setRemotePrints(list);
        },
        (error) => {
          console.warn('printJobs listener:', buildFirestoreErrorInfo(error, OperationType.LIST, 'printJobs'));
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'khataTransactions'), limit(100)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<KhataTransaction, 'id'>) }));
          setKhataTransactions(list);
        },
        (error) => {
          console.warn('khataTransactions listener:', buildFirestoreErrorInfo(error, OperationType.LIST, 'khataTransactions'));
        },
      ),
    );

    return () => {
      for (const u of unsubs) u();
    };
  }, [authReady, isAuthorized]);

  // Persist local fallback state
  useEffect(() => writeJson(LS_KEYS.localOrders, localOrders), [localOrders]);
  useEffect(() => writeJson(LS_KEYS.localTables, localTables), [localTables]);
  useEffect(() => writeJson(LS_KEYS.localCustomers, localCustomers), [localCustomers]);
  useEffect(() => writeJson(LS_KEYS.localPrints, localPrints), [localPrints]);
  useEffect(() => writeJson(LS_KEYS.syncQueue, syncQueue), [syncQueue]);

  // Merged live + local views
  const orders = useMemo(() => {
    const byId = new Map<string, OrderRecord>();
    for (const o of localOrders) byId.set(o.id, o);
    if (remoteOrders) {
      for (const o of remoteOrders) byId.set(o.id, o);
    }
    return [...byId.values()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [localOrders, remoteOrders]);

  const tables = useMemo(() => {
    const base = remoteTables && remoteTables.length > 0 ? remoteTables : localTables;
    return base.map((t) => ({
      ...t,
      floorName: t.floorName || floors.find((f) => f.id === t.floorId)?.name || 'Main Hall',
    }));
  }, [remoteTables, localTables, floors]);

  const customers = useMemo(() => {
    const byId = new Map<string, CustomerRecord>();
    for (const c of localCustomers) byId.set(c.id, c);
    if (remoteCustomers) {
      for (const c of remoteCustomers) byId.set(c.id, c);
    }
    return [...byId.values()];
  }, [localCustomers, remoteCustomers]);

  const printJobs = useMemo(() => {
    const byId = new Map<string, PrintJobRecord>();
    for (const p of localPrints) byId.set(p.id, p);
    if (remotePrints) {
      for (const p of remotePrints) byId.set(p.id, p);
    }
    return [...byId.values()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [localPrints, remotePrints]);

  const enqueueSync = useCallback((op: PendingSyncOp) => {
    setSyncQueue((prev) => {
      const filtered = prev.filter((item) => !(item.collectionName === op.collectionName && item.docId === op.docId && item.op === op.op));
      return [...filtered, op];
    });
  }, []);

  const persistDoc = useCallback(
    async (collectionName: string, docId: string, payload: Record<string, unknown>, op: 'set' | 'update' = 'set') => {
      if (!isOnline || !isAuthorized) {
        enqueueSync({
          id: `${collectionName}_${docId}_${Date.now()}`,
          collectionName,
          docId,
          op,
          payload,
          createdAt: new Date().toISOString(),
        });
        return false;
      }
      try {
        const ref = doc(db, collectionName, docId);
        if (op === 'set') {
          await setDoc(ref, payload, { merge: true });
        } else {
          await updateDoc(ref, payload);
        }
        return true;
      } catch (err) {
        console.error(
          'Firestore write failed (queued locally):',
          buildFirestoreErrorInfo(err, op === 'set' ? OperationType.WRITE : OperationType.UPDATE, `${collectionName}/${docId}`),
        );
        enqueueSync({
          id: `${collectionName}_${docId}_${Date.now()}`,
          collectionName,
          docId,
          op,
          payload,
          createdAt: new Date().toISOString(),
        });
        return false;
      }
    },
    [isOnline, isAuthorized, enqueueSync],
  );

  const flushSyncQueue = useCallback(async () => {
    if (!isOnline || !isAuthorized || syncQueue.length === 0) return;
    setIsSyncing(true);
    const remaining: PendingSyncOp[] = [];
    let syncedCount = 0;

    for (const item of syncQueue) {
      try {
        const ref = doc(db, item.collectionName, item.docId);
        if (item.op === 'set') {
          await setDoc(ref, item.payload, { merge: true });
        } else {
          await updateDoc(ref, item.payload);
        }
        syncedCount += 1;
      } catch {
        remaining.push(item);
      }
    }

    setSyncQueue(remaining);
    setIsSyncing(false);
    if (syncedCount > 0) {
      pushToast('success', `Synced ${syncedCount} queued record${syncedCount > 1 ? 's' : ''}`);
    }
  }, [isOnline, isAuthorized, syncQueue, pushToast]);

  useEffect(() => {
    if (isOnline && isAuthorized && syncQueue.length > 0) {
      void flushSyncQueue();
    }
  }, [isOnline, isAuthorized, syncQueue.length, flushSyncQueue]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('success', 'Signed in to Dera Counter');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      setAuthError(msg);
      pushToast('error', 'Google sign-in failed');
    }
  }, [pushToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setIsAuthorized(false);
    pushToast('info', 'Signed out');
  }, [pushToast]);

  const updateTableStatus = useCallback(
    async (tableId: string, status: TableRecord['status'], activeOrderId?: string, guestCount?: number) => {
      const now = new Date().toISOString();
      const target = tables.find((t) => t.id === tableId);
      if (!target) return;

      const updated: TableRecord = {
        ...target,
        status,
        activeOrderId: status === 'free' ? undefined : activeOrderId ?? target.activeOrderId,
        guestCount: status === 'free' ? undefined : guestCount ?? target.guestCount,
        updatedAt: now,
      };

      setLocalTables((prev) => prev.map((t) => (t.id === tableId ? updated : t)));
      await persistDoc('tables', tableId, {
        floorId: updated.floorId,
        number: updated.number,
        seats: updated.seats,
        status: updated.status,
        activeOrderId: updated.activeOrderId || '',
        guestCount: updated.guestCount || 0,
        updatedAt: now,
      });
    },
    [tables, persistDoc],
  );

  const placeOrder = useCallback(
    async (order: OrderRecord) => {
      setLocalOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
      await persistDoc('orders', order.id, order as unknown as Record<string, unknown>, 'set');

      // Occupy table if dine-in
      if (order.orderType === 'dine_in' && order.tableId) {
        await updateTableStatus(order.tableId, 'occupied', order.id, order.guestCount || 2);
      }

      // Upsert customer record for delivery / phone lookup
      if (order.customerPhone && order.customerName) {
        const phone = normalizePakistanPhone(order.customerPhone);
        const custId = `cust_${phone.replace(/\D/g, '')}`;
        const existing = customers.find((c) => c.id === custId || normalizePakistanPhone(c.phone) === phone);
        const now = new Date().toISOString();
        const nextCustomer: CustomerRecord = {
          id: existing?.id || custId,
          phone,
          name: order.customerName,
          address: order.deliveryAddress || existing?.address || '',
          totalOrders: (existing?.totalOrders || 0) + 1,
          khataBalancePkr: existing?.khataBalancePkr || 0,
          lastOrderAt: now,
          updatedAt: now,
        };
        setLocalCustomers((prev) => [nextCustomer, ...prev.filter((c) => c.id !== nextCustomer.id)]);
        await persistDoc('customers', nextCustomer.id, nextCustomer as unknown as Record<string, unknown>, 'set');
      }

      pushToast('success', `Order #${order.orderNumber} placed`);
    },
    [customers, persistDoc, updateTableStatus, pushToast],
  );

  const advanceOrderStatus = useCallback(
    async (order: OrderRecord, nextStatus: OrderStatus) => {
      const now = new Date().toISOString();
      const opStateMap: Record<OrderStatus, OrderRecord['operationalState']> = {
        pending: 'NEW',
        accepted: 'CONFIRMED',
        preparing: 'PREPARING',
        ready: 'READY',
        dispatched: 'OUT_FOR_DELIVERY',
        delivered: order.paymentMethod === 'Cash on Delivery' && order.paymentStatus !== 'paid' ? 'DELIVERED_PENDING_HANDOVER' : 'COMPLETED',
        completed: 'COMPLETED',
        cancelled: 'CANCELLED',
      };

      const patch: Partial<OrderRecord> = {
        status: nextStatus,
        operationalState: opStateMap[nextStatus],
        updatedAt: now,
        ...(nextStatus === 'ready' ? { readyAt: now } : {}),
        ...(nextStatus === 'completed' ? { completedAt: now } : {}),
      };

      const nextOrder: OrderRecord = { ...order, ...patch };
      setLocalOrders((prev) => [nextOrder, ...prev.filter((o) => o.id !== order.id)]);
      await persistDoc('orders', order.id, nextOrder as unknown as Record<string, unknown>, 'set');

      if (nextStatus === 'completed' && order.tableId) {
        await updateTableStatus(order.tableId, 'free');
      }

      pushToast('success', `#${order.orderNumber} marked ${nextStatus}`);
    },
    [persistDoc, updateTableStatus, pushToast],
  );

  const collectPayment = useCallback(
    async (
      order: OrderRecord,
      method: PaymentMethod,
      amountPkr: number,
      options?: { transactionId?: string; note?: string; completeOrder?: boolean },
    ) => {
      const now = new Date().toISOString();
      const isDigital = method === 'EasyPaisa' || method === 'JazzCash';
      const safeAmount = Math.max(0, Math.round(amountPkr));

      const nextPaid = isDigital ? order.paidPkr : Math.min(order.totalPkr, (order.paidPkr || 0) + safeAmount);
      const summary = calculatePaymentSummary({
        totalPkr: order.totalPkr,
        paidPkr: nextPaid,
        paymentStatus: order.paymentStatus,
      });

      const entry = {
        id: generateOrderId('pay'),
        method,
        amountPkr: safeAmount,
        ...(options?.transactionId?.trim() ? { transactionId: options.transactionId.trim() } : {}),
        ...(options?.note?.trim() ? { note: options.note.trim() } : {}),
        recordedBy: cashierName,
        recordedAt: now,
      };

      const shouldComplete = Boolean(options?.completeOrder) && !isDigital && summary.remainingPkr === 0;
      const nextOrder: OrderRecord = {
        ...order,
        paidPkr: nextPaid,
        remainingBalancePkr: summary.remainingPkr,
        paymentMethod: method,
        paymentStatus: isDigital ? 'partial' : summary.status,
        paymentVerificationStatus: isDigital ? 'pending_verification' : order.paymentVerificationStatus || 'not_required',
        paymentState: isDigital
          ? 'ONLINE_PAID_PENDING_VERIFY'
          : summary.remainingPkr === 0
            ? 'PAID_COMPLETE'
            : 'UNPAID',
        ...(options?.transactionId?.trim() ? { transactionId: options.transactionId.trim() } : {}),
        paymentLedger: [...(order.paymentLedger || []), entry],
        ...(shouldComplete
          ? { status: 'completed', operationalState: 'COMPLETED', completedAt: now }
          : {}),
        updatedAt: now,
      };

      setLocalOrders((prev) => [nextOrder, ...prev.filter((o) => o.id !== order.id)]);
      await persistDoc('orders', order.id, nextOrder as unknown as Record<string, unknown>, 'set');

      if (shouldComplete && order.tableId) {
        await updateTableStatus(order.tableId, 'free');
      }

      if (isDigital) {
        pushToast('warning', `TRX ID recorded for #${order.orderNumber} — awaiting Admin verification`);
      } else {
        pushToast('success', `Payment recorded for #${order.orderNumber}`);
      }
    },
    [cashierName, persistDoc, updateTableStatus, pushToast],
  );

  const confirmCodHandover = useCallback(
    async (order: OrderRecord) => {
      const now = new Date().toISOString();
      const nextOrder: OrderRecord = {
        ...order,
        paidPkr: order.totalPkr,
        remainingBalancePkr: 0,
        paymentStatus: 'paid',
        paymentState: 'COD_HANDED_TO_COUNTER',
        codCollectionStatus: 'received_at_counter',
        status: 'completed',
        operationalState: 'COMPLETED',
        completedAt: now,
        updatedAt: now,
      };
      setLocalOrders((prev) => [nextOrder, ...prev.filter((o) => o.id !== order.id)]);
      await persistDoc('orders', order.id, nextOrder as unknown as Record<string, unknown>, 'set');
      pushToast('success', `COD received & #${order.orderNumber} closed`);
    },
    [persistDoc, pushToast],
  );

  const assignRider = useCallback(
    async (order: OrderRecord, rider: RiderRecord) => {
      const now = new Date().toISOString();
      const nextOrder: OrderRecord = {
        ...order,
        riderId: rider.id,
        riderName: rider.name,
        riderPhone: rider.phone || '',
        status: order.status === 'ready' ? 'dispatched' : order.status,
        operationalState: 'ASSIGNED_TO_RIDER',
        updatedAt: now,
      };
      setLocalOrders((prev) => [nextOrder, ...prev.filter((o) => o.id !== order.id)]);
      await persistDoc('orders', order.id, nextOrder as unknown as Record<string, unknown>, 'set');
      await persistDoc(
        'riderAssignments',
        `assign_${order.id}`,
        {
          id: `assign_${order.id}`,
          orderId: order.id,
          orderNumber: order.orderNumber,
          riderId: rider.id,
          riderName: rider.name,
          riderPhone: rider.phone || '',
          customerName: order.customerName || '',
          customerPhone: order.customerPhone || '',
          deliveryAddress: order.deliveryAddress || '',
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          totalPkr: order.totalPkr,
          status: 'assigned',
          assignedAt: now,
          updatedAt: now,
        },
        'set',
      );
      pushToast('success', `Assigned ${rider.name} to #${order.orderNumber}`);
    },
    [persistDoc, pushToast],
  );

  const flagOrderIssue = useCallback(
    async (order: OrderRecord, reason: string, note: string) => {
      const now = new Date().toISOString();
      const nextOrder: OrderRecord = {
        ...order,
        bumpedIncomplete: true,
        bumpReason: reason,
        bumpNotes: note.trim(),
        operationalState: 'BUMPED_INCOMPLETE',
        needsAdminReview: true,
        updatedAt: now,
      };
      setLocalOrders((prev) => [nextOrder, ...prev.filter((o) => o.id !== order.id)]);
      await persistDoc('orders', order.id, nextOrder as unknown as Record<string, unknown>, 'set');
      pushToast('warning', `#${order.orderNumber} flagged for Admin review`);
    },
    [persistDoc, pushToast],
  );

  const recordKhataRepayment = useCallback(
    async (customer: CustomerRecord, amountPkr: number, method: PaymentMethod, note?: string) => {
      const safe = Math.max(0, Math.round(amountPkr));
      if (safe <= 0) return;
      const now = new Date().toISOString();
      const before = Math.max(0, customer.khataBalancePkr || 0);
      const after = Math.max(0, before - safe);

      const updatedCustomer: CustomerRecord = {
        ...customer,
        khataBalancePkr: after,
        totalRepaidPkr: (customer.totalRepaidPkr || 0) + safe,
        updatedAt: now,
      };
      setLocalCustomers((prev) => [updatedCustomer, ...prev.filter((c) => c.id !== customer.id)]);
      await persistDoc('customers', customer.id, updatedCustomer as unknown as Record<string, unknown>, 'set');

      const txId = generateOrderId('khata');
      const tx: KhataTransaction = {
        id: txId,
        idempotencyKey: `idem_${txId}`,
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        type: 'repayment',
        amountPkr: safe,
        signedDeltaPkr: -safe,
        balanceBeforePkr: before,
        balanceAfterPkr: after,
        paymentMethod: method,
        referenceNote: note?.trim() || '',
        createdBy: user?.email || cashierName,
        createdByRole: staffRole,
        deviceId: getDeviceId(),
        dateKey: now.slice(0, 10),
        monthKey: now.slice(0, 7),
        createdAt: now,
      };
      setKhataTransactions((prev) => [tx, ...prev]);
      await persistDoc('khataTransactions', txId, tx as unknown as Record<string, unknown>, 'set');
      pushToast('success', `Received Rs ${safe} Khata payment from ${customer.name}`);
    },
    [user, cashierName, staffRole, persistDoc, pushToast],
  );

  const triggerBrowserPrintSheet = useCallback((plainText: string) => {
    setActiveBrowserPrintText(plainText);
    window.setTimeout(() => {
      window.print();
    }, 80);
  }, []);

  const triggerPrint = useCallback(
    async (
      order: OrderRecord,
      jobType: 'customer_receipt' | 'kitchen_ticket',
      isReprint = false,
      overrideMode?: PrinterConnectionMode,
    ) => {
      const effectiveConfig: PrinterConfig = overrideMode
        ? { ...printerConfig, connectionMode: overrideMode }
        : printerConfig;

      const built = buildEscPosTicket(order, jobType, settings, effectiveConfig, isReprint);
      const label = jobType === 'kitchen_ticket' ? `KOT #${order.orderNumber}` : `Bill #${order.orderNumber}`;
      const result = await dispatchThermalPrint(built.escPosBytes, built.base64, effectiveConfig, label);

      const now = new Date().toISOString();
      const jobId = generateOrderId('prt');
      const job: PrintJobRecord = {
        id: jobId,
        orderId: order.id,
        orderNumber: order.orderNumber,
        jobType,
        paperWidth: effectiveConfig.paperWidth,
        status: result.status,
        payloadText: built.plainText,
        createdAt: now,
      };

      setLocalPrints((prev) => [job, ...prev.slice(0, 60)]);
      await persistDoc('printJobs', jobId, job as unknown as Record<string, unknown>, 'set');

      if (result.shouldTriggerBrowserPrint) {
        triggerBrowserPrintSheet(built.plainText);
      }

      pushToast(result.ok ? 'success' : 'error', result.message);
      return built.plainText;
    },
    [printerConfig, settings, persistDoc, triggerBrowserPrintSheet, pushToast],
  );

  const retryPrintJob = useCallback(
    async (job: PrintJobRecord) => {
      const text = job.payloadText || '';
      if (!text) {
        pushToast('error', 'No print payload stored for this job');
        return;
      }
      const escPosBytes = buildEscPosFromText(text, {
        title: job.jobType === 'kitchen_ticket' ? `KOT #${job.orderNumber || ''}` : settings.name,
        autoCut: printerConfig.autoCut,
        emphasizeHeader: job.jobType === 'kitchen_ticket',
      });
      const base64 = encodeBytesToBase64(escPosBytes);
      const label = job.jobType === 'kitchen_ticket' ? 'KOT retry' : 'Bill retry';
      const result = await dispatchThermalPrint(escPosBytes, base64, printerConfig, label);

      const updated: PrintJobRecord = {
        ...job,
        status: result.status,
        paperWidth: printerConfig.paperWidth,
        createdAt: new Date().toISOString(),
      };
      setLocalPrints((prev) => [updated, ...prev.filter((p) => p.id !== job.id)]);
      await persistDoc('printJobs', job.id, updated as unknown as Record<string, unknown>, 'set');

      if (result.shouldTriggerBrowserPrint) {
        triggerBrowserPrintSheet(text);
      }
      pushToast(result.ok ? 'success' : 'error', result.message);
    },
    [printerConfig, settings.name, persistDoc, triggerBrowserPrintSheet, pushToast],
  );

  const triggerTestPrint = useCallback(async () => {
    const built = buildEscPosTestTicket(printerConfig, cashierName);
    const result = await dispatchThermalPrint(built.escPosBytes, built.base64, printerConfig, 'Test print');
    if (result.shouldTriggerBrowserPrint) {
      triggerBrowserPrintSheet(built.plainText);
    }
    pushToast(result.ok ? 'success' : 'error', result.message);
  }, [printerConfig, cashierName, triggerBrowserPrintSheet, pushToast]);

  const value = useMemo<CounterContextValue>(
    () => ({
      user,
      authReady,
      isAuthorized,
      staffRole,
      authError,
      cashierName,
      setCashierName,
      signInWithGoogle,
      logout,
      theme,
      setTheme,
      language,
      setLanguage,
      paperWidth,
      setPaperWidth,
      printerConfig,
      updatePrinterConfig,
      bluetoothConnectedName,
      connectBluetoothPrinter,
      disconnectBluetooth,
      activeBrowserPrintText,
      isOnline,
      isSyncing,
      pendingSyncCount: syncQueue.length,
      flushSyncQueue,
      settings,
      categories,
      menuItems,
      floors,
      tables,
      orders,
      customers,
      riders,
      riderAssignments,
      printJobs,
      khataTransactions,
      placeOrder,
      advanceOrderStatus,
      collectPayment,
      confirmCodHandover,
      assignRider,
      flagOrderIssue,
      updateTableStatus,
      recordKhataRepayment,
      triggerPrint,
      retryPrintJob,
      triggerTestPrint,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      user,
      authReady,
      isAuthorized,
      staffRole,
      authError,
      cashierName,
      setCashierName,
      signInWithGoogle,
      logout,
      theme,
      setTheme,
      language,
      setLanguage,
      paperWidth,
      setPaperWidth,
      printerConfig,
      updatePrinterConfig,
      bluetoothConnectedName,
      connectBluetoothPrinter,
      disconnectBluetooth,
      activeBrowserPrintText,
      isOnline,
      isSyncing,
      syncQueue.length,
      flushSyncQueue,
      settings,
      categories,
      menuItems,
      floors,
      tables,
      orders,
      customers,
      riders,
      riderAssignments,
      printJobs,
      khataTransactions,
      placeOrder,
      advanceOrderStatus,
      collectPayment,
      confirmCodHandover,
      assignRider,
      flagOrderIssue,
      updateTableStatus,
      recordKhataRepayment,
      triggerPrint,
      retryPrintJob,
      triggerTestPrint,
      toasts,
      pushToast,
      dismissToast,
    ],
  );

  return <CounterContext.Provider value={value}>{children}</CounterContext.Provider>;
}

export function useCounter() {
  const ctx = useContext(CounterContext);
  if (!ctx) throw new Error('useCounter must be used within CounterProvider');
  return ctx;
}
