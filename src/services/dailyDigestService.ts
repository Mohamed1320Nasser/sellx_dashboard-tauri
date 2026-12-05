import { apiClient } from "./apiClient";

export interface DigestFacts {
  day: string;
  sales: { total: number; profit: number; invoices: number; average: number; returns: number };
  lastWeek: { day: string; total: number; profit: number; invoices: number };
  month: { total: number; profit: number; lastMonthSameDays: number };
  expenses: number;
  collected: number;
  topProducts: { name: string; qty: number; total: number }[];
  stock: { low: number; out: number };
  owed: { total: number; overdueInvoices: number };
  chequesDue: number;
}

export interface Digest {
  day: string;
  facts: DigestFacts;
  note: string | null;
  createdAt: string;
}

export interface DigestList {
  hour: number;
  email: boolean;
  digests: Digest[];
}

/** AI add-on: the nightly shop summary */
export const dailyDigestService = {
  list: async (companyId: number): Promise<DigestList> => {
    const res: any = await apiClient.get("/daily-digest", { params: { companyId } });
    return res.data.data;
  },
  setEmail: async (companyId: number, on: boolean): Promise<{ email: boolean }> => {
    const res: any = await apiClient.put("/daily-digest/email", { on }, { params: { companyId } });
    return res.data.data;
  },
};
