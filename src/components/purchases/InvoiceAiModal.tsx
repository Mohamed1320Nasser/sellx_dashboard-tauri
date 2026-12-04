import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, Loader2, PackagePlus, Sparkles, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Input, Modal, Select } from "../ui";
import { invoiceAiService, type AiInvoiceLine, type AiInvoiceResult, type AiProduct, type AiStatus } from "../../services/invoiceAiService";
import { applyPriceRounding } from "../../utils/purchasePricing";
import { productService } from "../../services/productService";
import { handleApiError } from "../../utils/errorHandler";
import { formatCurrency } from "../../utils/currencyUtils";
import { qk } from "../../config/queryKeys";
import AiReading from "../ai/AiReading";
import { useAiSteps } from "../ai/useAiSteps";

/** What the purchase screen receives: each line's product (new ones already created) with quantity and cost */
export interface AiInvoiceApply {
  items: { product: AiProduct; quantity: number; unitCost: number; isNew: boolean; invoiceName: string }[];
  invoice: AiInvoiceResult["invoice"];
  file: File;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  companyId: number;
  supplierId?: string;
  categories: { id: string; name: string }[];
  /** the shop's price rounding ("0.50", "0.99", "NONE"…), for suggested selling prices */
  roundingRule: string;
  status?: AiStatus;
  onApply: (result: AiInvoiceApply) => void;
}

const NEW = "__new";
const SKIP = "__skip";
const LAST_CATEGORY_KEY = "sellx.quickProduct.categoryId";
const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,application/pdf";

interface Row {
  line: AiInvoiceLine;
  /** a product id, NEW or SKIP; "" = the user still has to choose */
  choice: string;
  quantity: string;
  unitPrice: string;
  newName: string;
  newCategoryId: string;
  newUnit: string;
  newSellingPrice: string;
  /** the user typed a selling price: stop suggesting one */
  sellingTouched?: boolean;
  /** the product created for this line (kept if a later line fails, so a retry never creates it twice) */
  created?: AiProduct;
  error?: string;
}

const lastCategory = () => {
  try {
    return localStorage.getItem(LAST_CATEGORY_KEY) || "";
  } catch {
    return "";
  }
};

/** selling price for a new product: its cost plus the shop's usual markup in that category, rounded the shop's way */
const suggestPrice = (cost: number, categoryId: string, markups: Record<string, number>, rule: string) => {
  if (!(cost > 0)) return "";
  const markup = markups[categoryId] ?? markups.default ?? 0.3;
  return String(applyPriceRounding(cost * (1 + markup), rule));
};

const toRow = (line: AiInvoiceLine, fallbackCategory: string, markups: Record<string, number>, rule: string): Row => {
  const category = line.suggestion.categoryId ?? fallbackCategory;
  return {
    line,
    choice: line.productId ?? (line.status === "new" ? NEW : ""),
    quantity: String(line.quantity),
    unitPrice: String(line.unitPrice),
    newName: line.suggestion.name,
    newCategoryId: category,
    newUnit: line.suggestion.unit ?? "",
    newSellingPrice: suggestPrice(line.unitPrice, category, markups, rule),
  };
};

