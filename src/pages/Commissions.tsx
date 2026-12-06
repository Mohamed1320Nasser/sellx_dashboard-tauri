import React, { useState } from "react";
import { PageHeader } from '../components/ui';
import { ChevronDown, ChevronLeft, Download, Edit3, Percent, Plus, Power, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button, ConfirmDialog, Modal } from "../components/ui";
import { HeaderAction } from "../components/ui/HeaderAction";
import { Empty, Loading, LoadError, Th, Tile } from "../components/ui/DataParts";
import { useSessionAuthStore } from "../stores/sessionAuthStore";
import { useCommissionReport, useCommissionRules, useDeleteRule, useSaveRule } from "../hooks/api/useCommissions";
import type { CommissionBasis, CommissionRule, CommissionRules } from "../services/commissionService";
import { exportReportToExcel } from "../utils/reportExport";
import { formatCurrency, formatNumber } from "../utils/currencyUtils";
import { toLocalDay } from "../utils/dateUtils";

const input = "input-field text-sm";
const BASIS: Record<CommissionBasis, string> = { SALES: "من المبيعات", PROFIT: "من الربح" };

const thisMonth = () => toLocalDay(new Date()).slice(0, 7);
const monthLabel = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString("ar-EG-u-nu-latn", { month: "long", year: "numeric" });

