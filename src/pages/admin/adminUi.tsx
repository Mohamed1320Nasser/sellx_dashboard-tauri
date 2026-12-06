import React, { useEffect, useId, useState } from "react";
import { STATUS_LABEL, STATUS_TONE, type CompanyStatus } from "../../services/adminService";
import Modal from "../../components/ui/Modal";

/** shared pieces of the admin pages */

export const card = "rounded-2xl border border-gray-200 bg-white shadow-sm";
export const input =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100";

export const fmtDate = (d?: string | Date | null) =>
  d ? new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Cairo" }).format(new Date(d)) : "—";
export const fmtDateTime = (d?: string | Date | null) =>
  d ? new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" }).format(new Date(d)) : "—";

/** "منذ 3 أيام" */
export const ago = (d?: string | Date | null) => {
  if (!d) return "لم يدخل";
  const mins = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  const n = (x: number) => new Intl.NumberFormat("ar-EG-u-nu-latn").format(x);
  if (mins < 2) return "الآن";
  if (mins < 60) return `منذ ${n(mins)} دقيقة`;
  const h = Math.round(mins / 60);
  if (h < 24) return `منذ ${n(h)} ساعة`;
  const days = Math.round(h / 24);
  if (days < 31) return `منذ ${n(days)} يوم`;
  return fmtDate(d);
};

export const StatusPill: React.FC<{ status: CompanyStatus }> = ({ status }) => (
  <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>
);

/** a search box that waits until typing stops */
export function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** asks for a reason before a serious action (suspend, ban, reject); the reason is saved in the log */
export const ReasonDialog: React.FC<{
  open: boolean;
  title: string;
  message: React.ReactNode;
  label: string;
  confirmText: string;
  danger?: boolean;
  required?: boolean;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}> = ({ open, title, message, label, confirmText, danger = true, required = true, busy, onClose, onConfirm }) => {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const id = useId();
  useEffect(() => {
    if (open) {
      setReason("");
      setTouched(false);
    }
  }, [open]);
  const short = required && reason.trim().length < 3;
  return (
    <Modal isOpen={open} onClose={onClose} title={title} size="sm" closeOnEsc={!busy}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!short) onConfirm(reason.trim());
        }}
        className="space-y-4"
      >
        <div className="text-sm leading-relaxed text-gray-600">{message}</div>
        <div>
          <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
            {label}
            {!required && <span className="font-normal text-gray-400"> (اختياري)</span>}
          </label>
          <textarea id={id} rows={3} maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} className={input} autoFocus />
          {touched && short && <p className="mt-1 text-xs text-red-600">اكتب السبب (3 أحرف على الأقل)</p>}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            إلغاء
          </button>
          <button
            type="submit"
            disabled={busy}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${danger ? "bg-red-600 hover:bg-red-700" : "bg-primary-600 hover:bg-primary-700"}`}
          >
            {busy ? "جارٍ التنفيذ…" : confirmText}
          </button>
        </div>
      </form>
    </Modal>
  );
};
