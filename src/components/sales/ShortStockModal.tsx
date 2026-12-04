import React, { useEffect, useState } from "react";
import { ArrowLeftRight, Warehouse as WarehouseIcon } from "lucide-react";
import { Button, Modal } from "../ui";
import { useCreateTransfer, useProductStocks } from "../../hooks/api/useWarehouses";
import { formatQty, parseQty, qtyError } from "../../utils/quantity";

export interface ShortStock {
  product: { id: string; name: string; unit?: string | null; allowDecimalQty?: boolean };
  /** pieces missing in the POS warehouse for what was asked */
  need: number;
  /** add the line again once `moved` pieces arrived */
  retry: (moved: number) => void;
}

/**
 * The POS asked for more than its warehouse holds: where else the product is.
 * A manager moves the missing quantity here and the line is added in one step;
 * a cashier can switch the POS to that warehouse while the cart is empty.
 */
const ShortStockModal: React.FC<{
  short: ShortStock;
  warehouseId: string;
  warehouseName: string;
  canTransfer: boolean;
  cartEmpty: boolean;
  onSwitch: (warehouseId: string) => void;
  onClose: () => void;
}> = ({ short, warehouseId, warehouseName, canTransfer, cartEmpty, onSwitch, onClose }) => {
  const { product, need } = short;
  const { data, isLoading } = useProductStocks(product.id);
  const transfer = useCreateTransfer();
  const elsewhere = (data?.list ?? []).filter((w) => w.id !== warehouseId && w.isActive && w.quantity > 0);
  const here = data?.list.find((w) => w.id === warehouseId)?.quantity ?? 0;
  const [qty, setQty] = useState<Record<string, string>>({});
  useEffect(() => {
    setQty(Object.fromEntries(elsewhere.map((w) => [w.id, String(Math.min(need, w.quantity))])));
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = (from: { id: string; quantity: number }) => {
    const q = parseQty(qty[from.id] ?? "", product);
    if (q === null || q <= 0 || q > from.quantity) return;
    transfer.mutate(
      { fromWarehouseId: from.id, toWarehouseId: warehouseId, notes: "من شاشة البيع", items: [{ productId: product.id, quantity: q }] },
      {
        onSuccess: () => {
          onClose();
          short.retry(q);
        },
      },
    );
  };

  return (
    <Modal isOpen onClose={onClose} title={`«${product.name}» غير كافٍ في ${warehouseName}`} size="md">
      <div className="space-y-4" dir="rtl">
        <div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>
            المتاح في {warehouseName}: <b>{formatQty(here, product.unit)}</b>
          </span>
          <span>
            ناقص: <b>{formatQty(need, product.unit)}</b>
          </span>
        </div>

        {isLoading ? (
          <p className="text-sm text-gray-500">جاري البحث في المخازن الأخرى…</p>
        ) : elsewhere.length === 0 ? (
          <p className="rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-700">غير متوفر في أي مخزن آخر. يلزم شراء كمية جديدة.</p>
        ) : (
          <ul className="space-y-2">
            {elsewhere.map((w, i) => {
              const text = qty[w.id] ?? "";
              const q = parseQty(text, product);
              const err = !text.trim() ? "اكتب الكمية" : q === null ? qtyError(product) : q <= 0 ? "أكبر من صفر" : q > w.quantity ? `المتاح ${formatQty(w.quantity, product.unit)}` : "";
              return (
                <li key={w.id} className="rounded-xl border border-gray-200 p-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 font-medium text-gray-900">
                      <WarehouseIcon className="h-4 w-4 text-gray-500" /> {w.name}
                    </span>
                    <span className="text-gray-600">متاح {formatQty(w.quantity, product.unit)}</span>
                  </div>
                  {canTransfer ? (
                    <div className="mt-2 flex flex-wrap items-start gap-2">
                      <div className="w-28">
                        <input
                          inputMode="decimal"
                          aria-label={`الكمية المنقولة من ${w.name}`}
                          className={`input-field text-left text-sm ${err ? "border-red-400" : ""}`}
                          value={text}
                          onChange={(e) => setQty((m) => ({ ...m, [w.id]: e.target.value }))}
                          onKeyDown={(e) => e.key === "Enter" && !err && move(w)}
                        />
                        {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
                      </div>
                      <Button autoFocus={i === 0} onClick={() => move(w)} disabled={!!err} loading={transfer.isPending}>
                        <ArrowLeftRight className="ml-1 h-4 w-4" /> انقل إلى {warehouseName} وأضف
                      </Button>
                    </div>
                  ) : cartEmpty ? (
                    <Button
                      className="mt-2"
                      variant="outline"
                      autoFocus={i === 0}
                      onClick={() => {
                        onClose();
                        onSwitch(w.id);
                      }}
                    >
                      بيع هذه الفاتورة من {w.name}
                    </Button>
                  ) : (
                    <p className="mt-2 text-xs text-gray-500">اطلب من المدير تحويل الكمية، أو أنهِ هذه الفاتورة وابدأ فاتورة جديدة من {w.name}.</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex justify-end">
          <Button variant="outline" onClick={onClose}>
            إغلاق
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ShortStockModal;
