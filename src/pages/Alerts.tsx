import React from 'react';
import { useWarehouses } from '../hooks/api/useWarehouses';
import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarClock, CheckCircle2, FileCheck, ChevronLeft, Clock, Copy, Wallet, PackageX, RefreshCw, BellRing, Users, type LucideIcon } from 'lucide-react';
import { useAlerts } from '../hooks/api/useAlerts';
import { formatCurrency, formatNumber } from '../utils/currencyUtils';
import { formatTableDate } from '../utils/dateUtils';
import { formatQty } from '../utils/quantity';
import { CARD } from '../components/ui/historyRange';
import { LoadError, Loading } from '../components/ui/DataParts';
import { daysLeftLabel, expiryLabel } from '../components/expiry/expiryLabels';

/** a number on top of the page that jumps to its card */
const Count: React.FC<{ icon: LucideIcon; label: string; value: number; sub: string; tone: string; to: string }> = ({ icon: Icon, label, value, sub, tone, to }) => (
  <a href={to} className={`${CARD} flex items-center gap-3 p-4 transition hover:border-primary-200`}>
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${value ? tone : 'bg-gray-50 text-gray-300'}`}>
      <Icon className="h-5 w-5" />
    </span>
    <div className="min-w-0">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="text-xl font-bold text-gray-900">{formatNumber(value)}</p>
      <p className="truncate text-xs text-gray-400">{sub}</p>
    </div>
  </a>
);

/** one alert card: title, ok/needs-action badge, body, optional link to the full report */
const Section: React.FC<{
  id: string;
  icon: LucideIcon;
  title: string;
  hint: string;
  count: number;
  more?: { to: string; label: string };
  children: React.ReactNode;
}> = ({ id, icon: Icon, title, hint, count, more, children }) => (
  <section id={id} className={`${CARD} flex min-w-0 flex-col p-5`}>
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-2">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${count ? 'text-amber-500' : 'text-gray-300'}`} />
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <p className="text-xs text-gray-500">{hint}</p>
        </div>
      </div>
      {count ? (
        <span className="whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">{formatNumber(count)} تنبيه</span>
      ) : (
        <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">سليم</span>
      )}
    </div>
    <div className="min-h-0 flex-1">{children}</div>
    {more && count > 0 && (
      <Link to={more.to} className="mt-3 flex items-center gap-1 self-start text-sm font-medium text-primary-700 hover:underline">
        {more.label} <ChevronLeft className="h-4 w-4" />
      </Link>
    )}
  </section>
);

const AllGood: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-gray-500">
    <CheckCircle2 className="h-8 w-8 text-emerald-300" />
    {text}
  </div>
);

const More: React.FC<{ shown: number; total: number }> = ({ shown, total }) =>
  total > shown ? <p className="mt-2 text-xs text-gray-400">يظهر أول {formatNumber(shown)} من {formatNumber(total)}</p> : null;

/**
 * Smart alerts: what needs attention today, without searching for it.
 * Low stock, invoices unpaid for too long, the same product typed twice, one customer saved twice.
 */
