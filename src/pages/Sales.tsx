import React, { useState, useCallback, useMemo } from "react";
import { StatTile, PageHeader } from '../components/ui';
import { formatNumber } from '../utils';
import { useNavigate } from "react-router-dom";
import { Plus, Receipt, ShoppingCart, TrendingUp, Download, Eye, CheckCircle, Clock, AlertCircle, Package, User, Printer } from "lucide-react";
import { Button, DataTable, Badge } from "../components/ui";
import type { Column, TableFilter } from "../components/ui/DataTable";
import type { DateRange } from "../components/filters";
import { PermissionGuard } from "../components/common/PermissionGuard";
import { useSessionAuthStore } from "../stores/sessionAuthStore";
import {
  useSales,
  useGenerateReceipt,
} from "../hooks/api/useSales";
import { formatTableDate } from "../utils/dateUtils";
import { formatCurrency } from "../utils/currencyUtils";
import type { Sale, SalePaymentStatus } from "../types";
import { PrintReceiptPreview } from "../components/printer/PrintReceiptPreview";
import toast from "react-hot-toast";

// Removed schemas and types - now handled in SalesCreate page

// Removed ClientForm component - now handled in SalesCreate page

// Removed SaleItem interface - now handled in SalesCreate page

// Removed SaleForm component - now handled in dedicated SalesCreate page

