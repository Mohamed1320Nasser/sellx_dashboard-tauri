import React from "react";
import { AlertTriangle } from "lucide-react";
import { Button, Modal } from "../ui";
import { formatCurrency } from "../../utils/currencyUtils";

export interface SaleConfirmSummary {
  client: string;
  payment: string;
  priceList?: string;
  itemCount: number;
  qtyLabel: string;
  /** lines whose price was negotiated: how many, how many far from the list price, total difference */
  negotiated?: { count: number; far: number; diff: number; warnPercent: number };
  discount: number;
  tax: number;
  total: number;
  /** split payment: what stays on the customer's account */
  splitRest?: number;
  /** cash: received and change */
  cash?: { received: number; change: number };
  /** credit: paid now and what's left */
  credit?: { paid: number; rest: number };
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  summary: SaleConfirmSummary;
  skipNextTime: boolean;
  onSkipNextTime: (v: boolean) => void;
  onConfirm: () => void;
  pending: boolean;
}

const Row: React.FC<{ label: React.ReactNode; value: React.ReactNode; className?: string }> = ({ label, value, className = "text-sm" }) => (
  <div className={`flex justify-between gap-2 ${className}`}>
    <span className="text-gray-600">{label}</span>
    <span className="whitespace-nowrap font-medium">{value}</span>
  </div>
);

/** "Finish this sale?": who pays, how, and the totals — the things a cashier gets wrong most */
const SaleConfirmModal: React.FC<Props> = ({ isOpen, onClose, summary: s, skipNextTime, onSkipNextTime, onConfirm, pending }) => (
  <Modal isOpen={isOpen} onClose={onClose} title="تأكيد عملية البيع" size="md">
    <div className="space-y-4">
      <div className="space-y-2 rounded-lg bg-gray-50 p-4">
        <Row label="العميل:" value={s.client} />
        <Row label="طريقة الدفع:" value={s.payment} />
        {s.priceList && <Row label="قائمة الأسعار:" value={s.priceList} />}
        <Row label="عدد المنتجات:" value={`${s.itemCount} منتج`} />
        <Row label="إجمالي الكمية:" value={s.qtyLabel} />
        {s.negotiated && (
          <div className={`flex justify-between gap-2 text-sm ${s.negotiated.far ? "text-amber-700" : "text-gray-600"}`}>
            <span className="inline-flex items-center gap-1">
              {s.negotiated.far > 0 && <AlertTriangle className="h-3.5 w-3.5" />}
              سعر متفاوض عليه: {s.negotiated.count} منتج
              {s.negotiated.far > 0 ? ` (${s.negotiated.far} بفرق أكثر من ${s.negotiated.warnPercent}%)` : ""}
            </span>
            <span className="whitespace-nowrap font-medium">
              {s.negotiated.diff >= 0 ? "+" : "-"}
              {formatCurrency(Math.abs(s.negotiated.diff))}
            </span>
          </div>
        )}
        {s.discount > 0 && (
          <div className="flex justify-between text-sm text-red-600">
            <span>الخصم:</span>
            <span>-{formatCurrency(s.discount)}</span>
          </div>
        )}
        {s.tax > 0 && <Row label="الضريبة:" value={`+${formatCurrency(s.tax)}`} />}
        <div className="flex justify-between border-t border-gray-200 pt-2 text-lg font-bold">
          <span>المجموع الكلي:</span>
          <span className="text-primary-600">{formatCurrency(s.total)}</span>
        </div>
        {s.splitRest !== undefined && s.splitRest > 0.01 && (
          <div className="flex justify-between text-sm font-semibold text-amber-700">
            <span>الباقي على العميل (آجل):</span>
            <span>{formatCurrency(s.splitRest)}</span>
          </div>
        )}
        {s.cash && (
          <div className="flex justify-between text-sm font-semibold text-green-700">
            <span>المستلم {formatCurrency(s.cash.received)} — الباقي للعميل:</span>
            <span>{formatCurrency(s.cash.change)}</span>
          </div>
        )}
        {s.credit && (
          <div className="flex justify-between text-sm font-semibold text-amber-700">
            <span>مدفوع مقدماً {formatCurrency(s.credit.paid)} — الباقي على العميل:</span>
            <span>{formatCurrency(s.credit.rest)}</span>
          </div>
        )}
      </div>

      <p className="text-center text-gray-600">هل أنت متأكد من إتمام عملية البيع؟</p>
      <label className="flex items-center justify-center gap-2 text-sm text-gray-500">
        <input type="checkbox" checked={skipNextTime} onChange={(e) => onSkipNextTime(e.target.checked)} />
        لا تسألني مرة أخرى (الحفظ مباشرة<span className="max-md:hidden"> — اختصار Ctrl+Enter</span>)
      </label>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onClose}>
          إلغاء
        </Button>
        <Button onClick={onConfirm} disabled={pending}>
          {pending ? "جاري الإنشاء..." : "تأكيد البيع"}
        </Button>
      </div>
    </div>
  </Modal>
);

export default SaleConfirmModal;
