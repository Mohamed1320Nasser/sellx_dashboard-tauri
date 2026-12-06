import React from "react";
import { ArrowRight, Keyboard, X } from "lucide-react";
import { Button } from "../ui";
import WarehousePicker from "../common/WarehousePicker";
import AfterSalePrintMenu from "../printer/AfterSalePrintMenu";
import type { AfterSaleMode } from "../../utils/afterSalePrint";

const SHORTCUTS: [string, string][] = [
  ["F2", "خانة الباركود"],
  ["F3", "البحث عن منتج"],
  ["F4", "تعليق الفاتورة"],
  ["F6", "نقدي"],
  ["F7", "بطاقة"],
  ["F8", "محفظة"],
  ["F9", "آجل"],
  ["F10", "تقسيم الدفع"],
  ["Ctrl+Enter", "إتمام البيع"],
  ["Alt+N", "فاتورة جديدة لعميل آخر"],
  ["Alt+1…5", "التنقل بين الفواتير"],
];

interface Props {
  onBack: () => void;
  warehouseId: string;
  onWarehouse: (id: string) => void;
  barcodeRef: React.RefObject<HTMLInputElement | null>;
  barcode: string;
  onBarcode: (v: string) => void;
  onBarcodeSubmit: (e: React.FormEvent) => void;
  afterSaleMode: AfterSaleMode;
  onAfterSaleMode: (m: AfterSaleMode) => void;
  confirmBeforeSave: boolean;
  onConfirmBeforeSave: (on: boolean) => void;
  onCancel: () => void;
}

/**
 * The POS top row: back, warehouse, scan box, shortcuts, printing, confirm toggle, cancel.
 * Phones show only the warehouse choice: back/cancel are the header and bottom menu, and the
 * product search box also takes barcodes (one box instead of two, and no keyboard popping up after each tap).
 */
const PosToolbar: React.FC<Props> = ({
  onBack,
  warehouseId,
  onWarehouse,
  barcodeRef,
  barcode,
  onBarcode,
  onBarcodeSubmit,
  afterSaleMode,
  onAfterSaleMode,
  confirmBeforeSave,
  onConfirmBeforeSave,
  onCancel,
}) => (
  <div className="flex flex-wrap items-center gap-2 md:flex-nowrap">
    <Button variant="ghost" onClick={onBack} title="العودة إلى المبيعات" aria-label="العودة إلى المبيعات" className="flex-shrink-0 px-2 text-gray-600 hover:text-gray-900 max-md:hidden">
      <ArrowRight className="h-5 w-5" />
    </Button>
    <h1 className="hidden flex-shrink-0 text-lg font-bold text-gray-900 xl:block">بيع جديد</h1>
    <WarehousePicker compact value={warehouseId} onChange={onWarehouse} label="البيع من مخزن" className="flex-shrink-0 max-md:min-w-0 max-md:flex-1 sm:w-56" />
    <form onSubmit={onBarcodeSubmit} className="flex min-w-0 flex-1 gap-2 max-md:hidden">
      <input
        ref={barcodeRef}
        type="text"
        value={barcode}
        onChange={(e) => onBarcode(e.target.value)}
        placeholder="امسح الباركود أو اكتبه ثم Enter"
        aria-label="الباركود"
        className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-right text-base focus:border-primary-500 focus:ring-2 focus:ring-primary-500"
        autoFocus
      />
      <Button type="submit" disabled={!barcode.trim()} className="flex-shrink-0 px-5 max-md:hidden">
        إضافة
      </Button>
    </form>
    <details className="relative flex-shrink-0 max-md:hidden">
      <summary
        title="اختصارات لوحة المفاتيح"
        aria-label="اختصارات لوحة المفاتيح"
        className="flex h-10 cursor-pointer list-none items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 text-sm text-gray-600 hover:bg-gray-50 [&::-webkit-details-marker]:hidden"
      >
        <Keyboard className="h-4 w-4" />
      </summary>
      <div className="absolute left-0 top-12 z-40 w-64 rounded-lg border border-gray-200 bg-white p-3 text-sm shadow-lg">
        <p className="mb-2 font-semibold text-gray-800">اختصارات لوحة المفاتيح</p>
        <ul className="space-y-1 text-gray-600">
          {SHORTCUTS.map(([key, label]) => (
            <li key={key} className="flex justify-between">
              <span>{label}</span>
              <kbd className="rounded border border-gray-300 bg-gray-50 px-1.5 font-mono text-xs">{key}</kbd>
            </li>
          ))}
        </ul>
      </div>
    </details>
    <span className="flex-shrink-0 max-md:hidden">
      <AfterSalePrintMenu value={afterSaleMode} onChange={onAfterSaleMode} />
    </span>
    <label
      className="hidden flex-shrink-0 cursor-pointer select-none items-center gap-1 text-xs text-gray-500 lg:flex"
      title="عند الإيقاف يُحفظ البيع مباشرة بدون نافذة التأكيد (Ctrl+Enter للحفظ)"
    >
      <input type="checkbox" checked={confirmBeforeSave} onChange={(e) => onConfirmBeforeSave(e.target.checked)} />
      تأكيد قبل الحفظ
    </label>
    <Button onClick={onCancel} variant="outline" aria-label="إلغاء الفاتورة" className="flex-shrink-0 text-gray-600 hover:text-gray-900 max-md:hidden">
      <X className="ml-1 h-4 w-4" />
      <span>إلغاء</span>
    </Button>
  </div>
);

export default PosToolbar;
