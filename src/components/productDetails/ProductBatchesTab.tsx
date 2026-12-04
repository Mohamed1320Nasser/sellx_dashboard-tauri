import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, ClipboardCheck, Pencil, Trash2 } from 'lucide-react';
import { batchService, type ProductBatch } from '../../services/batchService';
import { formatCurrency } from '../../utils';
import { formatQty } from '../../utils/quantity';
import { useWarehouses } from '../../hooks/api/useWarehouses';
import { CARD } from '../ui/historyRange';
import { Empty, LoadError, Loading, Th, Tile } from '../ui/DataParts';
import { ExpiryPill } from '../expiry/expiryParts';
import { expiryLabel } from '../expiry/expiryLabels';
import BatchActionModal, { type BatchAction } from '../expiry/BatchActionModal';

interface Props {
  productId: string;
  productName: string;
  companyId: number;
  unit?: string | null;
  allowDecimalQty?: boolean;
}

const iconBtn = 'inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800';

/** A tracked product's batches: what's in stock per expiry date, oldest first (the order they sell in) */
const ProductBatchesTab: React.FC<Props> = ({ productId, productName, companyId, unit, allowDecimalQty }) => {
  const { multi } = useWarehouses();
  const [open, setOpen] = useState<{ action: BatchAction; batch: ProductBatch } | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ['batches', productId, companyId],
    queryFn: () => batchService.product(companyId, productId),
    enabled: !!productId && !!companyId,
  });

  if (error) return <LoadError />;
  if (isLoading || !data) return <Loading />;

  const rows = data.batches;
  const sum = (pick: (b: ProductBatch) => boolean) => rows.filter(pick).reduce((t, b) => t + b.quantity, 0);
  const expired = sum(b => b.status === 'expired');
  const soon = sum(b => b.status === 'soon');
  const undated = sum(b => b.status === 'undated');
  const unitWord = unit?.trim() || (allowDecimalQty ? 'وحدة' : 'قطعة');

  return (
    <div className="space-y-5">
      {!data.trackExpiry && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          تتبع الصلاحية متوقف لهذا المنتج: البيع لا يراعي الدفعات. فعّله من «تعديل المنتج».
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="الدفعات في المخزون" value={rows.length} sub={formatQty(sum(() => true), unitWord)} />
        <Tile label="منتهي الصلاحية" value={expired ? formatQty(expired, unitWord) : '—'} tone={expired ? 'bad' : 'default'} sub={expired ? 'لا يُباع: أعدمه أو أرجعه للمورد' : 'لا يوجد'} />
        <Tile label="ينتهي خلال 30 يوم" value={soon ? formatQty(soon, unitWord) : '—'} tone={soon ? 'warn' : 'default'} sub="يُباع أولاً" />
        <Tile label="بدون تاريخ" value={undated ? formatQty(undated, unitWord) : '—'} tone={undated ? 'warn' : 'default'} sub={undated ? 'حدّد تاريخها' : 'كل الكمية مؤرخة'} />
      </div>

      <section className={`${CARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <CalendarClock className="h-4 w-4 text-gray-400" /> الدفعات حسب الصلاحية
          </h2>
          <span className="text-xs text-gray-400">بترتيب البيع: الأقرب انتهاءً أولاً</span>
        </div>
        {rows.length === 0 ? (
          <Empty text="لا توجد كمية في المخزون. الدفعات تُسجَّل مع فواتير الشراء." />
        ) : (
          <div className="overflow-x-auto">
            <table className="rtable w-full min-w-[44rem] text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <Th>الصلاحية</Th>
                  <Th>الحالة</Th>
                  <Th>رقم الدفعة</Th>
                  {multi && <Th>المخزن</Th>}
                  <Th>الكمية</Th>
                  <Th>القيمة بالتكلفة</Th>
                  <Th end />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map(b => (
                  <tr key={b.id} className={b.status === 'expired' ? 'bg-red-50/40' : 'hover:bg-gray-50'}>
                    <td className="px-4 py-3 font-medium text-gray-900">{expiryLabel(b.expiryDate)}</td>
                    <td className="px-4 py-3">
                      <ExpiryPill status={b.status} daysLeft={b.daysLeft} />
                    </td>
                    <td className="px-4 py-3 text-gray-600" dir="ltr">
                      <span className="block text-right">{b.batchNo || '—'}</span>
                    </td>
                    {multi && <td className="px-4 py-3 text-gray-600">{b.warehouse.name}</td>}
                    <td className="px-4 py-3 font-semibold text-gray-900">{formatQty(b.quantity, unitWord)}</td>
                    <td className="px-4 py-3 text-gray-700">{formatCurrency(b.value)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button type="button" title="تعديل الصلاحية" aria-label="تعديل الصلاحية" className={iconBtn} onClick={() => setOpen({ action: 'edit', batch: b })}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" title="جرد الدفعة" aria-label="جرد الدفعة" className={iconBtn} onClick={() => setOpen({ action: 'count', batch: b })}>
                          <ClipboardCheck className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="إعدام الدفعة"
                          aria-label="إعدام الدفعة"
                          className={`${iconBtn} hover:bg-red-50 hover:text-red-600`}
                          onClick={() => setOpen({ action: 'writeOff', batch: b })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="text-xs text-gray-500">
        البيع يأخذ من الأقرب انتهاءً، والدفعة المنتهية لا تُباع. المرتجع يعود لنفس دفعته، والتحويل بين المخازن ينقل الدفعة بتاريخها.
      </p>

      <BatchActionModal
        action={open?.action ?? null}
        batch={open?.batch ?? null}
        productName={productName}
        unit={unit}
        allowDecimalQty={allowDecimalQty}
        companyId={companyId}
        onClose={() => setOpen(null)}
      />
    </div>
  );
};

export default ProductBatchesTab;
