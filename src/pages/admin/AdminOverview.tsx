import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Activity, Ban, Bot, Building2, Clock, Moon, ScrollText, UserPlus, Users } from "lucide-react";
import { adminService, AI_LABEL, type AiSwitch } from "../../services/adminService";
import { Loading, LoadError, Tile } from "../../components/ui/DataParts";
import PageHeader from "../../components/ui/PageHeader";
import { formatCurrency, formatNumber } from "../../utils/currencyUtils";
import { ago, card } from "./adminUi";

/** The platform at a glance: shops, today's activity, the AI add-on and its cost, shops waiting for approval */
const AdminOverview: React.FC = () => {
  const { data: o, isLoading, error } = useQuery({ queryKey: ["admin", "overview"], queryFn: adminService.overview, refetchInterval: 60_000 });
  if (error) return <LoadError />;
  if (isLoading || !o) return <Loading />;
  const shops = Object.values(o.companies).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="نظرة عامة" subtitle="كل المحلات على SellX: النشاط اليوم، الذكاء الاصطناعي، والمحلات المنتظرة" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile index={0} icon={Building2} label="المحلات" value={formatNumber(shops)} sub={`${formatNumber(o.companies.APPROVED ?? 0)} مفعّل · ${formatNumber(o.companies.SUSPENDED ?? 0)} موقوف`} to="/admin/companies" />
        <Tile index={1} icon={Activity} tone="good" label="محلات باعت اليوم" value={formatNumber(o.activeToday)} sub={`${formatNumber(o.salesToday.count)} فاتورة · ${formatCurrency(o.salesToday.total)}`} />
        <Tile index={2} icon={UserPlus} label="محلات جديدة هذا الشهر" value={formatNumber(o.newThisMonth)} sub={`${formatNumber(o.companies.PENDING ?? 0)} في انتظار الموافقة`} to="/admin/companies?status=PENDING" />
        <Tile index={3} icon={Users} label="المستخدمون" value={formatNumber(o.users)} sub={`${formatNumber(o.banned)} محظور`} to="/admin/users" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
            <Clock className="h-5 w-5 text-amber-500" /> في انتظار الموافقة
          </h2>
          {o.pending.length ? (
            <ul className="mt-3 divide-y divide-gray-100">
              {o.pending.map((p) => (
                <li key={p.id}>
                  <Link to={`/admin/companies/${p.id}`} className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-primary-700">
                    <span className="font-medium">{p.name}</span>
                    <span className="text-xs text-gray-500">{ago(p.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-gray-500">لا توجد محلات تنتظر الموافقة.</p>
          )}
        </section>

        <section className={`${card} p-5`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
              <Bot className="h-5 w-5 text-primary-600" /> الذكاء الاصطناعي هذا الشهر
            </h2>
            <span className="text-xs text-gray-500">{formatNumber(o.ai.shops)} محل مفعّل</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["invoice_read", "product_import", "shop_ask"] as AiSwitch[]).map((f) => {
              const u = o.ai.usage.find((x) => x.feature === f);
              return (
                <div key={f} className="rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2">
                  <p className="truncate text-xs text-gray-500">{AI_LABEL[f]}</p>
                  <p className="text-base font-bold tabular-nums text-gray-900">{formatNumber(u?.count ?? 0)}</p>
                </div>
              );
            })}
            <div className="rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2">
              <p className="flex items-center gap-1 text-xs text-gray-500">
                <Moon className="h-3 w-3" /> ملخصات أمس
              </p>
              <p className="text-base font-bold tabular-nums text-gray-900">{formatNumber(o.ai.digestsLastNight)}</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-600">
            التكلفة التقديرية هذا الشهر: <b className="tabular-nums">{formatCurrency(o.ai.cost)}</b>
            <span className="text-xs text-gray-400"> (تقدير حسب عدد الطلبات)</span>
          </p>
          {o.ai.top.length > 0 && (
            <div className="mt-3">
              <p className="mb-1 text-xs font-semibold text-gray-500">الأكثر استخداماً</p>
              <ul className="space-y-1 text-sm">
                {o.ai.top.map((t) => (
                  <li key={t.companyId} className="flex justify-between gap-2">
                    <Link to={`/admin/companies/${t.companyId}`} className="truncate hover:text-primary-700">
                      {t.name}
                    </Link>
                    <span className="tabular-nums text-gray-600">{formatNumber(t.count)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link to="/admin/companies?status=SUSPENDED" className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-700 hover:bg-gray-50">
          <Ban className="h-4 w-4 text-red-500" /> المحلات الموقوفة
        </Link>
        <Link to="/admin/companies?ai=on" className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-700 hover:bg-gray-50">
          <Bot className="h-4 w-4 text-primary-600" /> محلات الذكاء الاصطناعي
        </Link>
        <Link to="/admin/log" className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-700 hover:bg-gray-50">
          <ScrollText className="h-4 w-4 text-gray-500" /> آخر ما تم في الإدارة
        </Link>
      </div>
    </div>
  );
};

export default AdminOverview;
