export type OrderType = 'dine_in' | 'takeaway' | 'delivery';

export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'dispatched'
  | 'delivered'
  | 'completed'
  | 'cancelled';

export type OperationalState =
  | 'NEW'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'ASSIGNED_TO_RIDER'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED_PENDING_HANDOVER'
  | 'COMPLETED'
  | 'BUMPED_INCOMPLETE'
  | 'CANCELLED'
  | 'ABANDONED';

export type PaymentState =
  | 'UNPAID'
  | 'ONLINE_PAID_PENDING_VERIFY'
  | 'ONLINE_PAID_VERIFIED'
  | 'COD_PENDING_COLLECTION'
  | 'COD_COLLECTED_BY_RIDER'
  | 'COD_HANDED_TO_COUNTER'
  | 'PAID_COMPLETE'
  | 'PAYMENT_ISSUE'
  | 'REFUNDED';

export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded';

export type PaymentMethod = 'Cash' | 'EasyPaisa' | 'JazzCash' | 'Cash on Delivery' | 'Khata';

export type OrderChannel =
  | 'pos_walkin'
  | 'counter_app'
  | 'whatsapp'
  | 'customer_web'
  | 'phone_call'
  | 'waiter_app';

export type PaperWidth = '58mm' | '80mm';
export type PrinterConnectionMode = 'rawbt_usb' | 'bluetooth' | 'wifi_lan' | 'browser';
export type AppLanguage = 'en' | 'ur';
export type ThemeMode = 'light' | 'dark';
export type ActiveTab = 'new_order' | 'orders' | 'tables';
export type OrderFilterBucket = 'active' | 'ready' | 'completed';

export interface PrinterConfig {
  paperWidth: PaperWidth;
  connectionMode: PrinterConnectionMode;
  autoPrintKot: boolean;
  autoCut: boolean;
  wifiHost: string;
  wifiPort: number;
  wifiUseRawBt: boolean;
  bluetoothUseRawBt: boolean;
  bluetoothDeviceName?: string;
}

export interface MenuVariant {
  id: string;
  name: string;
  pricePkr: number;
  priceDeltaPkr?: number;
}

export interface MenuCategory {
  id: string;
  name: string;
  urduName?: string;
  sortOrder: number;
  active: boolean;
}

export interface MenuItem {
  id: string;
  slug?: string;
  categoryId: string;
  categoryName?: string;
  name: string;
  urduName?: string;
  description?: string;
  pricePkr: number;
  imageUrl?: string;
  available: boolean;
  department?: string;
  primaryCategory?: string;
  sortOrder?: number;
  variants?: MenuVariant[];
}

export interface CartItem {
  key: string;
  menuItemId: string;
  name: string;
  variantId?: string;
  variantName?: string;
  unitPricePkr: number;
  quantity: number;
  notes?: string;
  categoryName?: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  variantId?: string;
  variantName?: string;
  unitPricePkr: number;
  quantity: number;
  lineTotalPkr: number;
  notes?: string;
}

export interface PaymentLedgerEntry {
  id: string;
  method: PaymentMethod;
  amountPkr: number;
  transactionId?: string;
  note?: string;
  recordedBy: string;
  recordedAt: string;
}

export interface DeliveryDetails {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  idempotencyKey?: string;
  channel: OrderChannel;
  orderType: OrderType;
  status: OrderStatus;
  operationalState?: OperationalState;
  paymentState?: PaymentState;
  orderRevision?: number;
  tableId?: string;
  tableLabel?: string;
  guestCount?: number;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  deliveryInstructions?: string;
  riderId?: string;
  riderName?: string;
  riderPhone?: string;
  items: OrderItem[];
  subtotalPkr: number;
  discountPkr: number;
  taxPkr: number;
  deliveryFeePkr: number;
  extraChargesPkr: number;
  totalPkr: number;
  paidPkr: number;
  remainingBalancePkr?: number;
  paymentMethod: PaymentMethod | string;
  paymentStatus: PaymentStatus;
  paymentVerificationStatus?: 'not_required' | 'pending_verification' | 'verified' | 'rejected';
  codCollectionStatus?: string;
  codCollectedByRiderPkr?: number;
  transactionId?: string;
  paymentLedger?: PaymentLedgerEntry[];
  notes?: string;
  bumpedIncomplete?: boolean;
  bumpReason?: string;
  bumpNotes?: string;
  needsAdminReview?: boolean;
  kitchenPrintCount?: number;
  billPrintCount?: number;
  cashierName?: string;
  offlinePriceSnapshot?: boolean;
  pendingSync?: boolean;
  createdAt: string;
  updatedAt: string;
  readyAt?: string;
  completedAt?: string;
}

export interface FloorRecord {
  id: string;
  name: string;
  sortOrder: number;
  active: boolean;
}

export interface TableRecord {
  id: string;
  floorId: string;
  floorName?: string;
  number: string;
  seats: number;
  status: 'free' | 'occupied' | 'reserved';
  activeOrderId?: string;
  guestCount?: number;
  updatedAt?: string;
}

export interface CustomerRecord {
  id: string;
  phone: string;
  name: string;
  address?: string;
  totalOrders?: number;
  khataBalancePkr?: number;
  creditLimitPkr?: number;
  totalCreditGivenPkr?: number;
  totalRepaidPkr?: number;
  lastOrderAt?: string;
  updatedAt?: string;
}

export interface KhataTransaction {
  id: string;
  idempotencyKey: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  type: 'credit_charge' | 'repayment' | 'adjustment' | 'reversal';
  amountPkr: number;
  signedDeltaPkr: number;
  balanceBeforePkr: number;
  balanceAfterPkr: number;
  orderId?: string;
  orderNumber?: string;
  paymentMethod?: string;
  referenceNote?: string;
  createdBy: string;
  createdByRole: string;
  deviceId: string;
  dateKey: string;
  monthKey: string;
  createdAt: string;
}

export interface RiderRecord {
  id: string;
  name: string;
  phone?: string;
  status: 'pending' | 'approved' | 'suspended';
  isOnline: boolean;
  activeOrderId?: string;
}

export interface RiderAssignment {
  id: string;
  orderId: string;
  orderNumber?: string;
  riderId: string;
  riderName?: string;
  riderPhone?: string;
  status: string;
  collectedCashPkr?: number;
  cashHandoverStatus?: string;
  updatedAt?: string;
}

export interface PrintJobRecord {
  id: string;
  orderId: string;
  orderNumber?: string;
  jobType: 'customer_receipt' | 'kitchen_ticket' | 'kitchen_addon_ticket' | 'duplicate_receipt';
  paperWidth: PaperWidth;
  status: 'queued' | 'sent' | 'sent_to_rawbt' | 'printed' | 'failed';
  payloadText?: string;
  createdAt: string;
}

export interface RestaurantSettings {
  name: string;
  urduName?: string;
  phone?: string;
  address?: string;
  receiptFooter?: string;
  taxPercent: number;
  defaultDeliveryFeePkr: number;
  easypaisaNumber?: string;
  easypaisaTitle?: string;
  jazzcashNumber?: string;
  jazzcashTitle?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  text: string;
}
