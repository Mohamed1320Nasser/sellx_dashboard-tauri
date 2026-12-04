import { apiClient } from "./apiClient";

export type CommissionBasis = "SALES" | "PROFIT";

export interface CommissionRule {
  id: string;
  userId: number | null;
  categoryId: string | null;
  rate: number;
  basis: CommissionBasis;
  isActive: boolean;
  user: { id: number; fullname: string } | null;
  category: { id: string; name: string } | null;
}

export interface CommissionRules {
  list: CommissionRule[];
  staff: { id: number; fullname: string; role: string; isActive: boolean }[];
  categories: { id: string; name: string }[];
}

export interface CommissionLine {
  category: { id: string; name: string } | null;
  sales: number;
  returns: number;
  netSales: number;
  netProfit: number;
  rate: number;
  basis: CommissionBasis | null;
  base: number;
  commission: number;
}

export interface CommissionReport {
  month: string;
  from: string;
  to: string;
  hasRules: boolean;
  rows: {
    user: { id: number; fullname: string };
    invoices: number;
    sales: number;
    returns: number;
    netSales: number;
    commission: number;
    noRule: boolean;
    lines: CommissionLine[];
  }[];
  totals: { netSales: number; commission: number; people: number };
}

export type SaveRule = { id?: string; userId: number | null; categoryId: string | null; rate: number; basis: CommissionBasis; isActive?: boolean };

const data = (res: any) => res?.data ?? res;

/** Sales commissions: rates and the monthly report */
export const commissionService = {
  async rules(companyId: number): Promise<CommissionRules> {
    return data(await apiClient.get("/commission/rules", { params: { companyId } }));
  },
  async save({ id, ...body }: SaveRule & { companyId: number }) {
    return data(id ? await apiClient.put(`/commission/rules/${id}`, body) : await apiClient.post("/commission/rules", body));
  },
  async remove(id: string, companyId: number) {
    return data(await apiClient.delete(`/commission/rules/${id}`, { params: { companyId } }));
  },
  async report(companyId: number, month: string): Promise<CommissionReport> {
    return data(await apiClient.get("/commission/report", { params: { companyId, month } }));
  },
};
