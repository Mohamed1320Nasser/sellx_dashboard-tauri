import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Bot, Building2, CheckCircle2, Eye, Package, PauseCircle, PlayCircle, Receipt, Users, XCircle } from "lucide-react";
import { adminService, ACTION_LABEL, AI_LABEL, ROLE_LABEL, type AdminAi, type AdminCompany as Company, type AiCounted, type AiSwitch } from "../../services/adminService";
import { Loading, LoadError, Tile } from "../../components/ui/DataParts";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { Toggle } from "../../components/ui/Toggle";
import { formatCurrency, formatNumber } from "../../utils/currencyUtils";
import { showErrorToast, showSuccessToast } from "../../utils/errorHandler";
import { ago, card, fmtDate, fmtDateTime, input, ReasonDialog, StatusPill } from "./adminUi";
import UserActions from "./UserActions";
import SupportView from "./SupportView";

const COUNTED: AiCounted[] = ["invoice_read", "product_import", "shop_ask"];
const SWITCHES: AiSwitch[] = [...COUNTED, "daily_digest"];

/** One shop: who works there, how busy it is, its status and its AI add-on */
const AdminCompany: React.FC = () => {
  const id = Number(useParams().id);
  const qc = useQueryClient();
  const { data: c, isLoading, error } = useQuery({ queryKey: ["admin", "company", id], queryFn: () => adminService.company(id), enabled: id > 0 });
  const [dialog, setDialog] = useState<"approve" | "reject" | "suspend" | "reactivate" | null>(null);
  const [support, setSupport] = useState(false);

  const done = (msg: string) => {
    showSuccessToast(msg);
    setDialog(null);
    qc.invalidateQueries({ queryKey: ["admin"] });
  };
  const approve = useMutation({ mutationFn: (v: { ok: boolean; reason?: string }) => adminService.approve(id, v.ok, v.reason), onSuccess: (_, v) => done(v.ok ? "تمت الموافقة على المحل" : "تم رفض المحل"), onError: (e) => showErrorToast(e) });
  const suspend = useMutation({ mutationFn: (reason: string) => adminService.suspend(id, reason), onSuccess: () => done("تم إيقاف المحل"), onError: (e) => showErrorToast(e) });
  const reactivate = useMutation({ mutationFn: () => adminService.reactivate(id), onSuccess: () => done("تمت إعادة تفعيل المحل"), onError: (e) => showErrorToast(e) });

  if (error) return <LoadError />;
  if (isLoading || !c) return <Loading />;

  return (
    <div className="space-y-5">
      <Link to="/admin/companies" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        <ArrowRight className="h-4 w-4" /> كل المحلات
      </Link>

      <section className={`${card} p-5`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">{c.name}</h1>
              <StatusPill status={c.status} />
            </div>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-gray-500">
              <span>#{c.id}</span>
              {c.phone && <span dir="ltr">{c.phone}</span>}
              <span dir="ltr">{c.email}</span>
              <span>سُجّل {fmtDate(c.createdAt)}</span>
              {c.address && <span>{c.address}</span>}
            </p>
            {c.status === "SUSPENDED" && (
              <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                موقوف منذ {fmtDate(c.suspendedAt)}
                {c.suspendedReason && <> — {c.suspendedReason}</>}
              </p>
            )}
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-2">
            {c.status === "PENDING" && (
              <>
                <button type="button" onClick={() => setDialog("approve")} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> موافقة
                </button>
                <button type="button" onClick={() => setDialog("reject")} className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  <XCircle className="h-4 w-4" /> رفض
                </button>
              </>
            )}
            {c.status === "APPROVED" && (
              <button type="button" onClick={() => setDialog("suspend")} className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                <PauseCircle className="h-4 w-4" /> إيقاف المحل
              </button>
            )}
            {c.status === "SUSPENDED" && (
              <button type="button" onClick={() => setDialog("reactivate")} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                <PlayCircle className="h-4 w-4" /> إعادة التفعيل
              </button>
            )}
            <button type="button" onClick={() => setSupport((v) => !v)} className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              <Eye className="h-4 w-4" /> {support ? "إخفاء البيانات" : "عرض بيانات المحل"}
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile index={0} icon={Receipt} label="فواتير آخر ٣٠ يوم" value={formatNumber(c.stats.sales30.count)} sub={formatCurrency(c.stats.sales30.total)} />
        <Tile index={1} icon={Package} label="الأصناف" value={formatNumber(c.stats.products)} sub={`${formatNumber(c.stats.clients)} عميل`} />
        <Tile index={2} icon={Users} label="المستخدمون" value={formatNumber(c.users.length)} sub={`${formatNumber(c.stats.devices)} جهاز بدون إنترنت`} />
        <Tile index={3} icon={Building2} label="آخر بيع" value={c.stats.lastSaleAt ? ago(c.stats.lastSaleAt) : "—"} sub={`${formatNumber(c.stats.warehouses)} مخزن`} />
      </div>

      {support && <SupportView companyId={c.id} />}

      <div className="grid gap-5 lg:grid-cols-5">
        <AiCard company={c} />
        <section className={`${card} overflow-hidden lg:col-span-3`}>
          <h2 className="flex items-center gap-2 border-b border-gray-100 px-5 py-3 text-base font-bold text-gray-900">
            <Users className="h-5 w-5 text-gray-500" /> المستخدمون
          </h2>
          <ul className="divide-y divide-gray-100">
            {c.users.map((u) => (
              <li key={u.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-900">{u.fullname}</span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{ROLE_LABEL[u.role] ?? u.role}</span>
                    {!u.isActive && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">موقوف من المحل</span>}
                    {u.banned && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">محظور</span>}
                  </div>
                  <p className="text-xs text-gray-500">
                    <span dir="ltr">{u.username}</span> · آخر دخول: {ago(u.lastSeen)}
                    {u.banned && u.bannedReason && <> · {u.bannedReason}</>}
                  </p>
                </div>
                <UserActions user={u} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      {c.log.length > 0 && (
        <section className={`${card} p-5`}>
          <h2 className="mb-3 text-base font-bold text-gray-900">ما تم على هذا المحل</h2>
          <ul className="space-y-2 text-sm">
            {c.log.map((l) => (
              <li key={l.id} className="flex flex-wrap gap-x-2 text-gray-700">
                <span className="text-gray-500">{fmtDateTime(l.createdAt)}</span>
                <span className="font-medium">{ACTION_LABEL[l.action] ?? l.action}</span>
                <span className="text-gray-500">— {l.adminName}</span>
                {typeof l.details?.reason === "string" && <span className="text-gray-500">({l.details.reason})</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        isOpen={dialog === "approve"}
        onClose={() => setDialog(null)}
        onConfirm={() => approve.mutate({ ok: true })}
        type="info"
        title="الموافقة على المحل"
        message={`يستطيع ${c.name} البدء في استخدام SellX فوراً.`}
        confirmText="موافقة"
        isLoading={approve.isPending}
      />
      <ReasonDialog
        open={dialog === "reject"}
        title="رفض المحل"
        message="لن يستطيع هذا المحل الدخول."
        label="سبب الرفض"
        required={false}
        confirmText="رفض"
        busy={approve.isPending}
        onClose={() => setDialog(null)}
        onConfirm={(reason) => approve.mutate({ ok: false, reason: reason || undefined })}
      />
      <ReasonDialog
        open={dialog === "suspend"}
        title={`إيقاف ${c.name}`}
        message="كل مستخدمي المحل يخرجون ويرون رسالة الإيقاف مع السبب. البيانات لا تُحذف، ويمكن إعادة التفعيل في أي وقت."
        label="السبب (يظهر للمحل)"
        confirmText="إيقاف المحل"
        busy={suspend.isPending}
        onClose={() => setDialog(null)}
        onConfirm={(r) => suspend.mutate(r)}
      />
      <ConfirmDialog
        isOpen={dialog === "reactivate"}
        onClose={() => setDialog(null)}
        onConfirm={() => reactivate.mutate()}
        type="info"
        title="إعادة تفعيل المحل"
        message={`يعود ${c.name} للعمل كالمعتاد.`}
        confirmText="إعادة التفعيل"
        isLoading={reactivate.isPending}
      />
    </div>
  );
};

/** the AI add-on for this shop: on/off, each feature, and a monthly limit per feature (empty = the default) */
const AiCard: React.FC<{ company: Company }> = ({ company }) => {
  const qc = useQueryClient();
  const ai = company.ai;
  const fromServer = (a: AdminAi) => ({
    enabled: a.enabled,
    off: a.off,
    limits: Object.fromEntries(COUNTED.map((f) => [f, a.limits[f] !== undefined ? String(a.limits[f]) : ""])) as Record<AiCounted, string>,
  });
  const [form, setForm] = useState(() => fromServer(ai));
  useEffect(() => setForm(fromServer(ai)), [ai]);

  const bad = COUNTED.find((f) => form.limits[f] !== "" && !/^\d{1,6}$/.test(form.limits[f]));
  const dirty = JSON.stringify(form) !== JSON.stringify(fromServer(ai));
  const save = useMutation({
    mutationFn: () =>
      adminService.setAi(company.id, {
        enabled: form.enabled,
        off: form.off,
        limits: Object.fromEntries(COUNTED.map((f) => [f, form.limits[f] === "" ? null : Number(form.limits[f])])),
      }),
    onSuccess: () => {
      showSuccessToast("تم حفظ إعدادات الذكاء الاصطناعي");
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => showErrorToast(e),
  });

  return (
    <section className={`${card} p-5 lg:col-span-2`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
          <Bot className="h-5 w-5 text-primary-600" /> الذكاء الاصطناعي
        </h2>
        <Toggle enabled={form.enabled} onChange={(v) => setForm((f) => ({ ...f, enabled: v }))} />
      </div>
      {!ai.serverReady && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">مفتاح الذكاء الاصطناعي غير مضبوط على السيرفر: لن تعمل الميزات حتى يُضاف.</p>}

      <div className={`mt-4 space-y-3 ${form.enabled ? "" : "pointer-events-none opacity-50"}`} aria-disabled={!form.enabled}>
        {SWITCHES.map((f) => {
          const on = !form.off.includes(f);
          const counted = f !== "daily_digest" ? (f as AiCounted) : null;
          const usage = counted ? ai.features[counted] : null;
          return (
            <div key={f} className="rounded-xl border border-gray-100 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-800">{AI_LABEL[f]}</span>
                <Toggle enabled={on} disabled={!form.enabled} onChange={(v) => setForm((s) => ({ ...s, off: v ? s.off.filter((x) => x !== f) : [...s.off, f] }))} />
              </div>
              {counted && usage && (
                <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                  <span className="tabular-nums">
                    هذا الشهر {formatNumber(usage.used)} / {formatNumber(usage.limit)}
                  </span>
                  <label className="ms-auto flex items-center gap-1">
                    الحد
                    <input
                      inputMode="numeric"
                      value={form.limits[counted]}
                      placeholder={String(ai.defaults[counted])}
                      onChange={(e) => setForm((s) => ({ ...s, limits: { ...s.limits, [counted]: e.target.value.replace(/[^\d]/g, "") } }))}
                      aria-label={`الحد الشهري: ${AI_LABEL[f]}`}
                      className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-center text-xs tabular-nums focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:bg-gray-50"
                      disabled={!form.enabled || !on}
                    />
                  </label>
                </div>
              )}
            </div>
          );
        })}
        <p className="text-xs text-gray-400">الحد الفارغ = الافتراضي للسيرفر.</p>
      </div>

      {ai.history.some((h) => COUNTED.some((f) => h[f] > 0)) && (
        <table className="mt-4 w-full text-xs">
          <thead className="text-gray-500">
            <tr>
              <th className="py-1 text-start font-medium">الشهر</th>
              <th className="py-1 text-start font-medium">فواتير</th>
              <th className="py-1 text-start font-medium">أصناف</th>
              <th className="py-1 text-start font-medium">أسئلة</th>
            </tr>
          </thead>
          <tbody className="tabular-nums text-gray-700">
            {ai.history.map((h) => (
              <tr key={h.month}>
                <td className="py-0.5">{h.month}</td>
                <td>{formatNumber(h.invoice_read)}</td>
                <td>{formatNumber(h.product_import)}</td>
                <td>{formatNumber(h.shop_ask)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {bad && <p className="mt-3 text-xs text-red-600">الحد الشهري لـ«{AI_LABEL[bad]}» يجب أن يكون رقماً</p>}
      <div className="mt-4 flex justify-end gap-2">
        {dirty && (
          <button type="button" onClick={() => setForm(fromServer(ai))} className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
            تراجع
          </button>
        )}
        <button
          type="button"
          disabled={!dirty || !!bad || save.isPending}
          onClick={() => save.mutate()}
          className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {save.isPending ? "جارٍ الحفظ…" : "حفظ"}
        </button>
      </div>
    </section>
  );
};

export default AdminCompany;
