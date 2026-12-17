import type { OrderRecord, PaperWidth, PrinterConfig, RestaurantSettings } from '../types/pos';
import { formatKitchenTicket, formatThermalReceipt } from './posLogic';

export const DEFAULT_PRINTER_CONFIG: PrinterConfig = {
  paperWidth: '80mm',
  connectionMode: 'rawbt_usb',
  autoPrintKot: true,
  autoCut: true,
  wifiHost: '192.168.1.100',
  wifiPort: 9100,
  wifiUseRawBt: false,
  bluetoothUseRawBt: true,
};

// Standard ESC/POS command bytes
const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

const CMD_INIT = [ESC, 0x40]; // ESC @ - Initialize printer
const CMD_ALIGN_LEFT = [ESC, 0x61, 0x00];
const CMD_ALIGN_CENTER = [ESC, 0x61, 0x01];
const CMD_BOLD_ON = [ESC, 0x45, 0x01];
const CMD_BOLD_OFF = [ESC, 0x45, 0x00];
const CMD_SIZE_NORMAL = [GS, 0x21, 0x00];
const CMD_SIZE_DOUBLE = [GS, 0x21, 0x11]; // Double width & height
const CMD_SIZE_DOUBLE_H = [GS, 0x21, 0x01]; // Double height
const CMD_FEED_4 = [ESC, 0x64, 0x04];
const CMD_PARTIAL_CUT = [GS, 0x56, 0x42, 0x00];

// Common BLE GATT UUIDs used by 58mm/80mm thermal printers (Xprinter, Sunmi, Rongta, Goojprt, Star, etc.)
const BLE_PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
];

const BLE_PRINTER_CHARACTERISTICS = [
  '00002af1-0000-1000-8000-00805f9b34fb',
  'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
  '49535343-8841-43f4-a8d4-ecbe34729bb3',
  '0000ff02-0000-1000-8000-00805f9b34fb',
];

function sanitizeAsciiLine(text: string): string {
  // Replace non-printable or tricky punctuation for universal ESC/POS compatibility
  return text.replace(/[^\x20-\x7E]/g, ' ');
}

function concatChunks(chunks: Array<number[] | Uint8Array>): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export function encodeBytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function buildEscPosFromText(
  plainText: string,
  options?: {
    title?: string;
    subtitle?: string;
    autoCut?: boolean;
    emphasizeHeader?: boolean;
  },
): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Array<number[] | Uint8Array> = [CMD_INIT];

  if (options?.title) {
    chunks.push(
      CMD_ALIGN_CENTER,
      CMD_BOLD_ON,
      options.emphasizeHeader ? CMD_SIZE_DOUBLE : CMD_SIZE_DOUBLE_H,
      encoder.encode(sanitizeAsciiLine(options.title)),
      [LF],
      CMD_SIZE_NORMAL,
      CMD_BOLD_OFF,
    );
    if (options.subtitle) {
      chunks.push(CMD_BOLD_ON, encoder.encode(sanitizeAsciiLine(options.subtitle)), [LF], CMD_BOLD_OFF);
    }
    chunks.push(CMD_ALIGN_LEFT);
  }

  const lines = plainText.split('\n');
  for (const rawLine of lines) {
    const line = sanitizeAsciiLine(rawLine);
    const isTotalOrOrderLine =
      line.startsWith('TOTAL') ||
      line.startsWith('Order:') ||
      line.startsWith('ORDER NOTE:') ||
      line.includes('*** REPRINT ***');

    if (isTotalOrOrderLine) {
      chunks.push(CMD_BOLD_ON, encoder.encode(line), [LF], CMD_BOLD_OFF);
    } else {
      chunks.push(encoder.encode(line), [LF]);
    }
  }

  chunks.push(CMD_FEED_4);
  if (options?.autoCut !== false) {
    chunks.push(CMD_PARTIAL_CUT);
  }

  return concatChunks(chunks);
}

