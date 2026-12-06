import AiStrip from "../components/ai/AiStrip";
import { useAiStatus } from "../hooks/api/useAiStatus";
import { aiOn } from "../services/invoiceAiService";
import React, { Suspense, lazy, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  DollarSign,
  FileText,
  PackagePlus,
  Receipt,
  RotateCcw,
  ShoppingCart,
  Target,
  TrendingUp,
  Truck,
  UserPlus,
  Users,
  Wallet,
  BellRing,
  Clock,
  Copy,
  PauseCircle,
  Monitor,
  type LucideIcon,
} from 'lucide-react';
import { useAlerts } from '../hooks/api/useAlerts';
import { shortcutFor } from '../utils/shortcuts';
import { StatisticsCard, StatTile } from '../components/ui';
import { useDashboardSummary } from '../hooks/api/useAnalytics';
import SessionRouteGuard from '../components/auth/SessionRouteGuard';
import TopProductsChart from '../components/charts/TopProductsChart';
// the chart library loads with these two, after the page shows (it isn't needed for the figures above)
const SalesOverviewChart = lazy(() => import('../components/charts/SalesOverviewChart'));
const RevenueBreakdownChart = lazy(() => import('../components/charts/RevenueBreakdownChart'));
const chartSlot = <div className="h-[22rem] animate-pulse rounded-2xl border border-gray-200 bg-white" />;
import PurchaseDueCard from '../components/purchases/PurchaseDueCard';
import { formatCurrency, formatNumber } from '../utils/currencyUtils';
import { formatTableDate } from '../utils/dateUtils';
import { shiftDay, shopToday } from '../components/reports/reportDates';
import { formatQty } from '../utils/quantity';
import { useSessionAuthStore } from '../stores/sessionAuthStore';
import { PERIOD_PRESETS, PRESET_LABELS, rangeOf as periodRange, type Preset } from '../components/reports/usePeriod';
import { usePermissionStore } from '../stores/permissionStore';
import type { UserPermissions } from '../stores/permissionStore';
import { useSeesShopDashboard } from '../hooks/useCanViewCost';
import type { OwnDay } from '../types/business';

const card = 'rounded-2xl border border-gray-200 bg-white shadow-sm';

/** The period the middle of the dashboard shows; remembered on this computer */
// the same choices as every report (components/reports/usePeriod)
const PRESETS: { id: Preset; label: string }[] = PERIOD_PRESETS.map((id) => ({ id, label: PRESET_LABELS[id] }));
const PRESET_KEY = 'sellx.dashboard.period';
const TITLE: Record<Preset, string> = { today: 'اليوم', yesterday: 'أمس', '7': 'آخر 7 أيام', month: 'هذا الشهر', '30': 'آخر 30 يوم', '90': 'آخر 90 يوم', custom: 'الفترة المختارة' };
const rangeOf = (p: Exclude<Preset, 'custom'>) => {
  const [from, to] = periodRange(p);
  return { from, to };
};
const savedPreset = (): Preset => {
  try {
    const v = localStorage.getItem(PRESET_KEY) as Preset | null;
    return v && v !== 'custom' && PRESETS.some(p => p.id === v) ? v : '30';
  } catch {
    return '30';
  }
};
const smallLink = 'inline-flex min-h-[36px] items-center rounded-lg px-2 -mx-2 text-sm font-medium text-primary-700 hover:bg-primary-50';
const dateInput = 'h-9 rounded-lg border border-gray-300 px-2 text-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500';

/** growth for StatisticsCard: null = nothing to compare with */
const growthOf = (v: number | null | undefined, label?: string) => ({ value: v ?? 0, isPositive: (v ?? 0) >= 0, isNeutral: v == null, label });

/** One figure in the "today" strip */
const QUICK: { label: string; icon: LucideIcon; to: string; permission: keyof UserPermissions }[] = [
  { label: 'فاتورة بيع', icon: Receipt, to: '/sales/create', permission: 'canCreateSales' },
  { label: 'عرض سعر', icon: FileText, to: '/quotes/create', permission: 'canCreateQuotes' },
  { label: 'فاتورة شراء', icon: Truck, to: '/purchases/create', permission: 'canCreatePurchases' },
  { label: 'تحصيل دفعة', icon: Wallet, to: '/payments/create', permission: 'canCreatePayments' },
  { label: 'مصروف', icon: DollarSign, to: '/expenses/create', permission: 'canManageExpenses' },
  { label: 'منتج جديد', icon: PackagePlus, to: '/products/create', permission: 'canCreateProducts' },
];

