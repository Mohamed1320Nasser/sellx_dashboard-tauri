import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Mail, Moon, PackageX, Sparkles, Wallet } from "lucide-react";
import { dailyDigestService, type DigestList } from "../../services/dailyDigestService";
import { dailyDigestKey, useDailyDigest, useDigestSeen } from "../../hooks/api/useDailyDigest";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import { handleApiError } from "../../utils/errorHandler";
import { formatCurrency, formatNumber } from "../../utils/currencyUtils";

const dayName = (day: string) => new Intl.DateTimeFormat("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
const hourName = (h: number) => new Intl.DateTimeFormat("ar-EG-u-nu-latn", { hour: "numeric", hour12: true, timeZone: "UTC" }).format(new Date(Date.UTC(2000, 0, 1, h)));

/** % against the same weekday last week; only when both days had a few invoices */
const Change: React.FC<{ now: number; before: number; ok: boolean }> = ({ now, before, ok }) => {
  if (!ok || !before) return null;
  const p = Math.round(((now - before) / Math.abs(before)) * 100);
  return (
    <span className={`text-xs font-semibold ${p > 0 ? "text-emerald-600" : p < 0 ? "text-red-600" : "text-gray-500"}`} dir="ltr">
      {p > 0 ? "+" : ""}
      {p}%
    </span>
  );
};

/** AI add-on: the nightly summary of the shop day (numbers from the server, one AI note) */
const DailyDigestCard: React.FC = () => {
  const { data, companyId, isLoading } = useDailyDigest();
  const { markSeen } = useDigestSeen(companyId);
  const isOwner = useSessionAuthStore((s) => s.user?.role === "ADMIN");
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  const digests = data?.digests ?? [];
  const d = digests[Math.min(index, Math.max(digests.length - 1, 0))];
  const latest = digests[0]?.day;
  useEffect(() => {
    if (latest) markSeen(latest);
  }, [latest]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading || !data) return null;

  const toggleEmail = async () => {
    setSaving(true);
    try {
      const r = await dailyDigestService.setEmail(companyId, !data.email);
      queryClient.setQueryData<DigestList>(dailyDigestKey(companyId), (old) => (old ? { ...old, email: r.email } : old));
    } catch (e) {
      handleApiError(e);
    } finally {
      setSaving(false);
    }
  };

  const emailSwitch = isOwner && (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-600">
      <Mail className="h-3.5 w-3.5 text-gray-400" />
      أرسله لي على الإيميل
      <button
        type="button"
        role="switch"
        aria-checked={data.email}
        disabled={saving}
        onClick={toggleEmail}
        className={`relative h-5 w-9 rounded-full transition ${data.email ? "bg-primary-600" : "bg-gray-300"} disabled:opacity-60`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${data.email ? "start-[18px]" : "start-0.5"}`} />
      </button>
    </label>
  );

  if (!d)
    return (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-gray-200 bg-white px-4 py-3">
        <p className="flex items-center gap-2 text-sm text-gray-600">
          <Moon className="h-4 w-4 text-primary-600" />
          ملخص اليوم يُكتب كل ليلة الساعة {hourName(data.hour)}: المبيعات والربح ومقارنة بالأسبوع الماضي، مع ملاحظة من الذكاء الاصطناعي.
        </p>
        {emailSwitch}
      </section>
    );

  const f = d.facts;
  const ok = f.sales.invoices >= 3 && f.lastWeek.invoices >= 3;
  const tiles = [
    { label: "المبيعات", value: formatCurrency(f.sales.total), extra: <Change now={f.sales.total} before={f.lastWeek.total} ok={ok} /> },
    { label: "الربح", value: formatCurrency(f.sales.profit), extra: <Change now={f.sales.profit} before={f.lastWeek.profit} ok={ok} /> },
    { label: "الفواتير", value: formatNumber(f.sales.invoices), extra: null },
    { label: "المصروفات", value: formatCurrency(f.expenses), extra: null },
    { label: "المحصّل من فواتير سابقة", value: formatCurrency(f.collected), extra: null },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm" aria-label="ملخص اليوم">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 sm:px-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
          <Moon className="h-4 w-4 text-primary-600" />
          ملخص {dayName(d.day)}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIndex((i) => i + 1)}
            disabled={index >= digests.length - 1}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
            aria-label="اليوم السابق"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30"
            aria-label="اليوم التالي"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {d.note && (
          <p className="flex items-start gap-2 rounded-xl border border-primary-100 bg-primary-50/60 px-3 py-2.5 text-sm leading-relaxed text-primary-900">
            <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-600" />
            {d.note}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2">
              <p className="truncate text-xs text-gray-500">{t.label}</p>
              <p className="mt-0.5 flex items-baseline gap-1.5 text-base font-bold tabular-nums text-gray-900">
                {t.value}
                {t.extra}
              </p>
            </div>
          ))}
        </div>
        <p className="-mt-2 text-xs text-gray-400">
          {ok ? "النسبة مقارنة بنفس اليوم الأسبوع الماضي" : `الأسبوع الماضي (${dayName(f.lastWeek.day)}): ${formatCurrency(f.lastWeek.total)}`} · مبيعات الشهر حتى اليوم {formatCurrency(f.month.total)}
        </p>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-gray-500">الأكثر مبيعاً</p>
            {f.topProducts.length ? (
              <ol className="space-y-1 text-sm">
                {f.topProducts.map((p, i) => (
                  <li key={i} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-gray-800">
                      <span className="me-1.5 text-gray-400">{formatNumber(i + 1)}.</span>
                      {p.name}
                    </span>
                    <span className="whitespace-nowrap tabular-nums text-gray-600">{formatCurrency(p.total)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-gray-400">لا مبيعات في هذا اليوم</p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Link to="/alerts#low-stock" className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 px-3 py-2 text-sm hover:bg-gray-50">
              <span className="flex items-center gap-2 text-gray-700">
                <PackageX className="h-4 w-4 text-amber-600" />
                أصناف تحت حد الطلب
              </span>
              <span className="text-xs font-semibold text-amber-700">
                {formatNumber(f.stock.low)} · نفد {formatNumber(f.stock.out)}
              </span>
            </Link>
            <Link to="/alerts#overdue" className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 px-3 py-2 text-sm hover:bg-gray-50">
              <span className="flex items-center gap-2 text-gray-700">
                <Wallet className="h-4 w-4 text-red-600" />
                المستحق على العملاء
              </span>
              <span className="text-xs font-semibold text-red-700">
                {formatCurrency(f.owed.total)}
                {f.owed.overdueInvoices > 0 && ` · ${formatNumber(f.owed.overdueInvoices)} متأخرة`}
              </span>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <p className="text-xs text-gray-400">يُكتب كل ليلة الساعة {hourName(data.hour)} · المخزون والمستحقات كما كانت وقت كتابته</p>
          {emailSwitch}
        </div>
      </div>
    </section>
  );
};

export default DailyDigestCard;
