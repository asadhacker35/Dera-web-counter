import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bike,
  CheckCircle2,
  CreditCard,
  Eye,
  MoreHorizontal,
  Printer,
  Receipt,
  Search,
  X,
} from 'lucide-react';
import type { OrderFilterBucket, OrderRecord } from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';
import {
  calculatePaymentSummary,
  formatPkr,
  getNextOrderStatus,
  normalizeOrderBucket,
} from '../utils/posLogic';

interface OrdersViewProps {
  onOpenPrintPreview: (order: OrderRecord) => void;
  onOpenPayment: (order: OrderRecord) => void;
  onOpenRiderAssign: (order: OrderRecord) => void;
  onOpenFlagIssue: (order: OrderRecord) => void;
}

function formatChannelLabel(channel: string): string {
  switch (channel) {
    case 'customer_web':
      return 'Customer Web';
    case 'whatsapp':
      return 'WhatsApp';
    case 'waiter_app':
      return 'Waiter App';
    case 'phone_call':
      return 'Phone';
    default:
      return 'Counter POS';
  }
}

function formatOrderTypeLabel(type: string): string {
  if (type === 'dine_in') return 'Dine-In';
  if (type === 'delivery') return 'Delivery';
  return 'Takeaway';
}

export function OrdersView({
  onOpenPrintPreview,
  onOpenPayment,
  onOpenRiderAssign,
  onOpenFlagIssue,
}: OrdersViewProps) {
  const {
    language,
    orders,
    advanceOrderStatus,
    confirmCodHandover,
    triggerPrint,
  } = useCounter();
  const t = TRANSLATIONS[language];

  const [bucket, setBucket] = useState<OrderFilterBucket>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [openMenuOrderId, setOpenMenuOrderId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const res = { active: 0, ready: 0, completed: 0 };
    for (const o of orders) {
      res[normalizeOrderBucket(o)] += 1;
    }
    return res;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (normalizeOrderBucket(o) !== bucket) return false;
      if (!q) return true;
      const hay = `${o.orderNumber} ${o.customerName || ''} ${o.customerPhone || ''} ${o.tableLabel || ''} ${o.deliveryAddress || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [orders, bucket, searchQuery]);

  const bucketTabs: Array<{ id: OrderFilterBucket; label: string; count: number }> = [
    { id: 'active', label: t.active, count: counts.active },
    { id: 'ready', label: t.ready, count: counts.ready },
    { id: 'completed', label: t.completed, count: counts.completed },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-3 pb-24 md:pb-8 space-y-4">
      {/* Top Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Order filter"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/75 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 sm:w-auto sm:min-w-[320px]"
        >
          {bucketTabs.map((tab) => {
            const active = bucket === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setBucket(tab.id)}
                className={`min-h-[40px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchOrders}
            aria-label={t.searchOrders}
            className="w-full min-h-[42px] ps-10 pe-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white absolute end-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Orders Grid */}
      {visibleOrders.length === 0 ? (
        <div className="py-16 px-4 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-base font-bold font-display text-slate-800 dark:text-slate-100">
            {t.noOrdersTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t.noOrdersHint}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleOrders.map((order) => {
            const pay = calculatePaymentSummary(order);
            const isCodAwaitingHandover =
              order.paymentMethod === 'Cash on Delivery' &&
              pay.remainingPkr > 0 &&
              (order.status === 'delivered' ||
                order.status === 'dispatched' ||
                order.operationalState === 'DELIVERED_PENDING_HANDOVER');
            const isPendingDigitalVerify =
              order.paymentVerificationStatus === 'pending_verification' ||
              order.paymentState === 'ONLINE_PAID_PENDING_VERIFY';
            const nextStatus = getNextOrderStatus(order);
            const menuOpen = openMenuOrderId === order.id;

            let primaryLabel: string | null = null;
            let primaryTone = 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900';
            let onPrimaryAction: (() => void) | null = null;

            if (isCodAwaitingHandover) {
              primaryLabel = `${t.confirmCodHandover} (${formatPkr(pay.remainingPkr)})`;
              primaryTone = 'bg-amber-600 hover:bg-amber-700 text-white';
              onPrimaryAction = () => void confirmCodHandover(order);
            } else if (nextStatus) {
              if (nextStatus === 'preparing') primaryLabel = t.startPreparing;
              else if (nextStatus === 'ready') {
                primaryLabel = t.markReady;
                primaryTone = 'bg-blue-600 hover:bg-blue-700 text-white';
              } else if (nextStatus === 'dispatched') {
                primaryLabel = t.dispatchOrder;
                primaryTone = 'bg-blue-600 hover:bg-blue-700 text-white';
              } else if (nextStatus === 'delivered') {
                primaryLabel = t.markDelivered;
                primaryTone = 'bg-emerald-600 hover:bg-emerald-700 text-white';
              } else if (nextStatus === 'completed') {
                primaryLabel = t.completeOrder;
                primaryTone = 'bg-emerald-600 hover:bg-emerald-700 text-white';
              }
              onPrimaryAction = () => void advanceOrderStatus(order, nextStatus);
            }

            const timeLabel = new Date(order.createdAt).toLocaleTimeString('en-PK', {
              hour: 'numeric',
              minute: '2-digit',
            });

            return (
              <article
                key={order.id}
                className="relative flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
              >
                {/* Header: Order # + Amount */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                        #{order.orderNumber}
                      </h3>
                      <span className="text-xs font-semibold capitalize text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        · {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {formatOrderTypeLabel(order.orderType)} · {formatChannelLabel(order.channel)} · {timeLabel}
                    </p>
                  </div>
                  <div className="text-end shrink-0">
                    <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                      {formatPkr(order.totalPkr)}
                    </p>
                    <p
                      className={`text-xs font-semibold whitespace-nowrap ${
                        isPendingDigitalVerify
                          ? 'text-amber-700 dark:text-amber-400'
                          : pay.status === 'paid'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {isPendingDigitalVerify
                        ? t.pendingVerify
                        : pay.status === 'paid'
                          ? `${t.paid} · ${order.paymentMethod === 'Cash on Delivery' ? 'COD' : order.paymentMethod}`
                          : `${t.unpaid} · ${order.paymentMethod === 'Cash on Delivery' ? 'COD' : order.paymentMethod}`}
                    </p>
                  </div>
                </div>

                {/* Customer / Table / Delivery Details */}
                {(order.customerName || order.tableLabel || order.deliveryAddress || order.riderName) && (
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                    {order.tableLabel && (
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        Table: {order.tableLabel}
                      </p>
                    )}
                    {order.customerName && (
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {order.customerName}
                        {order.customerPhone ? ` · ${order.customerPhone}` : ''}
                      </p>
                    )}
                    {order.deliveryAddress && (
                      <p className="text-slate-500 dark:text-slate-400 line-clamp-2">
                        {order.deliveryAddress}
                      </p>
                    )}
                    {order.riderName && (
                      <p className="text-blue-700 dark:text-blue-400 font-medium">
                        Rider: {order.riderName}
                        {order.riderPhone ? ` (${order.riderPhone})` : ''}
                      </p>
                    )}
                  </div>
                )}

                {/* Items summary */}
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 space-y-1.5 flex-1">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order.id}_${idx}`}
                      className="flex items-baseline justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-800 dark:text-slate-200 truncate">
                        <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                          {item.quantity}x
                        </strong>{' '}
                        {item.name}
                        {item.variantName ? ` (${item.variantName})` : ''}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                        {formatPkr(item.lineTotalPkr)}
                      </span>
                    </div>
                  ))}
                  {order.notes && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 pt-1 border-t border-slate-200/70 dark:border-slate-700">
                      Note: {order.notes}
                    </p>
                  )}
                  {pay.remainingPkr > 0 && (
                    <div className="flex justify-between text-[11px] pt-1.5 border-t border-slate-200/70 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <span>Paid: {formatPkr(pay.paidPkr)}</span>
                      <span className="font-semibold text-red-600 dark:text-red-400">
                        Due: {formatPkr(pay.remainingPkr)}
                      </span>
                    </div>
                  )}
                </div>

                {order.bumpedIncomplete && (
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Flagged for Admin: {order.bumpReason || 'Issue reported'}</span>
                  </p>
                )}

                {/* Clean Action Area: 1 Primary CTA + 1 Compact Secondary Row */}
                <div className="space-y-2 pt-1">
                  {primaryLabel && onPrimaryAction && (
                    <button
                      type="button"
                      onClick={onPrimaryAction}
                      className={`w-full min-h-[44px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${primaryTone}`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{primaryLabel}</span>
                    </button>
                  )}

                  <div className="grid grid-cols-3 gap-2 relative">
                    <button
                      type="button"
                      onClick={() => void triggerPrint(order, 'customer_receipt', false)}
                      className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>{t.printBill}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void triggerPrint(order, 'kitchen_ticket', true)}
                      className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t.printKot}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenMenuOrderId(menuOpen ? null : order.id)}
                      aria-expanded={menuOpen}
                      className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                      <span>{t.moreActions}</span>
                    </button>

                    {/* Popover for secondary actions */}
                    {menuOpen && (
                      <div className="absolute bottom-12 end-0 z-20 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg py-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuOrderId(null);
                            onOpenPrintPreview(order);
                          }}
                          className="w-full min-h-[40px] px-3.5 text-start text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t.previewPrint}</span>
                        </button>

                        {pay.remainingPkr > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuOrderId(null);
                              onOpenPayment(order);
                            }}
                            className="w-full min-h-[40px] px-3.5 text-start text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{t.collectPayment}</span>
                          </button>
                        )}

                        {order.orderType === 'delivery' && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuOrderId(null);
                              onOpenRiderAssign(order);
                            }}
                            className="w-full min-h-[40px] px-3.5 text-start text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                          >
                            <Bike className="w-3.5 h-3.5" />
                            <span>{t.assignRider}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuOrderId(null);
                            onOpenFlagIssue(order);
                          }}
                          className="w-full min-h-[40px] px-3.5 text-start text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2 cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>{t.flagIssue}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
