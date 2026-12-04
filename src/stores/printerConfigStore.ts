import { create } from 'zustand';
import { apiClient } from '../services/apiClient';

// ═══════════════════════════════════════════════════════════════════════
// PRINTER TYPES (Like Sultana's printer roles)
// ═══════════════════════════════════════════════════════════════════════

export type PrinterType =
  | 'receipt'    // Sales receipts (main POS receipts)
  | 'purchase'   // Purchase receipts (supplier invoices)
  | 'barcode'    // Barcode labels (product labels)
  | 'quote'      // Quote/estimate receipts
  | 'payment';   // Payment receipts (customer payments)

// ═══════════════════════════════════════════════════════════════════════
// PRINTER ASSIGNMENTS (Multi-printer support)
// ═══════════════════════════════════════════════════════════════════════

export type PrinterAssignments = Record<PrinterType, string>;

interface PrinterConfig {
  // ── NEW: Multi-printer assignments (like Sultana) ──
  printerAssignments: PrinterAssignments;

  // ── DEPRECATED: Single printer (kept for backward compatibility) ──
  printerName: string;  // ⚠️ Deprecated - use printerAssignments instead

  // Connection
  connectionType: 'usb' | 'lan';  // Standardized to lowercase
  ipAddress: string;
  port: number;

  // Paper
  paperWidth: '58mm' | '80mm';
  marginTop: number;
  marginBottom: number;

  // Label Settings
  labelWidth: number;   // 35, 40, 50
  labelHeight: number;  // 25, 30, 30
  labelFontSize: number; // 8-20
  barcodeFormat: 'CODE128' | 'EAN13' | 'EAN8' | 'CODE39';
  barcodeHeight: number; // 40-100px - controls scan range
  barcodeWidth: number;  // 1-3 - controls bar thickness
  showBarcodeText: boolean; // Show HRI (Human Readable Interpretation)

  // Content (standardized names to match Sultana)
  showCompanyLogo: boolean;  // Renamed from showLogo
  showOrderId: boolean;
  showTaxBreakdown: boolean;
  showQrCode: boolean;  // Renamed from showQRCode (lowercase 'r')

  // Text
  headerText: string;
  footerText: string;
  /** A4 invoice: terms and conditions, and the commercial register number */
  invoiceTerms: string;
  commercialRegister: string;

  // Automation
  autoPrintOnPayment: boolean;
  autoCut: boolean;  // Renamed from cutPaper
  printCopies: number; // SELLX-SPECIFIC: number of copies to print (1-5)

  // ── NEW: Native USB Printing (for barcode printers) ──
  useNativeUsb: boolean;     // Enable direct USB communication (TSPL)
  usbVendorId: string;       // USB Vendor ID (e.g., "0x1FC9")
  usbProductId: string;      // USB Product ID (e.g., "0x2016")
}

interface PrinterConfigStore extends PrinterConfig {
  isLoading: boolean;
  error: string | null;

  // Actions
  loadConfig: (companyId: number) => Promise<void>;
  saveConfig: (companyId: number) => Promise<void>;
  updateConfig: (partial: Partial<PrinterConfig>) => void;
  resetToDefaults: () => void;

  // ── NEW: Multi-printer actions (like Sultana) ──
  setPrinterAssignments: (assignments: PrinterAssignments) => void;
  getPrinterForType: (type: PrinterType) => string;
  updatePrinterAssignment: (type: PrinterType, printer: string) => void;
}

