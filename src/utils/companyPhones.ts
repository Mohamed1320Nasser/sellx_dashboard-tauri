import { normalizeDigits } from "./quantity";

/**
 * The company's numbers live in its one `phone` field joined by " / " (the server checks the same
 * shape), so every invoice, receipt and report prints all of them without any change.
 */
export const MAX_COMPANY_PHONES = 3;
const SEP = " / ";

export const splitPhones = (raw?: string | null): string[] =>
  String(raw ?? "")
    .split(/\s*[/,،]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

/** Digits only (Arabic-Indic digits typed on an Arabic keyboard become 0-9) */
export const cleanPhone = (text: string) => normalizeDigits(text).replace(/\D/g, "");

export const phoneProblem = (p: string) => (p.length < 5 || p.length > 15 ? "الرقم يجب أن يكون من 5 إلى 15 رقماً" : null);

/** Filled, unique numbers in order, ready to save */
export const joinPhones = (list: string[]) => [...new Set(list.map(cleanPhone).filter(Boolean))].slice(0, MAX_COMPANY_PHONES).join(SEP);
