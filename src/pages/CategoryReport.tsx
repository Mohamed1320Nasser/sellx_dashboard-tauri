import React, { useState } from 'react';
import { PageHeader } from '../components/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { HeaderAction } from '../components/ui/HeaderAction';
import { formatCurrency, formatNumber } from '../utils';
import { formatQty } from '../utils/quantity';
import { exportReportToExcel, exportReportToPdf, type ReportColumn } from '../utils/reportExport';
import { useSessionAuthStore } from '../stores/sessionAuthStore';
import { reportService, type CategorySales, type CategorySalesRow } from '../services/reportService';
import { PeriodChoices, PeriodRange } from '../components/reports/PeriodPicker';
import { usePeriod } from '../components/reports/usePeriod';
import { CARD } from '../components/ui/historyRange';
import { Empty, LoadError, Loading, Th, Tile } from '../components/ui/DataParts';

const nameOf = (r: CategorySalesRow) => r.category?.name ?? 'بدون فئة';
const pct = (n: number) => `${n.toLocaleString('en', { maximumFractionDigits: 1 })}%`;

const COLUMNS: ReportColumn<CategorySalesRow>[] = [
  { header: 'الفئة', accessor: nameOf },
  { header: 'الفواتير', accessor: r => r.invoices, format: 'number' },
  { header: 'الكمية المباعة', accessor: r => r.qty, format: 'number' },
  { header: 'المبيعات', accessor: r => r.sales, format: 'currency' },
  { header: 'المرتجعات', accessor: r => r.returns, format: 'currency' },
  { header: 'صافي المبيعات', accessor: r => r.netSales, format: 'currency' },
  { header: 'التكلفة', accessor: r => r.cost, format: 'currency' },
  { header: 'الربح', accessor: r => r.profit, format: 'currency' },
  { header: 'الهامش %', accessor: r => r.margin, format: 'number' },
  { header: 'من المبيعات %', accessor: r => r.share, format: 'number' },
];

