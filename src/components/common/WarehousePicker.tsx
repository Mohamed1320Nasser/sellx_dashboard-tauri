import React, { useEffect } from "react";
import { Warehouse as WarehouseIcon } from "lucide-react";
import { useWarehouses } from "../../hooks/api/useWarehouses";

/**
 * "Which warehouse?" for purchases, stocktakes, adjustments and the POS.
 * Renders nothing for a shop with one warehouse; the server then uses the main one.
 * An empty value is filled with the main warehouse once the list is known.
 */
const WarehousePicker: React.FC<{
  value: string;
  onChange: (id: string) => void;
  label?: string;
  helper?: string;
  compact?: boolean;
  className?: string;
  /** label style, to match the form it sits in */
  labelClassName?: string;
  /** reports: an empty value means "all warehouses" (offered first, never auto-filled) */
  allowAll?: boolean;
}> = ({ value, onChange, label = "المخزن", helper, compact, className = "", allowAll, labelClassName = "mb-1 block text-sm font-semibold text-gray-700" }) => {
  const { active, main, multi } = useWarehouses();
  useEffect(() => {
    if (!multi) return;
    if (allowAll) {
      if (value && !active.some((w) => w.id === value)) onChange("");
      return;
    }
    if (!value || !active.some((w) => w.id === value)) onChange((main?.isActive ? main.id : active[0]?.id) ?? "");
  }, [multi, value, active, main, onChange, allowAll]);
  if (!multi) return null;

  const select = (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className={`input-field bg-white text-sm ${compact ? "py-1.5" : ""}`}
    >
      {allowAll && <option value="">كل المخازن</option>}
      {active.map((w) => (
        <option key={w.id} value={w.id}>
          {w.name}
          {w.isDefault ? " (الرئيسي)" : ""}
        </option>
      ))}
    </select>
  );
  if (compact)
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <WarehouseIcon className="h-4 w-4 shrink-0 text-gray-500" />
        {select}
      </div>
    );
  return (
    <div className={className}>
      <label className={labelClassName}>{label}</label>
      {select}
      {helper && <p className="mt-1 text-xs text-gray-500">{helper}</p>}
    </div>
  );
};

export default WarehousePicker;
