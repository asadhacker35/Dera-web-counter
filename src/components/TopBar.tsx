import { SlidersHorizontal } from 'lucide-react';
import type { ActiveTab } from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  activeOrderCount: number;
  occupiedTableCount: number;
  onOpenSettings: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  activeOrderCount,
  occupiedTableCount,
  onOpenSettings,
}: TopBarProps) {
  const { language, isOnline } = useCounter();
  const t = TRANSLATIONS[language];

  const navItems: Array<{ id: ActiveTab; label: string; count?: number }> = [
    { id: 'new_order', label: t.newOrder },
    { id: 'orders', label: t.orders, count: activeOrderCount },
    { id: 'tables', label: t.tables, count: occupiedTableCount },
  ];

  return (
    <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 no-print">
      <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-5 flex items-center justify-between gap-4">
        {/* Zone 1: Single-line Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('new_order')}
          className="flex items-center gap-2.5 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-lg py-1"
          aria-label={t.appName}
        >
          <img
            src="./branding/counter/counter-icon-192.png"
            alt=""
            width={32}
            height={32}
            className="w-8 h-8 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
          />
          <span className="text-base font-bold tracking-tight font-display text-slate-900 dark:text-white whitespace-nowrap">
            {t.appName}
          </span>
        </button>

        {/* Zone 2: Clean Desktop Navigation Links (hidden on mobile where BottomNav handles tabs) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums font-bold ${
                      isActive
                        ? 'text-red-700 dark:text-red-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    ({item.count})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Clean Utility Drawer Action */}
        <div className="flex items-center gap-2 shrink-0">
          {!isOnline && (
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
              {t.offline}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.menuDrawerTitle}
            className="min-h-[42px] min-w-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">{t.menuDrawerTitle}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
