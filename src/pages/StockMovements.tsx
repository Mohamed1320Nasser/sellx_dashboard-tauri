import React, { useState, useMemo, useCallback } from 'react';
import { useWarehouses } from '../hooks/api/useWarehouses';
import { PageHeader } from '../components/ui';
import {
  Plus,
  Eye,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  BarChart3,
  PieChart,

  Package,
} from 'lucide-react';
import { DataTable, Modal } from '../components/ui';
import type { Column, TableFilter } from '../components/ui/DataTable';
import { DateRange } from '../components/filters';
import { useSessionAuthStore } from '../stores/sessionAuthStore';
import { useStockMovements, useCreateStockMovement } from '../hooks/api/useStockMovements';
import { StockMovementType } from '../types/business';
import { formatTableDate } from '../utils/dateUtils';
import StockMovementForm from '../components/forms/StockMovementForm';
import StockMovementDetailsModal from '../components/forms/StockMovementDetailsModal';
import StockMovementAnalytics from '../components/stockMovements/StockMovementAnalytics';
import { HeaderAction, HeaderDivider } from '../components/ui/HeaderAction';
import { movementType } from '../constants/stockMovementTypes';

const StockMovements: React.FC = () => {
  const { company } = useSessionAuthStore();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedMovement, setSelectedMovement] = useState<any>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState<DateRange>({ startDate: '', endDate: '' });

  // Get company ID
  const companyId = company?.companyId || 0;

  // API hooks
  const { data: movementsData, isLoading, error, refetch } = useStockMovements({
    companyId,
    page: currentPage,
    limit: pageSize,
    ...(searchTerm && { search: searchTerm }),
    ...(typeFilter && { type: typeFilter as StockMovementType }),
    ...(dateFilter.startDate && { startDate: dateFilter.startDate }),
    ...(dateFilter.endDate && { endDate: dateFilter.endDate }),
  });

  const createMovementMutation = useCreateStockMovement();

  // Computed values
  const movements = useMemo(() => (movementsData as any)?.data?.list || movementsData?.list || [], [movementsData]);
  const totalCount = (movementsData as any)?.data?.totalCount || movementsData?.totalCount || 0;


  const handleCreate = async (data: any) => {
    try {
      await createMovementMutation.mutateAsync(data);
      setShowCreateModal(false);
    } catch {
      // Error is handled by the mutation
    }
  };

  const handleView = (movement: any) => {
    setSelectedMovement(movement);
    setShowDetailsModal(true);
  };

  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const handleTypeFilter = useCallback((value: string) => {
    setTypeFilter(value);
    setCurrentPage(1);
  }, []);


  const { multi } = useWarehouses();
  // Filter options
  const typeOptions = useMemo(() => [
    { value: '', label: 'جميع الأنواع' },
    { value: StockMovementType.PURCHASE, label: 'شراء' },
    { value: StockMovementType.SALE, label: 'بيع' },
    { value: StockMovementType.ADJUSTMENT, label: 'تعديل' },
    { value: StockMovementType.RETURN, label: 'إرجاع' },
    { value: StockMovementType.STOCKTAKE, label: 'جرد' },
    ...(multi ? [{ value: StockMovementType.TRANSFER, label: 'تحويل' }] : []),
  ], [multi]);

  // Table filters configuration
  const tableFilters: TableFilter[] = useMemo(() => [
    {
      key: 'type',
      label: 'نوع الحركة',
      type: 'select',
      options: typeOptions,
      value: typeFilter,
      onChange: (value) => handleTypeFilter(value as string),
    },
  ], [typeOptions, typeFilter, handleTypeFilter]);

  // Check if company is available
  if (!companyId) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <AlertTriangle className="mx-auto h-12 w-12 text-red-400 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">خطأ في المصادقة</h2>
            <p className="text-gray-600">يرجى التأكد من تسجيل الدخول والانضمام لشركة</p>
            <p className="text-sm text-gray-500 mt-2">Company ID: {companyId}</p>
          </div>
        </div>
      </>
    );
  }

  // Show error message if there's an API error
  if (error) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <AlertTriangle className="mx-auto h-12 w-12 text-red-400 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">خطأ في تحميل البيانات</h2>
            <p className="text-gray-600">لا يمكن تحميل بيانات حركات المخزون</p>
            <p className="text-sm text-gray-500 mt-2">Error: {error?.message || 'Unknown error'}</p>
            <button 
              onClick={() => refetch()}
              className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      </>
    );
  }

  // Table columns
  const columns: Column<any>[] = [
    {
      key: 'product',
      label: 'المنتج',
      render: (movement: any) => (
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-500/30">
            <Package className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">{movement.product?.name}</p>
            <p className="text-sm text-gray-500">SKU: {movement.product?.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'نوع الحركة',
      render: (movement: any) => {
        const config = movementType(movement.type);
        const Icon = config.icon;
        return (
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${config.chip}`}>
            <Icon className="w-3 h-3 me-1" />
            {config.label}
          </span>
        );
      },
    },
    {
      key: 'quantity',
      label: 'الكمية',
      render: (movement: any) => {
        const quantity = movement.quantity;
        if (quantity > 0) {
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              <TrendingUp className="w-3 h-3 ml-1" />
              +{quantity}
            </span>
          );
        } else if (quantity < 0) {
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
              <TrendingDown className="w-3 h-3 ml-1" />
              {quantity}
            </span>
          );
        } else {
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
              <Minus className="w-3 h-3 ml-1" />
              {quantity}
            </span>
          );
        }
      },
    },
    {
      key: 'previousStock',
      mobile: "hide",
      label: 'المخزون السابق',
      render: (movement: any) => (
        <span className="text-gray-600">{movement.previousStock}</span>
      ),
    },
    {
      key: 'newStock',
      label: 'المخزون الجديد',
      render: (movement: any) => (
        <span className="text-gray-900 text-lg">{movement.newStock}</span>
      ),
    },
    {
      key: 'user',
      mobile: "hide",
      label: 'المستخدم',
      render: (movement: any) => (
        <span className="text-sm text-gray-600">{movement.user?.fullname}</span>
      ),
    },
    {
      key: 'createdAt',
      label: 'التاريخ',
      render: (movement: any) => (
        <div className="flex items-center text-gray-600">
          <span>{formatTableDate(movement.createdAt)}</span>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <PageHeader title="حركة المخزون" subtitle="إدارة وتتبع حركات المخزون والمنتجات">
          <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-0">
            <HeaderAction icon={showAnalytics ? BarChart3 : PieChart} label={showAnalytics ? 'إخفاء التحليلات' : 'عرض التحليلات'} onClick={() => setShowAnalytics(!showAnalytics)} />
            <HeaderAction icon={RefreshCw} label="تحديث" onClick={() => refetch()} iconOnly />
            <HeaderDivider />
            <HeaderAction icon={Plus} label="تعديل مخزون" onClick={() => setShowCreateModal(true)} tone="primary" />
          </div>
        </PageHeader>

        {/* Analytics Section */}
        {showAnalytics && (
          <StockMovementAnalytics filters={{
            type: typeFilter as StockMovementType | undefined,
            startDate: dateFilter.startDate,
            endDate: dateFilter.endDate
          }} />
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <AlertTriangle className="h-5 w-5 text-red-400" />
              </div>
              <div className="mr-3">
                <h3 className="text-sm font-medium text-red-800">خطأ في تحميل البيانات</h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>حدث خطأ في الخادم، يرجى المحاولة مرة أخرى</p>
                  <div className="mt-3 p-3 bg-yellow-50 rounded border border-yellow-200">
                    <p className="text-sm text-yellow-800">
                      <strong>تلميح:</strong> تأكد من تسجيل الدخول والانضمام لشركة لاستخدام حركات المخزون
                    </p>
                  </div>
                  <button
                    onClick={() => refetch()}
                    className="mt-2 text-sm font-medium text-red-800 hover:text-red-600 underline"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}


        {/* Movements Table */}
        <DataTable<any>
          title="جميع حركات المخزون"
          columns={columns}
          data={movements}
          loading={isLoading}
          searchPlaceholder="البحث في حركات المخزون (المنتج، المستخدم...)"
          onSearch={handleSearch}
          filters={tableFilters}
          dateRangeFilter={{
            value: dateFilter,
            onChange: setDateFilter,
          }}
          actions={[
            {
              icon: Eye,
              label: "عرض التفاصيل",
              onClick: (movement) => handleView(movement),
              variant: "primary",
            },
          ]}
          totalItems={totalCount}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          emptyMessage="لا توجد حركات مخزون حتى الآن"
        />
      </div>

      {/* Modals */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="تعديل مخزون منتج" size="lg">
        <StockMovementForm
          companyId={companyId}
          onSubmit={handleCreate}
          loading={createMovementMutation.isPending}
          onCancel={() => setShowCreateModal(false)}
        />
      </Modal>

      {showDetailsModal && selectedMovement && (
        <StockMovementDetailsModal
          isOpen={showDetailsModal}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedMovement(null);
          }}
          stockMovement={selectedMovement}
        />
      )}
    </>
  );
};

export default StockMovements;