/** Which categories sell and which earn: sales, cost and profit per category for a period */
const CategoryReport: React.FC = () => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const companyName = (company as any)?.company?.name || (company as any)?.name;
  const period = usePeriod('month');
  const [from, to] = period.range;
  const [busy, setBusy] = useState<'pdf' | 'excel' | null>(null);

  const { data, isLoading, error, isFetching } = useQuery<CategorySales>({
    queryKey: ['report', 'category-sales', companyId, from, to],
    queryFn: () => reportService.categorySales(companyId, from, to),
    enabled: !!companyId && period.valid,
    placeholderData: keepPreviousData,
  });

  const best = data?.rows.length ? [...data.rows].sort((a, b) => b.profit - a.profit)[0] : null;

  const doExport = async (kind: 'pdf' | 'excel') => {
    if (!data?.rows.length) return;
    setBusy(kind);
    const meta = {
      title: 'مبيعات وأرباح الفئات',
      companyName,
      subtitle: period.label,
      summary: [
        { label: 'صافي المبيعات', value: formatCurrency(data.totals.netSales), emphasis: true },
        { label: 'الربح', value: formatCurrency(data.totals.profit) },
        { label: 'الهامش', value: pct(data.totals.margin) },
      ],
      fileName: 'مبيعات-وأرباح-الفئات',
    };
    try {
      if (kind === 'excel') await exportReportToExcel(data.rows, COLUMNS, meta);
      else await exportReportToPdf(data.rows, COLUMNS, meta);
    } catch {
      toast.error(kind === 'excel' ? 'تعذر تصدير ملف Excel' : 'تعذر تصدير ملف PDF');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="w-full space-y-5">
        <PageHeader title="مبيعات وأرباح الفئات" subtitle="كم باعت كل فئة وكم ربحت، بعد خصم الفاتورة وناقص المرتجعات.">
          <div className="flex flex-wrap items-center gap-2">
            <PeriodChoices period={period} />
            <HeaderAction icon={FileText} label="PDF" onClick={() => doExport('pdf')} busy={busy === 'pdf'} disabled={!data?.rows.length} />
            <HeaderAction icon={Download} label="Excel" onClick={() => doExport('excel')} busy={busy === 'excel'} disabled={!data?.rows.length} />
          </div>
        </PageHeader>

        <PeriodRange period={period} />

        {error ? (
          <LoadError />
        ) : isLoading || !data ? (
          <Loading />
        ) : (
          <div className={`space-y-5 ${isFetching ? 'opacity-70' : ''}`}>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile label="صافي المبيعات" value={formatCurrency(data.totals.netSales)} sub={period.label} />
              <Tile label="الربح" value={formatCurrency(data.totals.profit)} tone={data.totals.profit < 0 ? 'bad' : 'good'} sub={`هامش ${pct(data.totals.margin)}`} />
              <Tile label="المرتجعات" value={formatCurrency(data.totals.returns)} tone={data.totals.returns > 0 ? 'warn' : 'default'} sub="مخصومة من فئاتها" />
              <Tile label="الأكثر ربحاً" value={best ? nameOf(best) : '—'} sub={best ? `${formatCurrency(best.profit)} · هامش ${pct(best.margin)}` : 'لا مبيعات في الفترة'} />
            </div>

            <section className={`${CARD} overflow-hidden`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-3">
                <h2 className="text-sm font-semibold text-gray-900">{formatNumber(data.rows.length)} فئة</h2>
                <span className="text-xs text-gray-400">الأعلى مبيعاً أولاً</span>
              </div>
              {data.rows.length === 0 ? (
                <Empty text="لا توجد مبيعات في هذه الفترة" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="rtable w-full min-w-[52rem] text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <Th>الفئة</Th>
                        <Th>الفواتير</Th>
                        <Th>الكمية</Th>
                        <Th>صافي المبيعات</Th>
                        <Th>المرتجعات</Th>
                        <Th>التكلفة</Th>
                        <Th>الربح</Th>
                        <Th end>الهامش</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {data.rows.map(r => (
                        <tr key={r.category?.id ?? 'none'} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900">{nameOf(r)}</div>
                            <div className="mt-1 flex items-center gap-2">
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-gray-100">
                                <div className="h-full rounded-full bg-primary-500" style={{ width: `${Math.min(100, Math.max(0, r.share))}%` }} />
                              </div>
                              <span className="text-xs text-gray-500">{pct(r.share)} من المبيعات</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-700">{formatNumber(r.invoices)}</td>
                          <td className="px-4 py-3 text-gray-700">{formatQty(r.qty)}</td>
                          <td className="px-4 py-3 font-semibold text-gray-900">{formatCurrency(r.netSales)}</td>
                          <td className={`px-4 py-3 ${r.returns ? 'text-red-600' : 'text-gray-400'}`}>{r.returns ? formatCurrency(r.returns) : '—'}</td>
                          <td className="px-4 py-3 text-gray-700">{formatCurrency(r.cost)}</td>
                          <td className={`px-4 py-3 font-semibold ${r.profit < 0 ? 'text-red-600' : 'text-green-700'}`}>{formatCurrency(r.profit)}</td>
                          <td className="px-4 py-3 text-left text-gray-700">{pct(r.margin)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t-2 border-gray-200 bg-gray-50 font-semibold">
                      <tr>
                        <td className="px-4 py-3">الإجمالي</td>
                        <td className="px-4 py-3" />
                        <td className="px-4 py-3" />
                        <td className="px-4 py-3">{formatCurrency(data.totals.netSales)}</td>
                        <td className="px-4 py-3">{data.totals.returns ? formatCurrency(data.totals.returns) : '—'}</td>
                        <td className="px-4 py-3">{formatCurrency(data.totals.cost)}</td>
                        <td className="px-4 py-3">{formatCurrency(data.totals.profit)}</td>
                        <td className="px-4 py-3 text-left">{pct(data.totals.margin)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </section>
            <p className="text-xs text-gray-500">
              المبيعات بدون الضريبة وبعد توزيع خصم الفاتورة على أصنافها. التكلفة بسعر الشراء وقت البيع. للمخزون الحالي لكل فئة افتح «قيمة المخزون».
            </p>
          </div>
        )}
      </div>
    </>
  );
};

export default CategoryReport;
