import {
  Archive,
  BarChart3,
  BellRing,
  Bot,
  Building2,
  Calculator,
  Calendar,
  ClipboardCheck,
  Clock,
  CloudOff,
  CreditCard,
  DollarSign,
  FileCheck,
  FileText,
  Folder,
  History,
  Landmark,
  LayoutDashboard,
  MonitorSmartphone,
  Package,
  Percent,
  Printer,
  Receipt,
  RotateCcw,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Tags,
  TrendingUp,
  Truck,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import type { UserPermissions } from '../stores/permissionStore';

export type Perm = keyof UserPermissions;

export interface PageDef {
  /** the page's name: the same in the sidebar, the header and the search */
  title: string;
  /** who may open it; null = any signed-in user */
  permission: Perm | null;
  icon?: LucideIcon;
  /** extra words the search (Ctrl+K) matches */
  words?: string;
}

/**
 * Every page of the app, once. The sidebar, the header title, the page guard and the search all read
 * from here, so a page's name and who may open it never disagree. Keys may hold ":id".
 */
export const PAGES: Record<string, PageDef> = {
  '/': { title: 'لوحة التحكم', permission: 'canViewDashboard', icon: LayoutDashboard },
  // rule-based (every shop); the sparkle is kept for the AI add-on only
  '/alerts': { title: 'التنبيهات', permission: 'canViewAnalytics', icon: BellRing, words: 'تنبيهات ذكية نواقص متأخرات تكرار' },
  // AI add-on: shown in the menu only for shops that have it
  '/assistant': { title: 'المساعد الذكي', permission: 'canViewAnalytics', icon: Bot, words: 'ذكاء اصطناعي اسأل محلك ملخص يومي AI' },

  // sales
  '/sales/create': { title: 'نقطة البيع', permission: 'canCreateSales', icon: MonitorSmartphone, words: 'فاتوره بيع جديده كاشير' },
  '/sales': { title: 'فواتير البيع', permission: 'canViewSales', icon: Receipt, words: 'فواتير' },
  '/sales/:id': { title: 'فاتورة بيع', permission: 'canViewSales' },
  '/quotes/create': { title: 'عرض سعر جديد', permission: 'canCreateQuotes', words: 'عرض سعر' },
  '/quotes/:id/edit': { title: 'تعديل عرض سعر', permission: 'canEditQuotes' },
  '/quotes': { title: 'عروض الأسعار', permission: 'canViewQuotes', icon: FileText },
  '/quotes/:id': { title: 'عرض سعر', permission: 'canViewQuotes' },
  '/returns/create': { title: 'مرتجع جديد', permission: 'canCreateReturns' },
  '/returns': { title: 'مرتجعات المبيعات', permission: 'canViewReturns', icon: RotateCcw, words: 'مرتجع' },
  '/returns/:id': { title: 'مرتجع مبيعات', permission: 'canViewReturns' },
  '/clients': { title: 'العملاء', permission: 'canViewClients', icon: UserPlus },
  '/clients/:id/statement': { title: 'كشف حساب عميل', permission: 'canViewClients' },
  '/cash-registers': { title: 'صناديق النقد', permission: 'canViewSales', icon: DollarSign, words: 'درج' },
  '/shifts': { title: 'الورديات', permission: 'canViewSales', icon: Clock, words: 'ورديه' },

  // purchasing
  '/purchases/create': { title: 'فاتورة شراء جديدة', permission: 'canCreatePurchases', words: 'شراء مورد' },
  '/purchases/returns': { title: 'مرتجعات المشتريات', permission: 'canCreatePurchases', icon: RotateCcw, words: 'مرتجع مورد' },
  '/purchases/:id/edit': { title: 'تعديل فاتورة شراء', permission: 'canEditPurchases' },
  '/purchases': { title: 'فواتير الشراء', permission: 'canViewPurchases', icon: ShoppingCart },
  '/purchases/:id': { title: 'فاتورة شراء', permission: 'canViewPurchases' },
  '/suppliers': { title: 'الموردين', permission: 'canViewSuppliers', icon: Truck },
  '/suppliers/:id/statement': { title: 'كشف حساب مورد', permission: 'canViewSuppliers' },

  // inventory
  '/products/create': { title: 'منتج جديد', permission: 'canCreateProducts', words: 'صنف منتج' },
  '/products/:id/edit': { title: 'تعديل منتج', permission: 'canEditProducts' },
  '/products': { title: 'المنتجات', permission: 'canViewProducts', icon: Archive, words: 'اصناف' },
  '/products/:id': { title: 'تفاصيل المنتج', permission: 'canViewProducts' },
  '/categories': { title: 'الفئات', permission: 'canViewCategories', icon: Folder },
  '/warehouses': { title: 'المخازن', permission: 'canViewProducts', icon: Warehouse, words: 'مخزن فرع تحويل بضاعه' },
  '/stock-movements': { title: 'حركة المخزون', permission: 'canViewStockMovements', icon: TrendingUp },
  '/stocktakes': { title: 'جرد المخزون', permission: 'canViewProducts', icon: ClipboardCheck, words: 'جرد' },
  '/stocktakes/:id': { title: 'جرد المخزون', permission: 'canViewProducts' },
  '/price-lists': { title: 'قوائم الأسعار', permission: 'canEditProducts', icon: Tags, words: 'جمله سعر' },

  // finance
  '/payments/create': { title: 'تحصيل دفعة', permission: 'canCreatePayments', words: 'تحصيل دفعه' },
  '/payments/:id/edit': { title: 'تعديل دفعة', permission: 'canEditPayments' },
  '/payments': { title: 'المدفوعات', permission: 'canViewPayments', icon: CreditCard },
  '/payments/:id': { title: 'دفعة', permission: 'canViewPayments' },
  '/treasury': { title: 'الخزينة والحسابات', permission: 'canViewFinancialReports', icon: Landmark, words: 'خزنه بنك محفظه رصيد تحويل كشف حساب' },
  '/cheques': { title: 'الشيكات', permission: 'canViewFinancialReports', icon: FileCheck, words: 'شيك شيكات مرتد صرف' },
  '/expenses/create': { title: 'مصروف جديد', permission: 'canManageExpenses', words: 'مصروف' },
  '/expenses': { title: 'المصروفات', permission: 'canManageExpenses', icon: Wallet },
  '/expense-categories': { title: 'تصنيفات المصروفات', permission: 'canManageExpenses', icon: Folder },

  // reports
  '/reports': { title: 'كل التقارير', permission: 'canViewFinancialReports', icon: BarChart3, words: 'تقارير' },
  '/reports/end-of-day': { title: 'تقرير نهاية اليوم', permission: 'canViewFinancialReports', icon: ClipboardCheck },
  '/reports/builder': { title: 'منشئ التقارير', permission: 'canViewFinancialReports', icon: SlidersHorizontal, words: 'تقرير مخصص اعمده تجميع' },
  '/reports/receivables-aging': { title: 'أعمار ديون العملاء', permission: 'canViewFinancialReports', words: 'ديون متاخرات عملاء' },
  '/reports/payables-aging': { title: 'أعمار مستحقات الموردين', permission: 'canViewFinancialReports', words: 'مستحقات موردين' },
  '/reports/sales-by-cashier': { title: 'المبيعات حسب الكاشير', permission: 'canViewFinancialReports', words: 'كاشير موظف' },
  '/reports/stock-valuation': { title: 'قيمة المخزون', permission: 'canViewFinancialReports', words: 'تقييم مخزون' },
  '/reports/slow-moving': { title: 'الأصناف الراكدة', permission: 'canViewFinancialReports', words: 'راكد بطيء' },
  '/reports/expiry': { title: 'الصلاحية', permission: 'canViewFinancialReports', words: 'صلاحيه منتهي انتهاء دفعات تاريخ' },
  '/reports/reorder': { title: 'اقتراح الشراء', permission: 'canViewFinancialReports', words: 'نواقص اعاده طلب' },
  '/commissions': { title: 'عمولات البائعين', permission: 'canViewFinancialReports', icon: Percent, words: 'عموله بائع نسبه' },
  '/financial-reports': { title: 'التقارير المالية', permission: 'canViewFinancialReports', icon: Calculator, words: 'ارباح خسائر' },
  '/category-report': { title: 'مبيعات الفئات', permission: 'canViewFinancialReports', icon: Folder, words: 'فئه فئات ربح اصناف' },
  '/analytics': { title: 'التحليلات', permission: 'canViewAnalytics', icon: BarChart3 },

  // people
  '/users': { title: 'المستخدمون', permission: 'canViewUsers', icon: Users, words: 'مستخدم موظف صلاحيات' },
  '/absences': { title: 'الغياب', permission: 'canViewAbsences', icon: Calendar },
  '/salaries/create': { title: 'راتب جديد', permission: 'canCreateSalaries' },
  '/salaries/:id/edit': { title: 'تعديل راتب', permission: 'canEditSalaries' },
  '/salaries/:id/pay': { title: 'صرف راتب', permission: 'canPaySalaries' },
  '/salaries': { title: 'الرواتب', permission: 'canViewSalaries', icon: DollarSign },
  '/salaries/:id': { title: 'راتب', permission: 'canViewSalaries' },

  // settings
  '/settings/company': { title: 'إعدادات الشركة', permission: 'canManageUserRoles', icon: Building2, words: 'اعدادات' },
  '/settings/printer': { title: 'إعدادات الطابعة', permission: 'canManageUserRoles', icon: Printer, words: 'طابعه ايصال' },
  '/settings/tax': { title: 'إعدادات الضريبة', permission: 'canManageUserRoles', icon: Percent, words: 'ضريبه' },
  '/settings/audit-log': { title: 'سجل العمليات', permission: 'canManageUserRoles', icon: History },
  // the offline banner sends cashiers here to see the sales queue
  '/settings/offline': { title: 'البيع بدون إنترنت', permission: 'canViewSales', icon: CloudOff },
  '/settings/app-config': { title: 'إعدادات التطبيق', permission: 'canManageUserRoles' },
  '/settings/versions': { title: 'سجل الإصدارات', permission: null },
};

export interface NavGroup {
  name: string;
  icon: LucideIcon;
  /** page paths (keys of PAGES) */
  items: string[];
}

/** The sidebar: a few single pages, then groups by job (sell · buy · stock · money · reports · people · settings) */
export const NAV_TOP = ['/', '/sales/create', '/alerts', '/assistant'];
export const NAV_GROUPS: NavGroup[] = [
  { name: 'المبيعات', icon: Receipt, items: ['/sales', '/quotes', '/returns', '/clients', '/cash-registers', '/shifts'] },
  { name: 'المشتريات', icon: ShoppingCart, items: ['/purchases', '/purchases/returns', '/suppliers'] },
  { name: 'المخزون', icon: Package, items: ['/products', '/categories', '/warehouses', '/stock-movements', '/stocktakes', '/price-lists'] },
  { name: 'المالية', icon: Landmark, items: ['/payments', '/treasury', '/cheques', '/expenses', '/expense-categories'] },
  { name: 'التقارير', icon: BarChart3, items: ['/reports', '/reports/end-of-day', '/financial-reports', '/category-report', '/commissions', '/reports/builder', '/analytics'] },
  { name: 'الموارد البشرية', icon: UserCheck, items: ['/users', '/absences', '/salaries'] },
  { name: 'الإعدادات', icon: Settings, items: ['/settings/company', '/settings/printer', '/settings/tax', '/settings/audit-log', '/settings/offline'] },
];

const compiled = Object.entries(PAGES).map(([path, def]) => ({
  path,
  def,
  re: new RegExp('^' + path.replace(/:[^/]+/g, '[^/]+') + '/?$'),
}));

/** the page a URL belongs to: the exact page, else its section (/stocktakes/5/x → /stocktakes) */
export function pageFor(pathname: string): { path: string; def: PageDef } | null {
  const hit = compiled.find((c) => c.re.test(pathname));
  if (hit) return hit;
  const section = '/' + pathname.split('/')[1];
  return PAGES[section] ? { path: section, def: PAGES[section] } : null;
}

export const pageTitle = (pathname: string) => pageFor(pathname)?.def.title ?? '';
