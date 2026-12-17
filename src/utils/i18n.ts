import type { AppLanguage } from '../types/pos';

export interface Dictionary {
  appName: string;
  newOrder: string;
  orders: string;
  tables: string;
  dineIn: string;
  takeaway: string;
  delivery: string;
  searchMenu: string;
  allMenu: string;
  selectTable: string;
  changeTable: string;
  tableNotSelected: string;
  deliveryDetailsTitle: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  customerNamePlaceholder: string;
  customerPhonePlaceholder: string;
  deliveryAddressPlaceholder: string;
  cart: string;
  emptyCart: string;
  emptyCartHint: string;
  subtotal: string;
  discount: string;
  deliveryFee: string;
  tax: string;
  total: string;
  paymentMethod: string;
  markPaidNow: string;
  trxIdPlaceholder: string;
  orderNotesPlaceholder: string;
  placeOrder: string;
  viewCart: string;
  itemsCount: string;
  active: string;
  ready: string;
  completed: string;
  searchOrders: string;
  noOrdersTitle: string;
  noOrdersHint: string;
  startPreparing: string;
  markReady: string;
  dispatchOrder: string;
  markDelivered: string;
  completeOrder: string;
  collectPayment: string;
  confirmCodHandover: string;
  printBill: string;
  printKot: string;
  moreActions: string;
  previewPrint: string;
  assignRider: string;
  flagIssue: string;
  freeTable: string;
  startDineIn: string;
  occupied: string;
  free: string;
  reserved: string;
  guests: string;
  menuDrawerTitle: string;
  cashierProfile: string;
  signInGoogle: string;
  signOut: string;
  printerSettings: string;
  printerConnection: string;
  paperSize: string;
  connRawBtUsb: string;
  connBluetooth: string;
  connWifi: string;
  connBrowser: string;
  autoPrintKot: string;
  autoCutPaper: string;
  wifiIpLabel: string;
  wifiPortLabel: string;
  wifiUseRawBtLabel: string;
  bluetoothPairBtn: string;
  bluetoothUseRawBtLabel: string;
  retryPrint: string;
  printQueue: string;
  testPrint: string;
  khataLedger: string;
  appearance: string;
  lightMode: string;
  darkMode: string;
  language: string;
  syncStatus: string;
  syncNow: string;
  online: string;
  offline: string;
  options: string;
  add: string;
  cancel: string;
  save: string;
  close: string;
  paid: string;
  unpaid: string;
  partial: string;
  pendingVerify: string;
}

