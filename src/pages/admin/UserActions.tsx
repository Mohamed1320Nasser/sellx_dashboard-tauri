import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ban, LogOut, ShieldCheck } from "lucide-react";
import { adminService } from "../../services/adminService";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { showErrorToast, showSuccessToast } from "../../utils/errorHandler";
import { ReasonDialog } from "./adminUi";

/** ban / unban / sign out everywhere for one person (used on the users page and inside a shop) */
const UserActions: React.FC<{ user: { id: number; fullname: string; banned: boolean; role?: string } }> = ({ user }) => {
  const qc = useQueryClient();
  const [open, setOpen] = useState<"ban" | "unban" | "out" | null>(null);
  const done = (msg: string) => {
    showSuccessToast(msg);
    setOpen(null);
    qc.invalidateQueries({ queryKey: ["admin"] });
  };
  const ban = useMutation({ mutationFn: (reason: string) => adminService.ban(user.id, reason), onSuccess: () => done("تم الحظر وإخراجه من كل الأجهزة"), onError: (e) => showErrorToast(e) });
  const unban = useMutation({ mutationFn: () => adminService.unban(user.id), onSuccess: () => done("تم رفع الحظر"), onError: (e) => showErrorToast(e) });
  const out = useMutation({
    mutationFn: () => adminService.signOut(user.id),
    onSuccess: (r) => done(r.sessions ? `تم إخراجه من ${r.sessions} جهاز` : "لم يكن مسجلاً على أي جهاز"),
    onError: (e) => showErrorToast(e),
  });

  // another super admin: nothing to do from here
  if (user.role === "admin") return null;
  const btn = "flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition";
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {user.banned ? (
        <button type="button" onClick={() => setOpen("unban")} className={`${btn} border-emerald-200 text-emerald-700 hover:bg-emerald-50`}>
          <ShieldCheck className="h-3.5 w-3.5" /> رفع الحظر
        </button>
      ) : (
        <>
          <button type="button" onClick={() => setOpen("out")} className={`${btn} border-gray-200 text-gray-600 hover:bg-gray-50`} title="ينهي كل جلساته المفتوحة">
            <LogOut className="h-3.5 w-3.5" /> إخراج
          </button>
          <button type="button" onClick={() => setOpen("ban")} className={`${btn} border-red-200 text-red-600 hover:bg-red-50`}>
            <Ban className="h-3.5 w-3.5" /> حظر
          </button>
        </>
      )}

      <ReasonDialog
        open={open === "ban"}
        title={`حظر ${user.fullname}`}
        message="سيُخرج من كل الأجهزة فوراً ولن يستطيع الدخول حتى يُرفع الحظر. بيانات المحل لا تتأثر."
        label="سبب الحظر"
        confirmText="حظر"
        busy={ban.isPending}
        onClose={() => setOpen(null)}
        onConfirm={(r) => ban.mutate(r)}
      />
      <ConfirmDialog
        isOpen={open === "unban"}
        onClose={() => setOpen(null)}
        onConfirm={() => unban.mutate()}
        type="info"
        title="رفع الحظر"
        message={`يستطيع ${user.fullname} الدخول مرة أخرى.`}
        confirmText="رفع الحظر"
        isLoading={unban.isPending}
      />
      <ConfirmDialog
        isOpen={open === "out"}
        onClose={() => setOpen(null)}
        onConfirm={() => out.mutate()}
        type="warning"
        title="إخراج من كل الأجهزة"
        message={`سيُطلب من ${user.fullname} تسجيل الدخول من جديد على كل أجهزته. لا يُحظر.`}
        confirmText="إخراج"
        isLoading={out.isPending}
      />
    </div>
  );
};

export default UserActions;