export function buildEscPosTicket(
  order: OrderRecord,
  jobType: 'customer_receipt' | 'kitchen_ticket',
  settings: RestaurantSettings,
  config: Pick<PrinterConfig, 'paperWidth' | 'autoCut'>,
  isReprint = false,
): { plainText: string; escPosBytes: Uint8Array; base64: string } {
  const plainText =
    jobType === 'kitchen_ticket'
      ? formatKitchenTicket(order, config.paperWidth, { isReprint })
      : formatThermalReceipt(order, settings, config.paperWidth);

  const escPosBytes = buildEscPosFromText(plainText, {
    title: jobType === 'kitchen_ticket' ? `KOT #${order.orderNumber}` : settings.name || 'DERA SHANWARI',
    subtitle:
      jobType === 'kitchen_ticket'
        ? `${order.orderType.replace('_', ' ').toUpperCase()}${order.tableLabel ? ` - ${order.tableLabel}` : ''}`
        : `BILL #${order.orderNumber}`,
    autoCut: config.autoCut,
    emphasizeHeader: jobType === 'kitchen_ticket',
  });

  return {
    plainText,
    escPosBytes,
    base64: encodeBytesToBase64(escPosBytes),
  };
}

export function buildEscPosTestTicket(
  config: PrinterConfig,
  cashierName: string,
): { plainText: string; escPosBytes: Uint8Array; base64: string } {
  const cols = config.paperWidth === '58mm' ? 32 : 46;
  const divider = '-'.repeat(cols);
  const plainText = [
    divider,
    `Paper Width : ${config.paperWidth}`,
    `Mode        : ${config.connectionMode}`,
    ...(config.connectionMode === 'wifi_lan' ? [`Target IP   : ${config.wifiHost}:${config.wifiPort}`] : []),
    `Auto-Print  : ${config.autoPrintKot ? 'ON' : 'OFF'}`,
    `Auto-Cut    : ${config.autoCut ? 'ON' : 'OFF'}`,
    `Cashier     : ${cashierName}`,
    `Time        : ${new Date().toLocaleTimeString('en-PK')}`,
    divider,
    'Dera Shanwari Thermal Print OK',
  ].join('\n');

  const escPosBytes = buildEscPosFromText(plainText, {
    title: 'DERA SHANWARI',
    subtitle: `PRINTER TEST (${config.paperWidth})`,
    autoCut: config.autoCut,
    emphasizeHeader: false,
  });

  return { plainText, escPosBytes, base64: encodeBytesToBase64(escPosBytes) };
}

export function buildRawBtBase64Uri(base64EscPos: string): string {
  return `rawbt:base64,${base64EscPos}`;
}

export function isValidLanHost(host: string): boolean {
  const trimmed = host.trim();
  if (!trimmed) return false;
  if (trimmed === 'localhost' || trimmed === '127.0.0.1') return true;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(trimmed);
  if (!m) return false;
  const parts = m.slice(1).map(Number);
  if (parts.some((n) => n < 0 || n > 255)) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

export function validatePrinterPort(port: number): boolean {
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

export function isAndroidBrowser(): boolean {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
}

export function triggerRawBtIntent(base64EscPos: string): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const uri = buildRawBtBase64Uri(base64EscPos);
    const link = document.createElement('a');
    link.href = uri;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  } catch {
    return false;
  }
}

// Runtime Web Bluetooth session handle (not serializable to localStorage)
interface BlePrinterHandle {
  deviceName: string;
  characteristic: {
    writeValue: (data: BufferSource) => Promise<void>;
    writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
  };
  connected: () => boolean;
  disconnect: () => void;
}

let activeBlePrinter: BlePrinterHandle | null = null;

