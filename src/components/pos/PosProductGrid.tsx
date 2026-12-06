import React from "react";
import { Package, Search } from "lucide-react";
import { formatCurrency } from "../../utils/currencyUtils";
import { formatQty, unitOf } from "../../utils/quantity";

interface Props {
  categories: { id: string; name: string }[];
  category: string;
  onCategory: (id: string) => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
  search: string;
  onSearch: (v: string) => void;
  /** Enter in the search box (it sits inside the checkout form, so Enter must not submit the sale) */
  onSearchEnter?: (v: string) => void;
  options: { value: string; product: any }[];
  selectedQty: (productId: number) => number;
  priceOf: (productId: number, fallback: number) => number;
  multiWarehouse: boolean;
  onAdd: (product: any) => void;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
  loadingMore: boolean;
  className?: string;
}

const chip = (on: boolean) =>
  `whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all ${on ? "bg-primary-600 text-white" : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-100"}`;

/** The POS product panel: category chips, search, and the product cards (loads more on scroll) */
const PosProductGrid: React.FC<Props> = ({ categories, category, onCategory, searchRef, search, onSearch, onSearchEnter, options, selectedQty, priceOf, multiWarehouse, onAdd, sentinelRef, loadingMore, className = "" }) => (
  <div className={`flex min-h-0 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white lg:col-span-6 xl:col-span-4 2xl:col-span-5 ${className}`}>
    <div className="flex-shrink-0 border-b border-gray-200 bg-gray-50 p-2">
      <div className="scrollbar-thin flex gap-2 overflow-x-auto">
        <button type="button" onClick={() => onCategory("")} className={chip(category === "")}>
          الكل
        </button>
        {categories.map((c) => (
          <button key={c.id} type="button" onClick={() => onCategory(c.id)} className={chip(category === c.id)}>
            {c.name}
          </button>
        ))}
      </div>
    </div>

    <div className="flex-shrink-0 border-b border-gray-100 p-3">
      <div className="relative">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          ref={searchRef}
          placeholder="ابحث بالاسم أو الباركود"
          aria-label="البحث عن منتج"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            onSearchEnter?.(search);
          }}
          enterKeyHint="search"
          className="w-full rounded-lg border border-gray-200 py-2 pl-4 pr-10 text-base sm:text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500"
        />
      </div>
    </div>

    <div className="flex-1 overflow-y-auto p-3">
      {options.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 2xl:grid-cols-3">
          {options.map(({ value, product }) => {
            const qty = selectedQty(product.id);
            const isSelected = qty > 0;
            const stock = product.currentStock || product.stockQuantity;
            const isOutOfStock = stock <= 0;
            const isMaxReached = qty >= stock;
            // no selling price yet: shown, but can't be added (and says why)
            const cardPrice = priceOf(product.id, product.sellingPrice);
            const noPrice = !(cardPrice > 0);
            // out of stock here: with several warehouses it stays clickable (it shows where else it is)
            const blocked = isOutOfStock && !multiWarehouse;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onAdd(product)}
                disabled={blocked}
                aria-disabled={noPrice}
                title={noPrice ? "بدون سعر: حدّد سعره من قوائم الأسعار" : isOutOfStock ? (multiWarehouse ? "غير متوفر هنا: اضغط لمعرفة أين يوجد" : "نفد من المخزون") : undefined}
                className={`relative rounded-lg border p-3 text-right transition-all duration-200 ${
                  noPrice
                    ? "cursor-not-allowed border-dashed border-gray-300 bg-gray-50"
                    : isSelected
                      ? isMaxReached
                        ? "border-amber-400 bg-amber-50 shadow-sm"
                        : "border-primary-400 bg-primary-50 shadow-sm"
                      : isOutOfStock
                        ? multiWarehouse
                          ? "border-gray-200 bg-gray-50 opacity-70 hover:opacity-100"
                          : "cursor-not-allowed border-gray-200 bg-gray-100 opacity-50"
                        : "border-gray-200 bg-white hover:border-primary-300 hover:shadow-sm"
                }`}
              >
                {isSelected && (
                  <span className={`absolute -right-2 -top-2 rounded-md px-2 py-0.5 text-xs font-bold text-white shadow-sm ${isMaxReached ? "bg-amber-500" : "bg-primary-600"}`}>
                    ×{qty}
                  </span>
                )}
                <div dir="auto" className={`mb-1 line-clamp-2 text-right text-sm font-medium leading-snug ${isSelected ? "text-gray-900" : "text-gray-700"}`}>
                  {product.name}
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-xs ${isOutOfStock ? "font-medium text-red-600" : isMaxReached ? "font-medium text-amber-600" : isSelected ? "text-primary-600" : "text-gray-500"}`}>
                    {isOutOfStock ? "نفد" : `${formatQty(stock, unitOf(product))} متاح`}
                  </span>
                  {noPrice ? (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">بدون سعر</span>
                  ) : (
                    <span className={`whitespace-nowrap text-sm font-bold ${isSelected ? "text-primary-700" : "text-primary-600"}`}>{formatCurrency(cardPrice)}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex h-full flex-col items-center justify-center text-gray-500">
          <Package className="mb-2 h-12 w-12 text-gray-300" />
          <p className="text-sm">لا توجد منتجات</p>
        </div>
      )}

      {options.length > 0 && (
        <div ref={sentinelRef} className="py-3 text-center">
          {loadingMore && <span className="text-xs text-gray-400">جاري تحميل المزيد...</span>}
        </div>
      )}
    </div>
  </div>
);

export default PosProductGrid;
