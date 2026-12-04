import React from "react";
import toast from "react-hot-toast";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import QtyInput from "../ui/QtyInput";
import LinePrice from "../sales/LinePrice";
import { formatCurrency } from "../../utils/currencyUtils";
import { addQty, cartCountLabel, formatQty } from "../../utils/quantity";
import { lineKey, originalPrice, piecesOf, type SaleItem } from "./cart";

interface Props {
  items: SaleItem[];
  /** stock of the line's product in the selling warehouse */
  stockOf: (item: SaleItem) => number;
  /** pieces of a product already in the cart (a carton of 12 counts 12) */
  piecesInCart: (productId: number) => number;
  canNegotiate: boolean;
  multiWarehouse: boolean;
  onPack: (key: string, packId: string) => void;
  onPrice: (key: string, price: number | null) => void;
  onQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  qtyRef: (key: string, el: HTMLInputElement | null) => void;
  /** after any change: back to the scan box */
  onDone: () => void;
}

const stepBtn = "flex h-8 w-8 items-center justify-center rounded-md border transition-colors";

/** The POS cart: one line per product and pack, with pack switch, price, quantity and remove */
const PosCart: React.FC<Props> = ({ items, stockOf, piecesInCart, canNegotiate, multiWarehouse, onPack, onPrice, onQty, onRemove, qtyRef, onDone }) => (
  <div className="flex min-h-[9rem] flex-1 basis-0 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white xl:col-span-4">
    <div className="flex flex-shrink-0 items-center justify-between border-b border-gray-200 bg-gray-50 px-3 py-2">
      <h3 className="flex items-center gap-1.5 text-base font-semibold text-gray-900">
        <ShoppingCart className="h-5 w-5" />
        السلة
      </h3>
      <span className="text-sm text-gray-600">
        {items.length === 0 ? "فارغة" : items.some((i) => i.allowDecimalQty) ? `${items.length} صنف` : `${items.length} صنف · ${cartCountLabel(items)}`}
      </span>
    </div>

    <div className="min-h-0 flex-1 overflow-y-auto">
      {items.length > 0 ? (
        <div className="divide-y divide-gray-100">
          {items.map((item) => {
            const key = lineKey(item);
            // another one of this line (a piece, or a whole pack) would not fit
            const isMaxReached = addQty(piecesInCart(item.productId), item.packFactor || 1) > stockOf(item);
            const plusBlocked = isMaxReached && !multiWarehouse;
            const then = (fn: () => void) => () => {
              fn();
              onDone();
            };
            return (
              <div key={key} className={`flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 transition-colors ${isMaxReached ? "bg-amber-50" : "hover:bg-gray-50"}`}>
                {/* name keeps at least ~9rem; on a narrow cart the controls drop to a second line */}
                <div className="min-w-[9rem] flex-1">
                  <p dir="auto" className="line-clamp-2 break-words text-right text-sm font-medium leading-snug text-gray-900" title={item.productName}>
                    {item.productName}
                  </p>
                  {item.packs && item.packs.length > 0 && (
                    <div role="radiogroup" aria-label="البيع بالقطعة أو بالعبوة" className="mt-1 inline-flex overflow-hidden rounded-md border border-gray-200 text-xs">
                      {[{ id: "", label: item.piece?.allowDecimalQty ? item.unit || "وحدة" : "قطعة" }, ...item.packs.map((p) => ({ id: p.id, label: `${p.name} ${formatQty(p.factor)}` }))].map((opt, k) => {
                        const selected = (item.packId || "") === opt.id;
                        return (
                          <button
                            key={opt.id || "piece"}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={then(() => onPack(key, opt.id))}
                            className={`px-2 py-1 font-medium transition-colors ${k > 0 ? "border-r border-gray-200" : ""} ${selected ? "bg-primary-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-gray-500">
                    <LinePrice
                      price={item.unitPrice}
                      original={originalPrice(item)}
                      suffix={item.packName ? ` / ${item.packName}` : item.allowDecimalQty && item.unit ? ` / ${item.unit}` : ""}
                      editable={canNegotiate}
                      onChange={(price) => onPrice(key, price)}
                      onDone={onDone}
                    />
                    {item.packFactor ? <span className="whitespace-nowrap text-gray-400">= {formatQty(piecesOf(item), item.piece?.allowDecimalQty ? item.unit : "قطعة")}</span> : null}
                    {isMaxReached && <span className="whitespace-nowrap text-amber-600">· آخر الكمية</span>}
                  </p>
                </div>

                <div className="mr-auto flex flex-shrink-0 items-center gap-2">
                  <div className="flex items-center gap-1">
                    {!item.allowDecimalQty && (
                      <button type="button" aria-label="إنقاص الكمية" onClick={then(() => onQty(key, item.quantity - 1))} className={`${stepBtn} border-gray-300 bg-white text-gray-700 hover:bg-gray-50`}>
                        <Minus className="h-4 w-4" />
                      </button>
                    )}
                    <QtyInput
                      ref={(el) => qtyRef(key, el)}
                      product={item}
                      value={item.quantity}
                      aria-label={item.allowDecimalQty ? `الوزن / الكمية (${item.unit || "وحدة"})` : "الكمية"}
                      onChange={(q) => onQty(key, q)}
                      onInvalid={(m) => toast.error(m)}
                      onKeyDown={(e) => {
                        // Enter = done with this line: back to scanning, not "save the sale"
                        if (e.key === "Enter") {
                          e.preventDefault();
                          onDone();
                        }
                      }}
                      className={`${item.allowDecimalQty ? "w-20" : "w-12"} h-8 rounded-md border border-gray-300 px-1 text-center text-base font-bold focus:border-primary-500 focus:ring-1 focus:ring-primary-500 ${
                        isMaxReached ? "text-amber-600" : "text-gray-900"
                      }`}
                    />
                    {item.allowDecimalQty && item.unit && <span className="w-8 text-xs text-gray-500">{item.unit}</span>}
                    {!item.allowDecimalQty && (
                      <button
                        type="button"
                        aria-label="زيادة الكمية"
                        onClick={then(() => onQty(key, item.quantity + 1))}
                        disabled={plusBlocked}
                        className={`${stepBtn} ${plusBlocked ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <span className="w-24 whitespace-nowrap text-left text-base font-bold text-gray-900">{formatCurrency(item.total)}</span>
                  <button
                    type="button"
                    aria-label="حذف من السلة"
                    title="حذف"
                    onClick={then(() => onRemove(key))}
                    className="flex-shrink-0 rounded p-1.5 text-red-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex h-full flex-col items-center justify-center py-8 text-gray-400">
          <ShoppingCart className="mb-2 h-12 w-12" />
          <p className="text-sm">امسح باركود أو اختر منتجاً</p>
        </div>
      )}
    </div>
  </div>
);

export default PosCart;
