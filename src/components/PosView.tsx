import { useMemo, useRef, useState } from 'react';
import {
  Bike,
  MapPin,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Store,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  CartItem,
  DeliveryDetails,
  MenuItem,
  MenuVariant,
  OrderRecord,
  OrderType,
  PaymentMethod,
} from '../types/pos';
import { useCounter } from '../context/CounterContext';
import { TRANSLATIONS } from '../utils/i18n';
import {
  buildOrderPayload,
  calculateCartTotals,
  filterMenuItems,
  formatPkr,
  getFallbackCategoryImage,
  MENU_DEPARTMENTS,
  normalizePakistanPhone,
  validateDeliveryDetails,
  type MenuDepartmentFilter,
} from '../utils/posLogic';
import { CartPanel } from './CartPanel';

interface PosViewProps {
  orderType: OrderType;
  onChangeOrderType: (next: OrderType) => void;
  selectedTableId: string | undefined;
  selectedTableLabel: string | undefined;
  guestCount: number;
  onOpenTablePicker: () => void;
  onSelectMenuItemVariant: (item: MenuItem) => void;
  cart: CartItem[];
  onAddDirectItem: (item: MenuItem, variant?: MenuVariant) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
  onClearCart: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

export function PosView({
  orderType,
  onChangeOrderType,
  selectedTableId,
  selectedTableLabel,
  guestCount,
  onOpenTablePicker,
  onSelectMenuItemVariant,
  cart,
  onAddDirectItem,
  onUpdateCartQty,
  onClearCart,
  onOrderCreated,
}: PosViewProps) {
  const {
    language,
    menuItems,
    customers,
    settings,
    cashierName,
    isOnline,
    printerConfig,
    placeOrder,
    triggerPrint,
    pushToast,
  } = useCounter();
  const t = TRANSLATIONS[language];

  const [department, setDepartment] = useState<MenuDepartmentFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Delivery inline customer details — shown right below Delivery when selected
  const [deliveryDetails, setDeliveryDetails] = useState<DeliveryDetails>({
    customerName: '',
    customerPhone: '',
    deliveryAddress: '',
  });
  const [deliveryErrors, setDeliveryErrors] = useState<Partial<Record<keyof DeliveryDetails, string>>>({});
  const [validationBanner, setValidationBanner] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [markPaidNow, setMarkPaidNow] = useState(true);
  const [transactionId, setTransactionId] = useState('');
  const [discountPkr, setDiscountPkr] = useState(0);
  const [deliveryFeePkr, setDeliveryFeePkr] = useState(settings.defaultDeliveryFeePkr || 150);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);

  const filteredItems = useMemo(
    () => filterMenuItems(menuItems, department, searchQuery),
    [menuItems, department, searchQuery],
  );

  // Quick customer autofill matches when typing phone or name in Delivery
  const matchedCustomers = useMemo(() => {
    const phoneQuery = normalizePakistanPhone(deliveryDetails.customerPhone);
    const nameQuery = deliveryDetails.customerName.trim().toLowerCase();
    if (phoneQuery.length < 4 && nameQuery.length < 2) return [];
    return customers
      .filter((c) => {
        if (phoneQuery.length >= 4 && normalizePakistanPhone(c.phone).includes(phoneQuery)) return true;
        if (nameQuery.length >= 2 && c.name.toLowerCase().includes(nameQuery)) return true;
        return false;
      })
      .slice(0, 3);
  }, [customers, deliveryDetails.customerPhone, deliveryDetails.customerName]);

  const cartQtyByItemId = useMemo(() => {
    const map = new Map<string, number>();
    for (const ci of cart) {
      map.set(ci.menuItemId, (map.get(ci.menuItemId) || 0) + ci.quantity);
    }
    return map;
  }, [cart]);

  const totals = useMemo(
    () => calculateCartTotals(cart, orderType, discountPkr, deliveryFeePkr, settings.taxPercent),
    [cart, orderType, discountPkr, deliveryFeePkr, settings.taxPercent],
  );

  const handleSwitchOrderType = (next: OrderType) => {
    onChangeOrderType(next);
    setValidationBanner(null);
    if (next === 'delivery') {
      setPaymentMethod('Cash on Delivery');
      setMarkPaidNow(false);
    } else if (paymentMethod === 'Cash on Delivery') {
      setPaymentMethod('Cash');
      setMarkPaidNow(true);
    }
  };

