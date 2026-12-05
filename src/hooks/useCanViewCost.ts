import { useQuery } from "@tanstack/react-query";
import { permissionService } from "../services/permissionService";
import { useSessionAuthStore } from "../stores/sessionAuthStore";
import { usePermissionStore } from "../stores/permissionStore";

/** What the owner allowed this cashier on the Users page (one request for both switches) */
function useCashierLimits() {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const role = usePermissionStore((s) => s.role);
  const isCashier = (role || "").toUpperCase() === "CASHIER";
  const { data } = useQuery({
    queryKey: ["cashier-limits", companyId],
    queryFn: async () => {
      const r: any = await permissionService.getUserPermissions(companyId);
      const pick = (k: string) => {
        const v = r?.[k] ?? r?.data?.permissions?.[k] ?? r?.permissions?.[k];
        return typeof v === "boolean" ? v : null;
      };
      const max = r?.maxDiscount ?? r?.data?.permissions?.maxDiscount ?? r?.permissions?.maxDiscount;
      return {
        canViewCost: pick("canViewCost"),
        canViewShopDashboard: pick("canViewShopDashboard"),
        maxDiscount: typeof max === "number" ? max : null,
      };
    },
    enabled: !!companyId && isCashier,
    staleTime: 5 * 60_000,
  });
  return { isCashier, data };
}

/**
 * Can this user see purchase cost and profit? Admins and managers always; a cashier only when the
 * owner allowed it (Users page). The server hides them anyway; this hides the empty columns and cards.
 */
export function useCanViewCost(): boolean {
  const { isCashier, data } = useCashierLimits();
  if (!isCashier) return true;
  return data?.canViewCost === true;
}

/**
 * Does the dashboard show the whole shop? Admins and managers always; a cashier sees only their own
 * day unless the owner allowed more. null while a cashier's answer is still loading.
 */
export function useSeesShopDashboard(): boolean | null {
  const { isCashier, data } = useCashierLimits();
  if (!isCashier) return true;
  if (!data) return null;
  return data.canViewShopDashboard === true;
}

/**
 * The largest invoice discount (percent of the subtotal) this user may give; null = no limit
 * (admins, managers, or a cashier whose answer is still loading). The server enforces it anyway.
 */
export function useMaxDiscount(): number | null {
  const { isCashier, data } = useCashierLimits();
  if (!isCashier) return null;
  return data?.maxDiscount ?? null;
}