/** A cashier's dashboard: their own sales today, their shift and held invoices (the shop's figures stay with the owner) */
const OwnDayView: React.FC<{ own?: OwnDay; isLoading: boolean; stockCard: React.ReactNode }> = ({ own, isLoading, stockCard }) => {
  const money = (v?: number | null) => (isLoading || !own ? '...' : formatCurrency(v || 0));
  const count = (v?: number | null) => (isLoading || !own ? '...' : formatNumber(v || 0));
  const shift = own?.shift;
  const since = shift ? new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(new Date(shift.startTime)) : '';
  return (
    <>
      <section>
        <h2 className="mb-3 text-base font-semibold text-gray-900">يومك</h2>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 shadow-sm lg:grid-cols-4">
          <StatTile variant="strip" icon={DollarSign} label="مبيعاتك اليوم" value={money(own?.todaysRevenue)} />
          <StatTile variant="strip" icon={ShoppingCart} label="فواتيرك اليوم" value={count(own?.todaysOrders)} />
          <StatTile variant="strip" icon={Target} label="متوسط فاتورتك" value={money(own?.todaysAverageOrderValue)} />
          <StatTile variant="strip" icon={PauseCircle} iconTone="warn" label="فواتير معلّقة" value={count(own?.heldCount)} sub={own?.heldCount ? 'تكملها من نقطة البيع' : undefined} />
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <section className={`${card} flex flex-col gap-3 p-5 lg:col-span-2`}>
          <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900">
            <Monitor className="h-5 w-5 text-primary-600" /> ورديتك
          </h3>
          {isLoading || !own ? (
            <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
          ) : shift ? (
            <>
              <p className="text-sm text-gray-600">
                مفتوحة منذ <b className="text-gray-900">{since}</b>
                {shift.register && <> على <b className="text-gray-900">{shift.register}</b></>}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-gray-50 px-4 py-3">
                  <p className="text-xs text-gray-500">مبيعات الوردية</p>
                  <p className="text-xl font-bold text-gray-900 tabular-nums">{formatCurrency(shift.sales)}</p>
                  <p className="text-xs text-gray-500">{formatNumber(shift.orders)} فاتورة</p>
                </div>
                <div className="rounded-xl bg-gray-50 px-4 py-3">
                  <p className="text-xs text-gray-500">رصيد البداية</p>
                  <p className="text-xl font-bold text-gray-900 tabular-nums">{formatCurrency(shift.openingBalance)}</p>
                </div>
              </div>
              <Link to="/shifts" className={smallLink}>الورديات <ChevronLeft className="h-4 w-4" /></Link>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm text-amber-800">لا توجد وردية مفتوحة لك: نقدية مبيعاتك لن تُحسب في أي درج.</p>
              <Link to="/shifts" className="inline-flex min-h-[36px] items-center rounded-lg bg-amber-600 px-3 text-sm font-semibold text-white hover:bg-amber-700">فتح وردية</Link>
            </div>
          )}
        </section>
        {stockCard}
      </div>
    </>
  );
};

/**
 * The dashboard: today at a glance, a chosen period (30 days by default) against the same days before it, alerts.
 * Every figure here exists once on this page; the detailed versions live in the reports.
 */
