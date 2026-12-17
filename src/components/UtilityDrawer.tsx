import { useState } from 'react';
import {
  Bluetooth,
  BookOpen,
  Globe,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Printer,
  RefreshCw,
  RotateCcw,
  Sun,
  Usb,
  User,
  Wifi,
  X,
} from 'lucide-react';
import type { PrinterConnectionMode } from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';

interface UtilityDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenKhata: () => void;
}

export function UtilityDrawer({ open, onClose, onOpenKhata }: UtilityDrawerProps) {
  const {
    user,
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
    printJobs,
    retryPrintJob,
    isOnline,
    isSyncing,
    pendingSyncCount,
    flushSyncQueue,
    triggerTestPrint,
  } = useCounter();
  const t = TRANSLATIONS[language];
  const [nameDraft, setNameDraft] = useState(cashierName);
  const [testingPrint, setTestingPrint] = useState(false);

  if (!open) return null;

  const connectionOptions: Array<{
    id: PrinterConnectionMode;
    label: string;
    icon: typeof Usb;
  }> = [
    { id: 'rawbt_usb', label: t.connRawBtUsb, icon: Usb },
    { id: 'bluetooth', label: t.connBluetooth, icon: Bluetooth },
    { id: 'wifi_lan', label: t.connWifi, icon: Wifi },
    { id: 'browser', label: t.connBrowser, icon: Monitor },
  ];

  const recentJobs = printJobs.slice(0, 3);

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label={t.menuDrawerTitle}>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs cursor-pointer"
      />
      <aside className="relative z-10 w-full max-w-sm bg-white dark:bg-slate-900 border-s border-slate-200 dark:border-slate-800 h-full flex flex-col overflow-hidden">
        <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
            {t.menuDrawerTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Thermal Printer — Custom Choose (USB OTG RawBT, Bluetooth, Wi-Fi/LAN, Browser) */}
          <section className="space-y-3 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Printer className="w-4 h-4" />
                <span>{t.printerSettings}</span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {paperWidth}
              </span>
            </div>

            {/* Paper Width (58mm / 80mm) */}
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                {t.paperSize}
              </p>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(['80mm', '58mm'] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setPaperWidth(w)}
                    className={`min-h-[40px] rounded-lg text-sm font-mono font-semibold cursor-pointer transition-colors ${
                      paperWidth === w
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {w === '58mm' ? '58mm (56/58)' : '80mm'}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Choose Connection Mode */}
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                {t.printerConnection}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {connectionOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = printerConfig.connectionMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePrinterConfig({ connectionMode: opt.id })}
                      aria-pressed={active}
                      className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        active
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode-Specific Configuration */}
            {printerConfig.connectionMode === 'rawbt_usb' && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Auto RawBT + USB OTG Ready
                </p>
                <p>
                  Connect your thermal printer via OTG cable, select USB in the RawBT app, and enable RawBT background/auto-print. Tapping KOT sends ESC/POS directly.
                </p>
              </div>
            )}

            {printerConfig.connectionMode === 'bluetooth' && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-300 truncate">
                    {bluetoothConnectedName ? `Paired: ${bluetoothConnectedName}` : 'No BLE printer paired'}
                  </span>
                  {bluetoothConnectedName ? (
                    <button
                      type="button"
                      onClick={disconnectBluetooth}
                      className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void connectBluetoothPrinter()}
                      className="min-h-[34px] px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      {t.bluetoothPairBtn}
                    </button>
                  )}
                </div>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <span>{t.bluetoothUseRawBtLabel}</span>
                  <input
                    type="checkbox"
                    checked={printerConfig.bluetoothUseRawBt}
                    onChange={(e) => updatePrinterConfig({ bluetoothUseRawBt: e.target.checked })}
                    className="w-4 h-4 accent-red-600 rounded cursor-pointer shrink-0"
                  />
                </label>
              </div>
            )}

            {printerConfig.connectionMode === 'wifi_lan' && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-8">
                    <label
                      htmlFor="printer-wifi-host"
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                    >
                      {t.wifiIpLabel}
                    </label>
                    <input
                      id="printer-wifi-host"
                      type="text"
                      value={printerConfig.wifiHost}
                      onChange={(e) => updatePrinterConfig({ wifiHost: e.target.value })}
                      placeholder="192.168.1.100"
                      className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="col-span-4">
                    <label
                      htmlFor="printer-wifi-port"
                      className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                    >
                      {t.wifiPortLabel}
                    </label>
                    <input
                      id="printer-wifi-port"
                      type="number"
                      min={1}
                      max={65535}
                      value={printerConfig.wifiPort}
                      onChange={(e) =>
                        updatePrinterConfig({ wifiPort: Math.max(1, Number(e.target.value) || 9100) })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <span>{t.wifiUseRawBtLabel}</span>
                  <input
                    type="checkbox"
                    checked={printerConfig.wifiUseRawBt}
                    onChange={(e) => updatePrinterConfig({ wifiUseRawBt: e.target.checked })}
                    className="w-4 h-4 accent-red-600 rounded cursor-pointer shrink-0"
                  />
                </label>
              </div>
            )}

            {/* Auto-Print KOT & Auto-Cut Toggles */}
            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                <span>{t.autoPrintKot}</span>
                <input
                  type="checkbox"
                  checked={printerConfig.autoPrintKot}
                  onChange={(e) => updatePrinterConfig({ autoPrintKot: e.target.checked })}
                  className="w-4 h-4 accent-red-600 rounded cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                <span>{t.autoCutPaper}</span>
                <input
                  type="checkbox"
                  checked={printerConfig.autoCut}
                  onChange={(e) => updatePrinterConfig({ autoCut: e.target.checked })}
                  className="w-4 h-4 accent-red-600 rounded cursor-pointer"
                />
              </label>
            </div>

            <button
              type="button"
              disabled={testingPrint}
              onClick={async () => {
                setTestingPrint(true);
                try {
                  await triggerTestPrint();
                } finally {
                  setTestingPrint(false);
                }
              }}
              className="w-full min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{testingPrint ? 'Printing...' : t.testPrint}</span>
            </button>

            {/* Recent Print Queue with Retry */}
            {recentJobs.length > 0 && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {t.printQueue}
                </p>
                {recentJobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {job.jobType === 'kitchen_ticket' ? 'KOT' : 'Bill'} #{job.orderNumber || ''}
                      </p>
                      <p
                        className={`text-[11px] ${
                          job.status === 'failed'
                            ? 'text-red-600 dark:text-red-400 font-semibold'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {job.status === 'failed' ? 'Failed' : job.status === 'sent_to_rawbt' ? 'RawBT Sent' : 'Printed'} · {job.paperWidth}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void retryPrintJob(job)}
                      className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{t.retryPrint}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Cashier & Account */}
          <section className="space-y-3 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <User className="w-4 h-4" />
              <span>{t.cashierProfile}</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                aria-label={t.cashierProfile}
                className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setCashierName(nameDraft)}
                className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold cursor-pointer hover:opacity-90"
              >
                {t.save}
              </button>
            </div>

            {user ? (
              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">{user.email}</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {isAuthorized ? `Cloud Sync Active · ${staffRole}` : 'Local Counter Mode'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 font-semibold shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>{t.signInGoogle}</span>
              </button>
            )}
            {authError && (
              <p className="text-xs text-amber-700 dark:text-amber-300">{authError}</p>
            )}
          </section>

          {/* Theme */}
          <section className="space-y-2.5 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              <span>{t.appearance}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>{t.lightMode}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>{t.darkMode}</span>
              </button>
            </div>
          </section>

          {/* Language */}
          <section className="space-y-2.5 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Globe className="w-4 h-4" />
              <span>{t.language}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                  language === 'en'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ur')}
                className={`min-h-[40px] rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                  language === 'ur'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                اردو
              </button>
            </div>
          </section>

          {/* Khata / Udhaar */}
          <section className="space-y-2.5 pb-5 border-b border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenKhata();
              }}
              className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-semibold text-slate-900 dark:text-white inline-flex items-center justify-between cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{t.khataLedger}</span>
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Open</span>
            </button>
          </section>

          {/* Sync Queue */}
          <section className="flex items-center justify-between gap-3 text-sm">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                {isOnline ? t.online : t.offline}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {pendingSyncCount} queued
              </p>
            </div>
            <button
              type="button"
              disabled={!isOnline || isSyncing || pendingSyncCount === 0}
              onClick={() => void flushSyncQueue()}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{t.syncNow}</span>
            </button>
          </section>
        </div>
      </aside>
    </div>
  );
}
