import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { commissionService, type SaveRule } from "../../services/commissionService";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import { handleApiError } from "../../utils/errorHandler";

const useCompanyId = () => {
  const { company } = useSessionAuthStore();
  return company?.companyId || company?.company?.id || 0;
};

export const useCommissionRules = () => {
  const companyId = useCompanyId();
  return useQuery({
    queryKey: ["commission-rules", companyId],
    queryFn: () => commissionService.rules(companyId),
    enabled: !!companyId,
  });
};

export const useCommissionReport = (month: string) => {
  const companyId = useCompanyId();
  return useQuery({
    queryKey: ["commission-report", companyId, month],
    queryFn: () => commissionService.report(companyId, month),
    enabled: !!companyId && !!month,
    placeholderData: keepPreviousData,
  });
};

const refresh = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["commission-rules"] });
  qc.invalidateQueries({ queryKey: ["commission-report"] });
};

export const useSaveRule = () => {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (v: SaveRule) => commissionService.save({ companyId, ...v }),
    onSuccess: (_r, v) => {
      refresh(qc);
      toast.success(v.id ? "تم حفظ النسبة" : "تمت إضافة النسبة");
    },
    onError: (e) => toast.error(handleApiError(e)),
  });
};

export const useDeleteRule = () => {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (id: string) => commissionService.remove(id, companyId),
    onSuccess: () => {
      refresh(qc);
      toast.success("تم حذف النسبة");
    },
    onError: (e) => toast.error(handleApiError(e)),
  });
};
