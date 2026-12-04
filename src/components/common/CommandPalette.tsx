import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CornerDownLeft, FileText, LayoutGrid, Loader2, Package, Plus, Search, User, X, type LucideIcon } from "lucide-react";
import { productService } from "../../services/productService";
import { clientService } from "../../services/clientService";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import { usePermissionStore, type UserPermissions } from "../../stores/permissionStore";
import { PAGES as PAGE_DEFS } from "../../config/pages";
import { formatCurrency } from "../../utils/currencyUtils";
import { formatQty } from "../../utils/quantity";
import { looseArabic, PAGE_SHORTCUTS } from "../../utils/shortcuts";

/** run a search as typed and in its plain spelling, one list without repeats */
async function searchBoth(q: string, run: (q: string) => Promise<any>) {
  const plain = looseArabic(q);
  const listOf = (d: any) => d?.data?.list || d?.list || [];
  const [a, b] = await Promise.all([run(q), plain && plain !== q.toLowerCase().trim() ? run(plain) : Promise.resolve(null)]);
  const seen = new Set<string>();
  return [...listOf(a), ...listOf(b)].filter((x: any) => !seen.has(String(x.id)) && !!seen.add(String(x.id)));
}

export const OPEN_PALETTE_EVENT = "sellx:open-search";
export const openCommandPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));

interface Entry {
  key: string;
  group: string;
  icon: LucideIcon;
  title: string;
  sub?: string;
  hint?: string;
  to: string;
}

// every page that can be opened directly (no ":id"), shortcut pages first; names from config/pages
const PAGES: { href: string; name: string; permission: keyof UserPermissions | null; words?: string }[] = (() => {
  const first = PAGE_SHORTCUTS.map((s) => s.href);
  const all = Object.entries(PAGE_DEFS)
    .filter(([href]) => !href.includes(":"))
    .map(([href, d]) => ({ href, name: d.title, permission: d.permission, words: d.words }));
  return [...first.map((h) => all.find((a) => a.href === h)!).filter(Boolean), ...all.filter((a) => !first.includes(a.href))];
})();

/**
 * Ctrl+K (⌘K): one box to jump to any page, product or customer.
 * Also listens for Alt+letter page shortcuts (utils/shortcuts).
 */
