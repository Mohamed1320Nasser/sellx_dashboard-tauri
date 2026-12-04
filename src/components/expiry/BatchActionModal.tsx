import React, { useEffect, useState } from 'react';
import { useWarehouses } from '../../hooks/api/useWarehouses';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Modal } from '../ui';
import { batchService, type ProductBatch } from '../../services/batchService';
import { formatQty, normalizeDigits, parseQty } from '../../utils/quantity';
import { expiryLabel } from './expiryLabels';

export type BatchAction = 'edit' | 'count' | 'writeOff';

interface Props {
  action: BatchAction | null;
  batch: Pick<ProductBatch, 'id' | 'batchNo' | 'expiryDate' | 'quantity' | 'warehouse'> | null;
  productName: string;
  unit?: string | null;
  allowDecimalQty?: boolean;
  companyId: number;
  onClose: () => void;
}

const TITLES: Record<BatchAction, string> = { edit: 'تعديل الصلاحية', count: 'جرد الدفعة', writeOff: 'إعدام الدفعة' };
const REASONS = ['جرد', 'تالف', 'فقد أو سرقة', 'تصحيح خطأ إدخال'];
const inputCls = 'w-full rounded-lg border px-3 py-2 text-sm focus:ring-2';
const okBorder = 'border-gray-300 focus:border-primary-500 focus:ring-primary-500';
const badBorder = 'border-red-400 focus:ring-red-400';

/** Correct a batch's date / number, count it, or write it off (expired or damaged) */
const BatchActionModal: React.FC<Props> = ({ action, batch, productName, unit, allowDecimalQty, companyId, onClose }) => {
  const { multi } = useWarehouses();
  const qc = useQueryClient();
  const [expiry, setExpiry] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [qtyText, setQtyText] = useState('');
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!batch || !action) return;
    setExpiry(batch.expiryDate ?? '');
    setBatchNo(batch.batchNo ?? '');
    setQtyText(action === 'count' ? formatQty(batch.quantity) : '');
    setReason(action === 'writeOff' ? 'منتهي الصلاحية' : '');
    setTried(false);
  }, [batch, action]);

  const save = useMutation({
    mutationFn: async () => {
      if (!batch || !action) return;
      if (action === 'edit') return batchService.edit(companyId, batch.id, { expiryDate: expiry || null, batchNo: batchNo.trim() });
      const qty = action === 'writeOff' ? 0 : parseQty(normalizeDigits(qtyText), { allowDecimalQty });
      return batchService.adjust(companyId, batch.id, qty ?? 0, reason.trim());
    },
    onSuccess: () => {
      toast.success(action === 'edit' ? 'تم حفظ الصلاحية' : action === 'writeOff' ? 'تم إعدام الدفعة' : 'تم حفظ الجرد');
      for (const key of [['batches'], ['expiry-report'], ['products'], ['product'], ['product-history'], ['product-stocks'], ['stockMovements'], ['alerts']]) {
        qc.invalidateQueries({ queryKey: key });
      }
      onClose();
    },
    onError: (e: any) => toast.error(e?.response?.data?.msg || e?.message || 'تعذر الحفظ'),
  });

  if (!batch || !action) return null;
  const unitWord = unit?.trim() || (allowDecimalQty ? 'وحدة' : 'قطعة');
  const qty = action === 'count' ? parseQty(normalizeDigits(qtyText), { allowDecimalQty }) : 0;
  const qtyError = action === 'count' && (qty === null || qty < 0) ? (allowDecimalQty ? 'كمية صفر أو أكثر' : 'رقم صحيح صفر أو أكثر') : '';
  const reasonError = action !== 'edit' && !reason.trim() ? 'اختر السبب' : '';
  const sameAsNow = action === 'count' && qty === batch.quantity;

  const submit = () => {
    setTried(true);
    if (qtyError || reasonError || sameAsNow) return;
    save.mutate();
  };

  return (
    <Modal isOpen onClose={onClose} title={`${TITLES[action]}: ${productName}`} size="md">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-4 py-3 text-sm">
          <span className="text-gray-600">
            {expiryLabel(batch.expiryDate)}
            {batch.batchNo && <span className="text-gray-400"> · دفعة {batch.batchNo}</span>}
            {multi && <span className="text-gray-400"> · {batch.warehouse.name}</span>}
          </span>
          <span className="font-bold text-gray-900">{formatQty(batch.quantity, unitWord)}</span>
        </div>

        {action === 'edit' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">تاريخ الصلاحية</span>
              <input type="date" value={expiry} onChange={e => setExpiry(e.target.value)} className={`${inputCls} ${okBorder} h-[38px] py-0`} />
              <span className="mt-1 block text-xs text-gray-500">اتركه فارغاً لدفعة بدون تاريخ.</span>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">
                رقم الدفعة <span className="font-normal text-gray-400">(اختياري)</span>
              </span>
              <input value={batchNo} maxLength={60} onChange={e => setBatchNo(e.target.value)} dir="ltr" className={`${inputCls} ${okBorder} text-right`} placeholder="LOT-123" />
            </label>
          </div>
        )}

        {action === 'count' && (
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">الكمية الموجودة فعلاً ({unitWord})</span>
            <input
              autoFocus
              value={qtyText}
              inputMode={allowDecimalQty ? 'decimal' : 'numeric'}
              onChange={e => setQtyText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()}
              dir="ltr"
              className={`${inputCls} text-right text-lg font-semibold ${tried && qtyError ? badBorder : okBorder}`}
            />
            {tried && qtyError ? (
              <span className="mt-1 block text-red-600">{qtyError}</span>
            ) : tried && sameAsNow ? (
              <span className="mt-1 block text-gray-500">نفس الكمية الحالية — لا تغيير.</span>
            ) : null}
          </label>
        )}

        {action === 'writeOff' && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            تُخصم {formatQty(batch.quantity, unitWord)} من المخزون وتُسجَّل في حركة المخزون كإعدام بقيمتها بسعر التكلفة.
          </p>
        )}

        {action !== 'edit' && (
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">السبب</p>
            <div role="radiogroup" aria-label="السبب" className="flex flex-wrap gap-2">
              {(action === 'writeOff' ? ['منتهي الصلاحية', 'تالف', 'سحب من السوق'] : REASONS).map(r => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={reason === r}
                  onClick={() => setReason(r)}
                  className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                    reason === r ? 'border-primary-500 bg-primary-600 font-medium text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            {tried && reasonError && <p className="mt-1 text-sm text-red-600">{reasonError}</p>}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            إلغاء
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={save.isPending}
            className={`rounded-lg px-5 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              action === 'writeOff' ? 'bg-red-600 hover:bg-red-700' : 'bg-primary-600 hover:bg-primary-700'
            }`}
          >
            {save.isPending ? 'جاري الحفظ...' : action === 'writeOff' ? 'إعدام الدفعة' : 'حفظ'}
          </button>
        </div>
        {action !== 'edit' && <p className="-mt-2 text-xs text-gray-500">يُسجَّل في حركة المخزون وسجل العمليات باسمك.</p>}
      </div>
    </Modal>
  );
};

export default BatchActionModal;
