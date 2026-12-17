import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderPayload,
  buildRawBtUri,
  calculateCartTotals,
  calculatePaymentSummary,
  classifyMenuDepartment,
  filterMenuItems,
  formatKitchenTicket,
  formatPkr,
  formatThermalReceipt,
  getNextOrderStatus,
  normalizeOrderBucket,
  normalizePakistanPhone,
  validateDeliveryDetails,
} from './posLogic.ts';
import type { CartItem, MenuItem, RestaurantSettings } from '../types/pos.ts';

const SAMPLE_SETTINGS: RestaurantSettings = {
  name: 'Dera Shanwari Restaurant',
  address: 'Main Bazaar Seeray',
  phone: '03430100786',
  receiptFooter: 'Thank you for visiting!',
  taxPercent: 0,
  defaultDeliveryFeePkr: 150,
};

const SAMPLE_CART: CartItem[] = [
  {
    key: 'beef_karahi::full',
    menuItemId: 'beef_karahi',
    name: 'Special Shanwari Beef Karahi',
    variantId: 'full',
    variantName: 'Full (1 Kg)',
    unitPricePkr: 2400,
    quantity: 1,
  },
  {
    key: 'roghni_naan',
    menuItemId: 'roghni_naan',
    name: 'Roghni Naan',
    unitPricePkr: 80,
    quantity: 4,
  },
];

test('formatPkr formats integer PKR amounts cleanly', () => {
  assert.equal(formatPkr(1250), 'Rs 1,250');
  assert.equal(formatPkr(0), 'Rs 0');
});

test('calculateCartTotals computes subtotal, discount, tax, and delivery fee', () => {
  const delivery = calculateCartTotals(SAMPLE_CART, 'delivery', 120, 150, 0);
  assert.equal(delivery.itemCount, 5);
  assert.equal(delivery.subtotalPkr, 2720);
  assert.equal(delivery.discountPkr, 120);
  assert.equal(delivery.deliveryFeePkr, 150);
  assert.equal(delivery.totalPkr, 2750);

  const dineIn = calculateCartTotals(SAMPLE_CART, 'dine_in', 0, 150, 5);
  assert.equal(dineIn.deliveryFeePkr, 0);
  assert.equal(dineIn.taxPkr, 136);
  assert.equal(dineIn.totalPkr, 2856);
});

