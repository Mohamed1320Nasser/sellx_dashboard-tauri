import { useQuery } from "@tanstack/react-query";
import { invoiceAiService } from "../../services/invoiceAiService";

/** Is the AI add-on on for this shop, and how much of this month's limits is used */
export function useAiStatus(companyId?: number) {
  return useQuery({
    queryKey: ["ai-status", companyId],
    queryFn: () => invoiceAiService.status(companyId!),
    enabled: !!companyId,
    staleTime: 60 * 1000,
    retry: false,
  });
}
