import { apiClient } from "./apiClient";

export interface AlertProduct {
  id: string;
  name: string;
  sku: string;
  unit?: string | null;
  stockQuantity: number;
  minStockLevel?: number;
}
export interface OverdueSale {
  id: number;
  receiptNumber: string;
  saleDate: string;
  client: { id: number; name: string; phone?: string | null } | null;
  total: number;
  remaining: number;
  days: number;
}
export interface Band {
  count: number;
  amount: number;
}
export interface AlertsSummary {
  asOf: string;
  overdueDays: number;
  counts: { shifts?: number; lowStock: number; outOfStock: number; overdueSales: number; duplicateProducts: number; duplicatePhones: number; chequesDue?: number; expiring?: number; expired?: number };
  /** open shifts left open too long (`longShiftHours`) or whose drawer should hold less than nothing */
  longShiftHours?: number;
  shifts?: { id: string; register: string | null; user: string | null; startTime: string; hoursOpen: number; expectedCash: number; tooLong: boolean; negative: boolean }[];
  /** cheques waiting: overdue or due within `chequeDays` */
  chequeDays?: number;
  chequesDue?: { id: string; direction: "IN" | "OUT"; number: string; bankName: string; amount: number; dueDay: string; overdue: boolean; party: string | null }[];
  /** batches expired or expiring within `expiryDays` (products that track expiry) */
  expiryDays?: number;
  expiring?: { id: string; product: { id: string; name: string; unit: string | null }; warehouse: string; expiryDate: string; daysLeft: number; quantity: number }[];
  receivables: { fresh: Band; dueSoon: Band; overdue: Band; total: number };
  lowStock: AlertProduct[];
  overdueSales: OverdueSale[];
  overdueTotal: number;
  duplicateProducts: { name: string; products: AlertProduct[] }[];
  duplicatePhones: { phone: string; clients: { id: number; name: string; phone: string }[] }[];
}

/** Smart alerts (managers): low stock, unpaid invoices by age, duplicate products and customers */
export const alertsService = {
  async summary(companyId: number): Promise<AlertsSummary> {
    const res: any = await apiClient.get("/alerts/summary", { params: { companyId } });
    return res?.data ?? res;
  },
};
