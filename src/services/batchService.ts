import { apiClient } from './apiClient';

export type BatchStatus = 'expired' | 'soon' | 'ok' | 'undated';

export interface ProductBatch {
  id: string;
  batchNo: string | null;
  /** yyyy-MM-dd, null = stock from before tracking began */
  expiryDate: string | null;
  /** days from today (negative = expired) */
  daysLeft: number | null;
  status: BatchStatus;
  quantity: number;
  received: number;
  value: number;
  receivedAt: string;
  warehouse: { id: string; name: string };
}

export interface ExpiryRow {
  id: string;
  batchNo: string | null;
  expiryDate: string;
  daysLeft: number;
  status: 'expired' | 'soon';
  quantity: number;
  value: number;
  product: { id: string; name: string; sku: string; unit: string | null };
  warehouse: { id: string; name: string };
}

export interface ExpiryReport {
  days: number;
  rows: ExpiryRow[];
  expired: { batches: number; value: number };
  soon: { batches: number; value: number };
  /** tracked stock still without a date */
  undated: number;
}

const unwrap = (res: any) => res?.data?.data ?? res?.data;

/** Batches with expiry dates (managers) */
export const batchService = {
  async product(companyId: number, productId: string): Promise<{ trackExpiry: boolean; batches: ProductBatch[] }> {
    return unwrap(await apiClient.get(`/batch/product/${productId}`, { params: { companyId } }));
  },
  async expiry(companyId: number, days: number, warehouseId?: string): Promise<ExpiryReport> {
    return unwrap(await apiClient.get('/batch/expiry', { params: { companyId, days, ...(warehouseId && { warehouseId }) } }));
  },
  async edit(companyId: number, id: string, data: { expiryDate?: string | null; batchNo?: string }) {
    return unwrap(await apiClient.put(`/batch/${id}`, { companyId, ...data }));
  },
  async adjust(companyId: number, id: string, quantity: number, reason: string) {
    return unwrap(await apiClient.post(`/batch/${id}/adjust`, { companyId, quantity, reason }));
  },
};