const num = (v: string) => {
  const n = parseFloat(String(v).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
};

const STATUS: Record<"matched" | "uncertain" | "new" | "skip", { label: string; cls: string }> = {
  matched: { label: "موجود", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  uncertain: { label: "راجِع", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  new: { label: "صنف جديد", cls: "bg-sky-50 text-sky-700 ring-sky-200" },
  skip: { label: "لن يُضاف", cls: "bg-gray-100 text-gray-500 ring-gray-200" },
};

/** Read a supplier invoice with AI, review every line, then fill the purchase */
const InvoiceAiModal: React.FC<Props> = ({ isOpen, onClose, companyId, supplierId, categories, roundingRule, status, onApply }) => {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<AiInvoiceResult | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [applying, setApplying] = useState(false);
  const [tried, setTried] = useState(false);
  const step = useAiSteps(reading);
  const [invoiceNo, setInvoiceNo] = useState("");
  const byId = useMemo(() => new Map((result?.products ?? []).map(p => [p.id, p])), [result]);

  useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setResult(null);
      setRows([]);
      setTried(false);
    }
  }, [isOpen]);

  const pick = (f?: File | null) => {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      toast.error("حجم الملف أكبر من 10 ميجابايت");
      return;
    }
    setFile(f);
  };

  const read = async () => {
    if (!file || reading) return;
    setReading(true);
    try {
      const res = await invoiceAiService.read(companyId, file, supplierId);
      const fallback = lastCategory();
      setResult(res);
      setInvoiceNo(res.invoice.invoiceNumber ?? "");
      const category = categories.some(c => c.id === fallback) ? fallback : "";
      setRows(res.lines.map(l => toRow(l, category, res.markups, roundingRule)));
    } catch (e) {
      toast.error(handleApiError(e) || "تعذر قراءة الفاتورة");
    } finally {
      setReading(false);
    }
  };

  const update = (i: number, patch: Partial<Row>) =>
    setRows(prev =>
      prev.map((r, j) => {
        if (j !== i) return r;
        const next = { ...r, ...patch, error: undefined };
        // the suggested selling price follows the cost and the category until the user types one
        if (!next.sellingTouched && !next.created && ("unitPrice" in patch || "newCategoryId" in patch) && result) {
          next.newSellingPrice = suggestPrice(num(next.unitPrice), next.newCategoryId, result.markups, roundingRule);
        }
        return next;
      })
    );

  const problems = (r: Row): string | null => {
    if (r.choice === SKIP) return null;
    if (!r.choice) return "اختر الصنف المطابق أو «صنف جديد»";
    if (!(num(r.quantity) > 0)) return "الكمية غير صحيحة";
    if (!(num(r.unitPrice) >= 0)) return "السعر غير صحيح";
    if (r.choice === NEW) {
      if (!r.newName.trim()) return "اكتب اسم الصنف الجديد";
      if (!r.newCategoryId) return "اختر تصنيف الصنف الجديد";
      if (r.newSellingPrice && !(num(r.newSellingPrice) >= 0)) return "سعر البيع غير صحيح";
    }
    return null;
  };

  const counts = useMemo(() => {
    const c = { matched: 0, review: 0, new: 0, skip: 0 };
    for (const r of rows) {
      if (r.choice === SKIP) c.skip++;
      else if (r.choice === NEW) c.new++;
      else if (!r.choice || r.line.status === "uncertain") c.review++;
      else c.matched++;
    }
    return c;
  }, [rows]);

  const total = rows.reduce((s, r) => (r.choice === SKIP ? s : s + (num(r.quantity) || 0) * (num(r.unitPrice) || 0)), 0);

  const apply = async () => {
    setTried(true);
    const firstBad = rows.findIndex(r => problems(r));
    if (firstBad >= 0) {
      document.getElementById(`ai-row-${firstBad}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast.error("راجِع الأسطر المعلَّمة أولاً");
      return;
    }
    if (!rows.some(r => r.choice !== SKIP)) {
      toast.error("لم يُختر أي صنف للإضافة");
      return;
    }
    if (!file || !result) return;
    setApplying(true);
    const next = [...rows];
    const items: AiInvoiceApply["items"] = [];
    let createdAny = false;
    try {
      for (let i = 0; i < next.length; i++) {
        const r = next[i];
        if (r.choice === SKIP) continue;
        const quantity = num(r.quantity);
        const unitCost = num(r.unitPrice);
        if (r.choice === NEW) {
          let product = r.created;
          if (!product) {
            try {
              const res: any = await productService.create({
                name: r.newName.trim(),
                sku: r.line.code?.trim() || "", // the invoice barcode when printed, otherwise the server makes one
                purchasePrice: unitCost,
                sellingPrice: r.newSellingPrice ? num(r.newSellingPrice) : 0,
                stockQuantity: 0,
                minStockLevel: 0,
                unit: r.newUnit.trim() || null,
                allowDecimalQty: false,
                categoryId: r.newCategoryId,
                companyId,
              } as any);
              const c = [res?.data?.data, res?.data, res].find((x: any) => x && x.id);
              if (!c) throw new Error("no product returned");
              product = {
                id: c.id,
                name: c.name,
                sku: c.sku,
                unit: c.unit ?? null,
                purchasePrice: Number(c.purchasePrice) || unitCost,
                sellingPrice: Number(c.sellingPrice) || 0,
                allowDecimalQty: !!c.allowDecimalQty,
                trackExpiry: !!c.trackExpiry,
                categoryId: r.newCategoryId,
              };
              next[i] = { ...r, created: product };
              createdAny = true;
              try {
                localStorage.setItem(LAST_CATEGORY_KEY, r.newCategoryId);
              } catch {
                // not remembered; fine
              }
            } catch (e: any) {
              next[i] = { ...r, error: e?.response?.data?.message || e?.message || "تعذر إنشاء الصنف" };
              setRows(next);
              document.getElementById(`ai-row-${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
              toast.error(`تعذر إنشاء الصنف «${r.newName.trim()}»`);
              return;
            }
          }
          items.push({ product, quantity, unitCost, isNew: true, invoiceName: r.line.name });
        } else {
          const product = byId.get(r.choice);
          if (product) items.push({ product, quantity, unitCost, isNew: false, invoiceName: r.line.name });
        }
      }
      onApply({ items, invoice: { ...result.invoice, invoiceNumber: invoiceNo.trim() || null }, file });
      onClose();
    } finally {
      if (createdAny) queryClient.invalidateQueries({ queryKey: qk.products.all });
      setApplying(false);
    }
  };

  const allOptions = useMemo(
    () =>
      [...(result?.products ?? [])]
        .sort((a, b) => a.name.localeCompare(b.name, "ar"))
        .map(c => ({ value: c.id, label: `${c.name}${c.unit ? ` (${c.unit})` : ""} · تكلفة ${formatCurrency(c.purchasePrice)}` })),
    [result]
  );

  const categoryOptions = [{ value: "", label: "اختر التصنيف" }, ...categories.map(c => ({ value: c.id, label: c.name }))];

  return (
    <Modal isOpen={isOpen} onClose={applying || reading ? () => {} : onClose} title="قراءة فاتورة المورد بالذكاء الاصطناعي" size="xl">
      {reading ? (
        <AiReading title="الذكاء الاصطناعي يقرأ الفاتورة…" steps={STEPS} step={step} fileName={file?.name} />
      ) : !result ? (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            صوّر فاتورة المورد أو ارفع ملف PDF. نقرأ الأصناف والكميات والأسعار، ونطابقها مع أصنافك، ثم تراجعها قبل إضافتها. لا يُحفظ
            شيء قبل موافقتك.
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              pick(e.dataTransfer.files?.[0]);
            }}
            disabled={reading}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-center transition-colors hover:border-primary-400 hover:bg-primary-50/40 disabled:opacity-60"
          >
            {file ? (
              <>
                <FileText className="h-8 w-8 text-primary-600" />
                <span className="max-w-full truncate font-semibold text-gray-800">{file.name}</span>
                <span className="text-xs text-gray-500">اضغط لاختيار ملف آخر</span>
              </>
            ) : (
              <>
                <Upload className="h-8 w-8 text-gray-400" />
                <span className="font-semibold text-gray-700">اختر صورة الفاتورة أو ملف PDF</span>
                <span className="text-xs text-gray-500">JPG · PNG · WEBP · PDF — حتى 10 ميجابايت. صورة واضحة ومستقيمة تعطي أفضل نتيجة.</span>
              </>
            )}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            capture="environment"
            className="hidden"
            onChange={e => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {status?.features.invoice_read && (
            <p className="text-xs text-gray-500">
              استخدمت {status.features.invoice_read.used} من {status.features.invoice_read.limit} قراءة هذا الشهر.
            </p>
          )}
          {!supplierId && (
            <p className="flex items-start gap-1.5 text-xs text-amber-700">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
              اختيار المورد أولاً يحسّن المطابقة: نستفيد من الأصناف التي اشتريتها منه سابقاً.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={reading}>
              إلغاء
            </Button>
            <Button onClick={read} disabled={!file || reading}>
              {reading ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Sparkles className="ml-2 h-4 w-4" />}
              {reading ? "جاري قراءة الفاتورة…" : "اقرأ الفاتورة"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* summary */}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className={`rounded-full px-2.5 py-0.5 ring-1 ${STATUS.matched.cls}`}>{counts.matched} موجود</span>
            {counts.review > 0 && <span className={`rounded-full px-2.5 py-0.5 ring-1 ${STATUS.uncertain.cls}`}>{counts.review} للمراجعة</span>}
            {counts.new > 0 && <span className={`rounded-full px-2.5 py-0.5 ring-1 ${STATUS.new.cls}`}>{counts.new} جديد</span>}
            {counts.skip > 0 && <span className={`rounded-full px-2.5 py-0.5 ring-1 ${STATUS.skip.cls}`}>{counts.skip} متجاهَل</span>}
            <span className="ms-auto text-gray-500">
              {result.invoice.supplierName && <>المورد في الفاتورة: <b className="text-gray-700">{result.invoice.supplierName}</b></>}
            </span>
          </div>
          <label className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            رقم فاتورة المورد
            <input
              value={invoiceNo}
              onChange={e => setInvoiceNo(e.target.value)}
              dir="ltr"
              placeholder="—"
              className="w-40 rounded-lg border border-gray-300 px-2 py-1 text-left text-gray-900 focus:border-transparent focus:ring-2 focus:ring-primary-500"
            />
            <span className="text-xs text-gray-400">تأكد أنه مطابق للمطبوع</span>
          </label>

          {result.checks.totalsMatch === false && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>
                مجموع الأسطر ({formatCurrency(result.checks.linesTotal)}) لا يساوي إجمالي الفاتورة قبل الضريبة والخصم (
                {formatCurrency(result.checks.expectedTotal ?? 0)}). قد يكون سطر قُرئ خطأ أو لم يُقرأ؛ قارن بالفاتورة.
              </span>
            </div>
          )}

          {/* lines */}
          <div className="max-h-[58vh] space-y-2 overflow-y-auto pe-1">
            {rows.map((r, i) => {
              const bad = tried ? problems(r) : null;
              const err = r.error || bad;
              const product = byId.get(r.choice);
              const kind = r.choice === SKIP ? "skip" : r.choice === NEW ? "new" : !r.choice || r.line.status === "uncertain" ? "uncertain" : "matched";
              const price = num(r.unitPrice);
              const change = product && product.purchasePrice > 0 && Number.isFinite(price) ? (price - product.purchasePrice) / product.purchasePrice : 0;
              const label = (c: AiProduct) => `${c.name}${c.unit ? ` (${c.unit})` : ""} · تكلفة ${formatCurrency(c.purchasePrice)}`;
              const suggested = r.line.candidateIds.map(id => byId.get(id)).filter((c): c is AiProduct => !!c);
              // the close matches first, then every other product (the list's search box finds any of them)
              const options = [
                { value: "", label: "— اختر الصنف المطابق —" },
                ...suggested.map(c => ({ value: c.id, label: label(c) })),
                { value: NEW, label: "➕ صنف جديد" },
                { value: SKIP, label: "تجاهل هذا السطر" },
                ...(allOptions.length ? [{ value: "__all", label: "──── كل الأصناف ────", disabled: true }] : []),
                ...allOptions.filter(o => !r.line.candidateIds.includes(o.value)),
              ];
              return (
                <div
                  key={i}
                  id={`ai-row-${i}`}
                  className={`rounded-xl border p-3 ${err ? "border-red-300 bg-red-50/40" : r.choice === SKIP ? "border-gray-200 bg-gray-50 opacity-70" : "border-gray-200 bg-white"}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900">{r.line.name}</p>
                      <p className="text-xs text-gray-500">
                        في الفاتورة: <span dir="ltr">{r.line.quantity}</span>
                        {r.line.unit ? ` ${r.line.unit}` : ""} × {formatCurrency(r.line.unitPrice)} = {formatCurrency(r.line.lineTotal)}
                        {r.line.code && <> · كود <span dir="ltr">{r.line.code}</span></>}
                      </p>
                    </div>
                    <span className={`flex-shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${STATUS[kind].cls}`}>
                      {kind === "matched" && <CheckCircle2 className="-mt-0.5 me-1 inline h-3 w-3" />}
                      {kind === "matched" && r.line.source === "memory" && r.choice === r.line.productId ? "متطابق سابقاً" : STATUS[kind].label}
                    </span>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-[1fr_7rem_8rem]">
                    <div className="col-span-2 md:col-span-1">
                      <Select value={r.choice} onChange={v => update(i, { choice: v })} options={options} aria-label="الصنف المطابق" />
                    </div>
                    <Input value={r.quantity} onChange={e => update(i, { quantity: e.target.value })} inputMode="decimal" aria-label="الكمية" placeholder="الكمية" />
                    <Input value={r.unitPrice} onChange={e => update(i, { unitPrice: e.target.value })} inputMode="decimal" aria-label="سعر الوحدة" placeholder="سعر الوحدة" />
                  </div>

                  {r.choice === NEW && (
                    <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-sky-50/60 p-2 md:grid-cols-[1fr_12rem_6rem_7rem]">
                      <div className="col-span-2 md:col-span-1">
                        <Input value={r.newName} onChange={e => update(i, { newName: e.target.value })} aria-label="اسم الصنف الجديد" placeholder="اسم الصنف" disabled={!!r.created} />
                      </div>
                      <div className="col-span-2 md:col-span-1">
                        <Select value={r.newCategoryId} onChange={v => update(i, { newCategoryId: v })} options={categoryOptions} aria-label="التصنيف" disabled={!!r.created} />
                      </div>
                      <Input value={r.newUnit} onChange={e => update(i, { newUnit: e.target.value })} aria-label="الوحدة" placeholder="الوحدة" disabled={!!r.created} />
                      <Input
                        value={r.newSellingPrice}
                        onChange={e => update(i, { newSellingPrice: e.target.value, sellingTouched: true })}
                        inputMode="decimal"
                        aria-label="سعر البيع"
                        placeholder="سعر البيع"
                        title={r.sellingTouched ? undefined : "مقترح حسب هامش ربحك المعتاد في هذا التصنيف"}
                        disabled={!!r.created}
                      />
                      {r.created && (
                        <p className="col-span-2 flex items-center gap-1 text-xs text-emerald-700 md:col-span-4">
                          <PackagePlus className="h-3.5 w-3.5" /> أُنشئ الصنف
                        </p>
                      )}
                    </div>
                  )}

                  {product && Math.abs(change) >= 0.005 && (
                    <p className={`mt-1.5 text-xs ${change > 0 ? "text-red-600" : "text-emerald-700"}`}>
                      التكلفة {change > 0 ? "زادت" : "قلّت"} من {formatCurrency(product.purchasePrice)} إلى {formatCurrency(price)} ({change > 0 ? "+" : ""}
                      {Math.round(change * 100)}%)
                    </p>
                  )}
                  {err && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-red-600">
                      <X className="h-3.5 w-3.5" /> {err}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
            <p className="text-sm text-gray-600">
              إجمالي الأصناف المختارة: <b className="text-gray-900">{formatCurrency(total)}</b>
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setResult(null)} disabled={applying}>
                فاتورة أخرى
              </Button>
              <Button onClick={apply} disabled={applying}>
                {applying ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="ml-2 h-4 w-4" />}
                {applying ? "جاري الإضافة…" : "أضف للفاتورة"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};

const STEPS = ["قراءة صورة الفاتورة", "استخراج الأصناف والكميات والأسعار", "مطابقة الأصناف مع منتجاتك", "تجهيز المراجعة"];

export default InvoiceAiModal;
