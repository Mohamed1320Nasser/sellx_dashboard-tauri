import { apiClient } from "./apiClient";

export interface Warehouse {
  id: string;
  name: string;
  location: string | null;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  cashRegisters: { id: string; name: string }[];
  devices: { id: string; name: string }[];
  /** products with stock here */
  products: number;
  units: number;
  /** null for users who don't see cost */
  stockValue: number | null;
}

export interface WarehouseStockRow {
  id: string;
  name: string;
  sku: string;
  unit: string | null;
  allowDecimalQty: boolean;
  /** in this warehouse */
  quantity: number;
  /** in all warehouses */
  stockQuantity: number;
  minStockLevel: number;
  purchasePrice: number | null;
  sellingPrice: number;
  category: { id: string; name: string } | null;
}

export interface WarehouseStock {
  warehouse: { id: string; name: string };
  list: WarehouseStockRow[];
  count: number;
  totals: { products: number; units: number; stockValue: number | null };
}

export interface ProductStocks {
  total: number;
  list: { id: string; name: string; isDefault: boolean; isActive: boolean; quantity: number }[];
}

export interface StockTransfer {
  id: string;
  number: string;
  notes: string | null;
  createdAt: string;
  fromWarehouse: { id: string; name: string };
  toWarehouse: { id: string; name: string };
  user: { id: number; fullname: string };
  products?: number;
  units?: number;
  items?: { id: string; quantity: number; product: { id: string; name: string; sku: string; unit: string | null } }[];
}

const data = (res: any) => res?.data ?? res;

/** Warehouses, what is in each, and transfers between them */
export const warehouseService = {
  async list(companyId: number): Promise<{ list: Warehouse[]; count: number }> {
    return data(await apiClient.get("/warehouse/list", { params: { companyId } }));
  },
  async create(body: { companyId: number; name: string; location?: string }): Promise<Warehouse> {
    return data(await apiClient.post("/warehouse/new", body));
  },
  async edit(id: string, body: { companyId: number; name?: string; location?: string; isDefault?: boolean; isActive?: boolean }) {
    return data(await apiClient.put(`/warehouse/single/${id}`, body));
  },
  async remove(id: string, companyId: number) {
    return data(await apiClient.delete(`/warehouse/single/${id}`, { params: { companyId } }));
  },
  async stock(id: string, params: { companyId: number; page: number; limit: number; search?: string; show?: "in" | "all" }): Promise<WarehouseStock> {
    return data(await apiClient.get(`/warehouse/single/${id}/stock`, { params }));
  },
  async productStocks(productId: string, companyId: number): Promise<ProductStocks> {
    return data(await apiClient.get(`/warehouse/product/${productId}`, { params: { companyId } }));
  },
  async transfer(body: { companyId: number; fromWarehouseId: string; toWarehouseId: string; notes?: string; items: { productId: string; quantity: number }[] }): Promise<StockTransfer> {
    return data(await apiClient.post("/warehouse/transfer", body));
  },
  async transfers(params: { companyId: number; page: number; limit: number; warehouseId?: string; search?: string }): Promise<{ list: StockTransfer[]; count: number }> {
    return data(await apiClient.get("/warehouse/transfer/list", { params }));
  },
  async getTransfer(id: string, companyId: number): Promise<StockTransfer> {
    return data(await apiClient.get(`/warehouse/transfer/${id}`, { params: { companyId } }));
  },
};