const Alerts: React.FC = () => {
  const { multi } = useWarehouses();
  const { data, isLoading, error, refetch, isFetching } = useAlerts();
  const c = data?.counts;

  return (
    <>
      <div className="w-full space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-600 text-white shadow-sm">
              <BellRing className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">التنبيهات</h1>
              <p className="text-sm text-gray-500">مخزون تحت الحد، فواتير متأخرة السداد، وتكرار في الأصناف والعملاء</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /> تحديث
          </button>
        </div>

        {error ? (
          <LoadError />
        ) : isLoading || !data ? (
          <Loading />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Count icon={PackageX} label="تحت حد الطلب" value={c!.lowStock} sub={`${formatNumber(c!.outOfStock)} نفد تماماً`} tone="bg-amber-50 text-amber-600" to="#low-stock" />
              <Count icon={Clock} label="فواتير متأخرة السداد" value={c!.overdueSales} sub={`أكثر من ${data.overdueDays} يوم · ${formatCurrency(data.overdueTotal)}`} tone="bg-red-50 text-red-600" to="#overdue" />
              <Count icon={Copy} label="أصناف مكررة" value={c!.duplicateProducts} sub="نفس الاسم بكتابة مختلفة" tone="bg-violet-50 text-violet-600" to="#dup-products" />
              <Count icon={Users} label="عملاء بنفس الهاتف" value={c!.duplicatePhones} sub="غالباً عميل مسجل مرتين" tone="bg-sky-50 text-sky-600" to="#dup-phones" />
            </div>

            {!!data.shifts?.length && (
              <Section
                id="shifts"
                icon={Wallet}
                title="ورديات تحتاج مراجعة"
                hint={`مفتوحة أكثر من ${data.longShiftHours ?? 24} ساعة، أو النقد المتوقع في الدرج أقل من صفر: اقفلها وعدّ الدرج`}
                count={data.shifts.length}
                more={{ to: '/shifts', label: 'صفحة الورديات' }}
              >
                <ul className="divide-y divide-gray-100">
                  {data.shifts.map(s => (
                    <li key={s.id}>
                      <Link to="/shifts" className="flex items-center justify-between gap-3 py-2 hover:bg-gray-50">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-900">
                            {s.register || 'صندوق'} · {s.user || '—'}
                          </p>
                          <p className={`text-xs ${s.tooLong ? 'font-semibold text-red-600' : 'text-gray-500'}`}>
                            مفتوحة منذ{' '}
                            {s.hoursOpen >= 48 ? `${formatNumber(Math.floor(s.hoursOpen / 24))} يوم` : `${formatNumber(s.hoursOpen)} ساعة`} · من <bdi>{formatTableDate(s.startTime)}</bdi>
                          </p>
                        </div>
                        <div className="text-left">
                          <p className={`whitespace-nowrap text-sm font-semibold ${s.negative ? 'text-red-700' : 'text-gray-900'}`}>{formatCurrency(s.expectedCash)}</p>
                          <p className={`whitespace-nowrap text-xs ${s.negative ? 'font-semibold text-red-600' : 'text-gray-500'}`}>{s.negative ? 'النقد المتوقع بالسالب' : 'النقد المتوقع'}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {!!data.chequesDue?.length && (
              <Section
                id="cheques"
                icon={FileCheck}
                title="شيكات مستحقة"
                hint={`متأخرة أو تستحق خلال ${data.chequeDays ?? 3} أيام: اصرفها أو سجّلها مرتدة`}
                count={data.chequesDue.length}
                more={{ to: '/cheques', label: 'صفحة الشيكات' }}
              >
                <ul className="divide-y divide-gray-100">
                  {data.chequesDue.map(ch => (
                    <li key={ch.id}>
                      <Link to="/cheques" className="flex items-center justify-between gap-3 py-2 hover:bg-gray-50">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-900">
                            {ch.direction === 'IN' ? 'لنا من' : 'علينا لـ'} {ch.party || '—'}
                          </p>
                          <p className="text-xs text-gray-500">
                            شيك <bdi dir="ltr">{ch.number}</bdi> · {ch.bankName}
                          </p>
                        </div>
                        <div className="text-left">
                          <p className={`whitespace-nowrap text-sm font-semibold ${ch.direction === 'IN' ? 'text-emerald-700' : 'text-red-700'}`}>{formatCurrency(ch.amount)}</p>
                          <p className={`whitespace-nowrap text-xs ${ch.overdue ? 'font-semibold text-red-600' : 'text-gray-500'}`}>
                            {ch.overdue ? 'متأخر · ' : ''}
                            <bdi>{formatTableDate(ch.dueDay)}</bdi>
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {!!data.expiring?.length && (
              <Section
                id="expiring"
                icon={CalendarClock}
                title="الصلاحية"
                hint={`${c!.expired ? `${formatNumber(c!.expired)} دفعة منتهية لا تُباع · ` : ''}وما ينتهي خلال ${data.expiryDays ?? 30} يوم`}
                count={c!.expiring ?? data.expiring.length}
                more={{ to: '/reports/expiry', label: 'تقرير الصلاحية' }}
              >
                <ul className="divide-y divide-gray-100">
                  {data.expiring.map(b => (
                    <li key={b.id}>
                      <Link to={`/products/${b.product.id}?tab=batches`} className="flex items-center justify-between gap-3 py-2 hover:bg-gray-50">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-900">{b.product.name}</p>
                          <p className="text-xs text-gray-500">
                            {formatQty(b.quantity, b.product.unit || 'قطعة')}{multi && ` · ${b.warehouse}`}
                          </p>
                        </div>
                        <div className="text-left">
                          <p className={`whitespace-nowrap text-sm font-semibold ${b.daysLeft < 0 ? 'text-red-600' : 'text-amber-700'}`}>{daysLeftLabel(b.daysLeft)}</p>
                          <p className="whitespace-nowrap text-xs text-gray-500">{expiryLabel(b.expiryDate)}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
                <More shown={data.expiring.length} total={c!.expiring ?? data.expiring.length} />
              </Section>
            )}

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
              <Section id="low-stock" icon={AlertTriangle} title="تحت حد الطلب" hint="الرصيد الحالي مقابل الحد الأدنى للصنف" count={c!.lowStock} more={{ to: '/reports/reorder', label: 'اقتراح الشراء' }}>
                {data.lowStock.length ? (
                  <ul className="space-y-2">
                    {data.lowStock.map(p => {
                      const pct = p.minStockLevel ? Math.max(0, Math.min(100, (p.stockQuantity / p.minStockLevel) * 100)) : 0;
                      return (
                        <li key={p.id}>
                          <Link to={`/products/${p.id}`} className="block rounded-lg border border-gray-100 px-3 py-2 hover:bg-gray-50">
                            <div className="flex items-center justify-between gap-2 text-sm">
                              <span className="min-w-0 truncate font-medium text-gray-900">{p.name}</span>
                              <span className={`whitespace-nowrap text-xs font-semibold ${p.stockQuantity <= 0 ? 'text-red-600' : 'text-amber-700'}`}>
                                {formatQty(p.stockQuantity)} / حد {formatQty(p.minStockLevel || 0)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
                              <div className={`h-full rounded-full ${p.stockQuantity <= 0 ? 'bg-red-500' : 'bg-amber-400'}`} style={{ width: `${pct}%` }} />
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <AllGood text="كل الأصناف فوق الحد الأدنى" />
                )}
                <More shown={data.lowStock.length} total={c!.lowStock} />
              </Section>

              <Section id="overdue" icon={Clock} title="فواتير بيع متأخرة السداد" hint={`عليها مبلغ متبقي منذ أكثر من ${data.overdueDays} يوم`} count={c!.overdueSales} more={{ to: '/reports/receivables-aging', label: 'أعمار ديون العملاء' }}>
                {data.overdueSales.length ? (
                  <ul className="divide-y divide-gray-100">
                    {data.overdueSales.map(s => (
                      <li key={s.id}>
                        <Link to={`/sales/${s.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-gray-50">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-900">{s.client?.name || 'بدون عميل'}</p>
                            <p className="text-xs text-gray-500">
                              <bdi>{s.receiptNumber}</bdi> · <bdi>{formatTableDate(s.saleDate)}</bdi>
                            </p>
                          </div>
                          <div className="text-left">
                            <p className="whitespace-nowrap text-sm font-semibold text-red-700">{formatCurrency(s.remaining)}</p>
                            <p className="whitespace-nowrap text-xs text-gray-500">منذ {formatNumber(s.days)} يوم</p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <AllGood text="لا فواتير متأخرة" />
                )}
                <More shown={data.overdueSales.length} total={c!.overdueSales} />
              </Section>

              <Section id="dup-products" icon={Copy} title="أصناف بنفس الاسم" hint="نفس الاسم مع اختلاف الهمزة أو التاء المربوطة أو المسافات — راجعها لتوحيد السجلات" count={c!.duplicateProducts}>
                {data.duplicateProducts.length ? (
                  <ul className="space-y-3">
                    {data.duplicateProducts.map((g, i) => (
                      <li key={i} className="rounded-lg border border-gray-100 p-3">
                        <p className="mb-1.5 text-xs text-gray-500">{formatNumber(g.products.length)} أصناف</p>
                        <ul className="space-y-1">
                          {g.products.map(p => (
                            <li key={p.id}>
                              <Link to={`/products/${p.id}`} className="flex items-center justify-between gap-2 rounded px-1 py-0.5 text-sm hover:bg-gray-50">
                                <span className="min-w-0 truncate text-gray-900">{p.name}</span>
                                <span className="flex shrink-0 items-center gap-3 text-xs text-gray-500">
                                  <span className="font-mono">{p.sku}</span>
                                  <span>رصيد {formatQty(p.stockQuantity)}</span>
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <AllGood text="لا تكرار في أسماء الأصناف" />
                )}
                <More shown={data.duplicateProducts.length} total={c!.duplicateProducts} />
              </Section>

              <Section id="dup-phones" icon={Users} title="عملاء بنفس رقم الهاتف" hint="غالباً نفس العميل سُجّل أكثر من مرة" count={c!.duplicatePhones}>
                {data.duplicatePhones.length ? (
                  <ul className="space-y-3">
                    {data.duplicatePhones.map((g, i) => (
                      <li key={i} className="rounded-lg border border-gray-100 p-3">
                        <p className="mb-1.5 text-xs text-gray-500" dir="ltr">{g.phone}</p>
                        <ul className="space-y-1">
                          {g.clients.map(cl => (
                            <li key={cl.id}>
                              <Link to={`/clients/${cl.id}/statement`} className="flex items-center justify-between gap-2 rounded px-1 py-0.5 text-sm hover:bg-gray-50">
                                <span className="min-w-0 truncate text-gray-900">{cl.name}</span>
                                <span className="shrink-0 text-xs text-gray-500" dir="ltr">{cl.phone}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <AllGood text="لا تكرار في أرقام العملاء" />
                )}
                <More shown={data.duplicatePhones.length} total={c!.duplicatePhones} />
              </Section>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default Alerts;