const DEFAULT_CONFIG: PrinterConfig = {
  // ── Multi-printer assignments (empty by default) ──
  printerAssignments: {
    receipt: '',
    purchase: '',
    barcode: '',
    quote: '',
    payment: '',
  },

  // ── Deprecated single printer (kept for backward compatibility) ──
  printerName: '',

  // Connection
  connectionType: 'lan',  // lowercase
  ipAddress: '192.168.1.50',
  port: 9100,

  // Paper
  paperWidth: '80mm',
  marginTop: 5,
  marginBottom: 5,

  // Label - Optimized defaults for best scanning
  labelWidth: 40,        // 40mm - standard label width
  labelHeight: 30,       // 30mm - standard label height
  labelFontSize: 12,     // 12px - readable size
  barcodeFormat: 'CODE128', // CODE128 - most versatile format
  barcodeHeight: 60,     // 60px - optimal scan range (12 inch distance)
  barcodeWidth: 2,       // 2 - standard bar width (recommended)
  showBarcodeText: true, // Show numbers below barcode for manual entry

  // Content (standardized names)
  showCompanyLogo: true,
  showOrderId: true,
  showTaxBreakdown: true,
  showQrCode: false,

  // Text
  headerText: '',
  footerText: 'شكراً لزيارتكم',
  invoiceTerms: '',
  commercialRegister: '',

  // Automation
  autoPrintOnPayment: false,
  autoCut: true,
  printCopies: 1, // Default: print 1 copy

  // Native USB Printing (disabled by default)
  useNativeUsb: false,
  usbVendorId: '',
  usbProductId: '',
};

// ═══════════════════════════════════════════════════════════════════════
// WHERE EACH SETTING LIVES
// Printers differ from PC to PC, so which printer prints what (and its paper and USB details)
// is kept on this PC. Receipt texts, labels and the rest are the shop's and live on the server.
// The server still keeps the last saved printers: a new PC starts from them.
// ═══════════════════════════════════════════════════════════════════════

const DEVICE_FIELDS = ['printerAssignments', 'printerName', 'paperWidth', 'useNativeUsb', 'usbVendorId', 'usbProductId'] as const;
type DeviceSettings = Pick<PrinterConfig, (typeof DEVICE_FIELDS)[number]>;

const deviceKey = (companyId: number) => `sellx.printer.device.${companyId}`;
/** last settings read from the server, so printing keeps its settings with no internet */
const companyCacheKey = (companyId: number) => `sellx.printer.company.${companyId}`;

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null; // storage blocked or damaged: fall back to the server / defaults
  }
}
function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: the settings still apply until the app closes */
  }
}

const pickDevice = (c: PrinterConfig): DeviceSettings => ({
  printerAssignments: { ...c.printerAssignments },
  printerName: c.printerName,
  paperWidth: c.paperWidth,
  useNativeUsb: c.useNativeUsb,
  usbVendorId: c.usbVendorId,
  usbProductId: c.usbProductId,
});

/** A device record from storage, checked field by field (an old or damaged one never breaks printing) */
function readDevice(companyId: number): Partial<DeviceSettings> | null {
  const d = readJson<Partial<DeviceSettings>>(deviceKey(companyId));
  if (!d || typeof d !== 'object') return null;
  const out: Partial<DeviceSettings> = {};
  if (d.printerAssignments && typeof d.printerAssignments === 'object') {
    out.printerAssignments = { ...DEFAULT_CONFIG.printerAssignments };
    for (const k of Object.keys(out.printerAssignments) as PrinterType[]) {
      const v = (d.printerAssignments as Record<string, unknown>)[k];
      if (typeof v === 'string') out.printerAssignments[k] = v;
    }
  }
  if (typeof d.printerName === 'string') out.printerName = d.printerName;
  if (d.paperWidth === '58mm' || d.paperWidth === '80mm') out.paperWidth = d.paperWidth;
  if (typeof d.useNativeUsb === 'boolean') out.useNativeUsb = d.useNativeUsb;
  if (typeof d.usbVendorId === 'string') out.usbVendorId = d.usbVendorId;
  if (typeof d.usbProductId === 'string') out.usbProductId = d.usbProductId;
  return out;
}

