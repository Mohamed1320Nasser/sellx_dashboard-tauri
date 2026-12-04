import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { warehouseService } from "../../services/warehouseService";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import { handleApiError } from "../../utils/errorHandler";

const useCompanyId = () => {
  const { company } = useSessionAuthStore();
  return company?.companyId || company?.company?.id || 0;
};

/**
 * The company's warehouses. `multi` is true only with two or more in use: every warehouse choice on
 * other screens (POS, purchase, stocktake, adjustment) is hidden for a shop with one.
 */
export const useWarehouses = () => {
  const companyId = useCompanyId();
  const q = useQuery({
    queryKey: ["warehouses", companyId],
    queryFn: () => warehouseService.list(companyId),
    enabled: !!companyId,
    staleTime: 60_000,
  });
  const all = q.data?.list ?? [];
  const active = all.filter((w) => w.isActive);
  const main = all.find((w) => w.isDefault) ?? null;
  return { ...q, all, active, main, multi: active.length > 1 };
};

export const useWarehouseStock = (id: string | null, params: { page: number; limit: number; search?: string; show?: "in" | "all" }) => {
  const companyId = useCompanyId();
  return useQuery({
    queryKey: ["warehouse-stock", id, companyId, params],
    queryFn: () => warehouseService.stock(id!, { companyId, ...params }),
    enabled: !!companyId && !!id,
    placeholderData: keepPreviousData,
  });
};

export const useProductStocks = (productId: string | undefined, enabled = true) => {
  const companyId = useCompanyId();
  return useQuery({
    queryKey: ["product-stocks", productId, companyId],
    queryFn: () => warehouseService.productStocks(productId!, companyId),
    enabled: !!companyId && !!productId && enabled,
  });
};

export const useTransfers = (params: { page: number; limit: number; warehouseId?: string; search?: string }) => {
  const companyId = useCompanyId();
  return useQuery({
    queryKey: ["stock-transfers", companyId, params],
    queryFn: () => warehouseService.transfers({ companyId, ...params }),
    enabled: !!companyId,
    placeholderData: keepPreviousData,
  });
};

/** after anything that moves stock between warehouses */
export const invalidateStock = (qc: ReturnType<typeof useQueryClient>) => {
  for (const key of ["warehouses", "warehouse-stock", "product-stocks", "stock-transfers", "products", "stock-movements", "stockMovements", "dashboard-summary", "alerts"]) {
    qc.invalidateQueries({ queryKey: [key] });
  }
};

export const useSaveWarehouse = () => {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (v: { id?: string; name?: string; location?: string; isDefault?: boolean; isActive?: boolean }) =>
      v.id ? warehouseService.edit(v.id, { companyId, ...v, id: undefined } as any) : warehouseService.create({ companyId, name: v.name!, location: v.location }),
    onSuccess: () => invalidateStock(qc),
    onError: (e) => toast.error(handleApiError(e)),
  });
};

export const useRemoveWarehouse = () => {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (id: string) => warehouseService.remove(id, companyId),
    onSuccess: () => {
      invalidateStock(qc);
      toast.success("تم حذف المخزن");
    },
    onError: (e) => toast.error(handleApiError(e)),
  });
};

export const useCreateTransfer = () => {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (body: { fromWarehouseId: string; toWarehouseId: string; notes?: string; items: { productId: string; quantity: number }[] }) =>
      warehouseService.transfer({ companyId, ...body }),
    onSuccess: (t) => {
      invalidateStock(qc);
      toast.success(`تم التحويل ${t.number}`);
    },
    onError: (e) => toast.error(handleApiError(e)),
  });
};
