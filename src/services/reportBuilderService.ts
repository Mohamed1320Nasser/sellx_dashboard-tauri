import { apiClient } from "./apiClient";

export type BuilderSource = "sales" | "purchases" | "expenses" | "products" | "clients";
export type FieldKind = "text" | "date" | "money" | "number";

export interface BuilderSourceDef {
  key: BuilderSource;
  label: string;
  dated: boolean;
  fields: { key: string; label: string; kind: FieldKind }[];
  groups: { key: string; label: string }[];
  filters: string[];
  defaults: string[];
}

export interface BuilderConfig {
  source: BuilderSource;
  columns: string[];
  groupBy?: string;
  from?: string;
  to?: string;
  filters?: Record<string, string>;
  sort?: { key: string; dir: "asc" | "desc" };
}

export interface BuilderResult {
  source: BuilderSource;
  title: string;
  from: string | null;
  to: string | null;
  columns: { key: string; label: string; kind: FieldKind }[];
  rows: Record<string, string | number | null>[];
  totals: Record<string, number>;
  count: number;
  truncated: boolean;
}

export interface SavedReport {
  id: string;
  name: string;
  source: BuilderSource;
  config: BuilderConfig;
  updatedAt: string;
  user: { id: number; fullname: string } | null;
}

const data = (res: any) => res?.data ?? res;

/** Build-your-own reports */
export const reportBuilderService = {
  async catalog(companyId: number): Promise<BuilderSourceDef[]> {
    return data(await apiClient.get("/report-builder/catalog", { params: { companyId } }));
  },
  async run(companyId: number, config: BuilderConfig): Promise<BuilderResult> {
    return data(await apiClient.post("/report-builder/run", { companyId, config }));
  },
  async saved(companyId: number): Promise<SavedReport[]> {
    return data(await apiClient.get("/report-builder/saved", { params: { companyId } }));
  },
  async save(companyId: number, v: { id?: string; name: string; config: BuilderConfig }): Promise<SavedReport> {
    const body = { companyId, name: v.name, config: v.config };
    return data(v.id ? await apiClient.put(`/report-builder/saved/${v.id}`, body) : await apiClient.post("/report-builder/saved", body));
  },
  async remove(companyId: number, id: string) {
    return data(await apiClient.delete(`/report-builder/saved/${id}`, { params: { companyId } }));
  },
};
