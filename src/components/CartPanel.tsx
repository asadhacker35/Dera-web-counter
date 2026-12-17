import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type {
  CartItem,
  DeliveryDetails,
  OrderType,
  PaymentMethod,
} from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';
import { calculateCartTotals, formatPkr } from '../utils/posLogic';

interface CartPanelProps {
  cart: CartItem[];
  orderType: OrderType;
  selectedTableLabel?: string;
  deliveryDetails: DeliveryDetails;
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (method: PaymentMethod) => void;
  markPaidNow: boolean;
  onChangeMarkPaidNow: (paid: boolean) => void;
  transactionId: string;
  onChangeTransactionId: (val: string) => void;
  discountPkr: number;
  onChangeDiscountPkr: (val: number) => void;
  deliveryFeePkr: number;
  onChangeDeliveryFeePkr: (val: number) => void;
  notes: string;
  onChangeNotes: (val: string) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onClearCart: () => void;
  onSubmitOrder: () => void;
  submitting: boolean;
  validationBanner?: string | null;
}

export function CartPanel({
  cart,
  orderType,
  selectedTableLabel,
  deliveryDetails,
  paymentMethod,
  onChangePaymentMethod,
  markPaidNow,
  onChangeMarkPaidNow,
  transactionId,
  onChangeTransactionId,
  discountPkr,
  onChangeDiscountPkr,
  deliveryFeePkr,
  onChangeDeliveryFeePkr,
  notes,
  onChangeNotes,
  onUpdateQty,
  onClearCart,
  onSubmitOrder,
  submitting,
  validationBanner,
}: CartPanelProps) {
  const { language, settings } = useCounter();
  const t = TRANSLATIONS[language];

  const totals = calculateCartTotals(
    cart,
    orderType,
    discountPkr,
    deliveryFeePkr,
    settings.taxPercent,
  );

  const paymentMethods: PaymentMethod[] =
    orderType === 'delivery'
      ? ['Cash on Delivery', 'Cash', 'EasyPaisa', 'JazzCash', 'Khata']
      : ['Cash', 'EasyPaisa', 'JazzCash', 'Khata'];

  const isDigital = paymentMethod === 'EasyPaisa' || paymentMethod === 'JazzCash';
  const isCod = paymentMethod === 'Cash on Delivery';

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div>
          <h2 className="text-sm font-bold font-display text-slate-900 dark:text-white">
            {t.cart}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {orderType === 'dine_in'
              ? selectedTableLabel || t.tableNotSelected
              : orderType === 'delivery'
                ? deliveryDetails.customerName.trim() || t.delivery
                : t.takeaway}
            {totals.itemCount > 0 ? ` · ${totals.itemCount} ${t.itemsCount}` : ''}
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            aria-label="Clear cart"
            className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {cart.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {t.emptyCart}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[220px]">
              {t.emptyCartHint}
            </p>
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {item.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {item.variantName ? `${item.variantName} · ` : ''}
                  <span className="font-mono tabular-nums">{formatPkr(item.unitPricePkr)}</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.key, -1)}
                  aria-label={`Decrease ${item.name}`}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.key, 1)}
                  aria-label={`Increase ${item.name}`}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="w-16 text-end text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white shrink-0">
                {formatPkr(item.unitPricePkr * item.quantity)}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Checkout Controls */}
      {cart.length > 0 && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-900/80 shrink-0">
          {/* Payment method */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              {t.paymentMethod}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {paymentMethods.map((method) => {
                const active = paymentMethod === method;
                const shortLabel = method === 'Cash on Delivery' ? 'COD' : method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => onChangePaymentMethod(method)}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Digital payment manual TRX ID input */}
          {isDigital && (
            <div className="space-y-1">
              <input
                type="text"
                value={transactionId}
                onChange={(e) => onChangeTransactionId(e.target.value)}
                placeholder={t.trxIdPlaceholder}
                aria-label="Transaction ID"
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                Manual TRX ID stays pending until Admin approves payment proof.
              </p>
            </div>
          )}

          {/* Paid toggle for Cash / Khata */}
          {!isDigital && !isCod && paymentMethod !== 'Khata' && (
            <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
              <span>{t.markPaidNow}</span>
              <input
                type="checkbox"
                checked={markPaidNow}
                onChange={(e) => onChangeMarkPaidNow(e.target.checked)}
                className="w-4 h-4 accent-red-600 rounded cursor-pointer"
              />
            </label>
          )}

          {/* Compact Discount, Delivery Fee (when delivery) & Kitchen Note */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="cart-discount"
                className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                {t.discount} (Rs)
              </label>
              <input
                id="cart-discount"
                type="number"
                min={0}
                value={discountPkr || ''}
                onChange={(e) => onChangeDiscountPkr(Math.max(0, Number(e.target.value) || 0))}
                placeholder="0"
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            {orderType === 'delivery' ? (
              <div>
                <label
                  htmlFor="cart-delivery-fee"
                  className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                >
                  {t.deliveryFee} (Rs)
                </label>
                <input
                  id="cart-delivery-fee"
                  type="number"
                  min={0}
                  value={deliveryFeePkr || ''}
                  onChange={(e) => onChangeDeliveryFeePkr(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="cart-note"
                  className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                >
                  Note
                </label>
                <input
                  id="cart-note"
                  type="text"
                  value={notes}
                  onChange={(e) => onChangeNotes(e.target.value)}
                  placeholder={t.orderNotesPlaceholder}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            )}
          </div>

          {orderType === 'delivery' && (
            <input
              type="text"
              value={notes}
              onChange={(e) => onChangeNotes(e.target.value)}
              placeholder={t.orderNotesPlaceholder}
              aria-label="Order note"
              className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          )}

          {/* Totals */}
          <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-400">
              <span>{t.subtotal}</span>
              <span className="font-mono tabular-nums">{formatPkr(totals.subtotalPkr)}</span>
            </div>
            {totals.discountPkr > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>{t.discount}</span>
                <span className="font-mono tabular-nums">- {formatPkr(totals.discountPkr)}</span>
              </div>
            )}
            {totals.deliveryFeePkr > 0 && (
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{t.deliveryFee}</span>
                <span className="font-mono tabular-nums">{formatPkr(totals.deliveryFeePkr)}</span>
              </div>
            )}
            {totals.taxPkr > 0 && (
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{t.tax}</span>
                <span className="font-mono tabular-nums">{formatPkr(totals.taxPkr)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-1">
              <span>{t.total}</span>
              <span className="font-mono tabular-nums">{formatPkr(totals.totalPkr)}</span>
            </div>
          </div>

          {validationBanner && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
              {validationBanner}
            </p>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={onSubmitOrder}
            className="w-full min-h-[48px] px-4 rounded-xl bg-red-600 hover:bg-red-700 active:bg-red-800 disabled:opacity-60 text-white text-sm font-bold tracking-tight transition-colors cursor-pointer"
          >
            {submitting ? 'Placing...' : `${t.placeOrder} · ${formatPkr(totals.totalPkr)}`}
          </button>
        </div>
      )}
    </div>
  );
}
