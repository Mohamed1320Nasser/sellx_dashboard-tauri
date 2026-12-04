import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { reportBuilderService, type BuilderConfig } from "../../services/reportBuilderService";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import { handleApiError } from "../../utils/errorHandler";

const useCompanyId = () => {
  const { company } = useSessionAuthStore();
  return company?.companyId || company?.company?.id || 0;
};

export const useBuilderCatalog = () => {
  const companyId = useCompanyId();
  return useQuery({ queryKey: ["report-builder-catalog", companyId], queryFn: () => reportBuilderService.catalog(companyId), enabled: !!companyId, staleTime: Infinity });
};

export const useSavedReports = () => {
  const companyId = useCompanyId();
  return useQuery({ queryKey: ["saved-reports", companyId], queryFn: () => reportBuilderService.saved(companyId), enabled: !!companyId });
};

export const useRunReport = () => {
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (config: BuilderConfig) => reportBuilderService.run(companyId, config),
    onError: (e) => toast.error(handleApiError(e)),
  });
};

export const useSaveReport = () => {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (v: { id?: string; name: string; config: BuilderConfig }) => reportBuilderService.save(companyId, v),
    onSuccess: (_r, v) => {
      qc.invalidateQueries({ queryKey: ["saved-reports"] });
      toast.success(v.id ? "تم حفظ التقرير" : `تم حفظ «${v.name}»`);
    },
    onError: (e) => toast.error(handleApiError(e)),
  });
};

export const useDeleteReport = () => {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (id: string) => reportBuilderService.remove(companyId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["saved-reports"] });
      toast.success("تم حذف التقرير");
    },
    onError: (e) => toast.error(handleApiError(e)),
  });
};