const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const hasPermission = usePermissionStore(s => s.hasPermission);
  const [preset, setPreset] = useState<Preset>(savedPreset);
  const [custom, setCustom] = useState(() => ({ from: shiftDay(shopToday(), -29), to: shopToday() }));
  const customOk = !!custom.from && !!custom.to && custom.from <= custom.to;
  const range = preset === 'custom' ? (customOk ? custom : null) : rangeOf(preset);
  const choose = (p: Preset) => {
    setPreset(p);
    try {
      if (p !== 'custom') localStorage.setItem(PRESET_KEY, p);
    } catch {
      // not remembered: fine
    }
  };
  const { data, isLoading, error } = useDashboardSummary(range);
  // a cashier sees their own day unless the owner allowed the whole shop (the server decides; this avoids a flash of the wrong layout)
  const seesShop = useSeesShopDashboard();
  const ownView = seesShop === false || data?.scope === 'own';
  const { data: smart } = useAlerts();
  const { data: aiStatus } = useAiStatus(companyId);
  const rec = smart?.receivables;
  const smartTotal = smart ? (smart.counts.shifts ?? 0) + smart.counts.lowStock + smart.counts.overdueSales + smart.counts.duplicateProducts + smart.counts.duplicatePhones : 0;
  // low stock and overdue invoices have their own cards further down; the strip names only the rest
  const duplicates = smart ? smart.counts.duplicateProducts + smart.counts.duplicatePhones : 0;
  const overdueInStrip = smart && !(smart.receivables && smart.receivables.total > 0) ? smart.counts.overdueSales : 0;

  const o = data?.overview;
  const period = data?.period;
  const days = period?.days ?? 30;
  // "compared with": yesterday for one day, otherwise the same number of days before
  const before = preset === 'yesterday' ? 'أول أمس' : days === 1 ? 'أمس' : `الـ ${formatNumber(days)} يوم السابقة`;
  const vs = `عن ${before}`;
  const periodTitle = TITLE[preset];
  const alerts = data?.alerts;
  const showProfit = o?.grossProfit != null;
  const money = (v?: number | null) => (isLoading ? '...' : formatCurrency(v || 0));
  const count = (v?: number | null) => (isLoading ? '...' : formatNumber(v || 0));
  const quick = QUICK.filter(q => hasPermission(q.permission));
  const stockCard = (
    <section className={`${card} p-5`}>
    <div className="mb-3 flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900">
        <AlertTriangle className={`h-5 w-5 ${alerts?.lowStockCount ? 'text-amber-500' : 'text-gray-300'}`} />
        تنبيهات المخزون
      </h3>
      {!!alerts?.lowStockCount && (
        <Link to="/products?lowStock=1" className={smallLink}>
          الكل <ChevronLeft className="h-4 w-4" />
        </Link>
      )}
    </div>
    <div className="mb-3 grid grid-cols-2 gap-2 text-center">
      <div className="rounded-xl bg-amber-50 px-3 py-2">
        {/* the low-stock count includes the empty ones; the boxes show them apart */}
        <p className="text-xl font-bold text-amber-700">{count(Math.max(0, (alerts?.lowStockCount || 0) - (alerts?.outOfStockCount || 0)))}</p>
        <p className="text-xs text-amber-700">قارب على النفاد</p>
      </div>
      <div className="rounded-xl bg-red-50 px-3 py-2">
        <p className="text-xl font-bold text-red-700">{count(alerts?.outOfStockCount)}</p>
        <p className="text-xs text-red-700">نفد من المخزون</p>
      </div>
    </div>
    {(data?.lowStockProducts || []).length > 0 ? (
      <ul className="divide-y divide-gray-100">
        {data!.lowStockProducts.map(p => (
          <li key={p.id}>
            <button type="button" onClick={() => navigate(`/products/${p.id}`)} className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-2 -mx-2 py-2 text-right hover:bg-gray-50">
              <span className="min-w-0 truncate text-sm text-gray-900">{p.name}</span>
              {p.stockQuantity <= 0 ? (
                <span className="whitespace-nowrap rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">نفد</span>
              ) : (
                <span className="whitespace-nowrap text-xs font-medium text-amber-700">
                  {formatQty(p.stockQuantity)} / حد {formatQty(p.minStockLevel)}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    ) : (
      !isLoading && <p className="text-sm text-gray-500">كل الأصناف فوق الحد الأدنى.</p>
    )}
  </section>
  );

  return (
    <SessionRouteGuard>
      <>
        <div className="w-full space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">لوحة التحكم</h1>
            <p className="mt-1 text-sm text-gray-600">
              {new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(new Date())}
            </p>
          </div>
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">تعذر تحميل بيانات لوحة التحكم. حدّث الصفحة أو أعد تسجيل الدخول.</div>
          )}

          {/* Quick actions first: the most used buttons, with their keyboard shortcut */}
          {quick.length > 0 && (
            <section className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {quick.map(q => {
                const key = shortcutFor(q.to)?.label;
                return (
                  <Link
                    key={q.to}
                    to={q.to}
                    className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-800 shadow-sm transition hover:border-primary-300 hover:text-primary-700"
                  >
                    <q.icon className="h-4 w-4 text-primary-600" />
                    {q.label}
                    {key && <kbd className="rounded border border-gray-200 bg-gray-50 px-1 font-mono text-[10px] text-gray-500 max-md:hidden" dir="ltr">{key}</kbd>}
                  </Link>
                );
              })}
            </section>
          )}

          {/* AI assistant in one line (add-on: owners and managers of shops that have it) */}
          {(aiOn(aiStatus, "shop_ask") || aiOn(aiStatus, "daily_digest")) && !ownView && <AiStrip ask={aiOn(aiStatus, "shop_ask")} />}

          {/* Smart alerts at a glance (managers) */}
          {smart && smartTotal > 0 && (
            <Link to="/alerts" className={`${card} flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 transition hover:border-amber-300`}>
              <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                <BellRing className="h-5 w-5 text-amber-500" /> التنبيهات
              </span>
              {overdueInStrip > 0 && <span className="flex items-center gap-1.5 text-sm text-red-700"><Clock className="h-4 w-4" /> {formatNumber(overdueInStrip)} فاتورة متأخرة السداد</span>}
              {duplicates > 0 && (
                <span className="flex items-center gap-1.5 text-sm text-violet-700"><Copy className="h-4 w-4" /> {formatNumber(duplicates)} تكرار للمراجعة</span>
              )}
              <span className="flex items-center text-sm font-medium text-primary-700">كل التنبيهات ({formatNumber(smartTotal)}) <ChevronLeft className="h-4 w-4" /></span>
            </Link>
          )}

          {seesShop === null ? (
            <div className="h-40 animate-pulse rounded-2xl bg-gray-100" />
          ) : ownView ? (
            <OwnDayView own={data?.own} isLoading={isLoading} stockCard={stockCard} />
          ) : (<>
          {/* Supplier invoices due this week */}
          <PurchaseDueCard companyId={companyId} />

          {/* Today (when the period below is "today" it shows the same day, so this strip steps aside) */}
          {preset !== 'today' && <section>
            <h2 className="mb-3 text-base font-semibold text-gray-900">اليوم</h2>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 shadow-sm lg:grid-cols-4">
              <StatTile variant="strip" icon={DollarSign} label="مبيعات اليوم" value={money(o?.todaysRevenue)} />
              <StatTile variant="strip" icon={ShoppingCart} label="فواتير اليوم" value={count(o?.todaysOrders)} />
              <StatTile variant="strip" icon={Target} label="متوسط الفاتورة" value={money(o?.todaysAverageOrderValue)} sub="لفواتير اليوم" />
              <StatTile variant="strip" icon={UserPlus} label="عملاء جدد" value={count(o?.newCustomersToday)} />
            </div>
          </section>}

          {/* The chosen period (30 days unless changed) against the same days before it */}
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="text-base font-semibold text-gray-900">{periodTitle}</h2>
                {period && (
                  <span className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {period.from === period.to ? <bdi>{formatTableDate(period.from)}</bdi> : <><bdi>{formatTableDate(period.from)}</bdi> – <bdi>{formatTableDate(period.to)}</bdi></>}، مقارنة بـ{before}
                  </span>
                )}
              </div>
              <div role="radiogroup" aria-label="الفترة" className="inline-flex max-w-full overflow-x-auto rounded-lg border border-gray-200 bg-white text-sm font-medium">
                {PRESETS.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={preset === p.id}
                    onClick={() => choose(p.id)}
                    className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 sm:px-3 ${i > 0 ? 'border-r border-gray-200' : ''} ${preset === p.id ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            {preset === 'custom' && (
              <div className={`${card} mb-3 flex flex-wrap items-center gap-2 px-4 py-3 text-sm`}>
                <label className="flex items-center gap-2 text-gray-600">
                  من
                  <input type="date" value={custom.from} max={custom.to || shopToday()} onChange={e => setCustom(c => ({ ...c, from: e.target.value }))} className={dateInput} />
                </label>
                <label className="flex items-center gap-2 text-gray-600">
                  إلى
                  <input type="date" value={custom.to} max={shopToday()} onChange={e => setCustom(c => ({ ...c, to: e.target.value }))} className={dateInput} />
                </label>
                {!customOk && <span className="text-xs font-medium text-red-600">{custom.from && custom.to ? 'تاريخ البداية بعد تاريخ النهاية' : 'اختر التاريخين'}</span>}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatisticsCard
                icon={DollarSign}
                title="المبيعات"
                value={money(o?.currentRevenue)}
                color="#10B981"
                growth={!isLoading ? growthOf(o?.revenueGrowth, vs) : undefined}
                subtitle={isLoading ? undefined : `${formatNumber(o?.currentOrders || 0)} فاتورة · متوسط ${formatCurrency(o?.averageOrderValue || 0)}`}
                isLoading={isLoading}
              />
              <StatisticsCard
                icon={RotateCcw}
                title="المرتجعات"
                value={money(o?.currentReturns)}
                color="#EF4444"
                subtitle={isLoading ? undefined : `${formatNumber(o?.currentReturnOrders || 0)} مرتجع · ⁦${o?.returnRate || 0}%⁩ من المبيعات`}
                isLoading={isLoading}
              />
              {showProfit ? (
                <StatisticsCard
                  icon={TrendingUp}
                  title="الربح الإجمالي"
                  secret
                  value={money(o?.grossProfit)}
                  color="#059669"
                  growth={!isLoading ? growthOf(o?.profitGrowth, vs) : undefined}
                  subtitle={`صافي المبيعات ${formatCurrency(o?.currentNetRevenue || 0)} · هامش ⁦${(o?.profitMargin || 0).toFixed(1)}%⁩`}
                  isLoading={isLoading}
                />
              ) : (
                <StatisticsCard
                  icon={TrendingUp}
                  title="صافي المبيعات"
                  value={money(o?.currentNetRevenue)}
                  color="#059669"
                  growth={!isLoading ? growthOf(o?.netRevenueGrowth, vs) : undefined}
                  subtitle="بعد المرتجعات وبدون الضريبة"
                  isLoading={isLoading}
                />
              )}
              <StatisticsCard
                icon={Truck}
                title="المشتريات"
                value={money(o?.currentPurchases)}
                color="#6366F1"
                growth={!isLoading ? growthOf(o?.purchaseGrowth, vs) : undefined}
                subtitle={isLoading ? undefined : `${formatNumber(o?.currentPurchaseOrders || 0)} فاتورة شراء`}
                isLoading={isLoading}
              />
            </div>
          </section>

          {/* Sales per day, money taken per method */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Suspense fallback={chartSlot}>
              <SalesOverviewChart data={data?.dailySales || []} isLoading={isLoading} periodLabel={periodTitle} />
            </Suspense>
            <Suspense fallback={chartSlot}>
              <RevenueBreakdownChart data={data?.collections} isLoading={isLoading} periodLabel={periodTitle} />
            </Suspense>
          </div>

          {/* Best sellers beside the stock alerts; below them, what customers owe beside the customers count */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2 [&>*]:h-full">
              <TopProductsChart periodLabel={periodTitle} data={data?.topProducts || []} isLoading={isLoading} />
            </div>
            {stockCard}
          </div>
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
            {rec && rec.total > 0 && (
              <section className={`${card} p-5 lg:col-span-2`}>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-gray-900">مستحقات العملاء</h3>
                  <span className="text-sm font-bold text-gray-900">{formatCurrency(rec.total)}</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    { k: 'overdue', label: `متأخرة (أكثر من ${smart!.overdueDays} يوم)`, b: rec.overdue, cls: 'border-red-200 bg-red-50 text-red-700', dot: 'bg-red-500' },
                    { k: 'soon', label: 'تقترب من التأخير (8–14 يوم)', b: rec.dueSoon, cls: 'border-amber-200 bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
                    { k: 'fresh', label: 'حديثة (أقل من أسبوع)', b: rec.fresh, cls: 'border-emerald-200 bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
                  ].map(r => (
                    <div key={r.k} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 sm:flex-col sm:items-start ${r.cls}`}>
                      <span className="flex items-center gap-2 text-sm">
                        <span className={`h-2 w-2 rounded-full ${r.dot}`} /> {r.label}
                      </span>
                      <span className="text-left sm:text-right">
                        <span className="block text-sm font-bold">{formatCurrency(r.b.amount)}</span>
                        <span className="block text-xs opacity-80">{formatNumber(r.b.count)} فاتورة</span>
                      </span>
                    </div>
                  ))}
                </div>
                <Link to="/reports/receivables-aging" className={`${smallLink} mt-2`}>
                  أعمار الديون <ChevronLeft className="h-4 w-4" />
                </Link>
              </section>
            )}
            <section className={`${card} flex flex-col gap-3 p-5 ${rec && rec.total > 0 ? '' : 'lg:col-span-3'}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900">
                  <Users className="h-5 w-5 text-amber-500" /> العملاء
                </h3>
                <Link to="/clients" className={smallLink}>
                  الكل <ChevronLeft className="h-4 w-4" />
                </Link>
              </div>
              <div className="flex-1 rounded-xl bg-gray-50 px-4 py-3">
                <p className="text-2xl font-bold text-gray-900 tabular-nums">
                  {count(o?.activeCustomers)} <span className="text-base font-medium text-gray-500">من {count(o?.customerCount)}</span>
                </p>
                <p className="mt-1 text-xs text-gray-500">عميل اشتروا خلال {periodTitle}</p>
              </div>
              <p className="text-xs text-gray-500">عملاء جدد اليوم: <b className="text-gray-800">{count(o?.newCustomersToday)}</b></p>
            </section>
          </div>

          </>)}
        </div>
      </>
    </SessionRouteGuard>
  );
};

export default Dashboard;
