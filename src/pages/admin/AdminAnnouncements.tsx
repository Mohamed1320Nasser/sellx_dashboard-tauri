import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Info, Megaphone } from "lucide-react";
import { adminService, type Announcement } from "../../services/adminService";
import { Empty, Loading, LoadError } from "../../components/ui/DataParts";
import PageHeader from "../../components/ui/PageHeader";
import { Toggle } from "../../components/ui/Toggle";
import { showErrorToast, showSuccessToast } from "../../utils/errorHandler";
import { card, fmtDateTime, input } from "./adminUi";

/** "2026-12-05T14:30" (the picker's local time) → ISO, or null */
const iso = (v: string) => (v ? new Date(v).toISOString() : null);

const state = (a: Announcement) => {
  const now = Date.now();
  if (!a.active) return { label: "متوقف", cls: "bg-gray-100 text-gray-600" };
  // (a minute of slack: the database rounds the start to the second)
  if (new Date(a.startsAt).getTime() > now + 60_000) return { label: "مجدول", cls: "bg-amber-50 text-amber-700" };
  if (a.endsAt && new Date(a.endsAt).getTime() <= now) return { label: "انتهى", cls: "bg-gray-100 text-gray-600" };
  return { label: "ظاهر الآن", cls: "bg-emerald-50 text-emerald-700" };
};

/** A message at the top of every shop's screen (maintenance, news) */
const AdminAnnouncements: React.FC = () => {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["admin", "announcements"], queryFn: adminService.announcements });
  const [form, setForm] = useState({ message: "", level: "INFO", startsAt: "", endsAt: "" });
  const [touched, setTouched] = useState(false);

  const msgError = form.message.trim().length < 3 ? "اكتب نص الإعلان (3 أحرف على الأقل)" : null;
  const dateError = form.startsAt && form.endsAt && new Date(form.endsAt) <= new Date(form.startsAt) ? "النهاية يجب أن تكون بعد البداية" : null;

  const create = useMutation({
    mutationFn: () => adminService.createAnnouncement({ message: form.message.trim(), level: form.level, startsAt: iso(form.startsAt), endsAt: iso(form.endsAt) }),
    onSuccess: () => {
      showSuccessToast("تم نشر الإعلان");
      setForm({ message: "", level: "INFO", startsAt: "", endsAt: "" });
      setTouched(false);
      qc.invalidateQueries({ queryKey: ["admin", "announcements"] });
    },
    onError: (e) => showErrorToast(e),
  });
  const toggle = useMutation({
    mutationFn: (a: Announcement) => adminService.updateAnnouncement(a.id, { active: !a.active }),
    onSuccess: (a) => {
      showSuccessToast(a.active ? "الإعلان ظاهر" : "تم إيقاف الإعلان");
      qc.invalidateQueries({ queryKey: ["admin", "announcements"] });
    },
    onError: (e) => showErrorToast(e),
  });

  return (
    <div className="space-y-5">
      <PageHeader title="الإعلانات" subtitle="رسالة تظهر أعلى الشاشة لكل المحلات، مثل موعد صيانة" />

      <form
        className={`${card} space-y-3 p-5`}
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!msgError && !dateError) create.mutate();
        }}
      >
        <div>
          <label htmlFor="ann-msg" className="mb-1 block text-sm font-medium text-gray-700">
            نص الإعلان
          </label>
          <textarea id="ann-msg" rows={2} maxLength={500} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} className={input} placeholder="مثال: صيانة السيرفر الجمعة من 2 إلى 3 فجراً" />
          <div className="mt-1 flex justify-between text-xs">
            <span className="text-red-600">{touched && msgError}</span>
            <span className="text-gray-400">{form.message.length}/500</span>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <span className="mb-1 block text-sm font-medium text-gray-700">النوع</span>
            <div className="flex gap-1.5">
              {[
                { k: "INFO", l: "معلومة", I: Info },
                { k: "WARNING", l: "تنبيه", I: AlertTriangle },
              ].map(({ k, l, I }) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, level: k }))}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-lg border px-3 py-2 text-sm ${form.level === k ? (k === "WARNING" ? "border-amber-400 bg-amber-50 text-amber-800" : "border-primary-500 bg-primary-50 text-primary-700") : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                >
                  <I className="h-4 w-4" /> {l}
                </button>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              يبدأ <span className="font-normal text-gray-400">(فارغ = الآن)</span>
            </span>
            <input type="datetime-local" value={form.startsAt} onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))} className={input} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              ينتهي <span className="font-normal text-gray-400">(فارغ = حتى إيقافه)</span>
            </span>
            <input type="datetime-local" value={form.endsAt} min={form.startsAt || undefined} onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))} className={input} />
          </label>
        </div>
        {touched && dateError && <p className="text-xs text-red-600">{dateError}</p>}
        <div className="flex justify-end">
          <button type="submit" disabled={create.isPending} className="flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60">
            <Megaphone className="h-4 w-4" /> {create.isPending ? "جارٍ النشر…" : "نشر الإعلان"}
          </button>
        </div>
      </form>

      {error ? (
        <LoadError />
      ) : isLoading || !data ? (
        <Loading />
      ) : !data.length ? (
        <div className={card}>
          <Empty text="لا توجد إعلانات بعد" />
        </div>
      ) : (
        <ul className={`${card} divide-y divide-gray-100`}>
          {data.map((a) => {
            const s = state(a);
            return (
              <li key={a.id} className="flex items-start gap-3 px-5 py-3">
                {a.level === "WARNING" ? <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-500" /> : <Info className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary-600" />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gray-900">{a.message}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${s.cls}`}>{s.label}</span>
                    <span>من {fmtDateTime(a.startsAt)}</span>
                    {a.endsAt && <span>إلى {fmtDateTime(a.endsAt)}</span>}
                    {a.adminName && <span>· {a.adminName}</span>}
                  </p>
                </div>
                <Toggle enabled={a.active} disabled={toggle.isPending} onChange={() => toggle.mutate(a)} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default AdminAnnouncements;
