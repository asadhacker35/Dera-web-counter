import { ClipboardList, Plus, UtensilsCrossed } from 'lucide-react';
import type { ActiveTab } from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  activeOrderCount: number;
  occupiedTableCount: number;
}

export function BottomNav({
  activeTab,
  onSelectTab,
  activeOrderCount,
  occupiedTableCount,
}: BottomNavProps) {
  const { language } = useCounter();
  const t = TRANSLATIONS[language];

  const items: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof Plus;
    count?: number;
  }> = [
    { id: 'new_order', label: t.newOrder, icon: Plus },
    { id: 'orders', label: t.orders, icon: ClipboardList, count: activeOrderCount },
    { id: 'tables', label: t.tables, icon: UtensilsCrossed, count: occupiedTableCount },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe no-print"
    >
      <div className="grid grid-cols-3 h-14 max-w-lg mx-auto px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-xl my-1 transition-colors cursor-pointer ${
                isActive
                  ? 'text-red-600 dark:text-red-400 bg-red-50/80 dark:bg-red-950/40 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 2} />
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="absolute -top-1.5 -end-3 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-mono tabular-nums font-bold flex items-center justify-center">
                    {item.count}
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-tight whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
