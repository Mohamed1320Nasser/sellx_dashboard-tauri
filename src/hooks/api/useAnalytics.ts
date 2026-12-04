import { keepPreviousData, useQuery } from "@tanstack/react-query";
import analyticsService, {
  SalesTrendsFilters,
  ProductPerformanceFilters,
  CustomerAnalyticsFilters,
  InventoryAnalyticsFilters,
} from "../../services/analyticsService";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";

// Sales Trends Analytics Hook
export const useSalesTrends = (
  filters: Omit<SalesTrendsFilters, "companyId">
) => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;

  return useQuery({
    queryKey: ["analytics", "sales-trends", companyId, filters],
    queryFn: () => analyticsService.getSalesTrends({ ...filters, companyId }),
    enabled: !!companyId && companyId > 0,
  });
};

// Product Performance Analytics Hook
export const useProductPerformance = (
  filters: Omit<ProductPerformanceFilters, "companyId">
) => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;

  return useQuery({
    queryKey: ["analytics", "product-performance", companyId, filters],
    queryFn: () =>
      analyticsService.getProductPerformance({ ...filters, companyId }),
    enabled: !!companyId && companyId > 0,
  });
};

// Customer Analytics Hook
export const useCustomerAnalytics = (
  filters: Omit<CustomerAnalyticsFilters, "companyId">
) => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;

  return useQuery({
    queryKey: ["analytics", "customer-analytics", companyId, filters],
    queryFn: () =>
      analyticsService.getCustomerAnalytics({ ...filters, companyId }),
    enabled: !!companyId && companyId > 0,
  });
};

// Inventory Analytics Hook
export const useInventoryAnalytics = (
  filters: Omit<InventoryAnalyticsFilters, "companyId">
) => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;

  return useQuery({
    queryKey: ["analytics", "inventory-analytics", companyId, filters],
    queryFn: () =>
      analyticsService.getInventoryAnalytics({ ...filters, companyId }),
    enabled: !!companyId && companyId > 0,
  });
};

// Dashboard Summary Hook
export const useDashboardSummary = (range?: { from: string; to: string } | null) => {
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;

  // starts with "dashboard-summary" so a new sale or purchase refreshes it
  return useQuery({
    queryKey: ["dashboard-summary", companyId, range?.from ?? null, range?.to ?? null],
    queryFn: () => analyticsService.getDashboardSummary(companyId, range || undefined),
    enabled: !!companyId && companyId > 0 && range !== null,
    placeholderData: keepPreviousData,
  });
};