  const handleMenuItemTap = (item: MenuItem) => {
    if (item.variants && item.variants.length > 1) {
      onSelectMenuItemVariant(item);
      return;
    }
    if (item.variants && item.variants.length === 1) {
      onAddDirectItem(item, item.variants[0]);
      return;
    }
    onAddDirectItem(item);
  };

  const handleSubmitOrder = async () => {
    if (cart.length === 0 || submitting) return;
    setValidationBanner(null);

    if (orderType === 'delivery') {
      const result = validateDeliveryDetails(deliveryDetails);
      if (!result.valid) {
        setDeliveryErrors(result.errors);
        setValidationBanner('Please enter customer name, phone number, and delivery address.');
        if (mobileCartOpen) setMobileCartOpen(false);
        window.setTimeout(() => {
          if (result.errors.customerName) nameInputRef.current?.focus();
          else if (result.errors.customerPhone) phoneInputRef.current?.focus();
          else if (result.errors.deliveryAddress) addressInputRef.current?.focus();
        }, 60);
        return;
      }
      setDeliveryErrors({});
    }

    setSubmitting(true);
    try {
      const order = buildOrderPayload({
        cart,
        orderType,
        paymentMethod,
        markPaidNow,
        discountPkr,
        deliveryFeePkr,
        taxPercent: settings.taxPercent,
        tableId: selectedTableId,
        tableLabel: selectedTableLabel,
        guestCount,
        deliveryDetails: orderType === 'delivery' ? deliveryDetails : undefined,
        transactionId,
        notes,
        cashierName,
        isOffline: !isOnline,
      });

      await placeOrder(order);
      if (printerConfig.autoPrintKot) {
        void triggerPrint(order, 'kitchen_ticket', false);
      }

      onClearCart();
      setDiscountPkr(0);
      setTransactionId('');
      setNotes('');
      setDeliveryDetails({ customerName: '', customerPhone: '', deliveryAddress: '' });
      setDeliveryErrors({});
      setMobileCartOpen(false);
      onOrderCreated(order);
    } catch {
      pushToast('error', 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const orderTypes: Array<{ id: OrderType; label: string; icon: typeof UtensilsCrossed }> = [
    { id: 'dine_in', label: t.dineIn, icon: UtensilsCrossed },
    { id: 'takeaway', label: t.takeaway, icon: Store },
    { id: 'delivery', label: t.delivery, icon: Bike },
  ];

  const departmentLabels: Record<MenuDepartmentFilter, string> = {
    all: t.allMenu,
    'Fast Food': 'Fast Food',
    'Pakistani Food': 'Pakistani',
    BBQ: 'BBQ',
    Tandoor: 'Tandoor',
    'Drinks & Sweets': 'Drinks & Sweets',
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-3 pb-24 md:pb-6">
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] lg:gap-5 items-start">
        {/* Left Workspace: Order Type + Inline Delivery Details + Menu */}
        <section className="space-y-3 min-w-0">
          {/* Order Type Segmented Switcher */}
          <div
            role="tablist"
            aria-label="Order type"
            className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-200/75 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80"
          >
            {orderTypes.map((ot) => {
              const Icon = ot.icon;
              const active = orderType === ot.id;
              return (
                <button
                  key={ot.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchOrderType(ot.id)}
                  className={`min-h-[42px] px-3 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{ot.label}</span>
                </button>
              );
            })}
          </div>

          {/* Dine-In Table Quick Strip */}
          {orderType === 'dine_in' && (
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <UtensilsCrossed className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {selectedTableLabel ? `${selectedTableLabel} · ${guestCount} ${t.guests}` : t.tableNotSelected}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenTablePicker}
                className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 shrink-0 cursor-pointer"
              >
                {selectedTableLabel ? t.changeTable : t.selectTable}
              </button>
            </div>
          )}

          {/* Delivery Customer Details — Inline directly below Delivery selector */}
          {orderType === 'delivery' && (
            <div
              data-testid="inline-delivery-panel"
              className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-red-200/80 dark:border-red-900/60 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bike className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                  <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                    {t.deliveryDetailsTitle}
                  </h2>
                </div>
                {(deliveryDetails.customerName || deliveryDetails.customerPhone || deliveryDetails.deliveryAddress) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryDetails({ customerName: '', customerPhone: '', deliveryAddress: '' });
                      setDeliveryErrors({});
                    }}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Responsive inline layout: 2-col Name/Phone + full-width Address on mobile; 1-row 12-col grid on sm+ */}
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
                <div className="col-span-1 sm:col-span-3">
                  <label
                    htmlFor="delivery-customer-name"
                    className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                  >
                    <User className="w-3 h-3" />
                    <span>{t.customerName}</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="delivery-customer-name"
                    type="text"
                    value={deliveryDetails.customerName}
                    onChange={(e) => {
                      setDeliveryDetails((prev) => ({ ...prev, customerName: e.target.value }));
                      if (deliveryErrors.customerName) {
                        setDeliveryErrors((prev) => ({ ...prev, customerName: undefined }));
                      }
                    }}
                    placeholder={t.customerNamePlaceholder}
                    className={`w-full min-h-[42px] px-3 rounded-lg border bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 ${
                      deliveryErrors.customerName
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-slate-200 dark:border-slate-700 focus:border-blue-500'
                    }`}
                  />
                  {deliveryErrors.customerName && (
                    <p className="text-[11px] text-red-600 dark:text-red-400 mt-0.5">
                      {deliveryErrors.customerName}
                    </p>
                  )}
                </div>

                <div className="col-span-1 sm:col-span-3">
                  <label
                    htmlFor="delivery-customer-phone"
                    className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{t.customerPhone}</span>
                  </label>
                  <input
                    ref={phoneInputRef}
                    id="delivery-customer-phone"
                    type="tel"
                    inputMode="tel"
                    value={deliveryDetails.customerPhone}
                    onChange={(e) => {
                      setDeliveryDetails((prev) => ({ ...prev, customerPhone: e.target.value }));
                      if (deliveryErrors.customerPhone) {
                        setDeliveryErrors((prev) => ({ ...prev, customerPhone: undefined }));
                      }
                    }}
                    placeholder={t.customerPhonePlaceholder}
                    className={`w-full min-h-[42px] px-3 rounded-lg border bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 ${
                      deliveryErrors.customerPhone
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-slate-200 dark:border-slate-700 focus:border-blue-500'
                    }`}
                  />
                  {deliveryErrors.customerPhone && (
                    <p className="text-[11px] text-red-600 dark:text-red-400 mt-0.5">
                      {deliveryErrors.customerPhone}
                    </p>
                  )}
                </div>

                <div className="col-span-2 sm:col-span-6">
                  <label
                    htmlFor="delivery-customer-address"
                    className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>{t.deliveryAddress}</span>
                  </label>
                  <input
                    ref={addressInputRef}
                    id="delivery-customer-address"
                    type="text"
                    value={deliveryDetails.deliveryAddress}
                    onChange={(e) => {
                      setDeliveryDetails((prev) => ({ ...prev, deliveryAddress: e.target.value }));
                      if (deliveryErrors.deliveryAddress) {
                        setDeliveryErrors((prev) => ({ ...prev, deliveryAddress: undefined }));
                      }
                    }}
                    placeholder={t.deliveryAddressPlaceholder}
                    className={`w-full min-h-[42px] px-3 rounded-lg border bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 ${
                      deliveryErrors.deliveryAddress
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-slate-200 dark:border-slate-700 focus:border-blue-500'
                    }`}
                  />
                  {deliveryErrors.deliveryAddress && (
                    <p className="text-[11px] text-red-600 dark:text-red-400 mt-0.5">
                      {deliveryErrors.deliveryAddress}
                    </p>
                  )}
                </div>
              </div>

              {/* Saved customer quick-fill suggestions */}
              {matchedCustomers.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Saved:</span>
                  {matchedCustomers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setDeliveryDetails({
                          customerName: c.name,
                          customerPhone: c.phone,
                          deliveryAddress: c.address || '',
                        });
                        setDeliveryErrors({});
                      }}
                      className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {c.name} · {c.phone}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Search & Department Filters */}
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchMenu}
                aria-label={t.searchMenu}
                className="w-full min-h-[44px] ps-10 pe-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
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

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
              {MENU_DEPARTMENTS.map((dept) => {
                const active = department === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setDepartment(dept)}
                    className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {departmentLabels[dept]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Menu Items Grid */}
          {filteredItems.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No menu items match your search
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDepartment('all');
                }}
                className="mt-3 min-h-[38px] px-4 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
              >
                Reset filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredItems.map((item) => {
                const fallbackImg = getFallbackCategoryImage(item);
                const imgSrc = item.imageUrl || fallbackImg;
                const qty = cartQtyByItemId.get(item.id) || 0;
                const variantCount = item.variants?.length || 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMenuItemTap(item)}
                    className="group text-start flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <div className="relative aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <img
                        src={imgSrc}
                        alt={item.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const el = e.currentTarget;
                          if (!el.dataset.fallbackApplied) {
                            el.dataset.fallbackApplied = '1';
                            el.src = fallbackImg;
                          }
                        }}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                      {qty > 0 && (
                        <span className="absolute top-2 end-2 min-w-[24px] h-6 px-1.5 rounded-md bg-red-600 text-white text-xs font-mono tabular-nums font-bold flex items-center justify-center shadow-xs">
                          {qty}
                        </span>
                      )}
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2 w-full">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2">
                          {language === 'ur' && item.urduName ? item.urduName : item.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {item.categoryName || 'Menu'}
                          {variantCount > 1 ? ` · ${variantCount} ${t.options}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {formatPkr(item.pricePkr)}
                        </span>
                        <span className="w-8 h-8 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 group-hover:bg-red-600 group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                          <Plus className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Desktop Docked Cart Sidebar */}
        <aside className="hidden lg:block sticky top-[72px] h-[calc(100vh-88px)] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
          <CartPanel
            cart={cart}
            orderType={orderType}
            selectedTableLabel={selectedTableLabel}
            deliveryDetails={deliveryDetails}
            paymentMethod={paymentMethod}
            onChangePaymentMethod={setPaymentMethod}
            markPaidNow={markPaidNow}
            onChangeMarkPaidNow={setMarkPaidNow}
            transactionId={transactionId}
            onChangeTransactionId={setTransactionId}
            discountPkr={discountPkr}
            onChangeDiscountPkr={setDiscountPkr}
            deliveryFeePkr={deliveryFeePkr}
            onChangeDeliveryFeePkr={setDeliveryFeePkr}
            notes={notes}
            onChangeNotes={setNotes}
            onUpdateQty={onUpdateCartQty}
            onClearCart={onClearCart}
            onSubmitOrder={() => void handleSubmitOrder()}
            submitting={submitting}
            validationBanner={validationBanner}
          />
        </aside>
      </div>

      {/* Mobile / Tablet Floating Compact Cart Bar (only when cart has items) */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-[72px] md:bottom-4 inset-x-3 sm:inset-x-5 z-20 max-w-xl mx-auto no-print">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="w-full min-h-[52px] px-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white shadow-lg flex items-center justify-between gap-3 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-bold">
              <ShoppingBag className="w-4 h-4" />
              <span>
                {t.viewCart} ({totals.itemCount})
              </span>
            </span>
            <span className="text-sm font-mono tabular-nums font-bold">
              {formatPkr(totals.totalPkr)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile / Tablet Cart Bottom Sheet */}
      {mobileCartOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center no-print"
          role="dialog"
          aria-modal="true"
          aria-label={t.cart}
        >
          <div
            aria-hidden="true"
            onClick={() => setMobileCartOpen(false)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs cursor-pointer"
          />
          <div className="relative z-10 w-full max-w-xl max-h-[88vh] rounded-t-3xl overflow-hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
            <div className="flex items-center justify-center pt-2.5 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <CartPanel
                cart={cart}
                orderType={orderType}
                selectedTableLabel={selectedTableLabel}
                deliveryDetails={deliveryDetails}
                paymentMethod={paymentMethod}
                onChangePaymentMethod={setPaymentMethod}
                markPaidNow={markPaidNow}
                onChangeMarkPaidNow={setMarkPaidNow}
                transactionId={transactionId}
                onChangeTransactionId={setTransactionId}
                discountPkr={discountPkr}
                onChangeDiscountPkr={setDiscountPkr}
                deliveryFeePkr={deliveryFeePkr}
                onChangeDeliveryFeePkr={setDeliveryFeePkr}
                notes={notes}
                onChangeNotes={setNotes}
                onUpdateQty={onUpdateCartQty}
                onClearCart={onClearCart}
                onSubmitOrder={() => void handleSubmitOrder()}
                submitting={submitting}
                validationBanner={validationBanner}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
