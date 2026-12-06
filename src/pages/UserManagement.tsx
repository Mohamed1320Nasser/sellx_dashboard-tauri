import React, { useState } from "react";
import { PageHeader } from '../components/ui';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { Plus, Edit, Trash2, UserCheck, UserX, User as UserIcon, Mail, Phone, Calendar } from "lucide-react";
import { Button, Modal, Input, Select, DataTable, Badge, Toggle } from "../components/ui";
import type { Column } from "../components/ui/DataTable";
import { CompanyUserForm } from "../components/forms";
import { PermissionGuard } from "../components/common/PermissionGuard";
import { useSessionAuthStore } from "../stores/sessionAuthStore";
import { usePermissionStore } from "../stores/permissionStore";
import { getRoleDisplayName } from "../utils/permissions";
import {
  useCompanyUsers,
  useCreateCompanyUser,
  useUpdateCompanyUser,
  useToggleUserStatus,
  useRemoveUser,
} from "../hooks/api/useUsers";
import { Tile } from "../components/ui/DataParts";

const UserManagement: React.FC = () => {
  const { company, user } = useSessionAuthStore();
  const { hasPermission } = usePermissionStore();
  const myRole = usePermissionStore((s) => s.role);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [toRemove, setToRemove] = useState<any>(null);
  const [editingUser, setEditingUser] = useState<any>(null);

  // API hooks
  // Don't make API call if companyId is 0 or invalid
  const shouldFetch = company?.companyId && company.companyId > 0;

  const { data: usersData, isLoading, error } = useCompanyUsers({
    companyId: company?.companyId || 0,
    page: currentPage,
    limit: pageSize,
    search: searchTerm,
    role: roleFilter ? (roleFilter as "CASHIER" | "MANAGER" | "ADMIN") : undefined,
  });

  const createMutation = useCreateCompanyUser();
  const updateMutation = useUpdateCompanyUser();
  const toggleStatusMutation = useToggleUserStatus();
  const removeMutation = useRemoveUser();

  // Show message if company ID is invalid
  if (!shouldFetch) {
    return (
      <>
        <div className="w-full space-y-6">
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              لا يمكن تحميل بيانات المستخدمين
            </h2>
            <p className="text-gray-600">
              يرجى التأكد من تسجيل الدخول بحساب شركة صحيح
            </p>
            <p className="text-sm text-gray-500 mt-2">
              Company ID: {company?.companyId || "غير محدد"}
            </p>
          </div>
        </div>
      </>
    );
  }

  // Show error message if API call failed
  if (error) {
    return (
      <>
        <div className="w-full space-y-6">
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold text-red-600 mb-2">
              خطأ في تحميل بيانات المستخدمين
            </h2>
            <p className="text-gray-600">
              {error instanceof Error ? error.message : "حدث خطأ غير متوقع"}
            </p>
          </div>
        </div>
      </>
    );
  }

  // Table columns
  const columns: Column<any>[] = [
    {
      key: "fullname",
      label: "اسم المستخدم",
      render: (record: any) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-semibold shadow-lg shadow-primary-500/30">
            {(record.user?.fullname || "U")[0].toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-gray-900">{record.user?.fullname || "غير محدد"}</p>
            <div className="flex items-center gap-1 text-sm text-gray-500">
              <Mail className="w-3 h-3" />
              <span>{record.user?.email}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "phone",
      label: "رقم الهاتف",
      render: (record: any) => (
        <div className="flex items-center gap-2 text-gray-600">
          <Phone className="w-4 h-4 text-gray-400" />
          <span>{record.user?.phone || "غير محدد"}</span>
        </div>
      ),
    },
    {
      key: "role",
      label: "الدور",
      render: (record: any) => {
        const role = record.role;
        const roleColors: Record<string, 'primary' | 'success' | 'warning'> = {
          ADMIN: "warning",
          MANAGER: "primary",
          CASHIER: "success",
        };
        return (
          <Badge variant={roleColors[role] || "primary"}>
            {getRoleDisplayName(role as any)}
          </Badge>
        );
      },
    },
    {
      key: "showCost",
      mobile: "hide",
      label: "التكلفة والأرباح",
      render: (record: any) =>
        record.role === "CASHIER" ? (
          <div className="flex items-center gap-2" title="سعر الشراء والربح في المنتجات والفواتير والتقارير">
            <Toggle
              enabled={!!record.showCost}
              disabled={myRole !== "ADMIN" || updateMutation.isPending}
              onChange={(v) =>
                updateMutation.mutate({ userId: Number(record.user?.id), data: { companyId: company?.companyId, showCost: v } })
              }
            />
            <span className={`text-xs ${record.showCost ? "text-amber-700" : "text-gray-500"}`}>
              {record.showCost ? "يراها" : "مخفية"}
            </span>
          </div>
        ) : (
          <span className="text-xs text-gray-400">يراها دائمًا</span>
        ),
    },
    {
      key: "showDashboard",
      mobile: "hide",
      label: "لوحة التحكم",
      render: (record: any) =>
        record.role === "CASHIER" ? (
          <div className="flex items-center gap-2" title="مبيعات المحل كله ونموها ومشترياته ومستحقات العملاء على لوحة التحكم">
            <Toggle
              enabled={!!record.showDashboard}
              disabled={myRole !== "ADMIN" || updateMutation.isPending}
              onChange={(v) =>
                updateMutation.mutate({ userId: Number(record.user?.id), data: { companyId: company?.companyId, showDashboard: v } })
              }
            />
            <span className={`text-xs ${record.showDashboard ? "text-amber-700" : "text-gray-500"}`}>
              {record.showDashboard ? "المحل كله" : "يومه فقط"}
            </span>
          </div>
        ) : (
          <span className="text-xs text-gray-400">المحل كله</span>
        ),
    },
    {
      key: "maxDiscount",
      mobile: "hide",
      label: "أقصى خصم",
      render: (record: any) => {
        if (record.role !== "CASHIER") return <span className="text-xs text-gray-400">بلا حد</span>;
        const current = Number(record.maxDiscount ?? 10);
        const presets = [0, 5, 10, 15, 20, 30, 50, 100];
        const values = presets.includes(current) ? presets : [...presets, current].sort((a, b) => a - b);
        return (
          <div className="w-28" title="أكبر خصم على الفاتورة يقدر الكاشير يعمله بنفسه. الأكبر منه يحتاج مدير">
            <Select
              options={values.map((v) => ({ value: String(v), label: v === 0 ? "ممنوع" : v === 100 ? "بلا حد" : `${v}%` }))}
              value={String(current)}
              disabled={myRole !== "ADMIN" || updateMutation.isPending}
              onChange={(v) =>
                updateMutation.mutate({ userId: Number(record.user?.id), data: { companyId: company?.companyId, maxDiscount: Number(v) } })
              }
            />
          </div>
        );
      },
    },
    {
      key: "isActive",
      label: "الحالة",
      render: (record: any) => (
        <Badge variant={record.isActive ? "success" : "error"}>
          {record.isActive ? "نشط" : "غير نشط"}
        </Badge>
      ),
    },
    {
      key: "createdAt",
      mobile: "hide",
      label: "تاريخ الانضمام",
      render: (record: any) => (
        <div className="flex items-center gap-2 text-gray-600">
          <Calendar className="w-4 h-4" />
          <span>
            {record.createdAt
              ? new Date(record.createdAt).toLocaleDateString("ar-EG-u-nu-latn", {
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  calendar: "gregory"
                })
              : "غير محدد"
            }
          </span>
        </div>
      ),
    },
  ];

  // Handlers
  const handleCreate = (data: any) => {
    createMutation.mutate(data, {
      onSuccess: () => {
        setShowCreateModal(false);
      },
    });
  };

  const handleUpdate = (data: any) => {
    if (editingUser) {
      updateMutation.mutate(
        { userId: editingUser.id, data },
        {
          onSuccess: () => {
            setEditingUser(null);
          },
        }
      );
    }
  };

  const handleToggleStatus = (user: any, activate: boolean) => {
    toggleStatusMutation.mutate({
      userId: user.user?.id || user.id,
      companyId: company?.companyId || 0,
      action: activate ? "activate" : "deactivate",
    });
  };

  const handleRemoveUser = (user: any) => setToRemove(user);
  const confirmRemove = () => {
    if (!toRemove) return;
    removeMutation.mutate(
      { userId: toRemove.user?.id || toRemove.id, companyId: company?.companyId || 0 },
      { onSuccess: () => setToRemove(null) }
    );
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleRoleFilter = (value: string) => {
    setRoleFilter(value);
    setCurrentPage(1);
  };

  const roleOptions = [
    { value: "", label: "جميع الأدوار" },
    { value: "CASHIER", label: "كاشير" },
    { value: "MANAGER", label: "مدير" },
    { value: "ADMIN", label: "مدير شركة" },
  ];

  // Calculate summary stats
  const totalUsers = usersData?.data?.totalCount || 0;
  const seats = usersData?.data?.seats;
  const full = !!seats && seats.used >= seats.max;
  const activeUsers = (usersData?.data?.list || []).filter(
    (u: any) => u.isActive
  ).length || 0;

  return (
    <>
      <div className="w-full space-y-6">
        {/* Header */}
        <PageHeader title="إدارة المستخدمين" subtitle="إدارة مستخدمي الشركة وصلاحياتهم">
          <PermissionGuard permission="canCreateUsers">
            <div className="flex items-center gap-3">
              {seats && (
                <span className={`text-sm ${full ? "font-medium text-amber-700" : "text-gray-500"}`}>
                  {seats.used} من {seats.max} مستخدمين{full ? " · الحد الأقصى" : ""}
                </span>
              )}
              <Button
                onClick={() => setShowCreateModal(true)}
                disabled={full}
                title={full ? `الحد الأقصى ${seats?.max} مستخدمين نشطين. أوقف أو احذف مستخدماً لإضافة آخر` : undefined}
              >
                <Plus className="w-4 h-4 ml-2" />
                إضافة مستخدم جديد
              </Button>
            </div>
          </PermissionGuard>
        </PageHeader>

        <div className="tile-row grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Tile index={0} icon={UserCheck} label="إجمالي المستخدمين" value={totalUsers} />
          <Tile index={1} icon={UserCheck} tone="good" label="المستخدمون النشطون" value={activeUsers} />
          <Tile index={2} icon={UserX} tone={totalUsers - activeUsers > 0 ? "bad" : "default"} label="المستخدمون غير النشطين" value={totalUsers - activeUsers} />
        </div>

        {/* Users Table with integrated search */}
        <DataTable<any>
          title="جميع المستخدمين"
          columns={columns}
          data={usersData?.data?.list || []}
          loading={isLoading}
          searchPlaceholder="البحث في المستخدمين (الاسم، البريد الإلكتروني، رقم الهاتف...)"
          onSearch={(value) => {
            setSearchTerm(value);
            setCurrentPage(1);
          }}
          actions={[
            {
              icon: Edit,
              label: "تعديل المستخدم",
              onClick: (record) => setEditingUser(record),
              variant: "primary",
              show: () => hasPermission("canEditUsers"),
            },
            {
              icon: UserX,
              label: "تعطيل/تفعيل",
              onClick: (record) => handleToggleStatus(record, !record.isActive),
              variant: "warning",
              show: () => hasPermission("canEditUsers"),
            },
            {
              icon: Trash2,
              label: "حذف المستخدم",
              onClick: (record) => handleRemoveUser(record),
              variant: "danger",
              show: () => hasPermission("canDeleteUsers"),
            },
          ]}
          totalItems={usersData?.data?.totalCount || 0}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          emptyMessage="لا يوجد مستخدمون حتى الآن. قم بإضافة مستخدم جديد للبدء!"
        />

        {/* Create Modal */}
        <Modal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          title="إضافة مستخدم جديد"
        >
          <CompanyUserForm
            companyId={company?.companyId || 0}
            onSubmit={handleCreate}
            loading={createMutation.isPending}
            onCancel={() => setShowCreateModal(false)}
          />
        </Modal>

        {/* Edit Modal */}
        <Modal
          isOpen={!!editingUser}
          onClose={() => setEditingUser(null)}
          title="تعديل المستخدم"
        >
          {editingUser && (
            <CompanyUserForm
              companyId={company?.companyId || 0}
              onSubmit={handleUpdate}
              loading={updateMutation.isPending}
              onCancel={() => setEditingUser(null)}
              isEdit={true}
              initialData={{
                fullname: editingUser.user?.fullname || editingUser.fullname,
                email: editingUser.user?.email || editingUser.email,
                phone: editingUser.user?.phone || editingUser.phone,
                role: editingUser.role,
              }}
            />
          )}
        </Modal>
      </div>
      <ConfirmDialog
        isOpen={!!toRemove}
        onClose={() => setToRemove(null)}
        onConfirm={confirmRemove}
        title="إزالة المستخدم"
        message={`هل تريد إزالة «${toRemove?.user?.fullname || toRemove?.fullname || ''}» من المتجر؟ لن يستطيع الدخول بعد ذلك.`}
        confirmText="إزالة"
        isLoading={removeMutation.isPending}
      />
    </>
  );
};

export default UserManagement;
