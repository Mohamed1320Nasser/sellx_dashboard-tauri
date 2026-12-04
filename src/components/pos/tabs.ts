/** Open sales on the selling screen (one tab each) */
export const MAX_POS_TABS = 5;

export interface PosTab {
  id: number;
  /** stable number shown while the sale has no customer name: "فاتورة 2" */
  no: number;
  count: number;
  total: number;
  client?: string;
}

export const tabLabel = (t: PosTab) => t.client || `فاتورة ${t.no}`;
