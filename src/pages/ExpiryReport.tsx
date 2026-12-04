import React, { useMemo, useState } from 'react';
import { PageHeader } from '../components/ui';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import WarehousePicker from '../components/common/WarehousePicker';
import { HeaderAction } from '../components/ui/HeaderAction';
import { formatCurrency, formatNumber } from '../utils';
import { formatQty } from '../utils/quantity';
import { exportReportToExcel } from '../utils/reportExport';
import { useSessionAuthStore } from '../stores/sessionAuthStore';
import { useWarehouses } from '../hooks/api/useWarehouses';
import { batchService, type ExpiryReport as Report, type ExpiryRow } from '../services/batchService';
import { CARD } from '../components/ui/historyRange';
import { Empty, LoadError, Loading, Pager, Th, Tile } from '../components/ui/DataParts';
import { ExpiryPill } from '../components/expiry/expiryParts';
import { daysLeftLabel, expiryLabel } from '../components/expiry/expiryLabels';
import BatchActionModal from '../components/expiry/BatchActionModal';

const PAGE = 50;
const PERIODS = [30, 60, 90];
type Show = 'all' | 'expired' | 'soon';

/** Batches that expired or expire soon: what to sell first, return or write off, and their value */
const ExpiryReport: React.FC = () => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const companyName = (company as any)?.company?.name || (company as any)?.name;
  const { multi } = useWarehouses();
  const [days, setDays] = useState(30);
  const [warehouseId, setWarehouseId] = useState('');
  const [show, setShow] = useState<Show>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [writeOff, setWriteOff] = useState<ExpiryRow | null>(null);

  const { data, isLoading, error, isFetching } = useQuery<Report>({
    queryKey: ['expiry-report', companyId, days, warehouseId],
    queryFn: () => batchService.expiry(companyId, days, warehouseId),
    enabled: !!companyId,
    placeholderData: keepPreviousData,
  });

  const shown = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.rows.filter(
      r => (show === 'all' || r.status === show) && (!q || r.product.name.toLowerCase().includes(q) || r.product.sku?.toLowerCase().includes(q) || r.batchNo?.toLowerCase().includes(q))
    );
  }, [data, show, search]);
  const pageRows = shown.slice((page - 1) * PAGE, page * PAGE);
  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const handleExport = async () => {
    if (!data) return;
    setExporting(true);
    try {
      await exportReportToExcel(
        shown,
        [
          { header: 'المنتج', accessor: r => r.product.name },
          { header: 'الصلاحية', accessor: r => r.expiryDate },
          { header: 'الحالة', accessor: r => daysLeftLabel(r.daysLeft) },
          { header: 'رقم الدفعة', accessor: r => r.batchNo || '' },
          ...(multi ? [{ header: 'المخزن', accessor: (r: ExpiryRow) => r.warehouse.name }] : []),
          { header: 'الكمية', accessor: r => r.quantity, format: 'number' as const },
          { header: 'القيمة بالتكلفة', accessor: r => r.value, format: 'currency' as const },
        ],
        {
          title: 'الصلاحية',
          companyName,
          subtitle: `المنتهي وما ينتهي خلال ${days} يوم`,
          summary: [
            { label: 'منتهي', value: formatCurrency(data.expired.value), emphasis: true },
            { label: `ينتهي خلال ${days} يوم`, value: formatCurrency(data.soon.value) },
          ],
          fileName: 'الصلاحية',
        }
      );
    } catch {
      toast.error('تعذر تصدير ملف Excel');
    } finally {
      setExporting(false);
    }
  };

  const filters: { id: Show; label: string; count?: number }[] = [
    { id: 'all', label: 'الكل', count: data?.rows.length },
    { id: 'expired', label: 'منتهي', count: data?.expired.batches },
    { id: 'soon', label: `خلال ${days} يوم`, count: data?.soon.batches },
  ];

  return (
    <>
      <div className="w-full space-y-5">
        <PageHeader title="الصلاحية" subtitle="الدفعات المنتهية وما ينتهي قريباً، بقيمتها بسعر التكلفة: بِع الأقرب أولاً، وأرجع المنتهي للمورد أو أعدمه.">
          <div className="flex flex-wrap items-center gap-2">
            <WarehousePicker compact allowAll value={warehouseId} onChange={id => reset(() => setWarehouseId(id))} />
            <div role="radiogroup" aria-label="ينتهي خلال" className="flex h-9 overflow-hidden rounded-lg border border-gray-200 bg-white text-sm font-medium">
              {PERIODS.map((d, i) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={days === d}
                  onClick={() => reset(() => setDays(d))}
                  className={`px-3 ${i > 0 ? 'border-r border-gray-200' : ''} ${days === d ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  {d} يوم
                </button>
              ))}
            </div>
            <HeaderAction icon={Download} label="Excel" onClick={handleExport} busy={exporting} disabled={!shown.length} />
          </div>
        </PageHeader>

        {error ? (
          <LoadError />
        ) : isLoading || !data ? (
          <Loading />
        ) : (
          <div className={`space-y-5 ${isFetching ? 'opacity-70' : ''}`}>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile label="منتهي الصلاحية" value={formatCurrency(data.expired.value)} tone={data.expired.value > 0 ? 'bad' : 'default'} sub={`${formatNumber(data.expired.batches)} دفعة · لا تُباع`} />
              <Tile label={`ينتهي خلال ${days} يوم`} value={formatCurrency(data.soon.value)} tone={data.soon.value > 0 ? 'warn' : 'default'} sub={`${formatNumber(data.soon.batches)} دفعة · تُباع أولاً`} />
              <Tile label="الإجمالي المعرّض" value={formatCurrency(data.expired.value + data.soon.value)} sub="بسعر التكلفة" />
              <Tile label="دفعات بدون تاريخ" value={formatNumber(data.undated)} tone={data.undated ? 'warn' : 'default'} sub={data.undated ? 'حدّد تاريخها من صفحة المنتج' : 'كل الكمية مؤرخة'} />
            </div>

            <section className={`${CARD} overflow-hidden`}>
              <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 px-5 py-3">
                <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    value={search}
                    onChange={e => reset(() => setSearch(e.target.value))}
                    placeholder="ابحث بالاسم أو الباركود أو رقم الدفعة"
                    className="h-9 w-full rounded-lg border border-gray-200 pl-3 pr-9 text-sm outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-300"
                  />
                </div>
                <div role="radiogroup" aria-label="الحالة" className="flex h-9 overflow-hidden rounded-lg border border-gray-200 bg-white text-sm font-medium">
                  {filters.map((f, i) => (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={show === f.id}
                      onClick={() => reset(() => setShow(f.id))}
                      className={`px-3 ${i > 0 ? 'border-r border-gray-200' : ''} ${show === f.id ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                    >
                      {f.label} {f.count !== undefined && <span className={show === f.id ? 'text-primary-100' : 'text-gray-400'}>({formatNumber(f.count)})</span>}
                    </button>
                  ))}
                </div>
                <span className="mr-auto text-xs text-gray-400">الأقرب انتهاءً أولاً · الاسم يفتح دفعات المنتج</span>
              </div>
              {pageRows.length === 0 ? (
                <Empty text={data.rows.length ? 'لا توجد نتائج مطابقة' : `لا شيء منتهٍ أو ينتهي خلال ${days} يوم`} />
              ) : (
                <div className="overflow-x-auto">
                  <table className="rtable w-full min-w-[48rem] text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <Th>المنتج</Th>
                        <Th>الصلاحية</Th>
                        <Th>الحالة</Th>
                        {multi && <Th>المخزن</Th>}
                        <Th>الكمية</Th>
                        <Th>القيمة بالتكلفة</Th>
                        <Th end />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {pageRows.map(r => (
                        <tr key={r.id} className={r.status === 'expired' ? 'bg-red-50/40' : 'hover:bg-gray-50/60'}>
                          <td className="max-w-[16rem] px-4 py-3">
                            <Link to={`/products/${r.product.id}?tab=batches`} className="block truncate font-medium text-gray-900 hover:text-primary-700 hover:underline">
                              {r.product.name}
                            </Link>
                            {r.batchNo && (
                              <span className="text-xs text-gray-400">
                                دفعة <span dir="ltr">{r.batchNo}</span>
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">{expiryLabel(r.expiryDate)}</td>
                          <td className="px-4 py-3">
                            <ExpiryPill status={r.status} daysLeft={r.daysLeft} />
                          </td>
                          {multi && <td className="whitespace-nowrap px-4 py-3 text-gray-600">{r.warehouse.name}</td>}
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-gray-900">{formatQty(r.quantity, r.product.unit || 'قطعة')}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">{formatCurrency(r.value)}</td>
                          <td className="px-4 py-3 text-left">
                            {r.status === 'expired' && (
                              <button
                                type="button"
                                onClick={() => setWriteOff(r)}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> إعدام
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Pager page={page} limit={PAGE} total={shown.length} onPage={setPage} />
            </section>
            <p className="text-xs text-gray-400">
              المنتجات التي تتتبع الصلاحية فقط. المنتهي لا يُباع في نقطة البيع؛ أرجعه للمورد من «مرتجع مورد» أو أعدمه من هنا.
            </p>
          </div>
        )}
      </div>

      <BatchActionModal
        action={writeOff ? 'writeOff' : null}
        batch={writeOff}
        productName={writeOff?.product.name ?? ''}
        unit={writeOff?.product.unit}
        companyId={companyId}
        onClose={() => setWriteOff(null)}
      />
    </>
  );
};

export default ExpiryReport;
