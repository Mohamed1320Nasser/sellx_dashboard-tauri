import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, FileText, Loader2, PackagePlus, Sparkles, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Modal, Select } from "../ui";
import AiReading from "../ai/AiReading";
import { useAiSteps } from "../ai/useAiSteps";
import { productImportService, type ImportExisting, type ImportFound, type ImportResult, type ImportSaveItem } from "../../services/productImportService";
import type { AiStatus } from "../../services/invoiceAiService";
import { companyService } from "../../services/companyService";
import { readSpreadsheet, SPREADSHEET_EXT } from "../../utils/readSpreadsheet";
import { applyPriceRounding } from "../../utils/purchasePricing";
import { formatCurrency } from "../../utils/currencyUtils";
import { handleApiError } from "../../utils/errorHandler";
import { useWarehouses } from "../../hooks/api/useWarehouses";
import { qk } from "../../config/queryKeys";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  companyId: number;
  status?: AiStatus;
}

type Action = "add" | "skip" | "update";

interface Row {
  found: ImportFound;
  action: Action;
  selected: boolean;
  name: string;
  sku: string;
  /** a category id, or "new:<name>" for one to create */
  category: string;
  unit: string;
  cost: string;
  price: string;
  /** the selling price was suggested (not in the list) and the user has not typed one */
  suggested: boolean;
  qty: string;
  byWeight: boolean;
  error?: string;
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
const MAX_MB = 15;
const NEW = "new:";
const READ_STEPS = ["قراءة القائمة", "استخراج الأصناف والأسعار", "مقارنتها بمنتجاتك", "تصنيف الأصناف الجديدة"];
const SHEET_STEPS = ["قراءة الملف", "فهم الأعمدة", "مقارنة الأصناف بمنتجاتك", "تصنيف الأصناف الجديدة"];

const num = (v: string) => {
  const n = Number(String(v).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
};

const FILTERS = [
  { key: "all", label: "الكل" },
  { key: "new", label: "جديدة" },
  { key: "exists", label: "موجودة عندك" },
  { key: "maybe", label: "تحتاج تأكيد" },
  { key: "errors", label: "بها مشكلة" },
] as const;
type Filter = (typeof FILTERS)[number]["key"];

/** "Add products with AI": a product list (photo, PDF, Excel, CSV) → a review table → products saved in one go */
const ProductImportModal: React.FC<Props> = ({ isOpen, onClose, companyId, status }) => {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [warehouseId, setWarehouseId] = useState("");
  const [newNames, setNewNames] = useState<Record<string, string>>({});
  const [bulkCategory, setBulkCategory] = useState("");
  const [bulkMargin, setBulkMargin] = useState("");
  const isSheet = !!file && SPREADSHEET_EXT.test(file.name);
  const step = useAiSteps(reading, isSheet ? [1200, 4000, 9000] : [3500, 9000, 16000]);
  const { active: warehouses, main, multi } = useWarehouses();

  const { data: profile } = useQuery({
    queryKey: ["company-profile", companyId],
    queryFn: () => companyService.getProfile(companyId),
    enabled: isOpen && !!companyId,
    staleTime: 5 * 60 * 1000,
  });
  const rule = (profile as any)?.priceRoundingRule || "0.50";

  useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setResult(null);
      setRows([]);
      setFilter("all");
      setWarehouseId("");
      setNewNames({});
      setBulkCategory("");
      setBulkMargin("");
    }
  }, [isOpen]);

  const existing = useMemo(() => new Map((result?.products ?? []).map(p => [p.id, p])), [result]);

  const suggest = (cost: number, category: string) => {
    if (!(cost > 0) || !result) return "";
    const markup = result.markups[category] ?? result.markups.default ?? 0.3;
    return String(applyPriceRounding(cost * (1 + markup), rule));
  };

  const pick = (f: File | null) => {
    if (!f) return;
    const sheet = SPREADSHEET_EXT.test(f.name);
    if (!sheet && !IMAGE_TYPES.includes(f.type)) {
      if (/\.xls$/i.test(f.name)) toast.error("صيغة Excel القديمة (.xls) غير مدعومة. احفظ الملف بصيغة .xlsx أو CSV.");
      else toast.error("اختر صورة أو PDF أو ملف Excel (.xlsx) أو CSV");
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      toast.error(`حجم الملف أكبر من ${MAX_MB} ميجابايت`);
      return;
    }
    setFile(f);
  };

  const read = async () => {
    if (!file) return;
    setReading(true);
    try {
      let res: ImportResult;
      if (SPREADSHEET_EXT.test(file.name)) {
        let cells: string[][];
        try {
          cells = await readSpreadsheet(file);
        } catch (e: any) {
          toast.error(e?.message || "تعذر قراءة الملف");
          return;
        }
        res = await productImportService.readRows(companyId, cells);
      } else {
        res = await productImportService.readFile(companyId, file);
      }
      setResult(res);
      const fallback = res.categories[0]?.id ?? "";
      setRows(
        res.items.map(f => {
          const category = f.categoryId ?? (f.newCategory ? NEW + f.newCategory : fallback);
          const cost = f.cost ?? 0;
          const markup = res.markups[f.categoryId ?? ""] ?? res.markups.default ?? 0.3;
          const suggested = f.price == null && cost > 0;
          return {
            found: f,
            action: f.status === "new" ? "add" : "skip",
            selected: false,
            name: f.name,
            sku: f.code ?? "",
            category,
            unit: f.unit ?? "",
            cost: f.cost != null ? String(f.cost) : "",
            price: f.price != null ? String(f.price) : suggested ? String(applyPriceRounding(cost * (1 + markup), rule)) : "",
            suggested,
            qty: f.quantity != null ? String(f.quantity) : "",
            byWeight: f.byWeight,
          };
        })
      );
      queryClient.invalidateQueries({ queryKey: ["ai-status", companyId] });
    } catch (e) {
      handleApiError(e);
    } finally {
      setReading(false);
    }
  };

  const update = (i: number, patch: Partial<Row>) =>
    setRows(prev =>
      prev.map((r, j) => {
        if (j !== i) return r;
        const next = { ...r, ...patch, error: undefined };
        // a suggested selling price follows the cost and the category until the user types one
        if (next.suggested && !("price" in patch) && ("cost" in patch || "category" in patch)) next.price = suggest(num(next.cost), next.category);
        if ("price" in patch) next.suggested = false;
        return next;
      })
    );

  // ---------------------------------------------------------------- derived
  const newCategoryNames = useMemo(() => [...new Set(rows.filter(r => r.action === "add" && r.category.startsWith(NEW)).map(r => r.category.slice(NEW.length)))], [rows]);
  const categoryOptions = useMemo(() => {
    const allNew = [...new Set(rows.filter(r => r.category.startsWith(NEW)).map(r => r.category.slice(NEW.length)))];
    return [
      { value: "", label: "— اختر التصنيف —" },
      ...(result?.categories ?? []).map(c => ({ value: c.id, label: c.name })),
      ...allNew.map(n => ({ value: NEW + n, label: `${newNames[n] || n} (جديد)` })),
    ];
  }, [rows, result, newNames]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      new: rows.filter(r => r.found.status === "new").length,
      exists: rows.filter(r => r.found.status === "duplicate").length,
      maybe: rows.filter(r => r.found.status === "maybe").length,
      errors: rows.filter(r => r.error).length,
    }),
    [rows]
  );
  const visible = rows
    .map((r, i) => ({ r, i }))
    .filter(({ r }) =>
      filter === "all" ? true : filter === "new" ? r.found.status === "new" : filter === "exists" ? r.found.status === "duplicate" : filter === "maybe" ? r.found.status === "maybe" : !!r.error
    );
  const toAdd = rows.filter(r => r.action === "add");
  const toUpdate = rows.filter(r => r.action === "update");
  const needsWarehouse = toAdd.some(r => num(r.qty) > 0);
  const selected = rows.filter(r => r.selected).length;
  const allVisibleSelected = visible.length > 0 && visible.every(({ r }) => r.selected);

  // ---------------------------------------------------------------- bulk tools
  const setSelected = (on: boolean) => {
    const ids = new Set(visible.map(v => v.i));
    setRows(prev => prev.map((r, i) => (ids.has(i) ? { ...r, selected: on } : r)));
  };
  const applyBulk = (patch: (r: Row) => Partial<Row>) => setRows(prev => prev.map(r => (r.selected ? { ...r, ...patch(r), error: undefined } : r)));
  const applyCategory = () => {
    if (!bulkCategory) return;
    applyBulk(r => ({ category: bulkCategory, ...(r.suggested ? { price: suggest(num(r.cost), bulkCategory) } : {}) }));
    setBulkCategory("");
  };
  const applyMargin = () => {
    const m = num(bulkMargin);
    if (!(m >= 0) || m > 500) {
      toast.error("اكتب نسبة ربح صحيحة، مثل 25");
      return;
    }
    applyBulk(r => (num(r.cost) > 0 ? { price: String(applyPriceRounding(num(r.cost) * (1 + m / 100), rule)), suggested: false } : {}));
    setBulkMargin("");
  };

  // ---------------------------------------------------------------- save
  const save = async () => {
    if (!result) return;
    if (!toAdd.length && !toUpdate.length) {
      toast.error("لا يوجد أصناف للإضافة أو التحديث");
      return;
    }
    // check here first, so problems show on their rows
    const errors = new Map<number, string>();
    rows.forEach((r, i) => {
      if (r.action === "add") {
        if (!r.name.trim()) errors.set(i, "اسم الصنف مطلوب");
        else if (!r.category) errors.set(i, "اختر التصنيف");
        else if (!(num(r.price) > 0)) errors.set(i, "سعر البيع مطلوب");
        else if (r.cost && !(num(r.cost) >= 0)) errors.set(i, "التكلفة غير صحيحة");
        else if (r.qty && !(num(r.qty) >= 0)) errors.set(i, "الكمية غير صحيحة");
        else if (num(r.qty) > 0 && !r.byWeight && !Number.isInteger(num(r.qty))) errors.set(i, "الكمية بالقطعة بدون كسور، أو فعّل «بالوزن»");
      } else if (r.action === "update" && !(num(r.price) > 0) && !(num(r.cost) > 0)) errors.set(i, "اكتب السعر الجديد");
    });
    if (errors.size) return showErrors(errors);

    const sent = rows.map((r, i) => ({ r, i })).filter(x => x.r.action === "add");
    const items: ImportSaveItem[] = sent.map(({ r }) => {
      const isNew = r.category.startsWith(NEW);
      const raw = r.category.slice(NEW.length);
      return {
        name: r.name.trim(),
        sku: r.sku.trim() || null,
        categoryId: isNew ? null : r.category,
        newCategory: isNew ? (newNames[raw] || raw).trim() : null,
        unit: r.unit.trim() || null,
        purchasePrice: num(r.cost) > 0 ? num(r.cost) : 0,
        sellingPrice: num(r.price),
        allowDecimalQty: r.byWeight,
        stockQuantity: num(r.qty) > 0 ? num(r.qty) : null,
      };
    });
    const priceUpdates = toUpdate.map(r => ({
      productId: r.found.matchId!,
      purchasePrice: num(r.cost) > 0 ? num(r.cost) : null,
      sellingPrice: num(r.price) > 0 ? num(r.price) : null,
    }));

    setSaving(true);
    try {
      const res = await productImportService.save(companyId, { warehouseId: needsWarehouse ? warehouseId || main?.id || null : null, items, priceUpdates });
      if (res.saved === false) {
        const map = new Map<number, string>();
        let general = "";
        for (const e of res.errors) {
          if (e.index >= 0 && sent[e.index]) map.set(sent[e.index].i, e.message);
          else general = e.message;
        }
        if (general) toast.error(general);
        if (map.size) showErrors(map);
        return;
      }
      queryClient.invalidateQueries({ queryKey: qk.products.all });
      queryClient.invalidateQueries({ queryKey: qk.categories.all });
      toast.success(
        [`أُضيف ${res.created} صنف`, res.newCategories ? `${res.newCategories} تصنيف جديد` : "", res.pricesUpdated ? `حُدّث سعر ${res.pricesUpdated} صنف` : ""].filter(Boolean).join(" · "),
        { duration: 6000 }
      );
      onClose();
    } catch (e) {
      handleApiError(e);
    } finally {
      setSaving(false);
    }
  };

  const showErrors = (errors: Map<number, string>) => {
    setRows(prev => prev.map((r, i) => ({ ...r, error: errors.get(i) })));
    setFilter("errors");
    tableRef.current?.scrollTo({ top: 0 });
    toast.error(errors.size === 1 ? "سطر واحد يحتاج تعديلاً قبل الحفظ" : `${errors.size} سطور تحتاج تعديلاً قبل الحفظ`);
  };

  const usage = status?.features.product_import;
  const busy = reading || saving;

  return (
    <Modal isOpen={isOpen} onClose={busy ? () => {} : onClose} title="إضافة أصناف بالذكاء الاصطناعي" size={result ? "full" : "xl"}>
      {reading ? (
        <AiReading
          title={isSheet ? "الذكاء الاصطناعي يقرأ الملف…" : "الذكاء الاصطناعي يقرأ القائمة…"}
          steps={isSheet ? SHEET_STEPS : READ_STEPS}
          step={step}
          fileName={file?.name}
          hint="القوائم الطويلة تأخذ وقتاً أطول (حتى دقيقة). لا تغلق النافذة."
        />
      ) : !result ? (
        <PickStep file={file} inputRef={inputRef} onPick={pick} onClear={() => setFile(null)} usage={usage} onRead={read} onCancel={onClose} />
      ) : (
        <div className="space-y-3">
          {/* summary */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-primary-50/60 px-3 py-2 text-sm text-gray-700">
            <Sparkles className="h-4 w-4 text-primary-600" />
            <span>
              وجدنا <b>{rows.length}</b> صنف
              {counts.exists > 0 && <> · <b>{counts.exists}</b> موجود عندك بالفعل</>}
              {counts.maybe > 0 && <> · <b>{counts.maybe}</b> يحتاج تأكيد</>}
            </span>
            {result.skippedDuplicates > 0 && <span className="text-xs text-gray-500">(تجاهلنا {result.skippedDuplicates} سطر مكرر في الملف)</span>}
            {result.tooMany > 0 && (
              <span className="text-xs text-amber-700">
                القائمة أطول من {result.max} صنف: أُخذ أول {result.max} فقط، أضف الباقي في ملف آخر.
              </span>
            )}
          </div>

          {/* new categories: renamable before they are created */}
          {newCategoryNames.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-gray-600">تصنيفات جديدة ستُضاف:</span>
              {newCategoryNames.map(n => (
                <input
                  key={n}
                  value={newNames[n] ?? n}
                  onChange={e => setNewNames(p => ({ ...p, [n]: e.target.value }))}
                  aria-label={`اسم التصنيف الجديد ${n}`}
                  className="w-36 rounded-lg border border-dashed border-primary-300 bg-white px-2 py-1 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500"
                />
              ))}
            </div>
          )}

          {/* filters + bulk tools */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1" role="tablist">
              {FILTERS.filter(f => f.key === "all" || counts[f.key] > 0).map(f => (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={`rounded-lg px-2.5 py-1 text-sm ${filter === f.key ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"} ${f.key === "errors" && filter !== f.key ? "!bg-red-50 !text-red-700" : ""}`}
                >
                  {f.label} <span className="tabular-nums opacity-70">{counts[f.key]}</span>
                </button>
              ))}
            </div>
            {selected > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-gray-500">{selected} محدد:</span>
                <div className="w-44">
                  <Select value={bulkCategory} onChange={v => setBulkCategory(v)} options={[{ value: "", label: "نقل إلى تصنيف…" }, ...categoryOptions.slice(1)]} />
                </div>
                {bulkCategory && <Button size="sm" variant="outline" onClick={applyCategory}>تطبيق</Button>}
                <input
                  value={bulkMargin}
                  onChange={e => setBulkMargin(e.target.value)}
                  inputMode="decimal"
                  placeholder="ربح %"
                  aria-label="نسبة الربح للمحدد"
                  className="w-20 rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500"
                />
                {bulkMargin && <Button size="sm" variant="outline" onClick={applyMargin}>احسب السعر</Button>}
                <Button size="sm" variant="ghost" onClick={() => applyBulk(() => ({ action: "skip" as Action }))}>تجاهل المحدد</Button>
              </div>
            )}
          </div>

          {/* the table */}
          <div ref={tableRef} className="max-h-[52vh] overflow-auto rounded-xl border border-gray-200">
            <table className="w-full min-w-[960px] text-sm">
              <thead className="sticky top-0 z-10 bg-gray-50 text-xs text-gray-500">
                <tr>
                  <th className="w-8 p-2">
                    <input type="checkbox" checked={allVisibleSelected} onChange={e => setSelected(e.target.checked)} aria-label="تحديد الكل" className="rounded border-gray-300 text-primary-600" />
                  </th>
                  <th className="w-36 p-2 text-start font-medium">الإجراء</th>
                  <th className="p-2 text-start font-medium">الصنف</th>
                  <th className="w-44 p-2 text-start font-medium">التصنيف</th>
                  <th className="w-20 p-2 text-start font-medium">الوحدة</th>
                  <th className="w-24 p-2 text-start font-medium">التكلفة</th>
                  <th className="w-24 p-2 text-start font-medium">سعر البيع</th>
                  <th className="w-20 p-2 text-start font-medium">الكمية</th>
                  <th className="w-32 p-2 text-start font-medium">الباركود</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visible.map(({ r, i }) => (
                  <ImportRow key={i} r={r} match={r.found.matchId ? existing.get(r.found.matchId) : undefined} categoryOptions={categoryOptions} onChange={p => update(i, p)} />
                ))}
                {!visible.length && (
                  <tr>
                    <td colSpan={9} className="p-6 text-center text-gray-500">لا توجد أصناف هنا</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* footer */}
          <div className="flex flex-col gap-3 border-t border-gray-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
              <span>
                سيُضاف <b className="text-gray-900">{toAdd.length}</b> صنف
                {toUpdate.length > 0 && <> ويُحدّث سعر <b className="text-gray-900">{toUpdate.length}</b></>}
              </span>
              {needsWarehouse && multi && (
                <div className="w-48">
                  <Select
                    value={warehouseId || main?.id || ""}
                    onChange={v => setWarehouseId(v)}
                    options={warehouses.map(w => ({ value: w.id, label: `الرصيد الافتتاحي في: ${w.name}` }))}
                  />
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setResult(null); setRows([]); }} disabled={saving}>
                ملف آخر
              </Button>
              <Button onClick={save} disabled={saving || (!toAdd.length && !toUpdate.length)}>
                {saving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <PackagePlus className="ml-2 h-4 w-4" />}
                {saving ? "جارٍ الحفظ…" : "حفظ الأصناف"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};

// ------------------------------------------------------------------ pieces

const PickStep: React.FC<{
  file: File | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onPick: (f: File | null) => void;
  onClear: () => void;
  usage?: { used: number; limit: number };
  onRead: () => void;
  onCancel: () => void;
}> = ({ file, inputRef, onPick, onClear, usage, onRead, onCancel }) => {
  const [over, setOver] = useState(false);
  const left = usage ? Math.max(0, usage.limit - usage.used) : null;
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        صوّر قائمة أسعار مورد أو كتالوج أو ورقة مكتوبة بخط اليد، أو ارفع ملف Excel بأي شكل. الذكاء الاصطناعي يستخرج الأصناف والأسعار
        ويقارنها بمنتجاتك ويقترح التصنيفات، ثم تراجع كل شيء قبل الحفظ.
      </p>
      <div
        onDragOver={e => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={e => {
          e.preventDefault();
          setOver(false);
          onPick(e.dataTransfer.files?.[0] ?? null);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${over ? "border-primary-400 bg-primary-50" : "border-gray-300 bg-gray-50"}`}
      >
        {file ? (
          <div className="flex items-center justify-center gap-3">
            {SPREADSHEET_EXT.test(file.name) ? <FileSpreadsheet className="h-8 w-8 text-emerald-600" /> : <FileText className="h-8 w-8 text-primary-600" />}
            <div className="min-w-0 text-start">
              <p className="truncate font-medium text-gray-900">{file.name}</p>
              <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} ميجابايت</p>
            </div>
            <button type="button" onClick={onClear} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700" aria-label="إزالة الملف">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <Upload className="mx-auto h-9 w-9 text-gray-400" />
            <p className="mt-2 font-medium text-gray-800">اسحب الملف هنا أو</p>
            <Button variant="outline" className="mt-2" onClick={() => inputRef.current?.click()}>
              اختر ملفاً
            </Button>
            <p className="mt-2 text-xs text-gray-500">صورة (JPG / PNG) أو PDF أو Excel (.xlsx) أو CSV — حتى {MAX_MB} ميجابايت و500 صنف</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,application/pdf,.xlsx,.csv,text/csv"
          className="hidden"
          onChange={e => {
            onPick(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
      </div>
      {usage && (
        <p className={`text-xs ${left === 0 ? "text-red-600" : "text-gray-500"}`}>
          {left === 0 ? `استخدمت كل استيرادات هذا الشهر (${usage.limit}). يتجدد الحد أول الشهر القادم.` : `استخدمت ${usage.used} من ${usage.limit} استيراد هذا الشهر.`}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          إلغاء
        </Button>
        <Button onClick={onRead} disabled={!file || left === 0}>
          <Sparkles className="ml-2 h-4 w-4" />
          اقرأ الأصناف
        </Button>
      </div>
    </div>
  );
};

const cell = "w-full rounded-md border border-gray-200 bg-white px-2 py-1.5 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500 disabled:bg-gray-50 disabled:text-gray-400";

const ImportRow: React.FC<{
  r: Row;
  match?: ImportExisting;
  categoryOptions: { value: string; label: string }[];
  onChange: (p: Partial<Row>) => void;
}> = ({ r, match, categoryOptions, onChange }) => {
  const off = r.action === "skip";
  const updating = r.action === "update";
  const exists = r.found.status !== "new";
  return (
    <tr className={`align-top ${r.error ? "bg-red-50/60" : off ? "bg-gray-50/60" : ""}`}>
      <td className="p-2">
        <input type="checkbox" checked={r.selected} onChange={e => onChange({ selected: e.target.checked })} aria-label={`تحديد ${r.name}`} className="mt-2 rounded border-gray-300 text-primary-600" />
      </td>
      <td className="p-2">
        <select value={r.action} onChange={e => onChange({ action: e.target.value as Action })} aria-label="الإجراء" className={cell}>
          {exists ? (
            <>
              <option value="skip">تجاهل (موجود)</option>
              <option value="update">تحديث السعر</option>
              <option value="add">إضافة كصنف جديد</option>
            </>
          ) : (
            <>
              <option value="add">إضافة</option>
              <option value="skip">تجاهل</option>
            </>
          )}
        </select>
      </td>
      <td className="p-2">
        <input value={r.name} onChange={e => onChange({ name: e.target.value })} disabled={off || updating} aria-label="اسم الصنف" className={cell} />
        {match && (
          <p className={`mt-1 flex items-start gap-1 text-xs ${r.found.status === "maybe" ? "text-amber-700" : "text-sky-700"}`}>
            {r.found.status === "maybe" ? <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" /> : <CheckCircle2 className="mt-0.5 h-3 w-3 flex-shrink-0" />}
            <span>
              {r.found.status === "maybe" ? "قد يكون: " : "موجود: "}«{match.name}» · تكلفة {formatCurrency(match.purchasePrice)} · بيع {formatCurrency(match.sellingPrice)}
            </span>
          </p>
        )}
        {r.error && <p className="mt-1 text-xs font-medium text-red-600">{r.error}</p>}
      </td>
      <td className="p-2">
        <select value={r.category} onChange={e => onChange({ category: e.target.value })} disabled={off || updating} aria-label="التصنيف" className={cell}>
          {categoryOptions.map(o => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </td>
      <td className="p-2">
        <input value={r.unit} onChange={e => onChange({ unit: e.target.value })} disabled={off || updating} placeholder="قطعة" aria-label="الوحدة" className={cell} />
        <label className="mt-1 flex items-center gap-1 text-xs text-gray-500">
          <input type="checkbox" checked={r.byWeight} onChange={e => onChange({ byWeight: e.target.checked })} disabled={off || updating} className="rounded border-gray-300 text-primary-600" />
          بالوزن
        </label>
      </td>
      <td className="p-2">
        <input value={r.cost} onChange={e => onChange({ cost: e.target.value })} disabled={off} inputMode="decimal" aria-label="التكلفة" className={cell} />
        {updating && match && <p className="mt-1 text-xs text-gray-500">كانت {formatCurrency(match.purchasePrice)}</p>}
      </td>
      <td className="p-2">
        <input value={r.price} onChange={e => onChange({ price: e.target.value })} disabled={off} inputMode="decimal" aria-label="سعر البيع" className={`${cell} ${r.suggested && !off ? "border-primary-300 bg-primary-50/50" : ""}`} />
        {r.suggested && !off && <p className="mt-1 text-xs text-primary-700" title="حسب هامش ربحك المعتاد في هذا التصنيف">مقترح</p>}
        {updating && match && <p className="mt-1 text-xs text-gray-500">كان {formatCurrency(match.sellingPrice)}</p>}
      </td>
      <td className="p-2">
        <input value={r.qty} onChange={e => onChange({ qty: e.target.value })} disabled={off || updating} inputMode="decimal" placeholder="0" aria-label="الكمية الافتتاحية" className={cell} />
      </td>
      <td className="p-2">
        <input value={r.sku} onChange={e => onChange({ sku: e.target.value })} disabled={off || updating} dir="ltr" placeholder="تلقائي" aria-label="الباركود" className={`${cell} text-left`} />
      </td>
    </tr>
  );
};

export default ProductImportModal;