test('validateDeliveryDetails enforces name, valid phone, and address', () => {
  const invalid = validateDeliveryDetails({
    customerName: 'A',
    customerPhone: '12345',
    deliveryAddress: 'No',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.customerName);
  assert.ok(invalid.errors.customerPhone);
  assert.ok(invalid.errors.deliveryAddress);

  const valid = validateDeliveryDetails({
    customerName: 'Asad Imtiaz',
    customerPhone: '0343-0100786',
    deliveryAddress: 'Dera Shanwari Restaurant Seeray',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
  assert.equal(normalizePakistanPhone('0343-0100786 '), '03430100786');
});

test('buildOrderPayload sets correct payment safety state for Cash, COD, and JazzCash', () => {
  const cashOrder = buildOrderPayload({
    cart: SAMPLE_CART,
    orderType: 'takeaway',
    paymentMethod: 'Cash',
    markPaidNow: true,
    discountPkr: 0,
    deliveryFeePkr: 150,
    taxPercent: 0,
    cashierName: 'Cashier 1',
  });
  assert.equal(cashOrder.paymentStatus, 'paid');
  assert.equal(cashOrder.paidPkr, 2720);
  assert.equal(cashOrder.remainingBalancePkr, 0);

  const codDelivery = buildOrderPayload({
    cart: SAMPLE_CART,
    orderType: 'delivery',
    paymentMethod: 'Cash on Delivery',
    markPaidNow: true,
    discountPkr: 0,
    deliveryFeePkr: 150,
    taxPercent: 0,
    deliveryDetails: {
      customerName: 'Asad Imtiaz',
      customerPhone: '03430100786',
      deliveryAddress: 'Main Bazaar Seeray',
    },
    cashierName: 'Cashier 1',
  });
  assert.equal(codDelivery.paymentStatus, 'unpaid');
  assert.equal(codDelivery.paymentState, 'COD_PENDING_COLLECTION');
  assert.equal(codDelivery.totalPkr, 2870);
  assert.equal(codDelivery.deliveryAddress, 'Main Bazaar Seeray');

  // JazzCash manual TRX ID must NEVER be auto-verified as fully paid
  const jazzCash = buildOrderPayload({
    cart: SAMPLE_CART,
    orderType: 'delivery',
    paymentMethod: 'JazzCash',
    markPaidNow: true,
    discountPkr: 0,
    deliveryFeePkr: 150,
    taxPercent: 0,
    deliveryDetails: {
      customerName: 'Bilal Khan',
      customerPhone: '03001234567',
      deliveryAddress: 'Street 4 Model Town',
    },
    transactionId: 'TID-998877',
    cashierName: 'Cashier 1',
  });
  assert.equal(jazzCash.paidPkr, 0);
  assert.equal(jazzCash.paymentVerificationStatus, 'pending_verification');
  assert.equal(jazzCash.paymentState, 'ONLINE_PAID_PENDING_VERIFY');
});

test('classifyMenuDepartment and filterMenuItems accurately group and search items', () => {
  const items: MenuItem[] = [
    { id: '1', categoryId: 'tandoor', categoryName: 'Tandoor', name: 'Garlic Naan', pricePkr: 100, available: true },
    { id: '2', categoryId: 'fast_food', categoryName: 'Burgers', name: 'Zinger Burger', pricePkr: 450, available: true },
    { id: '3', categoryId: 'bbq', categoryName: 'Bar B Q', name: 'Chicken Tikka', pricePkr: 420, available: true },
    { id: '4', categoryId: 'sweets', categoryName: 'Sweets', name: 'Kheer Special', pricePkr: 300, available: true },
    { id: '5', categoryId: 'karahi', categoryName: 'Beef Karahi', name: 'Unavailable Karahi', pricePkr: 1250, available: false },
  ];

  assert.equal(classifyMenuDepartment(items[0]), 'Tandoor');
  assert.equal(classifyMenuDepartment(items[1]), 'Fast Food');
  assert.equal(classifyMenuDepartment(items[2]), 'BBQ');
  assert.equal(classifyMenuDepartment(items[3]), 'Drinks & Sweets');

  assert.equal(filterMenuItems(items, 'all', '').length, 4);
  assert.equal(filterMenuItems(items, 'Fast Food', '').length, 1);
  assert.equal(filterMenuItems(items, 'all', 'kheer')[0]?.id, '4');
});

test('normalizeOrderBucket, getNextOrderStatus, and calculatePaymentSummary handle order lifecycle', () => {
  assert.equal(normalizeOrderBucket({ status: 'accepted' }), 'active');
  assert.equal(normalizeOrderBucket({ status: 'ready' }), 'ready');
  assert.equal(normalizeOrderBucket({ status: 'delivered', operationalState: 'DELIVERED_PENDING_HANDOVER' }), 'ready');
  assert.equal(normalizeOrderBucket({ status: 'completed' }), 'completed');

  assert.equal(getNextOrderStatus({ status: 'accepted', orderType: 'delivery' }), 'preparing');
  assert.equal(getNextOrderStatus({ status: 'ready', orderType: 'delivery' }), 'dispatched');
  assert.equal(getNextOrderStatus({ status: 'ready', orderType: 'takeaway' }), 'completed');

  const partial = calculatePaymentSummary({ totalPkr: 1000, paidPkr: 400, paymentStatus: 'partial' });
  assert.equal(partial.remainingPkr, 600);
  assert.equal(partial.status, 'partial');
});

test('formatKitchenTicket, formatThermalReceipt, and buildRawBtUri format cleanly for 58mm and 80mm', () => {
  const order = buildOrderPayload({
    cart: SAMPLE_CART,
    orderType: 'delivery',
    paymentMethod: 'Cash on Delivery',
    markPaidNow: false,
    discountPkr: 0,
    deliveryFeePkr: 150,
    taxPercent: 0,
    deliveryDetails: {
      customerName: 'Asad Imtiaz',
      customerPhone: '03430100786',
      deliveryAddress: 'Main Bazaar Seeray',
    },
    cashierName: 'Cashier 1',
  });

  const kot58 = formatKitchenTicket(order, '58mm', { isReprint: true });
  assert.match(kot58, /KITCHEN TICKET/);
  assert.match(kot58, /REPRINT/);
  assert.match(kot58, /Special Shanwari Beef Karahi/);

  const bill80 = formatThermalReceipt(order, SAMPLE_SETTINGS, '80mm');
  assert.match(bill80, /DERA SHANWARI RESTAURANT/);
  assert.match(bill80, /Asad Imtiaz/);
  assert.match(bill80, /Rs 2,870/);

  const uri = buildRawBtUri(kot58);
  assert.ok(uri.startsWith('rawbt:base64,'));
});
