import type { UserPermissions } from "../stores/permissionStore";

/**
 * Keyboard shortcuts to the main pages: Alt + a letter (by key position, so it works on an Arabic keyboard too).
 * Alt is used instead of Ctrl because the browser keeps Ctrl+T / Ctrl+N / Ctrl+W for itself.
 * The POS keeps its own F2..F10 keys.
 */
export interface PageShortcut {
  /** KeyboardEvent.code */
  code: string;
  /** shown in the menu */
  label: string;
  href: string;
  name: string;
  permission: keyof UserPermissions;
}

export const PAGE_SHORTCUTS: PageShortcut[] = [
  { code: "KeyN", label: "Alt+N", href: "/sales/create", name: "نقطة البيع", permission: "canCreateSales" },
  { code: "KeyH", label: "Alt+H", href: "/", name: "لوحة التحكم", permission: "canViewDashboard" },
  { code: "KeyS", label: "Alt+S", href: "/sales", name: "المبيعات", permission: "canViewSales" },
  { code: "KeyP", label: "Alt+P", href: "/products", name: "المنتجات", permission: "canViewProducts" },
  { code: "KeyC", label: "Alt+C", href: "/clients", name: "العملاء", permission: "canViewClients" },
  { code: "KeyB", label: "Alt+B", href: "/purchases", name: "المشتريات", permission: "canViewPurchases" },
  { code: "KeyQ", label: "Alt+Q", href: "/quotes", name: "عروض الأسعار", permission: "canViewQuotes" },
  { code: "KeyT", label: "Alt+T", href: "/stocktakes", name: "جرد المخزون", permission: "canViewProducts" },
  { code: "KeyA", label: "Alt+A", href: "/alerts", name: "التنبيهات الذكية", permission: "canViewAnalytics" },
  { code: "KeyR", label: "Alt+R", href: "/reports", name: "كل التقارير", permission: "canViewFinancialReports" },
];

export const shortcutFor = (href: string) => PAGE_SHORTCUTS.find((s) => s.href === href);

/** shown in the header search button */
export const SEARCH_SHORTCUT = navigator.platform?.toLowerCase().includes("mac") ? "⌘K" : "Ctrl+K";

/** the same Arabic letter typed many ways (hamza, ta marbuta, alef maqsura) matches */
export const looseArabic = (s: string) =>
  (s || "")
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
