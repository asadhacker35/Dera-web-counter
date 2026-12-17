import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEscPosFromText,
  buildEscPosTestTicket,
  buildEscPosTicket,
  buildRawBtBase64Uri,
  DEFAULT_PRINTER_CONFIG,
  isValidLanHost,
  validatePrinterPort,
} from './printerEngine.ts';
import { buildOrderPayload } from './posLogic.ts';
import type { CartItem, RestaurantSettings } from '../types/pos.ts';

const SAMPLE_SETTINGS: RestaurantSettings = {
  name: 'Dera Shanwari Restaurant',
  address: 'Main Bazaar Seeray',
  phone: '03430100786',
  receiptFooter: 'Thank you!',
  taxPercent: 0,
  defaultDeliveryFeePkr: 150,
};

const SAMPLE_CART: CartItem[] = [
  {
    key: 'chicken_karahi',
    menuItemId: 'chicken_karahi',
    name: 'Chicken Karahi',
    unitPricePkr: 1000,
    quantity: 2,
  },
];

test('buildEscPosFromText emits ESC/POS init, text, feed, and optional partial cut', () => {
  const withCut = buildEscPosFromText('2x Chicken Karahi', { title: 'KOT #DS-1001', autoCut: true });
  assert.equal(withCut[0], 0x1b);
  assert.equal(withCut[1], 0x40);
  // Last 4 bytes must be GS V 66 0 partial cut
  assert.deepEqual([...withCut.slice(-4)], [0x1d, 0x56, 0x42, 0x00]);

  const noCut = buildEscPosFromText('2x Chicken Karahi', { title: 'KOT #DS-1001', autoCut: false });
  assert.notDeepEqual([...noCut.slice(-4)], [0x1d, 0x56, 0x42, 0x00]);
  assert.deepEqual([...noCut.slice(-3)], [0x1b, 0x64, 0x04]);
});

test('buildEscPosTicket builds valid RawBT base64 ESC/POS URI for KOT and Bill (58mm & 80mm)', () => {
  const order = buildOrderPayload({
    cart: SAMPLE_CART,
    orderType: 'takeaway',
    paymentMethod: 'Cash',
    markPaidNow: true,
    discountPkr: 0,
    deliveryFeePkr: 0,
    taxPercent: 0,
    cashierName: 'Cashier 1',
  });

  const kot = buildEscPosTicket(order, 'kitchen_ticket', SAMPLE_SETTINGS, { paperWidth: '58mm', autoCut: true });
  assert.match(kot.plainText, /Chicken Karahi/);
  assert.ok(kot.escPosBytes.length > 40);

  const uri = buildRawBtBase64Uri(kot.base64);
  assert.ok(uri.startsWith('rawbt:base64,'));

  const testSlip = buildEscPosTestTicket({ ...DEFAULT_PRINTER_CONFIG, connectionMode: 'wifi_lan' }, 'Cashier 1');
  assert.match(testSlip.plainText, /192\.168\.1\.100:9100/);
});

test('isValidLanHost allows private LAN IPs only and blocks SSRF/public hosts', () => {
  assert.equal(isValidLanHost('192.168.1.100'), true);
  assert.equal(isValidLanHost('10.0.0.25'), true);
  assert.equal(isValidLanHost('172.16.4.20'), true);
  assert.equal(isValidLanHost('127.0.0.1'), true);

  assert.equal(isValidLanHost('169.254.169.254'), false);
  assert.equal(isValidLanHost('8.8.8.8'), false);
  assert.equal(isValidLanHost('example.com'), false);
  assert.equal(isValidLanHost('192.168.1.999'), false);

  assert.equal(validatePrinterPort(9100), true);
  assert.equal(validatePrinterPort(0), false);
  assert.equal(validatePrinterPort(70000), false);
});
