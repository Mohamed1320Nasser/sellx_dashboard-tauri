import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { treasuryService, type AccountType, type ChequeStatus } from "../../services/treasuryService";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import { handleApiError } from "../../utils/errorHandler";

const useCompanyId = () => {
  const { company } = useSessionAuthStore();
  return company?.companyId || company?.company?.id || 0;
};

/** Accounts with balances. Only managers and the owner can read it: pass enabled=false for others. */
export const useTreasury = (enabled = true) => {
  const companyId = useCompanyId();
  const q = useQuery({
    queryKey: ["treasury", companyId],
    queryFn: () => treasuryService.accounts(companyId),
    enabled: !!companyId && enabled,
    staleTime: 30_000,
  });
  const list = q.data?.list ?? [];
  return { ...q, list, active: list.filter((a) => a.isActive) };
};

export const useStatement = (id: string | null, params: { page: number; limit: number; from?: string; to?: string }) => {
  const companyId = useCompanyId();
  return useQuery({
    queryKey: ["treasury-statement", id, companyId, params],
    queryFn: () => treasuryService.statement(id!, { companyId, ...params }),
    enabled: !!companyId && !!id,
    placeholderData: keepPreviousData,
  });
};

export const useCheques = (params: { page: number; limit: number; direction?: "IN" | "OUT"; status?: ChequeStatus; search?: string }) => {
  const companyId = useCompanyId();
  return useQuery({
    queryKey: ["cheques", companyId, params],
    queryFn: () => treasuryService.cheques({ companyId, ...params }),
    enabled: !!companyId,
    placeholderData: keepPreviousData,
  });
};

/** after anything that moves money */
export const invalidateMoney = (qc: ReturnType<typeof useQueryClient>) => {
  for (const key of ["treasury", "treasury-statement", "cheques", "alerts", "sales", "sale", "purchases", "purchase", "payments", "client", "clients", "supplier", "suppliers", "dashboard-summary"]) {
    qc.invalidateQueries({ queryKey: [key] });
  }
};

const useMoneyMutation = <T,>(fn: (companyId: number, v: T) => Promise<unknown>, success?: string | ((v: T) => string)) => {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (v: T) => fn(companyId, v),
    onSuccess: (_r, v) => {
      invalidateMoney(qc);
      if (success) toast.success(typeof success === "function" ? success(v) : success);
    },
    onError: (e) => toast.error(handleApiError(e)),
  });
};

export const useSaveAccount = () =>
  useMoneyMutation(
    (companyId, v: { id?: string; name: string; type: AccountType; openingBalance?: number; bankName?: string; accountNumber?: string; notes?: string }) =>
      v.id
        ? treasuryService.editAccount(v.id, { companyId, name: v.name, openingBalance: v.openingBalance, bankName: v.bankName ?? "", accountNumber: v.accountNumber ?? "", notes: v.notes ?? "" })
        : treasuryService.createAccount({ companyId, ...v }),
    (v) => (v.id ? "تم حفظ الحساب" : "تمت إضافة الحساب")
  );

export const useAccountFlags = () =>
  useMoneyMutation((companyId, v: { id: string; isDefault?: boolean; isActive?: boolean }) => treasuryService.editAccount(v.id, { companyId, isDefault: v.isDefault, isActive: v.isActive }));

export const useDeleteAccount = () => useMoneyMutation((companyId, id: string) => treasuryService.deleteAccount(id, companyId), "تم حذف الحساب");

export const useTreasuryTransfer = () =>
  useMoneyMutation(
    (companyId, v: { fromAccountId: string; toAccountId: string; amount: number; date?: string; notes?: string }) => treasuryService.transfer({ companyId, ...v }),
    "تم التحويل"
  );

export const useTreasuryEntry = () =>
  useMoneyMutation(
    (companyId, v: { accountId: string; direction: "IN" | "OUT"; amount: number; reason: string; date?: string }) => treasuryService.entry({ companyId, ...v }),
    (v) => (v.direction === "IN" ? "تم تسجيل الإيداع" : "تم تسجيل السحب")
  );

export const useDeleteEntry = () => useMoneyMutation((companyId, id: string) => treasuryService.deleteEntry(id, companyId), "تم إلغاء الحركة");

export const useClearCheque = () =>
  useMoneyMutation((companyId, v: { id: string; accountId?: string; date?: string }) => treasuryService.clearCheque(v.id, { companyId, accountId: v.accountId, date: v.date }), "تم تسجيل صرف الشيك");

export const useBounceCheque = () =>
  useMoneyMutation((companyId, v: { id: string; reason?: string }) => treasuryService.bounceCheque(v.id, { companyId, reason: v.reason }), "تم تسجيل الشيك مرتداً وإلغاء دفعاته");
