import { useState } from 'react';
import {
  BookOpen,
  Globe,
  LogIn,
  LogOut,
  Moon,
  Printer,
  RefreshCw,
  Sun,
  User,
  X,
} from 'lucide-react';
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
    isOnline,
    isSyncing,
    pendingSyncCount,
    flushSyncQueue,
    triggerTestPrint,
  } = useCounter();
  const t = TRANSLATIONS[language];
  const [nameDraft, setNameDraft] = useState(cashierName);

  if (!open) return null;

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

          {/* Thermal Printer */}
          <section className="space-y-2.5 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Printer className="w-4 h-4" />
              <span>{t.printerSettings}</span>
            </div>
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
                  {w}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={triggerTestPrint}
              className="w-full min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t.testPrint}</span>
            </button>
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