/** Sales commissions: what each salesperson earned this month, and the rates behind it */
const Commissions: React.FC = () => {
  const { user, company } = useSessionAuthStore();
  const isOwner = user?.role === "ADMIN";
  const companyName = (company as any)?.company?.name || (company as any)?.name;
  const [month, setMonth] = useState(thisMonth());
  const [tab, setTab] = useState<"report" | "rules">("report");
  const [open, setOpen] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const report = useCommissionReport(month);
  const data = report.data;

  const handleExport = async () => {
    if (!data?.rows.length) return;
    setExporting(true);
    try {
      await exportReportToExcel(
        data.rows,
        [
          { header: "البائع", accessor: (r) => r.user.fullname },
          { header: "الفواتير", accessor: (r) => r.invoices, format: "number" },
          { header: "المبيعات", accessor: (r) => r.sales, format: "currency" },
          { header: "المرتجعات", accessor: (r) => r.returns, format: "currency" },
          { header: "الصافي", accessor: (r) => r.netSales, format: "currency" },
          { header: "العمولة", accessor: (r) => r.commission, format: "currency" },
        ],
        {
          title: "عمولات البائعين",
          companyName,
          subtitle: monthLabel(data.month),
          summary: [
            { label: "إجمالي العمولات", value: formatCurrency(data.totals.commission), emphasis: true },
            { label: "صافي المبيعات", value: formatCurrency(data.totals.netSales) },
          ],
          fileName: `عمولات-${data.month}`,
        }
      );
    } catch {
      toast.error("تعذر تصدير ملف Excel");
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="space-y-5" dir="rtl">
        <PageHeader title="عمولات البائعين" subtitle="العمولة على ما باعه كل مستخدم بعد خصم الفاتورة وقبل الضريبة، ناقص مرتجعات الشهر. تُحسب بالنسب الحالية.">
          {tab === "report" && (
            <div className="flex flex-wrap items-center gap-2">
              <input type="month" className={`${input} w-auto`} value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="الشهر" />
              <HeaderAction icon={Download} label="Excel" onClick={handleExport} busy={exporting} disabled={!data?.rows.length} />
            </div>
          )}
        </PageHeader>

        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex gap-1 overflow-x-auto border-b border-gray-200 px-3">
            {(
              [
                ["report", "عمولات الشهر"],
                ["rules", "النسب"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium ${
                  tab === key ? "border-primary-600 text-primary-700" : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="space-y-4 p-4">
            {tab === "rules" ? (
              <RulesTab canEdit={isOwner} />
            ) : report.isLoading ? (
              <Loading />
            ) : report.isError || !data ? (
              <LoadError />
            ) : (
              <>
                {!data.hasRules && (
                  <p className="rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-800">
                    لم تُحدد نسب عمولة بعد، فكل العمولات صفر.{" "}
                    <button type="button" onClick={() => setTab("rules")} className="font-semibold underline">
                      {isOwner ? "أضف النسب" : "اعرض النسب"}
                    </button>
                  </p>
                )}
                <div className="tile-row grid grid-cols-2 gap-3 lg:grid-cols-3">
                  <Tile label="إجمالي العمولات" value={formatCurrency(data.totals.commission)} sub={monthLabel(data.month)} />
                  <Tile label="صافي المبيعات" value={formatCurrency(data.totals.netSales)} sub="بعد الخصم والمرتجعات" />
                  <Tile label="بائعون لهم عمولة" value={formatNumber(data.totals.people)} sub={`من ${formatNumber(data.rows.length)} باعوا هذا الشهر`} />
                </div>
                {!data.rows.length ? (
                  <Empty text="لا مبيعات في هذا الشهر" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="rtable w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 bg-gray-50">
                          <Th>البائع</Th>
                          <Th end>الفواتير</Th>
                          <Th end>المبيعات</Th>
                          <Th end>المرتجعات</Th>
                          <Th end>الصافي</Th>
                          <Th end>العمولة</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.rows.map((r) => {
                          const expanded = open === r.user.id;
                          const Icon = expanded ? ChevronDown : ChevronLeft;
                          return (
                            <React.Fragment key={r.user.id}>
                              <tr onClick={() => setOpen(expanded ? null : r.user.id)} className="cursor-pointer border-b border-gray-100 hover:bg-gray-50">
                                <td className="px-4 py-2">
                                  <span className="flex items-center gap-1 font-medium text-gray-900">
                                    <Icon className="h-4 w-4 text-gray-400" />
                                    {r.user.fullname}
                                  </span>
                                  {r.noRule && <span className="mr-5 text-xs text-gray-500">لا توجد نسبة تشمله</span>}
                                </td>
                                <td className="px-4 py-2 text-left">{formatNumber(r.invoices)}</td>
                                <td className="px-4 py-2 text-left">{formatCurrency(r.sales)}</td>
                                <td className={`px-4 py-2 text-left ${r.returns ? "text-red-600" : "text-gray-400"}`}>{r.returns ? formatCurrency(r.returns) : "—"}</td>
                                <td className="px-4 py-2 text-left">{formatCurrency(r.netSales)}</td>
                                <td className="px-4 py-2 text-left font-bold text-primary-700">{formatCurrency(r.commission)}</td>
                              </tr>
                              {expanded &&
                                r.lines.map((l, i) => (
                                  <tr key={i} className="border-b border-gray-100 bg-gray-50/60 text-xs">
                                    <td className="px-4 py-1.5 pr-10 text-gray-700">{l.category?.name ?? "بدون فئة"}</td>
                                    <td className="px-4 py-1.5 text-left text-gray-500">
                                      {l.basis ? `${l.rate}% ${BASIS[l.basis]}` : "بدون نسبة"}
                                    </td>
                                    <td className="px-4 py-1.5 text-left text-gray-600">{formatCurrency(l.sales)}</td>
                                    <td className={`px-4 py-1.5 text-left ${l.returns ? "text-red-600" : "text-gray-400"}`}>{l.returns ? formatCurrency(l.returns) : "—"}</td>
                                    <td className="px-4 py-1.5 text-left text-gray-600">
                                      {l.basis === "PROFIT" ? `ربح ${formatCurrency(l.netProfit)}` : formatCurrency(l.netSales)}
                                    </td>
                                    <td className="px-4 py-1.5 text-left font-semibold text-gray-800">{formatCurrency(l.commission)}</td>
                                  </tr>
                                ))}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

const IconBtn: React.FC<{ title: string; onClick: () => void; icon: React.ComponentType<{ className?: string }>; danger?: boolean }> = ({ title, onClick, icon: Icon, danger }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onClick={onClick}
    className={`rounded-md p-1.5 ${danger ? "text-gray-400 hover:bg-red-50 hover:text-red-600" : "text-gray-400 hover:bg-gray-100 hover:text-gray-700"}`}
  >
    <Icon className="h-4 w-4" />
  </button>
);

const RulesTab: React.FC<{ canEdit: boolean }> = ({ canEdit }) => {
  const { data, isLoading, isError } = useCommissionRules();
  const [form, setForm] = useState<CommissionRule | "new" | null>(null);
  const [removing, setRemoving] = useState<CommissionRule | null>(null);
  const save = useSaveRule();
  const remove = useDeleteRule();
  if (isLoading) return <Loading />;
  if (isError || !data) return <LoadError />;
  const describe = (r: CommissionRule) => `${r.user?.fullname ?? "كل البائعين"} · ${r.category?.name ?? "كل الفئات"}`;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">الأدق يغلب: بائع + فئة، ثم البائع، ثم الفئة، ثم «كل البائعين · كل الفئات».</p>
        {canEdit && (
          <Button variant="outline" onClick={() => setForm("new")}>
            <Plus className="ml-1 h-4 w-4" /> نسبة جديدة
          </Button>
        )}
      </div>
      {!data.list.length ? (
        <Empty text={canEdit ? "لا توجد نسب. ابدأ بنسبة لكل البائعين، ثم أضف استثناءات." : "لا توجد نسب. صاحب المحل يحددها."} />
      ) : (
        <div className="overflow-x-auto">
          <table className="rtable w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <Th>البائع</Th>
                <Th>الفئة</Th>
                <Th end>النسبة</Th>
                <Th>تُحسب</Th>
                {canEdit && <Th />}
              </tr>
            </thead>
            <tbody>
              {data.list.map((r) => (
                <tr key={r.id} className={`border-b border-gray-100 last:border-0 ${r.isActive ? "" : "opacity-60"}`}>
                  <td className="px-4 py-2 font-medium text-gray-900">{r.user?.fullname ?? "كل البائعين"}</td>
                  <td className="px-4 py-2 text-gray-700">{r.category?.name ?? "كل الفئات"}</td>
                  <td className="px-4 py-2 text-left font-semibold">{r.rate}%</td>
                  <td className="px-4 py-2 text-gray-600">
                    {BASIS[r.basis]}
                    {!r.isActive && <span className="mr-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">موقوفة</span>}
                  </td>
                  {canEdit && (
                    <td className="whitespace-nowrap px-2 py-2">
                      <div className="flex justify-end gap-1">
                        <IconBtn title="تعديل" icon={Edit3} onClick={() => setForm(r)} />
                        <IconBtn
                          title={r.isActive ? "إيقاف" : "تشغيل"}
                          icon={Power}
                          onClick={() =>
                            save.mutate({ id: r.id, userId: r.userId, categoryId: r.categoryId, rate: r.rate, basis: r.basis, isActive: !r.isActive })
                          }
                        />
                        <IconBtn title="حذف" icon={Trash2} danger onClick={() => setRemoving(r)} />
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && <RuleForm rule={form === "new" ? null : form} options={data} onClose={() => setForm(null)} />}
      <ConfirmDialog
        isOpen={!!removing}
        onClose={() => setRemoving(null)}
        type="danger"
        title="حذف نسبة"
        message={`حذف نسبة «${removing ? describe(removing) : ""}»؟ يُعاد حساب عمولات الشهر بالنسب الباقية.`}
        confirmText="حذف"
        isLoading={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing.id, { onSuccess: () => setRemoving(null) })}
      />
    </>
  );
};

const RuleForm: React.FC<{ rule: CommissionRule | null; options: CommissionRules; onClose: () => void }> = ({ rule, options, onClose }) => {
  const [userId, setUserId] = useState(rule?.userId ? String(rule.userId) : "");
  const [categoryId, setCategoryId] = useState(rule?.categoryId ?? "");
  const [rate, setRate] = useState(rule ? String(rule.rate) : "");
  const [basis, setBasis] = useState<CommissionBasis>(rule?.basis ?? "SALES");
  const [error, setError] = useState("");
  const save = useSaveRule();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseFloat(rate.replace(",", "."));
    if (!Number.isFinite(n)) return setError("اكتب النسبة");
    if (n < 0 || n > 100) return setError("النسبة بين 0 و 100");
    save.mutate(
      { id: rule?.id, userId: userId ? Number(userId) : null, categoryId: categoryId || null, rate: Math.round(n * 100) / 100, basis, isActive: rule?.isActive },
      { onSuccess: onClose }
    );
  };

  return (
    <Modal isOpen onClose={onClose} title={rule ? "تعديل نسبة" : "نسبة جديدة"} size="sm">
      <form onSubmit={submit} className="space-y-4" dir="rtl">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">البائع</label>
          <select className={input} value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">كل البائعين</option>
            {options.staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullname}
                {s.isActive ? "" : " (موقوف)"}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">الفئة</label>
          <select className={input} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">كل الفئات</option>
            {options.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">النسبة *</label>
          <div className="relative">
            <input
              autoFocus
              inputMode="decimal"
              className={`${input} pl-9 ${error ? "border-red-400" : ""}`}
              value={rate}
              placeholder="مثال: 2"
              onChange={(e) => {
                setRate(e.target.value);
                setError("");
              }}
            />
            <Percent className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          </div>
          {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
        <div>
          <span className="mb-1 block text-sm font-medium text-gray-700">تُحسب</span>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="تُحسب">
            {(Object.keys(BASIS) as CommissionBasis[]).map((b) => (
              <button
                key={b}
                type="button"
                role="radio"
                aria-checked={basis === b}
                onClick={() => setBasis(b)}
                className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                  basis === b ? "border-primary-500 bg-primary-50 text-primary-700" : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                {BASIS[b]}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-gray-500">
            {basis === "SALES" ? "نسبة من قيمة ما باعه بعد الخصم." : "نسبة من الربح (البيع ناقص التكلفة)، فلا عمولة على البيع بالخسارة."}
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" loading={save.isPending}>
            حفظ
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default Commissions;
