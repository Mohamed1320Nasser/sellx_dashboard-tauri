import { apiClient } from "./apiClient";

/** One product found in the list, checked against the shop */
export interface ImportFound {
  i: number;
  name: string;
  code: string | null;
  cost: number | null;
  price: number | null;
  unit: string | null;
  category: string | null;
  quantity: number | null;
  /** new = not in the shop; duplicate = already in the shop; maybe = probably in the shop */
  status: "new" | "duplicate" | "maybe";
  matchId: string | null;
  categoryId: string | null;
  /** a category to create (when none of the shop's fits) */
  newCategory: string | null;
  byWeight: boolean;
}

export interface ImportExisting {
  id: string;
  name: string;
  sku: string;
  unit: string | null;
  purchasePrice: number;
  sellingPrice: number;
}

export interface ImportResult {
  items: ImportFound[];
  products: ImportExisting[];
  categories: { id: string; name: string }[];
  markups: Record<string, number>;
  skippedDuplicates: number;
  tooMany: number;
  max: number;
}

export interface ImportSaveItem {
  name: string;
  sku?: string | null;
  categoryId?: string | null;
  newCategory?: string | null;
  unit?: string | null;
  purchasePrice: number;
  sellingPrice: number;
  allowDecimalQty?: boolean;
  stockQuantity?: number | null;
}

export type ImportSaveResult =
  | { saved: true; created: number; newCategories: number; pricesUpdated: number; ids: string[] }
  | { saved: false; errors: { index: number; message: string }[] };

const LONG = 240_000;

/** "Add products with AI" (AI add-on): read a product list, review it, save it */
export const productImportService = {
  /** a photo or PDF of a product list */
  readFile: async (companyId: number, file: File): Promise<ImportResult> => {
    const form = new FormData();
    form.append("file", file);
    const res: any = await apiClient.post("/product-import/read", form, {
      params: { companyId },
      headers: { "Content-Type": "multipart/form-data" },
      timeout: LONG,
    });
    return res.data.data;
  },

  /** the cells of an Excel / CSV file, read in the browser */
  readRows: async (companyId: number, rows: string[][]): Promise<ImportResult> => {
    const res: any = await apiClient.post("/product-import/rows", { rows }, { params: { companyId }, timeout: LONG });
    return res.data.data;
  },

  save: async (
    companyId: number,
    body: { warehouseId?: string | null; items: ImportSaveItem[]; priceUpdates: { productId: string; purchasePrice?: number | null; sellingPrice?: number | null }[] }
  ): Promise<ImportSaveResult> => {
    const res: any = await apiClient.post("/product-import/save", body, { params: { companyId }, timeout: 120_000 });
    return res.data.data;
  },
};