export function supportsWebBluetooth(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export function getConnectedBluetoothName(): string | null {
  if (activeBlePrinter && activeBlePrinter.connected()) {
    return activeBlePrinter.deviceName;
  }
  return null;
}

export function disconnectBluetoothPrinter(): void {
  if (activeBlePrinter) {
    try {
      activeBlePrinter.disconnect();
    } catch {
      // ignore disconnect errors
    }
    activeBlePrinter = null;
  }
}

export async function pairBluetoothPrinter(): Promise<{ ok: boolean; deviceName?: string; error?: string }> {
  if (!supportsWebBluetooth()) {
    return {
      ok: false,
      error: 'Web Bluetooth is not supported in this browser. Enable "Use RawBT for Classic Bluetooth" on Android.',
    };
  }

  try {
    const navBt = (navigator as unknown as {
      bluetooth: {
        requestDevice: (opts: unknown) => Promise<{
          name?: string;
          gatt?: {
            connected: boolean;
            connect: () => Promise<{
              getPrimaryService: (uuid: string) => Promise<{
                getCharacteristic: (uuid: string) => Promise<{
                  writeValue: (data: BufferSource) => Promise<void>;
                  writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
                }>;
                getCharacteristics: () => Promise<
                  Array<{
                    properties?: { write?: boolean; writeWithoutResponse?: boolean };
                    writeValue: (data: BufferSource) => Promise<void>;
                    writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
                  }>
                >;
              }>;
            }>;
            disconnect: () => void;
          };
        }>;
      };
    }).bluetooth;

    const device = await navBt.requestDevice({
      acceptAllDevices: true,
      optionalServices: BLE_PRINTER_SERVICES,
    });

    if (!device.gatt) {
      return { ok: false, error: 'Selected Bluetooth device does not expose GATT.' };
    }

    const server = await device.gatt.connect();
    let writableChar: BlePrinterHandle['characteristic'] | null = null;

    for (const serviceUuid of BLE_PRINTER_SERVICES) {
      try {
        const service = await server.getPrimaryService(serviceUuid);
        for (const charUuid of BLE_PRINTER_CHARACTERISTICS) {
          try {
            writableChar = await service.getCharacteristic(charUuid);
            if (writableChar) break;
          } catch {
            // try next characteristic
          }
        }
        if (!writableChar) {
          const allChars = await service.getCharacteristics();
          const candidate = allChars.find(
            (c) => c.properties?.write || c.properties?.writeWithoutResponse,
          );
          if (candidate) writableChar = candidate;
        }
        if (writableChar) break;
      } catch {
        // try next service UUID
      }
    }

    if (!writableChar) {
      device.gatt.disconnect();
      return {
        ok: false,
        error: 'Device connected, but no ESC/POS BLE write characteristic was found. Use RawBT for Classic Bluetooth printers.',
      };
    }

    const deviceName = device.name || 'Bluetooth Thermal Printer';
    activeBlePrinter = {
      deviceName,
      characteristic: writableChar,
      connected: () => Boolean(device.gatt?.connected),
      disconnect: () => device.gatt?.disconnect(),
    };

    return { ok: true, deviceName };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Bluetooth pairing cancelled';
    return { ok: false, error: msg };
  }
}

async function writeToBluetoothPrinter(bytes: Uint8Array): Promise<{ ok: boolean; error?: string }> {
  if (!activeBlePrinter || !activeBlePrinter.connected()) {
    return { ok: false, error: 'No BLE printer paired. Pair a BLE printer in settings or enable RawBT Bluetooth.' };
  }

  try {
    const chunkSize = 100;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      const slice = bytes.slice(offset, offset + chunkSize);
      if (activeBlePrinter.characteristic.writeValueWithoutResponse) {
        await activeBlePrinter.characteristic.writeValueWithoutResponse(slice);
      } else {
        await activeBlePrinter.characteristic.writeValue(slice);
      }
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Bluetooth write failed',
    };
  }
}

async function sendToWifiLanPrinter(
  host: string,
  port: number,
  base64EscPos: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isValidLanHost(host)) {
    return { ok: false, error: 'Enter a valid local Wi-Fi printer IP (e.g. 192.168.1.100).' };
  }
  if (!validatePrinterPort(port)) {
    return { ok: false, error: 'Enter a valid TCP port (default 9100).' };
  }

  try {
    const res = await fetch('/api/print/tcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host: host.trim(), port, payloadBase64: base64EscPos }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || `Wi-Fi printer unreachable (${host}:${port})`,
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Wi-Fi printer network error',
    };
  }
}

export interface PrintDispatchResult {
  ok: boolean;
  status: 'sent_to_rawbt' | 'printed' | 'failed';
  transportLabel: string;
  message: string;
  shouldTriggerBrowserPrint?: boolean;
}

