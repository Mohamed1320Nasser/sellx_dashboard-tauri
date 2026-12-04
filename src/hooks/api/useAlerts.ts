import { useQuery } from "@tanstack/react-query";
import { alertsService } from "../../services/alertsService";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import { usePermissionStore } from "../../stores/permissionStore";

export const alertsKey = (companyId: number) => ["alerts", "summary", companyId];

/** Smart alerts; only for users who can see analytics (managers and the owner) */
export const useAlerts = () => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const allowed = usePermissionStore((s) => s.hasPermission("canViewAnalytics"));
  return useQuery({
    queryKey: alertsKey(companyId),
    queryFn: () => alertsService.summary(companyId),
    enabled: !!companyId && allowed,
    staleTime: 60_000,
  });
};