const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/** The server's record in the app's shape (handles the older field names too) */
function fromServer(config: any): PrinterConfig {
  let printerAssignments: PrinterAssignments = {
    receipt: config.receiptPrinter || '',
    purchase: config.purchasePrinter || '',
    barcode: config.barcodePrinter || '',
    quote: config.quotePrinter || '',
    payment: config.paymentPrinter || '',
  };
  // older records had one printer for everything
  if (!Object.values(printerAssignments).some(Boolean) && config.printerName) {
    const p = config.printerName;
    printerAssignments = { receipt: p, purchase: p, barcode: p, quote: p, payment: p };
  }
  return {
    ...DEFAULT_CONFIG,
    printerAssignments,
    printerName: config.printerName || '',
    connectionType: String(config.connectionType || 'LAN').toLowerCase() === 'usb' ? 'usb' : 'lan',
    ipAddress: config.ipAddress || DEFAULT_CONFIG.ipAddress,
    port: num(config.port, DEFAULT_CONFIG.port),
    paperWidth: config.paperWidth === 'MM_58' ? '58mm' : '80mm',
    // 0 is a valid margin, so only a missing value takes the default
    marginTop: num(config.marginTop, DEFAULT_CONFIG.marginTop),
    marginBottom: num(config.marginBottom, DEFAULT_CONFIG.marginBottom),
    labelWidth: config.labelWidth || DEFAULT_CONFIG.labelWidth,
    labelHeight: config.labelHeight || DEFAULT_CONFIG.labelHeight,
    labelFontSize: config.labelFontSize || DEFAULT_CONFIG.labelFontSize,
    barcodeFormat: config.barcodeFormat || DEFAULT_CONFIG.barcodeFormat,
    barcodeHeight: config.barcodeHeight || DEFAULT_CONFIG.barcodeHeight,
    barcodeWidth: config.barcodeWidth || DEFAULT_CONFIG.barcodeWidth,
    showBarcodeText: config.showBarcodeText ?? true,
    showCompanyLogo: config.showCompanyLogo ?? config.showLogo ?? true,
    showOrderId: config.showOrderId ?? true,
    showTaxBreakdown: config.showTaxBreakdown ?? true,
    showQrCode: config.showQrCode ?? config.showQRCode ?? false,
    headerText: config.headerText || '',
    // an empty footer is a choice; only a missing one takes the default
    footerText: config.footerText ?? DEFAULT_CONFIG.footerText,
    invoiceTerms: config.invoiceTerms || '',
    commercialRegister: config.commercialRegister || '',
    autoPrintOnPayment: config.autoPrintOnPayment ?? false,
    autoCut: config.autoCut ?? config.cutPaper ?? true,
    printCopies: Math.min(5, Math.max(1, num(config.printCopies, 1))),
    useNativeUsb: config.useNativeUsb ?? false,
    usbVendorId: config.usbVendorId || '',
    usbProductId: config.usbProductId || '',
  };
}