export async function dispatchThermalPrint(
  escPosBytes: Uint8Array,
  base64EscPos: string,
  config: PrinterConfig,
  label: string,
): Promise<PrintDispatchResult> {
  // 1. Auto RawBT (USB OTG on Android mobile)
  if (config.connectionMode === 'rawbt_usb') {
    if (isAndroidBrowser()) {
      const launched = triggerRawBtIntent(base64EscPos);
      if (launched) {
        return {
          ok: true,
          status: 'sent_to_rawbt',
          transportLabel: 'RawBT USB OTG',
          message: `${label} sent to Auto RawBT USB OTG (${config.paperWidth})`,
        };
      }
      return {
        ok: false,
        status: 'failed',
        transportLabel: 'RawBT USB OTG',
        message: 'Could not launch RawBT app. Ensure RawBT is installed.',
      };
    }

    // On non-Android devices (desktop browser), launch browser thermal print cleanly if requested
    return {
      ok: true,
      status: 'sent_to_rawbt',
      transportLabel: 'RawBT USB OTG',
      message: `${label} ESC/POS ready for Android RawBT USB OTG (${config.paperWidth})`,
      shouldTriggerBrowserPrint: false,
    };
  }

  // 2. Bluetooth (Direct BLE or Classic Bluetooth via RawBT)
  if (config.connectionMode === 'bluetooth') {
    if (activeBlePrinter && activeBlePrinter.connected()) {
      const bleRes = await writeToBluetoothPrinter(escPosBytes);
      if (bleRes.ok) {
        return {
          ok: true,
          status: 'printed',
          transportLabel: `Bluetooth (${activeBlePrinter.deviceName})`,
          message: `${label} printed via Bluetooth (${activeBlePrinter.deviceName})`,
        };
      }
      if (!config.bluetoothUseRawBt) {
        return {
          ok: false,
          status: 'failed',
          transportLabel: 'Bluetooth',
          message: bleRes.error || 'Bluetooth print failed',
        };
      }
    }

    if (config.bluetoothUseRawBt) {
      if (isAndroidBrowser()) {
        triggerRawBtIntent(base64EscPos);
        return {
          ok: true,
          status: 'sent_to_rawbt',
          transportLabel: 'Bluetooth (RawBT)',
          message: `${label} sent to Bluetooth printer via RawBT (${config.paperWidth})`,
        };
      }
      return {
        ok: true,
        status: 'sent_to_rawbt',
        transportLabel: 'Bluetooth (RawBT)',
        message: `${label} queued for Bluetooth via RawBT (${config.paperWidth})`,
      };
    }

    return {
      ok: false,
      status: 'failed',
      transportLabel: 'Bluetooth',
      message: 'No Bluetooth printer paired. Pair a BLE printer or enable RawBT Bluetooth in settings.',
    };
  }

  // 3. Wi-Fi / LAN Thermal Printer (Direct TCP 9100 or RawBT Network on Android)
  if (config.connectionMode === 'wifi_lan') {
    if (config.wifiUseRawBt) {
      if (isAndroidBrowser()) {
        triggerRawBtIntent(base64EscPos);
        return {
          ok: true,
          status: 'sent_to_rawbt',
          transportLabel: `Wi-Fi via RawBT (${config.wifiHost})`,
          message: `${label} sent to Wi-Fi printer via RawBT (${config.paperWidth})`,
        };
      }
      return {
        ok: true,
        status: 'sent_to_rawbt',
        transportLabel: `Wi-Fi via RawBT (${config.wifiHost})`,
        message: `${label} ESC/POS ready for Android RawBT Wi-Fi (${config.wifiHost}:${config.wifiPort})`,
      };
    }

    const tcpRes = await sendToWifiLanPrinter(config.wifiHost, config.wifiPort, base64EscPos);
    if (tcpRes.ok) {
      return {
        ok: true,
        status: 'printed',
        transportLabel: `Wi-Fi LAN (${config.wifiHost}:${config.wifiPort})`,
        message: `${label} printed to Wi-Fi printer ${config.wifiHost}:${config.wifiPort}`,
      };
    }
    return {
      ok: false,
      status: 'failed',
      transportLabel: `Wi-Fi LAN (${config.wifiHost}:${config.wifiPort})`,
      message: tcpRes.error || `Wi-Fi printer unreachable at ${config.wifiHost}:${config.wifiPort}`,
    };
  }

  // 4. Browser Print
  return {
    ok: true,
    status: 'printed',
    transportLabel: 'Browser Print',
    message: `${label} sent to browser print (${config.paperWidth})`,
    shouldTriggerBrowserPrint: true,
  };
}
