import { qtyTimes } from "../../utils/quantity";

/** A POS cart line and the helpers around it */
export interface SaleItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  /** The product's default (retail) price, so the line can be repriced when the list changes */
  basePrice: number;
  total: number;
  stock: number;
  /** Sold by weight / length: fractional quantity allowed */
  allowDecimalQty?: boolean;
  unit?: string | null;
  /** Sold as a pack (carton of 12 ...): quantity = packs, unitPrice = price of one pack */
  packId?: string | null;
  packName?: string | null;
  packFactor?: number | null;
  /** The product's packs, to switch the line between piece and pack */
  packs?: ProductPack[];
  /** The product sold by the piece (price, weighed or not), to switch a pack line back */
  piece?: { sellingPrice: number; allowDecimalQty: boolean };
  /** A manager agreed another price with the customer: unitPrice is that price, listPrice the original */
  negotiated?: boolean;
  listPrice?: number;
}

/** The line's price before any negotiation */
export const originalPrice = (item: SaleItem) => (item.negotiated ? item.listPrice ?? item.unitPrice : item.unitPrice);

export interface ProductPack {
  id: string;
  name: string;
  factor: number;
  sellingPrice: number;
  barcode?: string | null;
}

/** One cart line per product and pack: pieces and cartons of the same product sit side by side */
export const lineKey = (item: { productId: number | string; packId?: string | null }) => `${item.productId}|${item.packId || ""}`;
/** Pieces a line takes from stock */
export const piecesOf = (item: SaleItem) => (item.packFactor ? qtyTimes(item.quantity, item.packFactor) : item.quantity);
