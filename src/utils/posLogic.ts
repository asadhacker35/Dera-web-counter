import type {
  CartItem,
  DeliveryDetails,
  MenuItem,
  OrderFilterBucket,
  OrderItem,
  OrderRecord,
  OrderStatus,
  OrderType,
  PaperWidth,
  PaymentMethod,
  PaymentStatus,
  RestaurantSettings,
} from '../types/pos';

export type MenuDepartmentFilter =
  | 'all'
  | 'Fast Food'
  | 'Pakistani Food'
  | 'BBQ'
  | 'Tandoor'
  | 'Drinks & Sweets';

export const MENU_DEPARTMENTS: MenuDepartmentFilter[] = [
  'all',
  'Fast Food',
  'Pakistani Food',
  'BBQ',
  'Tandoor',
  'Drinks & Sweets',
];

export function formatPkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs ${safe.toLocaleString('en-PK')}`;
}

export function classifyMenuDepartment(item: Pick<MenuItem, 'categoryId' | 'categoryName' | 'department' | 'primaryCategory' | 'name'>): Exclude<MenuDepartmentFilter, 'all'> {
  const cat = `${item.categoryId || ''} ${item.categoryName || ''} ${item.department || ''} ${item.primaryCategory || ''}`.toLowerCase();
  const name = (item.name || '').toLowerCase();

  if (
    cat.includes('tandoor') ||
    cat.includes('naan') ||
    cat.includes('roti') ||
    name.includes('naan') ||
    name.includes('roti')
  ) {
    return 'Tandoor';
  }
  if (cat.includes('bar b q') || cat.includes('bbq') || cat.includes('tikka') || cat.includes('kabab')) {
    return 'BBQ';
  }
  if (
    cat.includes('fast') ||
    cat.includes('pizza') ||
    cat.includes('burger') ||
    cat.includes('shawarma') ||
    cat.includes('roll') ||
    cat.includes('wings') ||
    cat.includes('fries') ||
    cat.includes('pasta') ||
    cat.includes('deal')
  ) {
    return 'Fast Food';
  }
  if (
    cat.includes('drink') ||
    cat.includes('chai') ||
    cat.includes('sweet') ||
    cat.includes('bar food') ||
    cat.includes('halwa') ||
    cat.includes('kheer')
  ) {
    return 'Drinks & Sweets';
  }
  return 'Pakistani Food';
}

export function getFallbackCategoryImage(item: Pick<MenuItem, 'categoryId' | 'categoryName' | 'name'>): string {
  const dept = classifyMenuDepartment(item);
  const text = `${item.categoryName || ''} ${item.name || ''}`.toLowerCase();
  if (text.includes('rice') || text.includes('biryani') || text.includes('pulao')) {
    return './images/rice_pulao.jpg';
  }
  switch (dept) {
    case 'Fast Food':
      return './images/fast_food.jpg';
    case 'BBQ':
      return './images/bbq_grill.jpg';
    case 'Tandoor':
      return './images/tandoor_roti.jpg';
    case 'Drinks & Sweets':
      return './images/chai_sweets.jpg';
    default:
      return './images/karahi_handi.jpg';
  }
}

export function filterMenuItems(
  items: MenuItem[],
  department: MenuDepartmentFilter,
  searchQuery: string,
): MenuItem[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (item.available === false) return false;
    if (department !== 'all' && classifyMenuDepartment(item) !== department) {
      return false;
    }
    if (!q) return true;
    const haystack = `${item.name} ${item.urduName || ''} ${item.categoryName || ''} ${item.description || ''}`.toLowerCase();
    return haystack.includes(q);
  });
}

export interface CartTotals {
  itemCount: number;
  subtotalPkr: number;
  discountPkr: number;
  taxPkr: number;
  deliveryFeePkr: number;
  totalPkr: number;
}

export function calculateCartTotals(
  items: CartItem[],
  orderType: OrderType,
  discountPkr: number,
  deliveryFeePkr: number,
  taxPercent: number,
): CartTotals {
  const itemCount = items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);
  const subtotalPkr = items.reduce(
    (sum, item) => sum + Math.max(0, item.unitPricePkr) * Math.max(0, item.quantity),
    0,
  );
  const safeDiscount = Math.min(subtotalPkr, Math.max(0, Math.round(discountPkr || 0)));
  const taxable = Math.max(0, subtotalPkr - safeDiscount);
  const taxPkr = taxPercent > 0 ? Math.round((taxable * taxPercent) / 100) : 0;
  const appliedDelivery = orderType === 'delivery' && itemCount > 0 ? Math.max(0, Math.round(deliveryFeePkr || 0)) : 0;
  const totalPkr = Math.max(0, taxable + taxPkr + appliedDelivery);

  return {
    itemCount,
    subtotalPkr,
    discountPkr: safeDiscount,
    taxPkr,
    deliveryFeePkr: appliedDelivery,
    totalPkr,
  };
}

export interface DeliveryValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof DeliveryDetails, string>>;
}

export function normalizePakistanPhone(raw: string): string {
  return raw.replace(/[^\d+]/g, '').trim();
}

export function validateDeliveryDetails(details: DeliveryDetails): DeliveryValidationResult {
  const errors: Partial<Record<keyof DeliveryDetails, string>> = {};
  const name = details.customerName.trim();
  const phone = normalizePakistanPhone(details.customerPhone);
  const address = details.deliveryAddress.trim();

  if (name.length < 2) {
    errors.customerName = 'Customer name is required';
  }
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    errors.customerPhone = 'Valid phone number is required';
  }
  if (address.length < 4) {
    errors.deliveryAddress = 'Delivery address is required';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateOrderId(prefix = 'ord'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function buildOrderNumber(now = new Date()): string {
  const tail = String(now.getTime()).slice(-4);
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `DS-${tail}-${rand}`;
}

export interface BuildOrderInput {
  cart: CartItem[];
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  markPaidNow: boolean;
  discountPkr: number;
  deliveryFeePkr: number;
  taxPercent: number;
  tableId?: string;
  tableLabel?: string;
  guestCount?: number;
  deliveryDetails?: DeliveryDetails;
  takeawayCustomerName?: string;
  takeawayCustomerPhone?: string;
  transactionId?: string;
  notes?: string;
  cashierName: string;
  isOffline?: boolean;
  now?: Date;
}

export function buildOrderPayload(input: BuildOrderInput): OrderRecord {
  const now = input.now ?? new Date();
  const iso = now.toISOString();
  const id = generateOrderId('ord');
  const orderNumber = buildOrderNumber(now);
  const totals = calculateCartTotals(
    input.cart,
    input.orderType,
    input.discountPkr,
    input.deliveryFeePkr,
    input.taxPercent,
  );

  const items: OrderItem[] = input.cart.map((item) => ({
    menuItemId: item.menuItemId,
    name: item.name,
    ...(item.variantId ? { variantId: item.variantId } : {}),
    ...(item.variantName ? { variantName: item.variantName } : {}),
    unitPricePkr: item.unitPricePkr,
    quantity: item.quantity,
    lineTotalPkr: item.unitPricePkr * item.quantity,
    ...(item.notes?.trim() ? { notes: item.notes.trim() } : {}),
  }));

  const isDigital = input.paymentMethod === 'EasyPaisa' || input.paymentMethod === 'JazzCash';
  const isCod = input.paymentMethod === 'Cash on Delivery';

  // Per payment safety rule: JazzCash / EasyPaisa manual TRX ID requires Admin/Manager verification
  const paidPkr = !isDigital && !isCod && input.markPaidNow ? totals.totalPkr : 0;
  const remainingBalancePkr = Math.max(0, totals.totalPkr - paidPkr);

  let paymentStatus: PaymentStatus = 'unpaid';
  let paymentVerificationStatus: OrderRecord['paymentVerificationStatus'] = 'not_required';
  let paymentState: OrderRecord['paymentState'] = 'UNPAID';

  if (paidPkr >= totals.totalPkr && totals.totalPkr > 0) {
    paymentStatus = 'paid';
    paymentState = 'PAID_COMPLETE';
  } else if (isDigital && input.transactionId?.trim()) {
    paymentStatus = 'partial';
    paymentVerificationStatus = 'pending_verification';
    paymentState = 'ONLINE_PAID_PENDING_VERIFY';
  } else if (isCod) {
    paymentStatus = 'unpaid';
    paymentState = 'COD_PENDING_COLLECTION';
  }

  const customerName =
    input.orderType === 'delivery'
      ? input.deliveryDetails?.customerName.trim() || ''
      : input.takeawayCustomerName?.trim() || (input.orderType === 'dine_in' ? input.tableLabel || 'Dine-In Guest' : 'Walk-in');

  const customerPhone =
    input.orderType === 'delivery'
      ? normalizePakistanPhone(input.deliveryDetails?.customerPhone || '')
      : normalizePakistanPhone(input.takeawayCustomerPhone || '');

  const deliveryAddress =
    input.orderType === 'delivery' ? input.deliveryDetails?.deliveryAddress.trim() || '' : undefined;

  return {
    id,
    orderNumber,
    idempotencyKey: `idem_${id}`,
    channel: 'counter_app',
    orderType: input.orderType,
    status: 'accepted',
    operationalState: 'CONFIRMED',
    paymentState,
    orderRevision: 1,
    ...(input.orderType === 'dine_in' && input.tableId ? { tableId: input.tableId } : {}),
    ...(input.orderType === 'dine_in' && input.tableLabel ? { tableLabel: input.tableLabel } : {}),
    ...(input.orderType === 'dine_in' && input.guestCount ? { guestCount: input.guestCount } : {}),
    ...(customerName ? { customerName } : {}),
    ...(customerPhone ? { customerPhone } : {}),
    ...(deliveryAddress ? { deliveryAddress } : {}),
    items,
    subtotalPkr: totals.subtotalPkr,
    discountPkr: totals.discountPkr,
    taxPkr: totals.taxPkr,
    deliveryFeePkr: totals.deliveryFeePkr,
    extraChargesPkr: 0,
    totalPkr: totals.totalPkr,
    paidPkr,
    remainingBalancePkr,
    paymentMethod: input.paymentMethod,
    paymentStatus,
    paymentVerificationStatus,
    codCollectionStatus: isCod ? 'pending' : 'not_applicable',
    ...(input.transactionId?.trim() ? { transactionId: input.transactionId.trim() } : {}),
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
    paymentLedger:
      paidPkr > 0
        ? [
            {
              id: generateOrderId('pay'),
              method: input.paymentMethod,
              amountPkr: paidPkr,
              recordedBy: input.cashierName,
              recordedAt: iso,
            },
          ]
        : [],
    cashierName: input.cashierName,
    kitchenPrintCount: 0,
    billPrintCount: 0,
    offlinePriceSnapshot: Boolean(input.isOffline),
    pendingSync: Boolean(input.isOffline),
    createdAt: iso,
    updatedAt: iso,
  };
}

export function normalizeOrderBucket(order: Pick<OrderRecord, 'status' | 'operationalState'>): OrderFilterBucket {
  if (order.status === 'completed' || order.status === 'cancelled' || order.operationalState === 'COMPLETED' || order.operationalState === 'CANCELLED') {
    return 'completed';
  }
  if (
    order.status === 'ready' ||
    order.status === 'dispatched' ||
    order.status === 'delivered' ||
    order.operationalState === 'READY' ||
    order.operationalState === 'DELIVERED_PENDING_HANDOVER'
  ) {
    return 'ready';
  }
  return 'active';
}

export function getNextOrderStatus(order: Pick<OrderRecord, 'status' | 'orderType'>): OrderStatus | null {
  switch (order.status) {
    case 'pending':
      return 'preparing';
    case 'accepted':
      return 'preparing';
    case 'preparing':
      return 'ready';
    case 'ready':
      return order.orderType === 'delivery' ? 'dispatched' : 'completed';
    case 'dispatched':
      return 'delivered';
    case 'delivered':
      return 'completed';
    default:
      return null;
  }
}

export function calculatePaymentSummary(order: Pick<OrderRecord, 'totalPkr' | 'paidPkr' | 'paymentStatus'>): {
  paidPkr: number;
  remainingPkr: number;
  status: PaymentStatus;
} {
  const total = Math.max(0, order.totalPkr || 0);
  const paid = Math.max(0, order.paidPkr || 0);
  const remaining = Math.max(0, total - paid);

  if (order.paymentStatus === 'refunded') {
    return { paidPkr: paid, remainingPkr: 0, status: 'refunded' };
  }
  if (remaining === 0 && total > 0) {
    return { paidPkr: paid, remainingPkr: 0, status: 'paid' };
  }
  if (paid > 0) {
    return { paidPkr: paid, remainingPkr: remaining, status: 'partial' };
  }
  return { paidPkr: 0, remainingPkr: remaining, status: 'unpaid' };
}

function centerLine(text: string, width: number): string {
  const clean = text.slice(0, width);
  const pad = Math.max(0, Math.floor((width - clean.length) / 2));
  return ' '.repeat(pad) + clean;
}

function twoColLine(left: string, right: string, width: number): string {
  const maxLeft = Math.max(4, width - right.length - 1);
  const clippedLeft = left.slice(0, maxLeft);
  const gap = Math.max(1, width - clippedLeft.length - right.length);
  return clippedLeft + ' '.repeat(gap) + right;
}

export function formatKitchenTicket(
  order: OrderRecord,
  width: PaperWidth = '80mm',
  options?: { isReprint?: boolean },
): string {
  const cols = width === '58mm' ? 32 : 46;
  const divider = '-'.repeat(cols);
  const lines: string[] = [
    centerLine('DERA SHANWARI', cols),
    centerLine('KITCHEN TICKET (KOT)', cols),
  ];

  if (options?.isReprint) {
    lines.push(centerLine('*** REPRINT ***', cols));
  }
  lines.push(divider);
  lines.push(`Order:  #${order.orderNumber}`);
  lines.push(`Type:   ${order.orderType.replace('_', ' ').toUpperCase()}`);
  if (order.tableLabel) lines.push(`Table:  ${order.tableLabel}`);
  if (order.customerName) lines.push(`Guest:  ${order.customerName}`);
  if (order.orderType === 'delivery' && order.deliveryAddress) {
    lines.push(`Addr:   ${order.deliveryAddress.slice(0, cols - 8)}`);
  }
  lines.push(`Time:   ${new Date(order.createdAt).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}`);
  lines.push(divider);

  for (const item of order.items) {
    const label = item.variantName ? `${item.name} (${item.variantName})` : item.name;
    lines.push(`${item.quantity}x ${label}`);
    if (item.notes) {
      lines.push(`   Note: ${item.notes}`);
    }
  }

  if (order.notes) {
    lines.push(divider);
    lines.push(`ORDER NOTE: ${order.notes}`);
  }
  lines.push(divider);
  return lines.join('\n');
}

