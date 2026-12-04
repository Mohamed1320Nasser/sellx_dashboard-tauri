import React from "react";
import { ArrowRight, ShoppingCart } from "lucide-react";
import { formatCurrency } from "../../utils/currencyUtils";

interface Props {
  view: "products" | "cart";
  onView: (v: "products" | "cart") => void;
  count: number;
  total: number;
  onCheckout: () => void;
  busy: boolean;
}

/** Phones only: the sale's total always at the thumb — open the cart, or finish the sale */
const PosMobileBar: React.FC<Props> = ({ view, onView, count, total, onCheckout, busy }) => (
  <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
    {view === "products" ? (
      <button
        type="button"
        onClick={() => onView("cart")}
        className="flex h-12 w-full items-center justify-between rounded-xl bg-primary-600 px-4 font-bold text-white active:bg-primary-700"
      >
        <span className="flex items-center gap-2">
          <span className="relative">
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && <span className="absolute -left-2 -top-2 min-w-[18px] rounded-full bg-white px-1 text-center text-[11px] leading-[18px] text-primary-700">{count}</span>}
          </span>
          السلة والدفع
        </span>
        <span className="tabular-nums">{formatCurrency(total)}</span>
      </button>
    ) : (
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onView("products")}
          className="flex h-12 flex-shrink-0 items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700"
        >
          <ArrowRight className="h-4 w-4" /> المنتجات
        </button>
        <button
          type="button"
          onClick={onCheckout}
          disabled={busy || count === 0}
          className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-xl bg-primary-600 px-3 font-bold text-white disabled:bg-gray-300 active:bg-primary-700"
        >
          <span className="truncate">إتمام البيع · {formatCurrency(total)}</span>
        </button>
      </div>
    )}
  </div>
);

export default PosMobileBar;