const CommandPalette: React.FC = () => {
  const navigate = useNavigate();
  const { company } = useSessionAuthStore();
  const companyId = company?.companyId || company?.company?.id || 0;
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // keys: Ctrl/⌘+K opens, Alt+letter jumps to a page
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "KeyK") {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        const s = PAGE_SHORTCUTS.find((x) => x.code === e.code);
        if (s && hasPermission(s.permission)) {
          e.preventDefault();
          setOpen(false);
          navigate(s.href);
        }
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, [hasPermission, navigate]);

  useEffect(() => {
    if (open) {
      setText("");
      setSearch("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    const t = setTimeout(() => setSearch(text.trim()), 220);
    return () => clearTimeout(t);
  }, [text]);

  const canProducts = hasPermission("canViewProducts");
  const canClients = hasPermission("canViewClients");
  const { data: products, isFetching: pLoading } = useQuery({
    queryKey: ["palette", "products", companyId, search],
    // also the usual spelling (ة→ه, أ→ا, ى→ي): "فلاشة" finds "فلاشه" too
    queryFn: () => searchBoth(search, (q) => productService.getList({ companyId, page: 1, limit: 6, search: q })),
    enabled: open && !!companyId && canProducts && search.length >= 2,
    staleTime: 30_000,
  });
  const { data: clients, isFetching: cLoading } = useQuery({
    queryKey: ["palette", "clients", companyId, search],
    queryFn: () => searchBoth(search, (q) => clientService.getList({ companyId, page: 1, limit: 5, search: q })),
    enabled: open && !!companyId && canClients && search.length >= 2,
    staleTime: 30_000,
  });

  const entries: Entry[] = useMemo(() => {
    const q = looseArabic(text);
    const pages = PAGES.filter((p) => !p.permission || hasPermission(p.permission))
      .filter((p) => !q || looseArabic(`${p.name} ${p.words || ""}`).includes(q))
      .slice(0, q ? 6 : 10)
      .map<Entry>((p) => ({
        key: `page:${p.href}`,
        group: "الصفحات",
        icon: p.href.endsWith("/create") ? Plus : p.href === "/" ? LayoutGrid : FileText,
        title: p.name,
        hint: PAGE_SHORTCUTS.find((s) => s.href === p.href)?.label,
        to: p.href,
      }));
    const listOf = (d: any) => (Array.isArray(d) ? d : []);
    const prods = search.length >= 2
      ? listOf(products).map((p: any): Entry => ({
          key: `product:${p.id}`,
          group: "المنتجات",
          icon: Package,
          title: p.name,
          sub: `${p.sku} · رصيد ${formatQty(Number(p.stockQuantity) || 0)} · ${formatCurrency(Number(p.sellingPrice) || 0)}`,
          to: `/products/${p.id}`,
        }))
      : [];
    const cls = search.length >= 2
      ? listOf(clients).map((c: any): Entry => ({
          key: `client:${c.id}`,
          group: "العملاء",
          icon: User,
          title: c.name,
          sub: c.phone || undefined,
          to: `/clients/${c.id}/statement`,
        }))
      : [];
    return [...pages, ...prods, ...cls];
  }, [text, search, products, clients, hasPermission]);

  useEffect(() => setActive(0), [text, entries.length]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const go = (e?: Entry) => {
    if (!e) return;
    setOpen(false);
    navigate(e.to);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, entries.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(entries[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  };
  const loading = (pLoading || cLoading) && search.length >= 2;
  let lastGroup = "";

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 px-4 pt-[12vh]" onMouseDown={() => setOpen(false)} dir="rtl">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="بحث عام">
        <div className="flex items-center gap-2 border-b border-gray-100 px-4">
          <Search className="h-5 w-5 text-gray-400" />
          <input
            ref={inputRef}
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="ابحث عن صفحة أو منتج أو عميل..."
            className="h-14 flex-1 border-0 bg-transparent text-base focus:outline-none focus:ring-0"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
          <button type="button" onClick={() => setOpen(false)} className="rounded p-1 text-gray-400 hover:bg-gray-100" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div ref={listRef} className="max-h-[55vh] overflow-y-auto py-2">
          {entries.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-gray-500">
              {search.length >= 2 && loading ? "جاري البحث..." : "لا توجد نتائج"}
            </p>
          ) : (
            entries.map((e, i) => {
              const header = e.group !== lastGroup ? e.group : null;
              lastGroup = e.group;
              return (
                <React.Fragment key={e.key}>
                  {header && <p className="px-4 pb-1 pt-2 text-xs font-semibold text-gray-400">{header}</p>}
                  <button
                    type="button"
                    data-i={i}
                    onMouseMove={() => setActive(i)}
                    onClick={() => go(e)}
                    className={`flex w-full items-center gap-3 px-4 py-2 text-right ${i === active ? "bg-primary-50" : ""}`}
                  >
                    <e.icon className={`h-4 w-4 shrink-0 ${i === active ? "text-primary-600" : "text-gray-400"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-gray-900">{e.title}</span>
                      {e.sub && <span className="block truncate text-xs text-gray-500">{e.sub}</span>}
                    </span>
                    {e.hint && <kbd className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-[11px] text-gray-500" dir="ltr">{e.hint}</kbd>}
                    {i === active && <CornerDownLeft className="h-3.5 w-3.5 text-gray-400" />}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>
        <div className="flex items-center gap-4 border-t border-gray-100 bg-gray-50 px-4 py-2 text-xs text-gray-500">
          <span><kbd className="font-mono">↑↓</kbd> تنقل</span>
          <span><kbd className="font-mono">Enter</kbd> فتح</span>
          <span><kbd className="font-mono">Esc</kbd> إغلاق</span>
          <span className="mr-auto">اختصارات الصفحات: <kbd className="font-mono" dir="ltr">Alt + حرف</kbd></span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
