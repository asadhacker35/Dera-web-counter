import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type {
  ActiveTab,
  CartItem,
  MenuItem,
  MenuVariant,
  OrderRecord,
  OrderType,
  TableRecord,
} from './types/pos';
import { CounterProvider, useCounter } from './context/CounterContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { UtilityDrawer } from './components/UtilityDrawer';
import { PosView } from './components/PosView';
import { OrdersView } from './components/OrdersView';
import { TablesView } from './components/TablesView';
import { VariantModal } from './components/VariantModal';
import { TablePickerModal } from './components/TablePickerModal';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import {
  FlagIssueModal,
  KhataModal,
  PaymentModal,
  RiderAssignModal,
} from './components/OrderActionModals';
import { normalizeOrderBucket } from './utils/posLogic';

function CounterShell() {
  const { orders, tables, toasts, dismissToast, activeBrowserPrintText } = useCounter();

  const [activeTab, setActiveTab] = useState<ActiveTab>('new_order');
  const [orderType, setOrderType] = useState<OrderType>('takeaway');
  const [selectedTableId, setSelectedTableId] = useState<string | undefined>(undefined);
  const [selectedTableLabel, setSelectedTableLabel] = useState<string | undefined>(undefined);
  const [guestCount, setGuestCount] = useState<number>(2);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Secondary drawers & modals
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [khataOpen, setKhataOpen] = useState(false);
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [variantItem, setVariantItem] = useState<MenuItem | null>(null);
  const [previewOrder, setPreviewOrder] = useState<OrderRecord | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<OrderRecord | null>(null);
  const [riderOrder, setRiderOrder] = useState<OrderRecord | null>(null);
  const [flagOrder, setFlagOrder] = useState<OrderRecord | null>(null);

  const activeOrderCount = useMemo(
    () => orders.filter((o) => normalizeOrderBucket(o) !== 'completed').length,
    [orders],
  );

  const occupiedTableCount = useMemo(
    () => tables.filter((tb) => tb.status === 'occupied').length,
    [tables],
  );

  const handleAddItem = (item: MenuItem, variant?: MenuVariant) => {
    const key = variant ? `${item.id}::${variant.id}` : item.id;
    const unitPricePkr = variant ? variant.pricePkr : item.pricePkr;
    setCart((prev) => {
      const existing = prev.find((ci) => ci.key === key);
      if (existing) {
        return prev.map((ci) => (ci.key === key ? { ...ci, quantity: ci.quantity + 1 } : ci));
      }
      return [
        ...prev,
        {
          key,
          menuItemId: item.id,
          name: item.name,
          variantId: variant?.id,
          variantName: variant?.name,
          unitPricePkr,
          quantity: 1,
          categoryName: item.categoryName,
        },
      ];
    });
  };

  const handleUpdateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((ci) => (ci.key === key ? { ...ci, quantity: ci.quantity + delta } : ci))
        .filter((ci) => ci.quantity > 0),
    );
  };

  const handleStartOrderForTable = (table: TableRecord) => {
    setOrderType('dine_in');
    setSelectedTableId(table.id);
    setSelectedTableLabel(`${table.number} (${table.floorName || 'Main Hall'})`);
    setGuestCount(Math.min(table.seats, 2));
    setActiveTab('new_order');
  };

  const handleSelectTableFromModal = (table: TableRecord, guests: number) => {
    setSelectedTableId(table.id);
    setSelectedTableLabel(`${table.number} (${table.floorName || 'Main Hall'})`);
    setGuestCount(guests);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeOrderCount={activeOrderCount}
        occupiedTableCount={occupiedTableCount}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 min-w-0 no-print">
        {activeTab === 'new_order' && (
          <PosView
            orderType={orderType}
            onChangeOrderType={setOrderType}
            selectedTableId={selectedTableId}
            selectedTableLabel={selectedTableLabel}
            guestCount={guestCount}
            onOpenTablePicker={() => setTablePickerOpen(true)}
            onSelectMenuItemVariant={(item) => setVariantItem(item)}
            cart={cart}
            onAddDirectItem={handleAddItem}
            onUpdateCartQty={handleUpdateCartQty}
            onClearCart={() => setCart([])}
            onOrderCreated={() => {
              setSelectedTableId(undefined);
              setSelectedTableLabel(undefined);
            }}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersView
            onOpenPrintPreview={setPreviewOrder}
            onOpenPayment={setPaymentOrder}
            onOpenRiderAssign={setRiderOrder}
            onOpenFlagIssue={setFlagOrder}
          />
        )}

        {activeTab === 'tables' && (
          <TablesView
            onStartOrderForTable={handleStartOrderForTable}
            onViewOrders={() => setActiveTab('orders')}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeOrderCount={activeOrderCount}
        occupiedTableCount={occupiedTableCount}
      />

      <UtilityDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenKhata={() => setKhataOpen(true)}
      />

      <VariantModal
        item={variantItem}
        onClose={() => setVariantItem(null)}
        onSelect={handleAddItem}
      />

      <TablePickerModal
        open={tablePickerOpen}
        selectedTableId={selectedTableId}
        initialGuests={guestCount}
        onClose={() => setTablePickerOpen(false)}
        onSelect={handleSelectTableFromModal}
      />

      <PrintPreviewModal
        order={previewOrder}
        onClose={() => setPreviewOrder(null)}
      />

      <PaymentModal
        order={paymentOrder}
        onClose={() => setPaymentOrder(null)}
      />

      <RiderAssignModal
        order={riderOrder}
        onClose={() => setRiderOrder(null)}
      />

      <FlagIssueModal
        order={flagOrder}
        onClose={() => setFlagOrder(null)}
      />

      <KhataModal
        open={khataOpen}
        onClose={() => setKhataOpen(false)}
      />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-16 md:bottom-5 end-3 sm:end-5 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none no-print"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold shadow-md ${
                toast.type === 'error'
                  ? 'bg-red-600 text-white border-red-700'
                  : toast.type === 'warning'
                    ? 'bg-amber-500 text-slate-950 border-amber-600'
                    : toast.type === 'success'
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-800 dark:border-slate-200'
                      : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss"
                className="opacity-75 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      {/* Print-only thermal receipt sheet for Browser Print mode */}
      {activeBrowserPrintText && (
        <div className="hidden print:block p-2 bg-white text-black">
          <pre className="font-mono text-xs leading-snug whitespace-pre">{activeBrowserPrintText}</pre>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CounterProvider>
        <CounterShell />
      </CounterProvider>
    </ErrorBoundary>
  );
}