export const usePrinterConfigStore = create<PrinterConfigStore>((set, get) => ({
  ...DEFAULT_CONFIG,
  isLoading: false,
  error: null,

  loadConfig: async (companyId: number) => {
    set({ isLoading: true, error: null });
    let shop: PrinterConfig;
    let error: string | null = null;
    let fromNetwork = false;
    try {
      const response = await apiClient.get(`/printer-config?companyId=${companyId}`);
      const data = response.data?.success ? response.data.data : null;
      shop = data ? fromServer(data) : { ...DEFAULT_CONFIG };
      if (data) writeJson(companyCacheKey(companyId), data);
      fromNetwork = true;
    } catch (e) {
      console.error('Failed to load printer config:', e);
      // no internet: keep printing with the last settings this PC saw
      const cached = readJson<any>(companyCacheKey(companyId));
      shop = cached ? fromServer(cached) : { ...DEFAULT_CONFIG };
      if (!cached) error = 'تعذر تحميل إعدادات الطباعة من الخادم. تحقق من الاتصال ثم أعد فتح الصفحة.';
    }

    const device = readDevice(companyId);
    // first run on this PC: it starts from the printers last saved for the shop, and keeps them from now on
    if (!device && fromNetwork) writeJson(deviceKey(companyId), pickDevice(shop));

    set({ ...shop, ...(device ?? {}), isLoading: false, error });
  },

  saveConfig: async (companyId: number) => {
    set({ isLoading: true, error: null });
    const state = get();
    // this PC's printers are saved first: they need no internet
    writeJson(deviceKey(companyId), pickDevice(state));
    try {
      const payload = {
        companyId,
        // the shop's copy of the printers: the starting point for a new PC
        receiptPrinter: state.printerAssignments.receipt,
        purchasePrinter: state.printerAssignments.purchase,
        barcodePrinter: state.printerAssignments.barcode,
        quotePrinter: state.printerAssignments.quote,
        paymentPrinter: state.printerAssignments.payment,
        printerName: state.printerName,
        connectionType: state.connectionType.toUpperCase() as 'USB' | 'LAN',
        ipAddress: state.ipAddress,
        port: state.port,
        paperWidth: state.paperWidth === '58mm' ? 'MM_58' : 'MM_80',
        marginTop: state.marginTop,
        marginBottom: state.marginBottom,
        labelWidth: state.labelWidth,
        labelHeight: state.labelHeight,
        labelFontSize: state.labelFontSize,
        barcodeFormat: state.barcodeFormat,
        barcodeHeight: state.barcodeHeight,
        barcodeWidth: state.barcodeWidth,
        showBarcodeText: state.showBarcodeText,
        showLogo: state.showCompanyLogo,
        showOrderId: state.showOrderId,
        showTaxBreakdown: state.showTaxBreakdown,
        showQRCode: state.showQrCode,
        headerText: state.headerText,
        footerText: state.footerText,
        invoiceTerms: state.invoiceTerms,
        commercialRegister: state.commercialRegister,
        autoPrintOnPayment: state.autoPrintOnPayment,
        cutPaper: state.autoCut,
        printCopies: state.printCopies,
        useNativeUsb: state.useNativeUsb,
        usbVendorId: state.usbVendorId,
        usbProductId: state.usbProductId,
      };

      const response = await apiClient.post('/printer-config', payload);
      if (!response.data.success) {
        throw new Error(response.data.message || 'فشل حفظ الإعدادات');
      }
      writeJson(companyCacheKey(companyId), { ...payload, showCompanyLogo: state.showCompanyLogo, showQrCode: state.showQrCode, autoCut: state.autoCut });
      set({ isLoading: false });
    } catch (error: any) {
      console.error('Failed to save printer config:', error);
      const message = error.response?.data?.message
        ? `حُفظت طابعات هذا الجهاز، لكن تعذر حفظ باقي الإعدادات: ${error.response.data.message}`
        : 'حُفظت طابعات هذا الجهاز، لكن تعذر حفظ باقي الإعدادات (نص الفاتورة والملصقات). تحقق من الاتصال وأعد الحفظ.';
      set({ isLoading: false });
      throw new Error(message);
    }
  },

  updateConfig: (partial) => {
    set((state) => ({ ...state, ...partial }));
  },

  resetToDefaults: () => {
    set({ ...DEFAULT_CONFIG });
  },

  // ═══════════════════════════════════════════════════════════════════════
  // NEW: Multi-printer actions (like Sultana's printer assignment service)
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Set all printer assignments at once
   * Used by settings UI when saving
   */
  setPrinterAssignments: (assignments: PrinterAssignments) => {
    set({ printerAssignments: assignments });
  },

  /**
   * Get the assigned printer for a specific type
   * Returns empty string if not configured (fail silently)
   * Like Sultana's getPrinterAssignment(role)
   */
  getPrinterForType: (type: PrinterType): string => {
    const state = get();

    // Check new multi-printer structure first
    if (state.printerAssignments && state.printerAssignments[type]) {
      return state.printerAssignments[type];
    }

    // Fallback to old single printer for backward compatibility
    if (state.printerName) {
      return state.printerName;
    }

    return '';
  },

  /**
   * Update a single printer assignment
   * Convenience method for quick updates
   */
  updatePrinterAssignment: (type: PrinterType, printer: string) => {
    const state = get();
    const updated = {
      ...state.printerAssignments,
      [type]: printer,
    };
    set({ printerAssignments: updated });
  },
}));
