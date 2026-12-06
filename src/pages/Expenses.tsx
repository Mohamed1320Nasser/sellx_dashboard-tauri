import React, { useState, useCallback, useMemo } from "react";
import { PageHeader } from '../components/ui';
import { useNavigate } from "react-router-dom";
import { Plus, Edit, Trash2, Receipt, Eye, DollarSign, Calendar } from "lucide-react";
import { formatCurrency } from "../utils";
import { Button, DataTable, Badge, ConfirmDialog } from "../components/ui";
import type { Column, TableFilter } from "../components/ui/DataTable";
import { PermissionGuard } from "../components/common/PermissionGuard";
import { useSessionAuthStore } from "../stores/sessionAuthStore";
import { usePermissionStore } from "../stores/permissionStore";
import {
  useExpenses,
  useDeleteExpense,
  useExpenseSummary,
} from "../hooks/api/useExpenses";
import { toLocalDay } from "../utils/dateUtils";
import { useExpenseCategories } from "../hooks/api/useExpenseCategories";
import type { Expense } from "../types";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Tile } from "../components/ui/DataParts";

const Expenses: React.FC = () => {
  const navigate = useNavigate();
  const { company } = useSessionAuthStore();
  const { hasPermission } = usePermissionStore();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    expense: Expense | null;
  }>({ isOpen: false, expense: null });

  // API hooks
  const { data: expensesData, isLoading } = useExpenses({
    companyId: company?.companyId || company?.company?.id || 0,
    page: currentPage,
    limit: pageSize,
    search: searchTerm,
    categoryId: selectedCategory || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const { data: categoriesData } = useExpenseCategories({
    companyId: company?.companyId || company?.company?.id || 0,
    includeInactive: false,
  });

  // This month so far, whatever the table is filtered by
  const today = new Date();
  const { data: monthSummary } = useExpenseSummary({
    companyId: company?.companyId || company?.company?.id || 0,
    startDate: toLocalDay(new Date(today.getFullYear(), today.getMonth(), 1)),
    endDate: toLocalDay(today),
  });

  const deleteMutation = useDeleteExpense();

  // Table columns
  const columns: Column<Expense>[] = [
    {
      key: "expenseNumber",
      label: "رقم المصروف",
      render: (expense: Expense) => (
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-red-500/30">
            <Receipt className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">{expense.expenseNumber}</p>
            <p className="text-sm text-gray-500">{expense.title}</p>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      label: "التصنيف",
      render: (expense: Expense) => (
        <Badge variant="primary" style={{ backgroundColor: expense.category?.color }}>
          {expense.category?.name || "غير محدد"}
        </Badge>
      ),
    },
    {
      key: "amount",
      label: "المبلغ",
      render: (expense: Expense) => (
        <span className="whitespace-nowrap font-semibold text-gray-900">{formatCurrency(expense.amount)}</span>
      ),
    },
    {
      key: "expenseDate",
      label: "التاريخ",
      render: (expense: Expense) => (
        <span className="text-gray-600">
          {format(new Date(expense.expenseDate), "d MMMM yyyy", { locale: ar })}
        </span>
      ),
    },
    {
      key: "user",
      mobile: "hide",
      label: "المستخدم",
      render: (expense: Expense) => (
        <span className="text-gray-700">{expense.user?.fullname || "-"}</span>
      ),
    },
  ];

  // Handlers
  const handleDelete = (expense: Expense) => {
    setDeleteConfirm({ isOpen: true, expense });
  };

  const confirmDelete = () => {
    if (deleteConfirm.expense) {
      deleteMutation.mutate({
        id: deleteConfirm.expense.id,
        companyId: company?.companyId || company?.company?.id || 0,
      });
      setDeleteConfirm({ isOpen: false, expense: null });
    }
  };

  const cancelDelete = () => {
    setDeleteConfirm({ isOpen: false, expense: null });
  };

  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const handleCategoryFilter = useCallback((value: string) => {
    setSelectedCategory(value);
    setCurrentPage(1);
  }, []);

  const categoryOptions = useMemo(() => [
    { value: "", label: "جميع التصنيفات" },
    ...(categoriesData?.data?.map((category) => ({
      value: category.id,
      label: category.name,
    })) || []),
  ], [categoriesData]);

  // Table filters configuration
  const tableFilters: TableFilter[] = useMemo(() => [
    {
      key: 'category',
      label: 'التصنيف',
      type: 'select',
      options: categoryOptions,
      value: selectedCategory,
      onChange: (value) => handleCategoryFilter(value as string),
    },
    {
      key: 'startDate',
      label: 'من تاريخ',
      type: 'date',
      value: startDate,
      onChange: (value) => {
        setStartDate(value as string);
        setCurrentPage(1);
      },
    },
    {
      key: 'endDate',
      label: 'إلى تاريخ',
      type: 'date',
      value: endDate,
      onChange: (value) => {
        setEndDate(value as string);
        setCurrentPage(1);
      },
    },
  ], [categoryOptions, selectedCategory, startDate, endDate, handleCategoryFilter]);

  const handleClearFilters = useCallback(() => {
    setSelectedCategory("");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  }, []);

  // Calculate summary stats
  const totalExpenses = (expensesData as any)?.data?.totalCount || 0;
  const totalAmount = (expensesData as any)?.data?.totalAmount || 0;
  const filtered = !!(searchTerm || selectedCategory || startDate || endDate);

  return (
    <>
      <div className="w-full space-y-6">
        {/* Header */}
        <PageHeader title="إدارة المصروفات" subtitle="تتبع وإدارة مصروفات الشركة">
          <PermissionGuard permission="canManageExpenses">
            <Button onClick={() => navigate('/expenses/create')}>
              <Plus className="w-4 h-4 ml-2" />
              إضافة مصروف جديد
            </Button>
          </PermissionGuard>
        </PageHeader>

        <div className="tile-row grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Tile index={0} icon={Receipt} label="عدد المصروفات" value={totalExpenses} sub={filtered ? "حسب البحث والفلاتر" : "كل الفترات"} />
          <Tile index={1} icon={DollarSign} iconTone="bad" label="إجمالي المبالغ" value={formatCurrency(totalAmount)} sub={filtered ? "حسب البحث والفلاتر" : "كل الفترات"} />
          <Tile index={2} icon={Calendar} label="مصروفات هذا الشهر" value={formatCurrency(monthSummary?.data?.totalAmount ?? 0)} sub={`${monthSummary?.data?.totalCount ?? 0} مصروف منذ أول الشهر`} />
        </div>

        {/* Expenses Table with integrated search and filters */}
        <DataTable<Expense>
            rowHref={(r) => `/expenses/${r.id}`}
          title="جميع المصروفات"
          columns={columns}
          data={expensesData?.data?.list || []}
          loading={isLoading}
          searchPlaceholder="البحث في المصروفات (العنوان، الوصف...)"
          onSearch={handleSearch}
          filters={tableFilters}
          onClearFilters={handleClearFilters}
          actions={[
            {
              icon: Eye,
              label: "عرض التفاصيل",
              onClick: (expense) => navigate(`/expenses/${expense.id}`),
              variant: "primary",
            },
            {
              icon: Edit,
              label: "تعديل المصروف",
              onClick: (expense) => navigate(`/expenses/${expense.id}/edit`),
              variant: "primary",
              show: () => hasPermission("canManageExpenses"),
            },
            {
              icon: Trash2,
              label: "حذف المصروف",
              onClick: (expense) => handleDelete(expense),
              variant: "danger",
              show: () => hasPermission("canManageExpenses"),
            },
          ]}
          totalItems={expensesData?.data?.totalCount || 0}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          emptyMessage="لا توجد مصروفات حتى الآن. قم بإضافة مصروف جديد للبدء!"
        />

        {/* Delete Confirmation Dialog */}
        <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          onClose={cancelDelete}
          onConfirm={confirmDelete}
          title="تأكيد الحذف"
          message={`هل أنت متأكد من حذف المصروف "${deleteConfirm.expense?.title}"؟ لا يمكن التراجع عن هذا الإجراء.`}
          confirmText="حذف"
          cancelText="إلغاء"
          type="danger"
          isLoading={deleteMutation.isPending}
        />
      </div>
    </>
  );
};

export default Expenses;
