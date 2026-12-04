import React, { useEffect, useMemo, useState } from "react";
import { PageHeader } from '../components/ui';
import { ArrowLeftRight, Edit3, MapPin, Monitor, Plus, Power, Search, Star, Trash2, Warehouse as WarehouseIcon, X } from "lucide-react";
import { Button, ConfirmDialog, Modal } from "../components/ui";
import { Empty, Loading, LoadError, Pager, Th, Tile } from "../components/ui/DataParts";
import { useSessionAuthStore } from "../stores/sessionAuthStore";
import { useProducts } from "../hooks/api/useProducts";
import {
  useCreateTransfer,
  useRemoveWarehouse,
  useSaveWarehouse,
  useTransfers,
  useWarehouseStock,
  useWarehouses,
} from "../hooks/api/useWarehouses";
import { warehouseService, type StockTransfer, type Warehouse } from "../services/warehouseService";
import { formatCurrency, formatNumber } from "../utils/currencyUtils";
import { formatDateTime } from "../utils/dateUtils";
import { formatQty, parseQty, qtyError, unitOf } from "../utils/quantity";
import toast from "react-hot-toast";

const PAGE = 25;
const input = "input-field text-sm";

/** Warehouses: what is in each, adding/stopping them, and moving goods between them */
const Warehouses: React.FC = () => {
  const { user } = useSessionAuthStore();
  const isManager = user?.role === "MANAGER" || user?.role === "ADMIN";
  const { all, active, isLoading, isError } = useWarehouses();
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<"stock" | "transfers">("stock");
  const [form, setForm] = useState<Warehouse | "new" | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [confirm, setConfirm] = useState<{ w: Warehouse; kind: "delete" | "stop" } | null>(null);
  const save = useSaveWarehouse();
  const remove = useRemoveWarehouse();

  useEffect(() => {
    if (!all.length) return;
    if (!selected || !all.some((w) => w.id === selected)) setSelected(all[0].id);
  }, [all, selected]);
  const current = all.find((w) => w.id === selected) ?? null;

  const toggleActive = (w: Warehouse) => {
    if (w.isActive) return setConfirm({ w, kind: "stop" });
    save.mutate({ id: w.id, isActive: true }, { onSuccess: () => toast.success(`تم تشغيل «${w.name}»`) });
  };
  const makeMain = (w: Warehouse) =>
    save.mutate({ id: w.id, isDefault: true }, { onSuccess: () => toast.success(`«${w.name}» هو المخزن الرئيسي الآن`) });

  return (
    <>
      <div className="space-y-5" dir="rtl">
        <PageHeader title="المخازن" subtitle="البضاعة في كل مخزن، والتحويل بينها. المبيعات بدون اختيار مخزن تخرج من المخزن الرئيسي.">
          {isManager && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setForm("new")}>
                <Plus className="ml-1 h-4 w-4" /> مخزن جديد
              </Button>
              {active.length > 1 && (
                <Button onClick={() => setTransferOpen(true)}>
                  <ArrowLeftRight className="ml-1 h-4 w-4" /> تحويل بضاعة
                </Button>
              )}
            </div>
          )}
        </PageHeader>

        {isManager && !isLoading && active.length < 2 && (
          <p className="rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-800">
            لديك مخزن واحد، فلن تظهر اختيارات المخازن في البيع والشراء. أضف مخزناً ثانياً (فرع أو مخزن خلفي) لتوزيع البضاعة والتحويل بينهما.
          </p>
        )}
        {isLoading ? (
          <Loading />
        ) : isError ? (
          <LoadError />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {all.map((w) => (
              <div
                key={w.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelected(w.id)}
                onKeyDown={(e) => e.key === "Enter" && setSelected(w.id)}
                className={`cursor-pointer rounded-2xl border bg-white p-4 shadow-sm transition ${
                  selected === w.id ? "border-primary-500 ring-2 ring-primary-100" : "border-gray-200 hover:border-gray-300"
                } ${w.isActive ? "" : "opacity-70"}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <WarehouseIcon className="h-4 w-4 shrink-0 text-gray-500" />
                      <span className="truncate font-semibold text-gray-900">{w.name}</span>
                      {w.isDefault && <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700">رئيسي</span>}
                      {!w.isActive && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">موقوف</span>}
                    </div>
                    {w.location && (
                      <p className="mt-1 flex items-center gap-1 truncate text-xs text-gray-500">
                        <MapPin className="h-3 w-3" /> {w.location}
                      </p>
                    )}
                  </div>
                  {isManager && (
                    <div className="flex shrink-0 gap-1" onClick={(e) => e.stopPropagation()}>
                      <IconBtn title="تعديل" onClick={() => setForm(w)} icon={Edit3} />
                      {!w.isDefault && w.isActive && <IconBtn title="اجعله الرئيسي" onClick={() => makeMain(w)} icon={Star} />}
                      {!w.isDefault && <IconBtn title={w.isActive ? "إيقاف" : "تشغيل"} onClick={() => toggleActive(w)} icon={Power} />}
                      {!w.isDefault && <IconBtn title="حذف" onClick={() => setConfirm({ w, kind: "delete" })} icon={Trash2} danger />}
                    </div>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <Stat label="أصناف" value={formatNumber(w.products)} />
                  <Stat label="وحدات" value={formatQty(w.units)} />
                  <Stat label="القيمة" value={w.stockValue === null ? "—" : formatCurrency(w.stockValue)} />
                </div>
                {(w.cashRegisters.length > 0 || w.devices.length > 0) && (
                  <p className="mt-3 flex items-center gap-1 truncate text-xs text-gray-500">
                    <Monitor className="h-3 w-3 shrink-0" />
                    يبيع منه: {[...w.cashRegisters, ...w.devices].map((r) => r.name).join("، ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {current && (
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex gap-1 overflow-x-auto border-b border-gray-200 px-3">
              {(
                [
                  ["stock", `البضاعة في ${current.name}`],
                  ["transfers", "التحويلات"],
                ] as const
              ).filter(([k]) => k !== "transfers" || all.length > 1).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium ${
                    tab === k ? "border-primary-600 text-primary-700" : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="p-4">
              {tab === "stock" ? <StockTab warehouse={current} /> : <TransfersTab warehouse={current} />}
            </div>
          </div>
        )}
      </div>

      {form && <WarehouseForm warehouse={form === "new" ? null : form} onClose={() => setForm(null)} />}
      {transferOpen && <TransferModal warehouses={active} defaultFrom={current?.isActive ? current.id : undefined} onClose={() => setTransferOpen(false)} />}
      <ConfirmDialog
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        type={confirm?.kind === "delete" ? "danger" : "warning"}
        title={confirm?.kind === "delete" ? "حذف مخزن" : "إيقاف مخزن"}
        message={
          confirm?.kind === "delete"
            ? `حذف «${confirm.w.name}»؟ الخزائن والأجهزة المرتبطة به ستبيع من المخزن الرئيسي. يجب أن يكون فارغاً.`
            : `إيقاف «${confirm?.w.name}»؟ لن يظهر في الاختيارات. يجب أن يكون فارغاً.`
        }
        confirmText={confirm?.kind === "delete" ? "حذف" : "إيقاف"}
        isLoading={remove.isPending || save.isPending}
        onConfirm={() => {
          if (!confirm) return;
          const done = { onSuccess: () => setConfirm(null) };
          if (confirm.kind === "delete") remove.mutate(confirm.w.id, done);
          else save.mutate({ id: confirm.w.id, isActive: false }, { onSuccess: () => { setConfirm(null); toast.success(`تم إيقاف «${confirm.w.name}»`); } });
        }}
      />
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

const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="min-w-0 rounded-lg bg-gray-50 px-2 py-1.5">
    <p className="text-[11px] text-gray-500">{label}</p>
    <p className="truncate text-sm font-semibold text-gray-900">{value}</p>
  </div>
);

const StockTab: React.FC<{ warehouse: Warehouse }> = ({ warehouse }) => {
  const [search, setSearch] = useState("");
  const [typed, setTyped] = useState("");
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(typed.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [typed]);
  useEffect(() => setPage(1), [warehouse.id, showAll]);
  const { data, isLoading, isError } = useWarehouseStock(warehouse.id, { page, limit: PAGE, search: search || undefined, show: showAll ? "all" : "in" });
  // the server leaves cost out for users who don't see it
  const seesCost = data?.totals.stockValue != null;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile label="أصناف موجودة" value={formatNumber(data?.totals.products ?? 0)} />
        <Tile label="إجمالي الوحدات" value={formatQty(data?.totals.units ?? 0)} />
        {seesCost && <Tile label="قيمة البضاعة (بسعر الشراء)" value={formatCurrency(data?.totals.stockValue ?? 0)} />}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
          <input className={`${input} pr-9`} placeholder="ابحث بالاسم أو الكود" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="rounded border-gray-300" />
          اعرض الأصناف غير الموجودة فيه أيضاً
        </label>
      </div>
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <LoadError />
      ) : !data?.list.length ? (
        <Empty text={search ? "لا نتائج لهذا البحث" : "لا توجد بضاعة في هذا المخزن"} />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="rtable w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <Th>المنتج</Th>
                  <Th end>هنا</Th>
                  <Th end>في كل المخازن</Th>
                  {seesCost && <Th end>القيمة هنا</Th>}
                </tr>
              </thead>
              <tbody>
                {data.list.map((p) => (
                  <tr key={p.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-2">
                      <p className="font-medium text-gray-900">{p.name}</p>
                      <p className="text-xs text-gray-500">
                        {p.sku}
                        {p.category ? ` · ${p.category.name}` : ""}
                      </p>
                    </td>
                    <td className={`px-3 py-2 text-left font-semibold ${p.quantity < 0 ? "text-red-600" : p.quantity === 0 ? "text-gray-400" : "text-gray-900"}`}>
                      {formatQty(p.quantity, unitOf(p))}
                    </td>
                    <td className="px-3 py-2 text-left text-gray-600">{formatQty(p.stockQuantity, unitOf(p))}</td>
                    {seesCost && <td className="px-3 py-2 text-left text-gray-600">{formatCurrency(p.quantity * (p.purchasePrice ?? 0))}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} limit={PAGE} total={data.count} onPage={setPage} />
        </>
      )}
    </div>
  );
};

const TransfersTab: React.FC<{ warehouse: Warehouse }> = ({ warehouse }) => {
  const [page, setPage] = useState(1);
  const [onlyThis, setOnlyThis] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setPage(1), [warehouse.id, onlyThis]);
  const { data, isLoading, isError } = useTransfers({ page, limit: PAGE, warehouseId: onlyThis ? warehouse.id : undefined });

  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm text-gray-600">
        <input type="checkbox" checked={onlyThis} onChange={(e) => setOnlyThis(e.target.checked)} className="rounded border-gray-300" />
        من أو إلى «{warehouse.name}» فقط
      </label>
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <LoadError />
      ) : !data?.list.length ? (
        <Empty text="لا توجد تحويلات بعد" />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="rtable w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <Th>الرقم</Th>
                  <Th>التاريخ</Th>
                  <Th>من ← إلى</Th>
                  <Th end>أصناف</Th>
                  <Th end>وحدات</Th>
                  <Th>بواسطة</Th>
                </tr>
              </thead>
              <tbody>
                {data.list.map((t) => (
                  <tr key={t.id} onClick={() => setOpen(t.id)} className="cursor-pointer border-b border-gray-100 last:border-0 hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium text-primary-700">{t.number}</td>
                    <td className="px-3 py-2 text-gray-600">{formatDateTime(t.createdAt)}</td>
                    <td className="px-3 py-2 text-gray-800">
                      {t.fromWarehouse.name} ← {t.toWarehouse.name}
                    </td>
                    <td className="px-3 py-2 text-left">{formatNumber(t.products ?? 0)}</td>
                    <td className="px-3 py-2 text-left">{formatQty(t.units ?? 0)}</td>
                    <td className="px-3 py-2 text-gray-600">{t.user.fullname}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} limit={PAGE} total={data.count} onPage={setPage} />
        </>
      )}
      {open && <TransferDetails id={open} onClose={() => setOpen(null)} />}
    </div>
  );
};

const TransferDetails: React.FC<{ id: string; onClose: () => void }> = ({ id, onClose }) => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const [t, setT] = useState<StockTransfer | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    warehouseService.getTransfer(id, companyId).then(setT, () => setFailed(true));
  }, [id, companyId]);
  return (
    <Modal isOpen onClose={onClose} title={t ? `تحويل ${t.number}` : "تحويل"} size="lg">
      {failed ? (
        <LoadError />
      ) : !t ? (
        <Loading />
      ) : (
        <div className="space-y-3" dir="rtl">
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <p><span className="text-gray-500">من: </span><b>{t.fromWarehouse.name}</b></p>
            <p><span className="text-gray-500">إلى: </span><b>{t.toWarehouse.name}</b></p>
            <p><span className="text-gray-500">التاريخ: </span>{formatDateTime(t.createdAt)}</p>
            <p><span className="text-gray-500">بواسطة: </span>{t.user.fullname}</p>
          </div>
          {t.notes && <p className="rounded-lg bg-gray-50 p-2 text-sm text-gray-700">{t.notes}</p>}
          <table className="rtable w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <Th>المنتج</Th>
                <Th end>الكمية</Th>
              </tr>
            </thead>
            <tbody>
              {t.items?.map((i) => (
                <tr key={i.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-2">
                    {i.product.name} <span className="text-xs text-gray-500">{i.product.sku}</span>
                  </td>
                  <td className="px-3 py-2 text-left font-semibold">{formatQty(i.quantity, i.product.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
};

const WarehouseForm: React.FC<{ warehouse: Warehouse | null; onClose: () => void }> = ({ warehouse, onClose }) => {
  const [name, setName] = useState(warehouse?.name ?? "");
  const [location, setLocation] = useState(warehouse?.location ?? "");
  const [error, setError] = useState("");
  const save = useSaveWarehouse();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return setError("اكتب اسم المخزن");
    if (clean.length > 80) return setError("اسم المخزن 80 حرفاً على الأكثر");
    save.mutate(
      { id: warehouse?.id, name: clean, location: location.trim() },
      {
        onSuccess: () => {
          toast.success(warehouse ? "تم حفظ المخزن" : `تمت إضافة «${clean}»`);
          onClose();
        },
      },
    );
  };
  return (
    <Modal isOpen onClose={onClose} title={warehouse ? "تعديل المخزن" : "مخزن جديد"} size="sm">
      <form onSubmit={submit} className="space-y-4" dir="rtl">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">الاسم *</label>
          <input
            autoFocus
            className={`${input} ${error ? "border-red-400" : ""}`}
            value={name}
            maxLength={80}
            placeholder="مثل: فرع المعادي، مخزن الدور الثاني"
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
          />
          {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">العنوان (اختياري)</label>
          <input className={input} value={location} maxLength={160} onChange={(e) => setLocation(e.target.value)} />
        </div>
        {!warehouse && <p className="text-xs text-gray-500">يبدأ المخزن فارغاً. أدخل له بضاعة بفاتورة شراء أو بتحويل من مخزن آخر.</p>}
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

type Line = { id: string; name: string; sku: string; unit: string | null; allowDecimalQty: boolean; available: number; qty: string };

const TransferModal: React.FC<{ warehouses: Warehouse[]; defaultFrom?: string; onClose: () => void }> = ({ warehouses, defaultFrom, onClose }) => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const [from, setFrom] = useState(defaultFrom ?? warehouses.find((w) => w.isDefault)?.id ?? warehouses[0]?.id ?? "");
  const [to, setTo] = useState(warehouses.find((w) => w.id !== (defaultFrom ?? warehouses.find((x) => x.isDefault)?.id))?.id ?? "");
  const [lines, setLines] = useState<Line[]>([]);
  const [notes, setNotes] = useState("");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [tried, setTried] = useState(false);
  const create = useCreateTransfer();
  useEffect(() => {
    const t = setTimeout(() => setSearch(typed.trim()), 250);
    return () => clearTimeout(t);
  }, [typed]);
  const { data, isFetching } = useProducts({ companyId, page: 1, limit: 8, search: search || undefined, warehouseId: from || undefined });
  const results: any[] = search ? ((data as any)?.data?.list ?? []) : [];

  // changing the source warehouse: what is available changes, so start the list again
  const changeFrom = (id: string) => {
    setFrom(id);
    if (id === to) setTo(warehouses.find((w) => w.id !== id)?.id ?? "");
    setLines([]);
  };
  const add = (p: any) => {
    if (lines.some((l) => l.id === p.id)) return toast("الصنف موجود في القائمة بالفعل");
    setLines((ls) => [...ls, { id: p.id, name: p.name, sku: p.sku, unit: p.unit ?? null, allowDecimalQty: !!p.allowDecimalQty, available: Number(p.stockQuantity) || 0, qty: "" }]);
    setTyped("");
  };

  const problems = useMemo(
    () =>
      lines.map((l) => {
        if (!l.qty.trim()) return "اكتب الكمية";
        const q = parseQty(l.qty, l);
        if (q === null) return qtyError(l);
        if (q <= 0) return "الكمية أكبر من صفر";
        if (q > l.available) return `المتاح ${formatQty(l.available, l.unit)}`;
        return "";
      }),
    [lines],
  );
  const fromName = warehouses.find((w) => w.id === from)?.name ?? "";
  const formError = !from || !to ? "اختر المخزنين" : from === to ? "اختر مخزنين مختلفين" : !lines.length ? "أضف صنفاً واحداً على الأقل" : "";

  const submit = () => {
    setTried(true);
    if (formError || problems.some(Boolean)) return;
    create.mutate(
      { fromWarehouseId: from, toWarehouseId: to, notes: notes.trim() || undefined, items: lines.map((l) => ({ productId: l.id, quantity: parseQty(l.qty, l)! })) },
      { onSuccess: onClose },
    );
  };

  const options = warehouses.map((w) => ({ value: w.id, label: w.name }));
  return (
    <Modal isOpen onClose={onClose} title="تحويل بضاعة بين المخازن" size="xl">
      <div className="space-y-4" dir="rtl">
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">من مخزن</label>
            <select className={input} value={from} onChange={(e) => changeFrom(e.target.value)}>
              {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <ArrowLeftRight className="mx-auto mb-2.5 hidden h-5 w-5 text-gray-400 sm:block" />
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">إلى مخزن</label>
            <select className={input} value={to} onChange={(e) => setTo(e.target.value)}>
              {options.filter((o) => o.value !== from).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            autoFocus
            className={`${input} pr-9`}
            placeholder={`ابحث عن صنف في «${fromName}» بالاسم أو الكود`}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results.length === 1) add(results[0]);
            }}
          />
          {search && (
            <div className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
              {isFetching && !results.length ? (
                <p className="p-3 text-sm text-gray-500">جاري البحث…</p>
              ) : !results.length ? (
                <p className="p-3 text-sm text-gray-500">لا نتائج</p>
              ) : (
                results.map((p) => {
                  const avail = Number(p.stockQuantity) || 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={avail <= 0}
                      onClick={() => add(p)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-right text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="min-w-0 truncate">
                        {p.name} <span className="text-xs text-gray-500">{p.sku}</span>
                      </span>
                      <span className={`shrink-0 text-xs ${avail > 0 ? "text-gray-600" : "text-red-500"}`}>
                        {avail > 0 ? `متاح ${formatQty(avail, p.unit)}` : "غير متاح هنا"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {lines.length === 0 ? (
          <Empty text="ابحث عن الأصناف وأضفها هنا" />
        ) : (
          <div className="overflow-x-auto">
            <table className="rtable w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <Th>المنتج</Th>
                  <Th end>المتاح في {fromName}</Th>
                  <Th end>الكمية المنقولة</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {lines.map((l, i) => (
                  <tr key={l.id} className="border-b border-gray-100 align-top last:border-0">
                    <td className="px-3 py-2">
                      <p className="font-medium">{l.name}</p>
                      <p className="text-xs text-gray-500">{l.sku}</p>
                    </td>
                    <td className="px-3 py-2 text-left text-gray-600">{formatQty(l.available, l.unit)}</td>
                    <td className="w-44 px-3 py-2">
                      <div className="flex gap-1">
                        <input
                          inputMode="decimal"
                          className={`${input} text-left ${tried && problems[i] ? "border-red-400" : ""}`}
                          value={l.qty}
                          onChange={(e) => setLines((ls) => ls.map((x) => (x.id === l.id ? { ...x, qty: e.target.value } : x)))}
                        />
                        <button
                          type="button"
                          className="shrink-0 rounded-md border border-gray-200 px-2 text-xs text-gray-600 hover:bg-gray-50"
                          title="انقل كل المتاح"
                          onClick={() => setLines((ls) => ls.map((x) => (x.id === l.id ? { ...x, qty: String(x.available) } : x)))}
                        >
                          الكل
                        </button>
                      </div>
                      {tried && problems[i] && <p className="mt-1 text-xs text-red-600">{problems[i]}</p>}
                    </td>
                    <td className="px-1 py-2">
                      <IconBtn title="إزالة" icon={X} danger onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">ملاحظات (اختياري)</label>
          <input className={input} value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="مثل: طلبية الفرع الأسبوعية" />
        </div>

        {tried && formError && <p className="text-sm text-red-600">{formError}</p>}
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-gray-500">التحويل فوري. للتراجع اعمل تحويلاً عكسياً.</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              إلغاء
            </Button>
            <Button onClick={submit} loading={create.isPending}>
              تحويل {lines.length ? `(${lines.length} صنف)` : ""}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default Warehouses;