export function formatThermalReceipt(
  order: OrderRecord,
  settings: RestaurantSettings,
  width: PaperWidth = '80mm',
): string {
  const cols = width === '58mm' ? 32 : 46;
  const divider = '-'.repeat(cols);
  const lines: string[] = [
    centerLine((settings.name || 'DERA SHANWARI').toUpperCase(), cols),
  ];
  if (settings.address) lines.push(centerLine(settings.address, cols));
  if (settings.phone) lines.push(centerLine(`Tel: ${settings.phone}`, cols));
  lines.push(divider);
  lines.push(twoColLine(`Bill #${order.orderNumber}`, order.orderType.replace('_', ' ').toUpperCase(), cols));
  lines.push(
    twoColLine(
      new Date(order.createdAt).toLocaleDateString('en-PK'),
      new Date(order.createdAt).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' }),
      cols,
    ),
  );
  if (order.tableLabel) lines.push(`Table: ${order.tableLabel}`);
  if (order.customerName) lines.push(`Customer: ${order.customerName}`);
  if (order.customerPhone) lines.push(`Phone: ${order.customerPhone}`);
  if (order.deliveryAddress) lines.push(`Address: ${order.deliveryAddress}`);
  lines.push(divider);

  for (const item of order.items) {
    const label = `${item.quantity}x ${item.name}${item.variantName ? ` (${item.variantName})` : ''}`;
    lines.push(twoColLine(label, `Rs ${item.lineTotalPkr}`, cols));
  }

  lines.push(divider);
  lines.push(twoColLine('Subtotal', formatPkr(order.subtotalPkr), cols));
  if (order.discountPkr > 0) {
    lines.push(twoColLine('Discount', `- ${formatPkr(order.discountPkr)}`, cols));
  }
  if (order.taxPkr > 0) {
    lines.push(twoColLine('Tax', formatPkr(order.taxPkr), cols));
  }
  if (order.deliveryFeePkr > 0) {
    lines.push(twoColLine('Delivery Fee', formatPkr(order.deliveryFeePkr), cols));
  }
  lines.push(divider);
  lines.push(twoColLine('TOTAL', formatPkr(order.totalPkr), cols));
  const paySummary = calculatePaymentSummary(order);
  lines.push(twoColLine(`Paid (${order.paymentMethod})`, formatPkr(paySummary.paidPkr), cols));
  if (paySummary.remainingPkr > 0) {
    lines.push(twoColLine('Balance Due', formatPkr(paySummary.remainingPkr), cols));
  }
  lines.push(divider);
  lines.push(centerLine(settings.receiptFooter || 'Thank you for dining at Dera Shanwari!', cols));
  return lines.join('\n');
}

export function buildRawBtUri(payloadText: string): string {
  const bytes = new TextEncoder().encode(payloadText + '\n\n\n');
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `rawbt:base64,${btoa(binary)}`;
}
