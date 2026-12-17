import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { MenuItem, MenuVariant } from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';
import { formatPkr } from '../utils/posLogic';

interface VariantModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onSelect: (item: MenuItem, variant: MenuVariant) => void;
}

export function VariantModal({ item, onClose, onSelect }: VariantModalProps) {
  const { language } = useCounter();
  const t = TRANSLATIONS[language];
  const [query, setQuery] = useState('');

  const variants = useMemo(() => {
    if (!item?.variants) return [];
    const q = query.trim().toLowerCase();
    if (!q) return item.variants;
    return item.variants.filter((v) => v.name.toLowerCase().includes(q));
  }, [item, query]);

  if (!item) return null;
  const showSearch = (item.variants?.length || 0) > 8;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs cursor-pointer"
      />
      <div className="relative z-10 w-full sm:max-w-md max-h-[84vh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white truncate">
              {language === 'ur' && item.urduName ? item.urduName : item.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select option ({item.variants?.length || 0})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {showSearch && (
          <div className="px-4 pt-3 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter options..."
                aria-label="Filter options"
                className="w-full min-h-[40px] ps-9 pe-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {variants.map((variant) => (
            <button
              key={variant.id}
              type="button"
              onClick={() => {
                onSelect(item, variant);
                setQuery('');
                onClose();
              }}
              className="w-full min-h-[50px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 flex items-center justify-between gap-3 text-start cursor-pointer transition-colors"
            >
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                {variant.name}
              </span>
              <span className="inline-flex items-center gap-2 shrink-0">
                <span className="text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {formatPkr(variant.pricePkr)}
                </span>
                <span className="w-7 h-7 rounded-lg bg-red-600 text-white flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
