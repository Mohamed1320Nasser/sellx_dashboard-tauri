import React from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calculator,
  ClipboardList,
  Folder,
  Hourglass,
  PackageSearch,
  Receipt,
  ShoppingBasket,
  Users,
  Warehouse,
  type LucideIcon, Percent, SlidersHorizontal, CalendarClock } from 'lucide-react';
import { usePermissionStore } from '../stores/permissionStore';

interface ReportCard {
  title: string;
  description: string;
  icon: LucideIcon;
  to?: string;
  permission?: 'canViewFinancialReports' | 'canViewAnalytics';
}

const GROUPS: { title: string; items: ReportCard[] }[] = [
  {
    title: 'اليومية',
    items: [
      { title: 'تقرير نهاية اليوم', description: 'مبيعات اليوم، الداخل والخارج بكل طريقة دفع، الأدراج وفروقها، والأصناف المباعة. جاهز للطباعة.', icon: ClipboardList, to: '/reports/end-of-day', permission: 'canViewFinancialReports' },
    ],
  },
  {
    title: 'المبيعات والفريق',
    items: [
      { title: 'مبيعات وأرباح الفئات', description: 'كم باعت كل فئة وكم ربحت لأي فترة، بعد الخصم والمرتجعات.', icon: Folder, to: '/category-report', permission: 'canViewFinancialReports' },
      { title: 'المبيعات حسب الكاشير', description: 'مبيعات كل كاشير وفواتيره ومرتجعاته وفروق ورديته لأي فترة.', icon: Users, to: '/reports/sales-by-cashier', permission: 'canViewFinancialReports' },
      { title: 'عمولات البائعين', description: 'عمولة كل بائع في الشهر بالنسب التي يحددها صاحب المحل، بعد الخصم والمرتجعات.', icon: Percent, to: '/commissions', permission: 'canViewFinancialReports' },
      { title: 'التحليلات', description: 'اتجاه المبيعات عبر الأيام والشهور، وأفضل المنتجات والعملاء.', icon: BarChart3, to: '/analytics', permission: 'canViewAnalytics' },
    ],
  },
  {
    title: 'المالية',
    items: [
      { title: 'التقارير المالية', description: 'قائمة الدخل حتى صافي الربح، والمحصّل والمستحق من فواتير الفترة.', icon: Calculator, to: '/financial-reports', permission: 'canViewFinancialReports' },
      { title: 'أعمار الديون', description: 'ما على العملاء وما علينا للموردين، مقسماً حسب العمر والتأخير.', icon: Hourglass, to: '/reports/receivables-aging', permission: 'canViewFinancialReports' },
    ],
  },
  {
    title: 'المخزون',
    items: [
      { title: 'قيمة المخزون', description: 'قيمة البضاعة الموجودة بسعر التكلفة وبسعر البيع، لكل فئة ومخزن.', icon: Warehouse, to: '/reports/stock-valuation', permission: 'canViewFinancialReports' },
      { title: 'الأصناف الراكدة', description: 'أصناف لم تُبع منذ مدة، والفلوس المحبوسة فيها.', icon: PackageSearch, to: '/reports/slow-moving', permission: 'canViewFinancialReports' },
      { title: 'الصلاحية', description: 'المنتهي وما ينتهي قريباً، بقيمته: بِع الأقرب أولاً وأرجع أو أعدم المنتهي.', icon: CalendarClock, to: '/reports/expiry', permission: 'canViewFinancialReports' },
      { title: 'تقرير إعادة الطلب', description: 'ماذا تشتري وكم، ومن أي مورد، حسب سرعة البيع والحد الأدنى.', icon: ShoppingBasket, to: '/reports/reorder', permission: 'canViewFinancialReports' },
    ],
  },
  {
    title: 'تقرير مخصص',
    items: [
      { title: 'منشئ التقارير', description: 'اختر المصدر والأعمدة والفترة والتجميع، واحفظ تقريرك ليفتح بضغطة.', icon: SlidersHorizontal, to: '/reports/builder', permission: 'canViewFinancialReports' },
    ],
  },
];

/** Every report in one place; the ones not built yet are marked "soon" */
const Reports: React.FC = () => {
  const can = usePermissionStore(s => s.hasPermission);
  return (
    <>
      <div className="w-full space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
            <Receipt className="h-6 w-6 text-primary-600" /> كل التقارير
          </h1>
          <p className="mt-1 text-sm text-gray-600">كل تقرير يستخدم نفس حسابات لوحة التحكم، فالأرقام واحدة في كل مكان</p>
        </div>
        {GROUPS.map(group => {
          const items = group.items.filter(i => !i.permission || can(i.permission));
          if (!items.length) return null;
          return (
            <section key={group.title}>
              <h2 className="mb-3 text-sm font-semibold text-gray-500">{group.title}</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {items.map(item => {
                  const Icon = item.icon;
                  const body = (
                    <>
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.to ? 'bg-primary-50 text-primary-600' : 'bg-gray-100 text-gray-400'}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className={`flex items-center gap-2 font-semibold ${item.to ? 'text-gray-900' : 'text-gray-500'}`}>
                          {item.title}
                          {!item.to && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">قريباً</span>}
                        </p>
                        <p className="mt-1 text-sm leading-6 text-gray-500">{item.description}</p>
                      </div>
                    </>
                  );
                  return item.to ? (
                    <Link key={item.title} to={item.to} className="flex gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-primary-300 hover:shadow">
                      {body}
                    </Link>
                  ) : (
                    <div key={item.title} className="flex gap-3 rounded-2xl border border-dashed border-gray-200 bg-gray-50/60 p-4" aria-disabled>
                      {body}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
};

export default Reports;
