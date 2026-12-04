import { apiClient } from "./apiClient";

export interface AiProduct {
  id: string;
  name: string;
  sku: string;
  unit: string | null;
  purchasePrice: number;
  sellingPrice: number;
  allowDecimalQty: boolean;
  trackExpiry: boolean;
  categoryId: string;
}

export interface AiInvoiceLine {
  index: number;
  name: string;
  altName: string | null;
  code: string | null;
  quantity: number;
  unit: string | null;
  unitPrice: number;
  lineTotal: number;
  /** matched: sure · uncertain: please check · new: not in the shop yet */
  status: "matched" | "uncertain" | "new";
  productId: string | null;
  confidence: number;
  /** how it was matched: barcode on the invoice, remembered from this supplier, by the AI, or not at all */
  source: "code" | "memory" | "ai" | "none";
  candidateIds: string[];
  suggestion: { name: string; categoryId: string | null; unit: string | null };
}

export interface AiInvoiceResult {
  invoice: {
    supplierName: string | null;
    invoiceNumber: string | null;
    invoiceDate: string | null;
    subtotal: number | null;
    discount: number | null;
    tax: number | null;
    total: number | null;
  };
  lines: AiInvoiceLine[];
  /** the shop's products (the candidates point into it; the review searches it) */
  products: AiProduct[];
  /** usual markup by category id, plus "default" */
  markups: Record<string, number>;
  checks: { linesTotal: number; expectedTotal: number | null; totalsMatch: boolean | null };
}

export interface AiStatus {
  enabled: boolean;
  features: Partial<Record<"invoice_read" | "product_import", { used: number; limit: number }>>;
}

export const invoiceAiService = {
  status: async (companyId: number): Promise<AiStatus> => {
    const res: any = await apiClient.get("/invoice-ai/status", { params: { companyId } });
    return res?.data?.data ?? { enabled: false, features: {} };
  },

  /** After confirming: remember how this supplier writes each product (next time they match at once) */
  remember: (companyId: number, supplierId: number, lines: { name: string; productId: string }[]) =>
    apiClient.post("/invoice-ai/remember", { supplierId, lines }, { params: { companyId } }),

  /** Reads the invoice and matches it to the shop's products: a preview, nothing is saved */
  read: async (companyId: number, file: File, supplierId?: string): Promise<AiInvoiceResult> => {
    const form = new FormData();
    form.append("file", file);
    if (supplierId) form.append("supplierId", supplierId);
    const res: any = await apiClient.post("/invoice-ai/read", form, {
      params: { companyId },
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 180_000,
    });
    return res.data.data;
  },
};
