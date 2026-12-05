import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useWarehouses } from "../hooks/api/useWarehouses";
import { PageHeader } from '../components/ui';
import { ArrowDown, ArrowUp, Download, FileText, Play, Save, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import { Button, ConfirmDialog, Modal } from "../components/ui";
import { HeaderAction } from "../components/ui/HeaderAction";
import WarehousePicker from "../components/common/WarehousePicker";
import { Empty, Loading, LoadError, Th } from "../components/ui/DataParts";
import { useSessionAuthStore } from "../stores/sessionAuthStore";
import { useCategories } from "../hooks/api/useCategories";
import { useExpenseCategories } from "../hooks/api/useExpenseCategories";
import { useBuilderCatalog, useDeleteReport, useRunReport, useSavedReports, useSaveReport } from "../hooks/api/useReportBuilder";
import type { BuilderConfig, BuilderResult, BuilderSource, FieldKind, SavedReport } from "../services/reportBuilderService";
import { exportReportToExcel, exportReportToPdf, type ReportColumn } from "../utils/reportExport";
import { formatCurrency, formatNumber } from "../utils/currencyUtils";
import { formatQty } from "../utils/quantity";
import { formatDate, toLocalDay } from "../utils/dateUtils";

const input = "input-field text-sm";
/** same height as the selects next to it */
const dateInput = "input-field h-[38px] py-0 text-sm";
const PAGE = 100;
const daysAgo = (n: number) => toLocalDay(new Date(Date.now() - n * 86_400_000));

const STATUS_OPTIONS = [
  { value: "", label: "كل الحالات" },
  { value: "PAID", label: "مدفوعة" },
  { value: "PARTIAL", label: "جزئي" },
  { value: "UNPAID", label: "غير مدفوعة" },
];
const METHOD_OPTIONS = [
  { value: "", label: "كل الطرق" },
  { value: "CASH", label: "نقدي" },
  { value: "CARD", label: "بطاقة" },
  { value: "MOBILE_WALLET", label: "محفظة" },
  { value: "BANK_TRANSFER", label: "تحويل بنكي" },
  { value: "CREDIT", label: "آجل" },
  { value: "SPLIT", label: "مقسم" },
];

const show = (v: string | number | null | undefined, kind: FieldKind) => {
  if (v === null || v === undefined || v === "") return "—";
  if (kind === "money") return formatCurrency(Number(v));
  if (kind === "number") return formatQty(Number(v));
  if (kind === "date") return String(v).length === 7 ? String(v) : formatDate(String(v));
  return String(v);
};

/** Build a report: pick what to look at, the columns, a period, filters and a grouping */
const ReportBuilder: React.FC = () => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const companyName = (company as any)?.company?.name || (company as any)?.name;
  const catalog = useBuilderCatalog();
  const saved = useSavedReports();
  const runner = useRunReport();
  const saveReport = useSaveReport();
  const removeReport = useDeleteReport();

  const [source, setSource] = useState<BuilderSource>("sales");
  const [columns, setColumns] = useState<string[]>([]);
  const [groupBy, setGroupBy] = useState("");
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(toLocalDay(new Date()));
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<BuilderConfig["sort"]>();
  const [result, setResult] = useState<BuilderResult | null>(null);
  const [page, setPage] = useState(1);
  const [current, setCurrent] = useState<SavedReport | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<SavedReport | null>(null);
  const [busy, setBusy] = useState<"pdf" | "excel" | null>(null);

  const { multi } = useWarehouses();
  // one warehouse: no warehouse column, grouping or filter to offer
  const rawDef = catalog.data?.find((s) => s.key === source);
  const def = useMemo(
    () => (rawDef && !multi ? { ...rawDef, fields: rawDef.fields.filter((f) => f.key !== "warehouse"), groups: rawDef.groups.filter((g) => g.key !== "warehouse"), defaults: rawDef.defaults.filter((k) => k !== "warehouse") } : rawDef),
    [rawDef, multi]
  );
  const { data: productCats } = useCategories({ companyId, limit: 200 } as any);
  const { data: expenseCats } = useExpenseCategories({ companyId, includeInactive: false });

  // a new source starts from its usual columns
  useEffect(() => {
    if (def && !columns.length) setColumns(def.defaults);
  }, [def, columns.length]);

  const config = (): BuilderConfig => ({
    source,
    columns,
    groupBy: groupBy || undefined,
    ...(def?.dated && { from, to }),
    filters: Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    sort,
  });

  const run = (c: BuilderConfig = config()) => {
    if (!c.columns.length) return toast.error("اختر عموداً واحداً على الأقل");
    if (c.from && c.to && c.from > c.to) return toast.error("تاريخ البداية بعد تاريخ النهاية");
    runner.mutate(c, {
      onSuccess: (r) => {
        setResult(r);
        setPage(1);
      },
    });
  };

  const pickSource = (s: BuilderSource) => {
    if (s === source) return;
    setSource(s);
    setColumns(catalog.data?.find((d) => d.key === s)?.defaults ?? []);
    setGroupBy("");
    setFilters({});
    setSort(undefined);
    setResult(null);
    setCurrent(null);
  };

  const open = (r: SavedReport) => {
    const c = r.config;
    setCurrent(r);
    setSource(c.source);
    setColumns(c.columns);
    setGroupBy(c.groupBy ?? "");
    setFilters(c.filters ?? {});
    setSort(c.sort);
    // a saved period keeps its length, ending today
    if (c.from && c.to) {
      const days = Math.round((new Date(`${c.to}T00:00:00Z`).getTime() - new Date(`${c.from}T00:00:00Z`).getTime()) / 86_400_000);
      setFrom(daysAgo(days));
      setTo(toLocalDay(new Date()));
      run({ ...c, from: daysAgo(days), to: toLocalDay(new Date()) });
    } else run(c);
  };

  // opened from "Ask your shop": show the report the answer came from, with its exact period
  const location = useLocation();
  const askState = location.state as { config?: BuilderConfig; clientName?: string } | null;
  const fromAsk = askState?.config;
  // the customer an answer was about: there is no customer picker here, so it shows as a chip that can be removed
  const askClient = askState?.clientName;
  const askOpened = useRef(false);
  useEffect(() => {
    if (!fromAsk || askOpened.current || !catalog.data) return;
    askOpened.current = true;
    setSource(fromAsk.source);
    setColumns(fromAsk.columns);
    setGroupBy(fromAsk.groupBy ?? "");
    setFilters(fromAsk.filters ?? {});
    setSort(fromAsk.sort);
    if (fromAsk.from && fromAsk.to) {
      setFrom(fromAsk.from);
      setTo(fromAsk.to);
    }
    run(fromAsk);
  }, [fromAsk, catalog.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleColumn = (k: string) => setColumns((cols) => (cols.includes(k) ? cols.filter((c) => c !== k) : def ? def.fields.map((f) => f.key).filter((f) => f === k || cols.includes(f)) : [...cols, k]));

  const sortBy = (key: string) => {
    const next = sort?.key === key && sort.dir === "desc" ? { key, dir: "asc" as const } : { key, dir: "desc" as const };
    setSort(next);
    if (result) run({ ...config(), sort: next });
  };

  const exportCols = useMemo<ReportColumn<Record<string, string | number | null>>[]>(
    () =>
      (result?.columns ?? []).map((c) => ({
        header: c.label,
        accessor: (r) => (c.kind === "money" || c.kind === "number" ? Number(r[c.key] ?? 0) : c.kind === "date" ? show(r[c.key], "date") : (r[c.key] as string)),
        format: c.kind === "money" ? "currency" : c.kind === "number" ? "number" : "text",
      })),
    [result]
  );
  const exportMeta = () => ({
    title: current?.name ?? `تقرير ${result?.title ?? ""}`,
    companyName,
    subtitle: result?.from ? `من ${formatDate(result.from)} إلى ${formatDate(result.to!)}` : undefined,
    summary: (result?.columns ?? [])
      .filter((c) => c.kind === "money" && c.key in (result?.totals ?? {}))
      .map((c, i) => ({ label: c.label, value: formatCurrency(result!.totals[c.key] ?? 0), emphasis: i === 0 })),
    fileName: current?.name ?? `تقرير-${result?.title ?? ""}`,
  });
  const doExport = async (kind: "pdf" | "excel") => {
    if (!result?.rows.length) return;
    setBusy(kind);
    try {
      if (kind === "excel") await exportReportToExcel(result.rows, exportCols, exportMeta());
      else await exportReportToPdf(result.rows, exportCols, exportMeta());
    } catch {
      toast.error(kind === "excel" ? "تعذر تصدير ملف Excel" : "تعذر تصدير ملف PDF");
    } finally {
      setBusy(null);
    }
  };

  const filterSelect = (key: string, label: string, options: { value: string; label: string }[]) =>
    def?.filters.includes(key) && (
      <div>
        <label className="mb-1 block text-xs font-medium text-gray-600">{label}</label>
        <select className={input} value={filters[key] ?? ""} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );

  if (catalog.isLoading) return <><Loading /></>;
  if (catalog.isError || !catalog.data) return <><LoadError /></>;
  const shown = result?.rows.slice((page - 1) * PAGE, page * PAGE) ?? [];
  const pages = result ? Math.max(1, Math.ceil(result.rows.length / PAGE)) : 1;

  return (
    <>
      <div className="space-y-5" dir="rtl">
        <PageHeader title={<>{current ? current.name : "منشئ التقارير"}</>} subtitle="اختر ما تريد رؤيته والأعمدة والفترة، وجمّع النتائج، ثم احفظ التقرير لتفتحه بضغطة.">
          <div className="flex flex-wrap items-center gap-2">
            <HeaderAction icon={Download} label="PDF" onClick={() => doExport("pdf")} busy={busy === "pdf"} disabled={!result?.rows.length} />
            <HeaderAction icon={Download} label="Excel" onClick={() => doExport("excel")} busy={busy === "excel"} disabled={!result?.rows.length} />
          </div>
        </PageHeader>

        {!!saved.data?.length && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-gray-500">تقارير محفوظة:</span>
            {saved.data.map((r) => (
              <span
                key={r.id}
                className={`inline-flex items-center gap-1 rounded-full border py-1 pl-1 pr-3 text-sm ${
                  current?.id === r.id ? "border-primary-500 bg-primary-50 text-primary-700" : "border-gray-200 bg-white text-gray-700"
                }`}
              >
                <button type="button" onClick={() => open(r)} className="flex items-center gap-1 font-medium hover:underline">
                  <FileText className="h-3.5 w-3.5" /> {r.name}
                </button>
                <button type="button" title="حذف" aria-label={`حذف ${r.name}`} onClick={() => setRemoving(r)} className="rounded-full p-1 text-gray-400 hover:bg-red-50 hover:text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div>
            <span className="mb-1 block text-sm font-semibold text-gray-700">المصدر</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="المصدر">
              {catalog.data.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  role="radio"
                  aria-checked={source === s.key}
                  onClick={() => pickSource(s.key)}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                    source === s.key ? "border-primary-500 bg-primary-50 text-primary-700 ring-1 ring-primary-500" : "border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1 block text-sm font-semibold text-gray-700">الأعمدة</span>
            <div className="flex flex-wrap gap-2">
              {def?.fields.map((f) => {
                const on = columns.includes(f.key);
                return (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleColumn(f.key)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      on ? "border-primary-500 bg-primary-600 text-white" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {def?.dated && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">من</label>
                  <input type="date" className={dateInput} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">إلى</label>
                  <input type="date" className={dateInput} value={to} min={from} max={toLocalDay(new Date())} onChange={(e) => setTo(e.target.value)} />
                </div>
              </>
            )}
            {!!def?.groups.length && (
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">تجميع حسب</label>
                <select className={input} value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
                  <option value="">بدون تجميع (كل سطر)</option>
                  {def.groups.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {filterSelect("paymentStatus", "حالة الدفع", STATUS_OPTIONS)}
            {filterSelect("paymentMethod", "طريقة الدفع", source === "expenses" ? [{ value: "", label: "كل الطرق" }, { value: "نقدي", label: "نقدي" }, { value: "تحويل بنكي", label: "تحويل بنكي" }] : METHOD_OPTIONS)}
            {filterSelect("categoryId", "الفئة", [
              { value: "", label: "كل الفئات" },
              ...(source === "expenses"
                ? ((expenseCats as any)?.data ?? []).map((c: any) => ({ value: c.id, label: c.name }))
                : ((productCats as any)?.data?.list ?? []).map((c: any) => ({ value: c.id, label: c.name }))),
            ])}
            {def?.filters.includes("warehouseId") && (
              <WarehousePicker allowAll label="المخزن" labelClassName="mb-1 block text-xs font-medium text-gray-600" value={filters.warehouseId ?? ""} onChange={(id) => setFilters((f) => ({ ...f, warehouseId: id }))} />
            )}
            {!!filters.clientId && def?.filters.includes("clientId") && (
              <div className="flex items-end">
                <span className="mb-1 flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-800">
                  العميل: {askClient ?? `#${filters.clientId}`}
                  <button type="button" onClick={() => setFilters((f) => Object.fromEntries(Object.entries(f).filter(([k]) => k !== "clientId")))} className="rounded-full p-0.5 hover:bg-primary-100" aria-label="إلغاء فلتر العميل">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              </div>
            )}
            {def?.filters.includes("lowStock") && (
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-gray-600">
                <input type="checkbox" className="rounded border-gray-300" checked={filters.lowStock === "1"} onChange={(e) => setFilters({ ...filters, lowStock: e.target.checked ? "1" : "" })} />
                تحت حد الطلب فقط
              </label>
            )}
          </div>
          {groupBy && <p className="text-xs text-gray-500">مع التجميع تظهر الأعمدة الرقمية مجموعة لكل مجموعة مع عدد السطور، وتُستبعد أسعار الوحدة لأن جمعها لا معنى له.</p>}

          <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
            <Button variant="outline" onClick={() => (columns.length ? setSaving(true) : toast.error("اختر عموداً واحداً على الأقل"))}>
              <Save className="ml-1 h-4 w-4" /> {current ? "حفظ التعديل" : "حفظ التقرير"}
            </Button>
            <Button onClick={() => run()} loading={runner.isPending}>
              <Play className="ml-1 h-4 w-4" /> اعرض التقرير
            </Button>
          </div>
        </div>

        {result && (
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3 text-sm">
              <span className="font-semibold text-gray-900">
                {formatNumber(result.count)} {groupBy ? "مجموعة" : "سطر"}
                {result.from && <span className="mr-2 font-normal text-gray-500">من {formatDate(result.from)} إلى {formatDate(result.to!)}</span>}
              </span>
              {result.truncated && <span className="text-xs text-amber-700">يظهر أول 5000 سطر فقط. ضيّق الفترة أو استخدم التجميع.</span>}
            </div>
            {!result.rows.length ? (
              <Empty text="لا نتائج لهذه الاختيارات" />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="rtable w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50">
                        {result.columns.map((c) => {
                          const numeric = c.kind === "money" || c.kind === "number";
                          const Icon = sort?.key === c.key ? (sort.dir === "asc" ? ArrowUp : ArrowDown) : null;
                          return (
                            <Th key={c.key} end={numeric}>
                              <button type="button" onClick={() => sortBy(c.key)} className="inline-flex items-center gap-1 hover:text-gray-800">
                                {c.label}
                                {Icon && <Icon className="h-3 w-3" />}
                              </button>
                            </Th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((r, i) => (
                        <tr key={i} className="border-b border-gray-100 last:border-0">
                          {result.columns.map((c) => (
                            <td key={c.key} className={`whitespace-nowrap px-4 py-2 ${c.kind === "money" || c.kind === "number" ? "text-left" : "text-gray-800"}`}>
                              {show(r[c.key], c.kind)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-gray-200 bg-gray-50 font-semibold">
                        {result.columns.map((c, i) => (
                          <td key={c.key} className={`whitespace-nowrap px-4 py-2 ${c.kind === "money" || c.kind === "number" ? "text-left" : ""}`}>
                            {c.key in result.totals ? show(result.totals[c.key], c.kind) : i === 0 ? "الإجمالي" : ""}
                          </td>
                        ))}
                      </tr>
                    </tfoot>
                  </table>
                </div>
                {pages > 1 && (
                  <div className="flex items-center justify-between gap-2 border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
                    <span>
                      {formatNumber((page - 1) * PAGE + 1)}–{formatNumber(Math.min(result.rows.length, page * PAGE))} من {formatNumber(result.rows.length)}
                    </span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                        السابق
                      </Button>
                      <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                        التالي
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {saving && (
        <SaveModal
          initial={current?.name ?? ""}
          loading={saveReport.isPending}
          onClose={() => setSaving(false)}
          onSave={(name) =>
            saveReport.mutate(
              { id: current?.id, name, config: config() },
              {
                onSuccess: (r) => {
                  setCurrent(r);
                  setSaving(false);
                },
              }
            )
          }
        />
      )}
      <ConfirmDialog
        isOpen={!!removing}
        onClose={() => setRemoving(null)}
        type="danger"
        title="حذف تقرير محفوظ"
        message={`حذف «${removing?.name}»؟ تبقى البيانات كما هي، يُحذف التقرير المحفوظ فقط.`}
        confirmText="حذف"
        isLoading={removeReport.isPending}
        onConfirm={() =>
          removing &&
          removeReport.mutate(removing.id, {
            onSuccess: () => {
              if (current?.id === removing.id) setCurrent(null);
              setRemoving(null);
            },
          })
        }
      />
    </>
  );
};

const SaveModal: React.FC<{ initial: string; loading: boolean; onClose: () => void; onSave: (name: string) => void }> = ({ initial, loading, onClose, onSave }) => {
  const [name, setName] = useState(initial);
  const [error, setError] = useState("");
  return (
    <Modal isOpen onClose={onClose} title="حفظ التقرير" size="sm">
      <form
        className="space-y-4"
        dir="rtl"
        onSubmit={(e) => {
          e.preventDefault();
          const clean = name.trim();
          if (!clean) return setError("اكتب اسم التقرير");
          onSave(clean);
        }}
      >
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">الاسم *</label>
          <input
            autoFocus
            className={`${input} ${error ? "border-red-400" : ""}`}
            value={name}
            maxLength={80}
            placeholder="مثل: مبيعات كل بائع هذا الشهر"
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
          />
          {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : <p className="mt-1 text-xs text-gray-500">تُحفظ الأعمدة والفلاتر والتجميع وطول الفترة.</p>}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" loading={loading}>
            حفظ
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ReportBuilder;
