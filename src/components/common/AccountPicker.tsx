import React from "react";
import { Landmark } from "lucide-react";
import { useTreasury } from "../../hooks/api/useTreasury";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import type { AccountType, TreasuryAccount } from "../../services/treasuryService";
import { formatCurrency } from "../../utils/currencyUtils";

const CASH_WORDS = ["CASH", "نقدي", "نقدا", "نقداً", "كاش"];
const WALLET_WORDS = ["MOBILE_WALLET", "WALLET", "محفظة", "محفظه", "فودافون", "انستاباي", "INSTAPAY"];

/** The kind of account a payment method lands in (same rule as the server); null = none (credit, cheque) */
export function accountTypeOf(method?: string | null): AccountType | null {
  const m = (method || "").trim().toUpperCase();
  if (!m || m === "CREDIT" || m === "CHECK" || m === "SPLIT") return null;
  if (CASH_WORDS.includes(m)) return "CASH";
  if (WALLET_WORDS.some((w) => m.includes(w.toUpperCase()))) return "WALLET";
  return "BANK";
}

/** A plain select of accounts, each with its balance */
export const AccountSelect: React.FC<{
  accounts: TreasuryAccount[];
  value: string;
  onChange: (id: string) => void;
  exclude?: string;
  placeholder?: string;
  className?: string;
}> = ({ accounts, value, onChange, exclude, placeholder, className = "input-field text-sm" }) => (
  <select className={className} value={value} onChange={(e) => onChange(e.target.value)}>
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {accounts
      .filter((a) => a.id !== exclude)
      .map((a) => (
        <option key={a.id} value={a.id}>
          {a.name} — {formatCurrency(a.balance)}
        </option>
      ))}
  </select>
);

/**
 * "Into / from which account?" on payment, expense and shift forms.
 * Shown to managers and the owner only, and only when there is a real choice (two or more accounts of
 * the method's kind). Empty = the default account of that kind, which the server uses.
 */
const AccountPicker: React.FC<{
  value: string;
  onChange: (id: string) => void;
  /** the payment method, or a kind directly */
  method?: string | null;
  type?: AccountType;
  label?: string;
  helper?: string;
  className?: string;
}> = ({ value, onChange, method, type, label = "الحساب", helper, className = "" }) => {
  const { user } = useSessionAuthStore();
  const canSee = user?.role === "MANAGER" || user?.role === "ADMIN";
  const kind = type ?? accountTypeOf(method);
  const { active } = useTreasury(canSee && !!kind);
  const options = active.filter((a) => a.type === kind);
  if (!canSee || !kind || options.length < 2) return null;
  const def = options.find((a) => a.isDefault) ?? options[0];
  const valid = !value || options.some((a) => a.id === value);

  return (
    <div className={className}>
      <label className="mb-1 flex items-center gap-1 text-sm font-semibold text-gray-700">
        <Landmark className="h-4 w-4 text-gray-500" /> {label}
      </label>
      <AccountSelect accounts={options.filter((a) => a.id !== def.id)} value={valid ? value : ""} onChange={onChange} placeholder={`${def.name} (الافتراضي) — ${formatCurrency(def.balance)}`} />
      {helper && <p className="mt-1 text-xs text-gray-500">{helper}</p>}
    </div>
  );
};

export default AccountPicker;
