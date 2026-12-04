import React from "react";
import { Plus, X } from "lucide-react";
import { formatCurrency } from "../../utils/currencyUtils";
import { MAX_POS_TABS, tabLabel, type PosTab } from "./tabs";

interface Props {
  tabs: PosTab[];
  activeId: number;
  onSelect: (id: number) => void;
  onClose: (id: number) => void;
  onAdd: () => void;
}

/** Open sales side by side: serve the next customer without losing the current cart */
const PosTabs: React.FC<Props> = ({ tabs, activeId, onSelect, onClose, onAdd }) => {
  const full = tabs.length >= MAX_POS_TABS;
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" role="tablist" aria-label="الفواتير المفتوحة">
      {tabs.map((t, i) => {
        const active = t.id === activeId;
        return (
          <div
            key={t.id}
            className={`group flex h-10 flex-shrink-0 items-center rounded-lg border text-sm transition-colors ${
              active ? "border-primary-300 bg-white shadow-sm ring-1 ring-primary-200" : "border-gray-200 bg-gray-50 hover:bg-white"
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(t.id)}
              title={`Alt+${i + 1}`}
              className="flex h-full max-w-[14rem] items-center gap-2 ps-3 pe-1.5"
            >
              <span className={`truncate font-semibold ${active ? "text-gray-900" : "text-gray-600"}`}>{tabLabel(t)}</span>
              {t.count > 0 ? (
                <span className={`flex-shrink-0 rounded-md px-1.5 text-xs tabular-nums leading-5 ${active ? "bg-primary-50 text-primary-700" : "bg-gray-200/70 text-gray-600"}`}>
                  {t.count} · {formatCurrency(t.total)}
                </span>
              ) : (
                <span className="flex-shrink-0 text-xs text-gray-400">فارغة</span>
              )}
            </button>
            {tabs.length > 1 && (
              <button
                type="button"
                onClick={() => onClose(t.id)}
                aria-label={`إغلاق ${tabLabel(t)}`}
                title="إغلاق"
                className="me-1 rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={onAdd}
        disabled={full}
        title={full ? `الحد الأقصى ${MAX_POS_TABS} فواتير مفتوحة` : "فاتورة جديدة لعميل آخر (Alt+N)"}
        className="flex h-10 flex-shrink-0 items-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 text-sm font-medium text-gray-600 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-gray-300 disabled:hover:bg-transparent disabled:hover:text-gray-600"
      >
        <Plus className="h-4 w-4" />
        فاتورة جديدة
      </button>
    </div>
  );
};

export default PosTabs;
