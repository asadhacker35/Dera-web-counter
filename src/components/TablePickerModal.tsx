import { useState } from 'react';
import { Minus, Plus, Users, X } from 'lucide-react';
import type { TableRecord } from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';

interface TablePickerModalProps {
  open: boolean;
  selectedTableId?: string;
  initialGuests: number;
  onClose: () => void;
  onSelect: (table: TableRecord, guests: number) => void;
}

export function TablePickerModal({
  open,
  selectedTableId,
  initialGuests,
  onClose,
  onSelect,
}: TablePickerModalProps) {
  const { language, tables } = useCounter();
  const t = TRANSLATIONS[language];
  const [guests, setGuests] = useState(Math.max(1, initialGuests || 2));

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t.selectTable}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs cursor-pointer"
      />
      <div className="relative z-10 w-full sm:max-w-lg max-h-[85vh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
            {t.selectTable}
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

        {/* Guest Counter */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-500" />
            <span>{t.guests}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              aria-label="Decrease guests"
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {guests}
            </span>
            <button
              type="button"
              onClick={() => setGuests((g) => Math.min(20, g + 1))}
              aria-label="Increase guests"
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {tables.map((table) => {
            const active = table.id === selectedTableId;
            const occupied = table.status === 'occupied';
            return (
              <button
                key={table.id}
                type="button"
                onClick={() => {
                  onSelect(table, guests);
                  onClose();
                }}
                className={`p-3 rounded-xl border text-start transition-colors cursor-pointer ${
                  active
                    ? 'border-red-600 bg-red-50 dark:bg-red-950/40'
                    : occupied
                      ? 'border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <p className="text-sm font-bold text-slate-900 dark:text-white">{table.number}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {table.floorName || 'Main Hall'}
                </p>
                <p
                  className={`text-[11px] font-semibold mt-1 ${
                    occupied ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {occupied ? t.occupied : t.free} · {table.seats} seats
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
