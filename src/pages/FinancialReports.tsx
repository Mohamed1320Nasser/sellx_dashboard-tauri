import React, { useState } from 'react';
import { PageHeader } from '../components/ui';
import { FileSpreadsheet, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { HeaderAction } from '../components/ui/HeaderAction';
import { FinancialReportAnalytics } from '../components/financialReports';
import { PeriodChoices, PeriodRange } from '../components/reports/PeriodPicker';
import { usePeriod } from '../components/reports/usePeriod';
import { useProfitLossReport } from '../hooks/api/useFinancialReports';
import { useSessionAuthStore } from '../stores/sessionAuthStore';
import { formatCurrency } from '../utils';
import { exportReportToExcel, exportReportToPdf, type ReportColumn } from '../utils/reportExport';

type Row = { line: string; amount: number };
const COLUMNS: ReportColumn<Row>[] = [
  { header: 'البند', accessor: r => r.line },
  { header: 'المبلغ', accessor: r => r.amount, format: 'currency' },
];

/** The income statement for a period, from sales to net profit, and what its invoices brought in and still owe */
const FinancialReports: React.FC = () => {
  const { company } = useSessionAuthStore();
  const companyName = (company as any)?.company?.name || (company as any)?.name;
  const period = usePeriod('30');
  const [from, to] = period.range;
  const range = period.valid ? { startDate: from, endDate: to } : {};
  const { data } = useProfitLossReport(range);
  const [busy, setBusy] = useState<'pdf' | 'excel' | null>(null);

  const doExport = async (kind: 'pdf' | 'excel') => {
    const pl: any = data;
    if (!pl) return;
    const r = pl.revenue || {};
    const c = pl.costs || {};
    const p = pl.profit || {};
    const cash = pl.cashFlow || {};
    // the statement as it reads on screen; taken-off lines are negative
    const rows: Row[] = [
      { line: 'المبيعات', amount: r.totalRevenue || 0 },
      { line: 'المرتجعات', amount: -(r.totalReturns || 0) },
      ...(r.taxCollected ? [{ line: 'الضريبة المحصلة', amount: -r.taxCollected }] : []),
      { line: 'صافي المبيعات', amount: r.netRevenue || 0 },
      { line: 'تكلفة البضاعة المباعة', amount: -(c.costOfGoodsSold || 0) },
      { line: 'مجمل الربح', amount: p.grossProfit || 0 },
      { line: 'المصروفات', amount: -(c.operatingExpenses || 0) },
      { line: 'صافي الربح', amount: p.netProfit || 0 },
      { line: 'المحصّل من فواتير الفترة', amount: cash.salesReceived || 0 },
      { line: 'المتبقي على العملاء من فواتير الفترة', amount: cash.salesOutstanding || 0 },
      { line: 'المتبقي للموردين من فواتير الفترة', amount: cash.purchasesOutstanding || 0 },
    ];
    const meta = {
      title: 'قائمة الدخل',
      companyName,
      subtitle: period.label,
      summary: [
        { label: 'صافي المبيعات', value: formatCurrency(r.netRevenue || 0) },
        { label: 'صافي الربح', value: formatCurrency(p.netProfit || 0), emphasis: true },
      ],
      fileName: 'قائمة-الدخل',
    };
    setBusy(kind);
    try {
      if (kind === 'excel') await exportReportToExcel(rows, COLUMNS, meta);
      else await exportReportToPdf(rows, COLUMNS, meta);
    } catch {
      toast.error(kind === 'excel' ? 'تعذر تصدير ملف Excel' : 'تعذر تصدير ملف PDF');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="w-full space-y-5">
        <PageHeader title="التقارير المالية" subtitle="قائمة الدخل من المبيعات حتى صافي الربح، وما حصّلته فواتير الفترة وما بقي منها.">
          <div className="flex flex-wrap items-center gap-2">
            <PeriodChoices period={period} />
            <HeaderAction icon={FileText} label="PDF" onClick={() => doExport('pdf')} busy={busy === 'pdf'} disabled={!data} />
            <HeaderAction icon={FileSpreadsheet} label="Excel" onClick={() => doExport('excel')} busy={busy === 'excel'} disabled={!data} />
          </div>
        </PageHeader>

        <PeriodRange period={period} />

        {period.valid && <FinancialReportAnalytics filters={range} />}
      </div>
    </>
  );
};

export default FinancialReports;
