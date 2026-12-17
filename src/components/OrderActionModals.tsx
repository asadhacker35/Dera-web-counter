import { useState } from 'react';
import { AlertTriangle, Bike, BookOpen, CreditCard, X } from 'lucide-react';
import type { CustomerRecord, OrderRecord, PaymentMethod } from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';
import { calculatePaymentSummary, formatPkr } from '../utils/posLogic';

export function PaymentModal({
  order,
  onClose,
}: {
  order: OrderRecord | null;
  onClose: () => void;
}) {
  const { language, collectPayment } = useCounter();
  const t = TRANSLATIONS[language];
  const summary = order ? calculatePaymentSummary(order) : { paidPkr: 0, remainingPkr: 0, status: 'unpaid' as const };
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [amount, setAmount] = useState<number>(summary.remainingPkr);
  const [trxId, setTrxId] = useState('');
  const [completeOrder, setCompleteOrder] = useState(true);

  if (!order) return null;

  const isDigital = method === 'EasyPaisa' || method === 'JazzCash';
  const effectiveAmount = amount > 0 ? amount : summary.remainingPkr;

  const handleSave = async () => {
    if (isDigital && !trxId.trim()) return;
    await collectPayment(order, method, effectiveAmount, {
      transactionId: trxId,
      completeOrder,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print" role="dialog" aria-modal="true" aria-label={t.collectPayment}>
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs cursor-pointer" />
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t.collectPayment} · #{order.orderNumber}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t.close} className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Balance Due</span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {formatPkr(summary.remainingPkr)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['Cash', 'EasyPaisa', 'JazzCash', 'Khata'] as PaymentMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${
                  method === m
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="collect-amount" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Amount (PKR)
            </label>
            <input
              id="collect-amount"
              type="number"
              min={1}
              value={effectiveAmount}
              onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>

          {isDigital && (
            <div className="space-y-1">
              <label htmlFor="collect-trx" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Transaction ID (TRX ID)
              </label>
              <input
                id="collect-trx"
                type="text"
                value={trxId}
                onChange={(e) => setTrxId(e.target.value)}
                placeholder="Enter JazzCash / EasyPaisa TRX ID"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
              />
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                Order remains pending verification until an Admin approves the TRX ID.
              </p>
            </div>
          )}

          {!isDigital && (
            <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <span>Also mark order completed</span>
              <input
                type="checkbox"
                checked={completeOrder}
                onChange={(e) => setCompleteOrder(e.target.checked)}
                className="w-4 h-4 accent-red-600"
              />
            </label>
          )}

          <button
            type="button"
            disabled={isDigital && !trxId.trim()}
            onClick={() => void handleSave()}
            className="w-full min-h-[46px] rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
          >
            {isDigital ? 'Submit TRX for Admin Approval' : `Confirm ${formatPkr(effectiveAmount)}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export function RiderAssignModal({
  order,
  onClose,
}: {
  order: OrderRecord | null;
  onClose: () => void;
}) {
  const { language, riders, assignRider } = useCounter();
  const t = TRANSLATIONS[language];
  const [customName, setCustomName] = useState('');
  const [customPhone, setCustomPhone] = useState('');

  if (!order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print" role="dialog" aria-modal="true" aria-label={t.assignRider}>
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs cursor-pointer" />
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bike className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t.assignRider} · #{order.orderNumber}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t.close} className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {riders.length > 0 && (
            <div className="space-y-2">
              {riders.map((rider) => (
                <button
                  key={rider.id}
                  type="button"
                  onClick={async () => {
                    await assignRider(order, rider);
                    onClose();
                  }}
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-between text-start cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{rider.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{rider.phone || 'Rider'}</p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {rider.isOnline ? 'Online' : 'Offline'}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Quick Rider Entry</p>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Rider name"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="tel"
              value={customPhone}
              onChange={(e) => setCustomPhone(e.target.value)}
              placeholder="Rider phone (optional)"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white"
            />
            <button
              type="button"
              disabled={!customName.trim()}
              onClick={async () => {
                await assignRider(order, {
                  id: `rider_${Date.now()}`,
                  name: customName.trim(),
                  phone: customPhone.trim(),
                  status: 'approved',
                  isOnline: true,
                });
                onClose();
              }}
              className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 disabled:opacity-50 text-sm font-bold cursor-pointer"
            >
              Assign Rider
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FlagIssueModal({
  order,
  onClose,
}: {
  order: OrderRecord | null;
  onClose: () => void;
}) {
  const { language, flagOrderIssue } = useCounter();
  const t = TRANSLATIONS[language];
  const [reason, setReason] = useState('Customer cancelled / unreachable');
  const [note, setNote] = useState('');

  if (!order) return null;

  const reasons = [
    'Customer cancelled / unreachable',
    'Item unavailable / kitchen issue',
    'Payment dispute / wrong TRX ID',
    'Duplicate order entry',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print" role="dialog" aria-modal="true" aria-label={t.flagIssue}>
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs cursor-pointer" />
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t.flagIssue} · #{order.orderNumber}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t.close} className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="space-y-1.5">
            {reasons.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={`w-full min-h-[42px] px-3 rounded-xl text-start text-xs font-semibold border cursor-pointer ${
                  reason === r
                    ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional details for Admin review..."
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={async () => {
              await flagOrderIssue(order, reason, note);
              onClose();
            }}
            className="w-full min-h-[44px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
          >
            Flag for Admin Review
          </button>
        </div>
      </div>
    </div>
  );
}

export function KhataModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { language, customers, recordKhataRepayment } = useCounter();
  const t = TRANSLATIONS[language];
  const [selected, setSelected] = useState<CustomerRecord | null>(null);
  const [amount, setAmount] = useState('');

  if (!open) return null;

  const khataCustomers = customers.filter((c) => (c.khataBalancePkr || 0) > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print" role="dialog" aria-modal="true" aria-label={t.khataLedger}>
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs cursor-pointer" />
      <div className="relative z-10 w-full sm:max-w-lg max-h-[84vh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              {t.khataLedger}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t.close} className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {khataCustomers.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No outstanding Udhaar / Khata balances.
            </p>
          ) : (
            khataCustomers.map((cust) => (
              <div
                key={cust.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{cust.name}</p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{cust.phone}</p>
                  </div>
                  <span className="text-sm font-mono tabular-nums font-bold text-red-600 dark:text-red-400">
                    {formatPkr(cust.khataBalancePkr || 0)}
                  </span>
                </div>

                {selected?.id === cust.id ? (
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Amount received"
                      className="flex-1 min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const val = Number(amount) || 0;
                        if (val > 0) {
                          await recordKhataRepayment(cust, val, 'Cash');
                          setSelected(null);
                          setAmount('');
                        }
                      }}
                      className="min-h-[40px] px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Receive
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(cust);
                      setAmount(String(cust.khataBalancePkr || 0));
                    }}
                    className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Record Repayment
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