const Sales: React.FC = () => {
  const navigate = useNavigate();
  const { company, user } = useSessionAuthStore();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  // a report can open the list already filtered: /sales?paymentStatus=UNPAID
  const [paymentStatusFilter, setPaymentStatusFilter] = useState(() => new URLSearchParams(window.location.search).get("paymentStatus") || "");
  const [additionalFeeFilter, setAdditionalFeeFilter] = useState("");
  const [dateRange, setDateRange] = useState<DateRange>({ startDate: "", endDate: "" });
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printableSale, setPrintableSale] = useState<any>(null);

  // API hooks
  const { data: salesData, isLoading } = useSales({
    companyId: company?.companyId || 0,
    page: currentPage,
    limit: pageSize,
    search: searchTerm,
    paymentMethod: paymentFilter || undefined,
    paymentStatus: paymentStatusFilter || undefined,
    additionalFeeFilter: additionalFeeFilter || undefined,
    startDate: dateRange.startDate || undefined,
    endDate: dateRange.endDate || undefined,
  });

  // Removed createMutation - now handled in SalesCreate page
  const generateReceiptMutation = useGenerateReceipt();

  // Table columns
  const columns: Column<Sale>[] = [
    {
      key: "receiptNumber",
      label: "رقم الفاتورة",
      render: (sale: Sale) => (
        <button
          type="button"
          onClick={() => navigate(`/sales/${sale.id}`)}
          className="flex items-center gap-2 whitespace-nowrap hover:underline"
          title="عرض الفاتورة"
        >
          <Receipt className="w-4 h-4 text-primary-500" />
          <span className="font-bold text-primary-600" dir="ltr">{(sale as any).receiptNumber || `#${sale.id}`}</span>
        </button>
      ),
    },
    {
      key: "client",
      label: "العميل",
      render: (sale: Sale) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-xs">
            {((sale as any).client?.name || "ع")[0]}
          </div>
          <span className="font-medium text-gray-900 text-sm">{(sale as any).client?.name || "عميل نقدي"}</span>
        </div>
      ),
    },
    {
      key: "items",
      mobile: "hide",
      label: "الأصناف",
      render: (sale: Sale) => (
        <div className="flex items-center gap-1 text-gray-600">
          <Package className="w-4 h-4" />
          <span className="font-medium">{(sale as any)._count?.items || (sale as any).items?.length || 0}</span>
        </div>
      ),
    },
    {
      key: "totalAmount",
      label: "المبلغ",
      render: (sale: Sale) => {
        const totalAmount = Number((sale as any).totalAmount) || 0;
        const paidAmount = Number((sale as any).paidAmount) || 0;
        const paymentStatus = sale.paymentStatus;

        return (
          <div>
            <span className="whitespace-nowrap font-bold text-gray-900">{formatCurrency(totalAmount)}</span>
            {paymentStatus !== 'PAID' && paidAmount > 0 && (
              <div className="whitespace-nowrap text-xs text-amber-600">
                مدفوع: {formatCurrency(paidAmount)}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "additionalFee",
      mobile: "hide",
      label: "رسوم إضافية",
      render: (sale: Sale) => {
        const additionalFee = Number((sale as any).additionalFee) || 0;
        const additionalFeeLabel = (sale as any).additionalFeeLabel;

        if (additionalFee === 0) {
          return <span className="text-gray-400 text-sm">-</span>;
        }

        return (
          <div className="text-sm">
            <div className="whitespace-nowrap font-semibold text-gray-900">{formatCurrency(additionalFee)}</div>
            {additionalFeeLabel && (
              <div className="text-xs text-gray-500">{additionalFeeLabel}</div>
            )}
          </div>
        );
      },
    },
    {
      key: "paymentMethod",
      label: "الدفع",
      render: (sale: Sale) => {
        const paymentMethod = (sale as any).paymentMethod;
        const methods: Record<string, { label: string; variant: 'primary' | 'success' | 'warning' }> = {
          CASH: { label: "نقدي", variant: "success" },
          CARD: { label: "بطاقة", variant: "primary" },
          MOBILE_WALLET: { label: "محفظة", variant: "primary" },
          BANK_TRANSFER: { label: "تحويل بنكي", variant: "primary" },
          CREDIT: { label: "آجل", variant: "warning" },
          SPLIT: { label: "مقسّم", variant: "primary" },
        };
        const method = methods[paymentMethod] || { label: paymentMethod, variant: "primary" as const };
        return <Badge variant={method.variant}>{method.label}</Badge>;
      },
    },
    {
      key: "paymentStatus",
      label: "الحالة",
      render: (sale: Sale) => {
        const paymentStatus = sale.paymentStatus;
        const statuses: Record<SalePaymentStatus, { label: string; variant: 'success' | 'warning' | 'error'; icon: React.ReactNode }> = {
          PAID: { label: "مدفوع", variant: "success", icon: <CheckCircle className="w-3 h-3 ml-1" /> },
          PARTIAL: { label: "جزئي", variant: "warning", icon: <Clock className="w-3 h-3 ml-1" /> },
          UNPAID: { label: "غير مدفوع", variant: "error", icon: <AlertCircle className="w-3 h-3 ml-1" /> },
        };
        const status = statuses[paymentStatus] || { label: paymentStatus, variant: "primary" as const, icon: null };
        return (
          <Badge variant={status.variant}>
            {status.icon}
            {status.label}
          </Badge>
        );
      },
    },
    {
      key: "user",
      mobile: "hide",
      label: "الموظف",
      render: (sale: Sale) => (
        <div className="flex items-center gap-1 text-gray-600 text-sm">
          <User className="w-3 h-3 flex-shrink-0" />
          <span className="max-w-[9rem] truncate whitespace-nowrap" title={(sale as any).user?.fullname}>{(sale as any).user?.fullname || "—"}</span>
        </div>
      ),
    },
    {
      key: "createdAt",
      label: "التاريخ",
      render: (sale: Sale) => (
        <div className="text-gray-600 text-sm">
          {formatTableDate((sale as any).saleDate || (sale as any).createdAt)}
        </div>
      ),
    },
  ];

  // Handlers
  // Removed handleCreate - now handled in SalesCreate page

  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const handlePaymentFilter = useCallback((value: string) => {
    setPaymentFilter(value);
    setCurrentPage(1);
  }, []);

  const handlePaymentStatusFilter = useCallback((value: string) => {
    setPaymentStatusFilter(value);
    setCurrentPage(1);
  }, []);

  const handleAdditionalFeeFilter = useCallback((value: string) => {
    setAdditionalFeeFilter(value);
    setCurrentPage(1);
  }, []);

  const paymentFilterOptions = [
    { value: "", label: "جميع الطرق" },
    { value: "CASH", label: "نقدي" },
    { value: "CARD", label: "بطاقة" },
    { value: "MOBILE_WALLET", label: "محفظة" },
    { value: "BANK_TRANSFER", label: "تحويل بنكي" },
    { value: "CREDIT", label: "آجل" },
    { value: "SPLIT", label: "مقسّم (أكثر من طريقة)" },
  ];

  const paymentStatusOptions = [
    { value: "", label: "جميع الحالات" },
    { value: "PAID", label: "مدفوع" },
    { value: "PARTIAL", label: "جزئي" },
    { value: "UNPAID", label: "غير مدفوع" },
  ];

  const additionalFeeFilterOptions = [
    { value: "", label: "الكل" },
    { value: "withFees", label: "برسوم" },
    { value: "noFees", label: "بدون رسوم" },
  ];

  // Table filters configuration
  const tableFilters: TableFilter[] = useMemo(() => [
    {
      key: 'paymentMethod',
      label: 'طريقة الدفع',
      type: 'select',
      options: paymentFilterOptions,
      value: paymentFilter,
      onChange: (value) => handlePaymentFilter(value as string),
    },
    {
      key: 'paymentStatus',
      label: 'حالة الدفع',
      type: 'select',
      options: paymentStatusOptions,
      value: paymentStatusFilter,
      onChange: (value) => handlePaymentStatusFilter(value as string),
    },
    {
      key: 'additionalFeeFilter',
      label: 'الرسوم الإضافية',
      type: 'select',
      options: additionalFeeFilterOptions,
      value: additionalFeeFilter,
      onChange: (value) => handleAdditionalFeeFilter(value as string),
    },
  ], [paymentFilter, handlePaymentFilter, paymentStatusFilter, handlePaymentStatusFilter, additionalFeeFilter, handleAdditionalFeeFilter]);

  const handleDateRangeChange = useCallback((range: DateRange) => {
    setDateRange(range);
    setCurrentPage(1);
  }, []);

  const handleClearFilters = useCallback(() => {
    setPaymentFilter("");
    setPaymentStatusFilter("");
    setAdditionalFeeFilter("");
    setDateRange({ startDate: "", endDate: "" });
    setCurrentPage(1);
  }, []);

  // Totals for everything matching the filters (from the server, not only this page)
  const salesList = (salesData as any)?.data?.list || [];
  const summary = (salesData as any)?.data?.summary;
  // a cashier without the owner's permission gets the totals of their own invoices only (the server decides)
  const ownTotals = summary?.scope === 'own';
  const totalSales = ownTotals ? summary?.count ?? 0 : (salesData as any)?.data?.totalCount || 0;
  const totalRevenue = summary?.totalAmount ?? 0;
  // null for cashiers: the server leaves profit out for them
  const showProfit = summary?.totalProfit !== null && summary?.totalProfit !== undefined;
  const totalProfit = summary?.totalProfit ?? 0;
  const totalAdditionalFees = summary?.additionalFee ?? 0;
  const paidSales = summary?.paidCount ?? 0;
  const partialSales = summary?.partialCount ?? 0;
  const unpaidSales = summary?.unpaidCount ?? 0;
  // the server counts returns taken back on these invoices
  const outstanding = (summary as any)?.remainingAmount ?? Math.max(0, (summary?.totalAmount ?? 0) - (summary?.paidAmount ?? 0));

  return (
    <>
      <div className="w-full space-y-6">
        {/* Header */}
        <PageHeader title="إدارة المبيعات" subtitle="إدارة عمليات البيع وإصدار الفواتير">
          <PermissionGuard permission="canCreateSales">
            <Button onClick={() => navigate('/sales/create')}>
              <Plus className="w-4 h-4 ml-2" />
              عملية بيع جديدة
            </Button>
          </PermissionGuard>
        </PageHeader>

        {/* Summary Cards - 2 rows, 3 cards each */}
        <div className="tile-row grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            index={0}
            label={ownTotals ? 'فواتيرك' : 'المبيعات'}
            icon={ShoppingCart}
            value={formatNumber(totalSales)}
            sub={`${formatNumber(paidSales)} مدفوعة بالكامل`}
            onClick={() => handlePaymentStatusFilter("")}
            active={!paymentStatusFilter}
          />
          <StatTile
            index={1}
            label={ownTotals ? 'إيراداتك' : 'الإيرادات'}
            icon={Receipt}
            value={formatCurrency(totalRevenue)}
            sub={totalAdditionalFees > 0 ? `منها رسوم إضافية ${formatCurrency(totalAdditionalFees)}` : 'بدون رسوم إضافية'}
          />
          {showProfit && (
            <StatTile index={2} icon={TrendingUp} label="الأرباح" value={formatCurrency(totalProfit)} tone={totalProfit < 0 ? 'bad' : 'good'} sub="التفاصيل في التقارير المالية" to="/financial-reports" />
          )}
          <StatTile
            index={3}
            label={ownTotals ? 'فواتيرك غير المدفوعة / الجزئية' : 'غير مدفوع / جزئي'}
            icon={AlertCircle}
            onClick={() => handlePaymentStatusFilter(paymentStatusFilter === "UNPAID" ? "" : "UNPAID")}
            active={paymentStatusFilter === "UNPAID"}
            value={`${formatNumber(unpaidSales)} / ${formatNumber(partialSales)}`}
            tone={outstanding > 0 ? 'warn' : 'default'}
            sub={outstanding > 0 ? `متبقي ${formatCurrency(outstanding)}` : 'لا يوجد متبقٍ'}
          />
        </div>

        {/* Sales Table with integrated search and filters */}
        <DataTable<Sale>
            rowHref={(r) => `/sales/${r.id}`}
          title="جميع المبيعات"
          columns={columns}
          data={salesData?.data?.list || []}
          loading={isLoading}
          searchPlaceholder="البحث في المبيعات (رقم الفاتورة، العميل...)"
          onSearch={handleSearch}
          filters={tableFilters}
          onClearFilters={handleClearFilters}
          dateRangeFilter={{
            value: dateRange,
            onChange: handleDateRangeChange,
          }}
          actions={[
            {
              icon: Eye,
              label: "عرض التفاصيل",
              onClick: (sale) => navigate(`/sales/${sale.id}`),
              variant: "primary",
            },
            {
              icon: Download,
              label: "تحميل PDF",
              onClick: (sale) => {
                generateReceiptMutation.mutate({
                  saleId: sale.id,
                  companyId: company?.companyId || 0
                });
              },
              variant: "success",
            },
            {
              icon: Printer,
              label: "طباعة الفاتورة",
              onClick: (sale) => {
                setPrintableSale(sale);
                setShowPrintModal(true);
              },
              variant: "primary",
            },
          ]}
          totalItems={salesData?.data?.totalCount || 0}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          emptyMessage="لا توجد مبيعات حتى الآن"
        />

        {/* Create Sale Modal removed - now using dedicated SalesCreate page */}

        {/* Print Receipt Preview Modal */}
        {printableSale && (
          <PrintReceiptPreview
            sale={printableSale}
            companyId={company?.companyId || company?.id || 0}
            cashier={user || { name: 'Cashier' }}
            isOpen={showPrintModal}
            onClose={() => {
              setShowPrintModal(false);
              setPrintableSale(null);
            }}
          />
        )}
      </div>
    </>
  );
};

export default Sales;
