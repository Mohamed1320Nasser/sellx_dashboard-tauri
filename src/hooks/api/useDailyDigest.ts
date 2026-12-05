import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { dailyDigestService } from "../../services/dailyDigestService";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import { usePermissionStore } from "../../stores/permissionStore";
import { useAiStatus } from "./useAiStatus";
import { aiOn } from "../../services/invoiceAiService";

export const dailyDigestKey = (companyId: number) => ["daily-digest", companyId];

/** The nightly summaries: owners and managers of shops with the AI add-on */
export function useDailyDigest() {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const allowed = usePermissionStore((s) => s.hasPermission("canViewAnalytics"));
  const { data: ai } = useAiStatus(allowed ? companyId : undefined);
  const query = useQuery({
    queryKey: dailyDigestKey(companyId),
    queryFn: () => dailyDigestService.list(companyId),
    enabled: !!companyId && allowed && aiOn(ai, "daily_digest"),
    staleTime: 5 * 60_000,
  });
  return { ...query, companyId };
}

// which summary this browser has already shown (per shop), so the bell marks only a new one
const seenKey = (companyId: number) => `sellx-digest-seen-${companyId}`;
const EVENT = "sellx-digest-seen";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

export function useDigestSeen(companyId: number) {
  const seen = useSyncExternalStore(subscribe, () => localStorage.getItem(seenKey(companyId)));
  const markSeen = (day: string) => {
    if (localStorage.getItem(seenKey(companyId)) === day) return;
    localStorage.setItem(seenKey(companyId), day);
    window.dispatchEvent(new Event(EVENT));
  };
  return { seen, markSeen };
}

/** 1 when there is a summary this browser has not shown yet (for the bell) */
export function useUnseenDigest() {
  const { data, companyId } = useDailyDigest();
  const { seen } = useDigestSeen(companyId);
  const latest = data?.digests[0]?.day;
  return latest && (!seen || latest > seen) ? 1 : 0;
}
