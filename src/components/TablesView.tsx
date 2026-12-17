import { useMemo, useState } from 'react';
import { Check, Plus, Users } from 'lucide-react';
import type { TableRecord } from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';

interface TablesViewProps {
  onStartOrderForTable: (table: TableRecord) => void;
  onViewOrders: () => void;
}

export function TablesView({ onStartOrderForTable, onViewOrders }: TablesViewProps) {
  const { language, floors, tables, updateTableStatus } = useCounter();
  const t = TRANSLATIONS[language];
  const [selectedFloorId, setSelectedFloorId] = useState<string>('all');

  const visibleTables = useMemo(() => {
    if (selectedFloorId === 'all') return tables;
    return tables.filter((tb) => tb.floorId === selectedFloorId);
  }, [tables, selectedFloorId]);

  const stats = useMemo(() => {
    const free = tables.filter((tb) => tb.status === 'free').length;
    const occupied = tables.filter((tb) => tb.status === 'occupied').length;
    return { free, occupied, total: tables.length };
  }, [tables]);

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-3 pb-24 md:pb-8 space-y-4">
      {/* Header & Floor Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedFloorId('all')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
              selectedFloorId === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            All Floors
          </button>
          {floors.map((floor) => {
            const active = selectedFloorId === floor.id;
            return (
              <button
                key={floor.id}
                type="button"
                onClick={() => setSelectedFloorId(floor.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {floor.name}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          {stats.free} {t.free} · {stats.occupied} {t.occupied} · {stats.total} total
        </p>
      </div>

      {/* Table Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {visibleTables.map((table) => {
          const isOccupied = table.status === 'occupied';
          const isReserved = table.status === 'reserved';

          return (
            <div
              key={table.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 bg-white dark:bg-slate-900 ${
                isOccupied
                  ? 'border-red-300 dark:border-red-800'
                  : isReserved
                    ? 'border-amber-300 dark:border-amber-800'
                    : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">
                    {table.number}
                  </h3>
                  <span
                    className={`text-xs font-semibold ${
                      isOccupied
                        ? 'text-red-600 dark:text-red-400'
                        : isReserved
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {isOccupied ? t.occupied : isReserved ? t.reserved : t.free}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {table.floorName || 'Main Hall'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 inline-flex items-center gap-1 font-mono tabular-nums">
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    {table.seats} seats
                    {isOccupied && table.guestCount ? ` · ${table.guestCount} ${t.guests}` : ''}
                  </span>
                </p>
              </div>

              {isOccupied ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onViewOrders}
                    className="min-h-[38px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    {t.orders}
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateTableStatus(table.id, 'free')}
                    className="min-h-[38px] px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{t.free}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onStartOrderForTable(table)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-slate-900 dark:bg-white hover:opacity-90 text-white dark:text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.startDineIn}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