export const TRANSLATIONS: Record<AppLanguage, Dictionary> = {
  en: {
    appName: 'Dera Counter',
    newOrder: 'New Order',
    orders: 'Orders',
    tables: 'Tables',
    dineIn: 'Dine-In',
    takeaway: 'Takeaway',
    delivery: 'Delivery',
    searchMenu: 'Search menu items...',
    allMenu: 'All Menu',
    selectTable: 'Select Table',
    changeTable: 'Change',
    tableNotSelected: 'No table selected',
    deliveryDetailsTitle: 'Delivery Customer Details',
    customerName: 'Customer Name',
    customerPhone: 'Phone Number',
    deliveryAddress: 'Delivery Address',
    customerNamePlaceholder: 'e.g. Asad Imtiaz',
    customerPhonePlaceholder: '03XX-XXXXXXX',
    deliveryAddressPlaceholder: 'House, street, sector or landmark',
    cart: 'Current Order',
    emptyCart: 'No items added yet',
    emptyCartHint: 'Tap menu items to start an order.',
    subtotal: 'Subtotal',
    discount: 'Discount',
    deliveryFee: 'Delivery Fee',
    tax: 'Tax',
    total: 'Total',
    paymentMethod: 'Payment',
    markPaidNow: 'Paid at counter',
    trxIdPlaceholder: 'TRX ID (requires admin approval)',
    orderNotesPlaceholder: 'Kitchen note (optional)',
    placeOrder: 'Place Order & Print KOT',
    viewCart: 'View Order',
    itemsCount: 'items',
    active: 'Active',
    ready: 'Ready',
    completed: 'Completed',
    searchOrders: 'Search by order #, customer, phone...',
    noOrdersTitle: 'No orders here',
    noOrdersHint: 'New counter, waiter, and web orders appear automatically.',
    startPreparing: 'Start Preparing',
    markReady: 'Mark Ready',
    dispatchOrder: 'Dispatch Delivery',
    markDelivered: 'Mark Delivered',
    completeOrder: 'Complete Order',
    collectPayment: 'Collect Payment',
    confirmCodHandover: 'Confirm COD & Complete',
    printBill: 'Bill',
    printKot: 'KOT',
    moreActions: 'More',
    previewPrint: 'Preview Bill / KOT',
    assignRider: 'Assign Rider',
    flagIssue: 'Flag Incomplete',
    freeTable: 'Free Table',
    startDineIn: 'Start Order',
    occupied: 'Occupied',
    free: 'Free',
    reserved: 'Reserved',
    guests: 'Guests',
    menuDrawerTitle: 'Counter Settings',
    cashierProfile: 'Cashier',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    printerSettings: 'Thermal Printer',
    printerConnection: 'Printer Connection',
    paperSize: 'Paper Width',
    connRawBtUsb: 'RawBT (USB OTG)',
    connBluetooth: 'Bluetooth',
    connWifi: 'Wi-Fi / LAN',
    connBrowser: 'Browser',
    autoPrintKot: 'Auto-Print KOT via RawBT',
    autoCutPaper: 'Auto-Cut Paper (ESC/POS)',
    wifiIpLabel: 'Printer IP Address',
    wifiPortLabel: 'Port',
    wifiUseRawBtLabel: 'Send Wi-Fi print via RawBT app (for Android)',
    bluetoothPairBtn: 'Pair BLE Printer',
    bluetoothUseRawBtLabel: 'Use RawBT for Classic Bluetooth',
    retryPrint: 'Retry',
    printQueue: 'Recent Print Jobs',
    testPrint: 'Test Print',
    khataLedger: 'Udhaar / Khata',
    appearance: 'Theme',
    lightMode: 'Light',
    darkMode: 'Dark',
    language: 'Language',
    syncStatus: 'Sync',
    syncNow: 'Sync Now',
    online: 'Online',
    offline: 'Offline',
    options: 'options',
    add: 'Add',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
    paid: 'Paid',
    unpaid: 'Unpaid',
    partial: 'Partial',
    pendingVerify: 'Pending Verification',
  },
  ur: {
    appName: 'ڈیرہ کاؤنٹر',
    newOrder: 'نیا آرڈر',
    orders: 'آرڈرز',
    tables: 'ٹیبلز',
    dineIn: 'ڈائن ان',
    takeaway: 'ٹیک اوے',
    delivery: 'ڈلیوری',
    searchMenu: 'مینو تلاش کریں...',
    allMenu: 'مکمل مینو',
    selectTable: 'ٹیبل منتخب کریں',
    changeTable: 'تبدیل کریں',
    tableNotSelected: 'ٹیبل منتخب نہیں',
    deliveryDetailsTitle: 'ڈلیوری کسٹمر کی تفصیلات',
    customerName: 'کسٹمر کا نام',
    customerPhone: 'فون نمبر',
    deliveryAddress: 'ڈلیوری ایڈریس',
    customerNamePlaceholder: 'مثلاً اسد امتیاز',
    customerPhonePlaceholder: '03XX-XXXXXXX',
    deliveryAddressPlaceholder: 'مکان، گلی، محلہ یا قریبی نشانی',
    cart: 'موجودہ آرڈر',
    emptyCart: 'ابھی کوئی آئٹم شامل نہیں',
    emptyCartHint: 'آرڈر شروع کرنے کے لیے مینو سے آئٹمز منتخب کریں۔',
    subtotal: 'ذیلی کل',
    discount: 'رعایت',
    deliveryFee: 'ڈلیوری فیس',
    tax: 'ٹیکس',
    total: 'کل رقم',
    paymentMethod: 'ادائیگی',
    markPaidNow: 'کاؤنٹر پر ادائیگی ہو گئی',
    trxIdPlaceholder: 'TRX آئی ڈی (ایڈمن تصدیق ضروری)',
    orderNotesPlaceholder: 'کچن نوٹ (اختیاری)',
    placeOrder: 'آرڈر محفوظ کریں اور KOT پرنٹ',
    viewCart: 'آرڈر دیکھیں',
    itemsCount: 'آئٹمز',
    active: 'جاری',
    ready: 'تیار',
    completed: 'مکمل',
    searchOrders: 'آرڈر نمبر، نام یا فون سے تلاش کریں...',
    noOrdersTitle: 'یہاں کوئی آرڈر نہیں',
    noOrdersHint: 'نئے کاؤنٹر، ویٹر اور ویب آرڈرز خودکار یہاں آئیں گے۔',
    startPreparing: 'تیاری شروع کریں',
    markReady: 'تیار نشان زد کریں',
    dispatchOrder: 'ڈلیوری روانہ کریں',
    markDelivered: 'ڈلیور ہو گیا',
    completeOrder: 'آرڈر مکمل کریں',
    collectPayment: 'ادائیگی وصول کریں',
    confirmCodHandover: 'COD وصول کر کے مکمل کریں',
    printBill: 'بل',
    printKot: 'KOT',
    moreActions: 'مزید',
    previewPrint: 'بل / KOT پری ویو',
    assignRider: 'رائیڈر تفویض کریں',
    flagIssue: 'نامکمل / ایڈمن فلیگ',
    freeTable: 'ٹیبل خالی کریں',
    startDineIn: 'آرڈر شروع کریں',
    occupied: 'مصروف',
    free: 'خالی',
    reserved: 'ریزرو',
    guests: 'مہمان',
    menuDrawerTitle: 'کاؤنٹر سیٹنگز',
    cashierProfile: 'کیشیئر',
    signInGoogle: 'گوگل سے سائن ان کریں',
    signOut: 'سائن آؤٹ',
    printerSettings: 'تھرمل پرنٹر',
    printerConnection: 'پرنٹر کنکشن منتخب کریں',
    paperSize: 'پیپر سائز',
    connRawBtUsb: 'را بی ٹی (USB OTG)',
    connBluetooth: 'بلوٹوتھ',
    connWifi: 'وائی فائی / LAN',
    connBrowser: 'براؤزر',
    autoPrintKot: 'KOT آٹو پرنٹ (RawBT)',
    autoCutPaper: 'آٹو پیپر کٹ (ESC/POS)',
    wifiIpLabel: 'پرنٹر آئی پی ایڈریس',
    wifiPortLabel: 'پورٹ',
    wifiUseRawBtLabel: 'اینڈرائیڈ پر RawBT کے ذریعے وائی فائی پرنٹ',
    bluetoothPairBtn: 'بلوٹوتھ پرنٹر کنیکٹ کریں',
    bluetoothUseRawBtLabel: 'کلاسک بلوٹوتھ کے لیے RawBT استعمال کریں',
    retryPrint: 'دوبارہ کوشش',
    printQueue: 'حالیہ پرنٹ جابز',
    testPrint: 'ٹیسٹ پرنٹ',
    khataLedger: 'ادھار / کھاتہ',
    appearance: 'تھیم',
    lightMode: 'لائٹ',
    darkMode: 'ڈارک',
    language: 'زبان',
    syncStatus: 'سنک',
    syncNow: 'ابھی سنک کریں',
    online: 'آن لائن',
    offline: 'آف لائن',
    options: 'آپشنز',
    add: 'شامل کریں',
    cancel: 'منسوخ',
    save: 'محفوظ کریں',
    close: 'بند کریں',
    paid: 'ادا شدہ',
    unpaid: 'باقی',
    partial: 'جزوی',
    pendingVerify: 'تصدیق زیر التوا',
  },
};
