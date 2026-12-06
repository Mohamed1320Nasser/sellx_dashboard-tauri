import { apiClient } from "./apiClient";

export type AccountType = "CASH" | "BANK" | "WALLET";

export interface TreasuryAccount {
  id: string;
  name: string;
  type: AccountType;
  isDefault: boolean;
  isActive: boolean;
  openingBalance: number;
  balance: number;
  bankName: string | null;
  accountNumber: string | null;
  notes: string | null;
  createdAt: string;
}

export interface TreasuryOverview {
  list: TreasuryAccount[];
  totals: { cash: number; bank: number; wallet: number; all: number };
  cheques: { incoming: { count: number; amount: number }; outgoing: { count: number; amount: number } };
  /** cash still in open shift drawers: reaches the treasury when each shift closes */
  drawers?: { count: number; expectedCash: number; list: { id: string; register: string | null; user: string | null; startTime: string; expectedCash: number }[] };
}

export interface TreasuryEntry {
  id: string;
  amount: number;
  balance: number;
  kind: string;
  reference: string;
  description: string;
  entryDate: string;
  createdAt: string;
  user: { id: number; fullname: string } | null;
}

export interface Statement {
  account: TreasuryAccount;
  from: string;
  to: string;
  opening: number;
  closing: number;
  totalIn: number;
  totalOut: number;
  list: TreasuryEntry[];
  count: number;
}

export type ChequeStatus = "PENDING" | "CLEARED" | "BOUNCED";

export interface Cheque {
  id: string;
  direction: "IN" | "OUT";
  number: string;
  bankName: string;
  amount: number;
  dueDay: string;
  status: ChequeStatus;
  clearedAt: string | null;
  bouncedAt: string | null;
  bounceReason: string | null;
  notes: string | null;
  createdAt: string;
  client: { id: number; name: string } | null;
  supplier: { id: number; name: string } | null;
  account: { id: string; name: string } | null;
  user: { id: number; fullname: string } | null;
  payments: { id: string; amount: number; sale: { id: number; receiptNumber: string } | null; purchase: { id: number; invoiceNumber: string } | null }[];
}

export interface DueCheque {
  id: string;
  direction: "IN" | "OUT";
  number: string;
  bankName: string;
  amount: number;
  dueDay: string;
  overdue: boolean;
  party: string | null;
}

const data = (res: any) => res?.data ?? res;

/** Cash boxes, bank accounts, wallets, and cheques */
export const treasuryService = {
  async accounts(companyId: number): Promise<TreasuryOverview> {
    return data(await apiClient.get("/treasury/accounts", { params: { companyId } }));
  },
  async createAccount(body: { companyId: number; name: string; type: AccountType; openingBalance?: number; bankName?: string; accountNumber?: string; notes?: string }) {
    return data(await apiClient.post("/treasury/accounts", body));
  },
  async editAccount(id: string, body: Record<string, unknown> & { companyId: number }) {
    return data(await apiClient.put(`/treasury/accounts/${id}`, body));
  },
  async deleteAccount(id: string, companyId: number) {
    return data(await apiClient.delete(`/treasury/accounts/${id}`, { params: { companyId } }));
  },
  async statement(id: string, params: { companyId: number; page: number; limit: number; from?: string; to?: string }): Promise<Statement> {
    return data(await apiClient.get(`/treasury/accounts/${id}/statement`, { params }));
  },
  async transfer(body: { companyId: number; fromAccountId: string; toAccountId: string; amount: number; date?: string; notes?: string }) {
    return data(await apiClient.post("/treasury/transfer", body));
  },
  async entry(body: { companyId: number; accountId: string; direction: "IN" | "OUT"; amount: number; reason: string; date?: string }) {
    return data(await apiClient.post("/treasury/entry", body));
  },
  async deleteEntry(id: string, companyId: number) {
    return data(await apiClient.delete(`/treasury/entry/${id}`, { params: { companyId } }));
  },
  async cheques(params: { companyId: number; page: number; limit: number; direction?: "IN" | "OUT"; status?: ChequeStatus; search?: string; dueWithin?: number }): Promise<{
    today: string;
    list: Cheque[];
    count: number;
    pending: { incoming: number; outgoing: number };
  }> {
    return data(await apiClient.get("/treasury/cheques", { params }));
  },
  async clearCheque(id: string, body: { companyId: number; accountId?: string; date?: string }) {
    return data(await apiClient.post(`/treasury/cheques/${id}/clear`, body));
  },
  async bounceCheque(id: string, body: { companyId: number; reason?: string }) {
    return data(await apiClient.post(`/treasury/cheques/${id}/bounce`, body));
  },
};
