import { useState } from 'react';
import { Printer, X } from 'lucide-react';
import type { OrderRecord } from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';
import { formatKitchenTicket, formatThermalReceipt } from '../utils/posLogic';

interface PrintPreviewModalProps {
  order: OrderRecord | null;
  onClose: () => void;
}

export function PrintPreviewModal({ order, onClose }: PrintPreviewModalProps) {
  const { language, settings, paperWidth, setPaperWidth, printJobs, triggerPrint } = useCounter();
  const t = TRANSLATIONS[language];
  const [docTab, setDocTab] = useState<'customer_receipt' | 'kitchen_ticket'>('customer_receipt');

  if (!order) return null;

  const previewText =
    docTab === 'kitchen_ticket'
      ? formatKitchenTicket(order, paperWidth, { isReprint: true })
      : formatThermalReceipt(order, settings, paperWidth);

  const history = printJobs.filter((j) => j.orderId === order.id).slice(0, 5);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.previewPrint}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs cursor-pointer no-print"
      />
      <div className="relative z-10 w-full sm:max-w-lg max-h-[88vh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 no-print">
          <div>
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t.previewPrint}
            </h2>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              #{order.orderNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 pt-3 flex items-center justify-between gap-2 shrink-0 no-print">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setDocTab('customer_receipt')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                docTab === 'customer_receipt'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Customer Bill
            </button>
            <button
              type="button"
              onClick={() => setDocTab('kitchen_ticket')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                docTab === 'kitchen_ticket'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Kitchen KOT
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['80mm', '58mm'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setPaperWidth(w)}
                className={`min-h-[36px] px-2.5 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                  paperWidth === w
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="print-only-receipt rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 overflow-x-auto">
            <pre className="font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre">
              {previewText}
            </pre>
          </div>

          {history.length > 0 && (
            <div className="space-y-1.5 no-print">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Print History
              </p>
              {history.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                >
                  <span className="text-slate-700 dark:text-slate-200">
                    {job.jobType === 'kitchen_ticket' ? 'Kitchen KOT' : 'Customer Bill'} ({job.paperWidth})
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {new Date(job.createdAt).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5 shrink-0 no-print">
          <button
            type="button"
            onClick={() => void triggerPrint(order, docTab, true)}
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>RawBT Print</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Browser Print</span>
          </button>
        </div>
      </div>
    </div>
  );
}
