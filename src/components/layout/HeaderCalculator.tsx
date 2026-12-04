import React, { useEffect, useRef, useState } from "react";
import { Calculator, Check, Copy, Delete, X } from "lucide-react";

type Op = "+" | "-" | "×" | "÷";
const OPS: Op[] = ["+", "-", "×", "÷"];

/** "200 + 14%" = 228 (percent of the running total), "50 × 10%" = 5 — like a shop calculator */
export function evaluate(expr: string): number | null {
  const parts = expr.match(/\d*\.?\d+%?|[+\-×÷]/g);
  if (!parts?.length) return null;
  if (OPS.includes(parts[parts.length - 1] as Op)) parts.pop();
  // a leading minus belongs to the first number
  if (parts[0] === "-" && parts[1]) parts.splice(0, 2, "-" + parts[1]);
  const num = (t: string) => ({ v: parseFloat(t), pct: t.endsWith("%") });

  // × and ÷ first, then + and −
  const terms: { v: number; pct: boolean }[] = [num(parts[0])];
  const adds: Op[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const op = parts[i] as Op;
    const n = num(parts[i + 1] ?? "0");
    if (op === "×" || op === "÷") {
      const last = terms[terms.length - 1];
      const right = n.pct ? n.v / 100 : n.v;
      if (op === "÷" && right === 0) return null;
      last.v = op === "×" ? last.v * right : last.v / right;
    } else {
      adds.push(op);
      terms.push(n);
    }
  }
  let total = terms[0].pct ? terms[0].v / 100 : terms[0].v;
  adds.forEach((op, i) => {
    const t = terms[i + 1];
    const right = t.pct ? (total * t.v) / 100 : t.v;
    total = op === "+" ? total + right : total - right;
  });
  return Number.isFinite(total) ? Math.round(total * 1e8) / 1e8 : null;
}

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 8 });

const KEYS: (string | null)[][] = [
  ["C", "⌫", "%", "÷"],
  ["7", "8", "9", "×"],
  ["4", "5", "6", "-"],
  ["1", "2", "3", "+"],
  ["00", "0", ".", "="],
];

/** Header button + a small calculator panel (mouse or keyboard) */
const HeaderCalculator: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [expr, setExpr] = useState("");
  const [last, setLast] = useState<{ expr: string; result: number } | null>(null);
  const [copied, setCopied] = useState(false);
  // after "=", a new number starts a new sum; an operator continues from the result
  const [done, setDone] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const result = evaluate(expr);
  const lastToken = expr.slice(-1);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const away = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const press = (k: string) => {
    setCopied(false);
    setDone(false);
    if (done && (/^\d/.test(k) || k === ".")) {
      setLast(null);
      return setExpr(k === "." ? "0." : k === "00" ? "0" : k);
    }
    if (k === "C") return setExpr("");
    if (k === "⌫") return setExpr((e) => e.slice(0, -1));
    if (k === "=") {
      if (result !== null && /[+\-×÷%]/.test(expr.replace(/^-/, ""))) {
        setLast({ expr, result });
        setExpr(String(result));
        setDone(true);
      }
      return;
    }
    if (OPS.includes(k as Op)) {
      if (!expr) return k === "-" ? setExpr("-") : undefined;
      // a second operator replaces the first
      return setExpr((e) => (OPS.includes(e.slice(-1) as Op) ? e.slice(0, -1) : e) + k);
    }
    if (k === "%") return /\d$/.test(expr) ? setExpr((e) => e + "%") : undefined;
    if (lastToken === "%") return; // a number can't follow a percent
    if (k === ".") {
      const cur = expr.split(/[+\-×÷]/).pop() ?? "";
      if (cur.includes(".")) return;
      return setExpr((e) => e + (cur === "" ? "0." : "."));
    }
    setExpr((e) => (e === "0" ? k.replace(/^0+/, "") || "0" : e + k));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, string> = { "*": "×", x: "×", "/": "÷", Enter: "=", "=": "=", Backspace: "⌫", Delete: "C", Escape: "esc", ",": "." };
    const k = map[e.key] ?? e.key;
    if (k === "esc") {
      e.preventDefault();
      return setOpen(false);
    }
    if (/^[0-9]$/.test(k) || ["+", "-", "×", "÷", "%", ".", "=", "⌫", "C"].includes(k)) {
      e.preventDefault();
      press(k);
    }
  };

  const copy = async () => {
    if (result === null) return;
    try {
      await navigator.clipboard.writeText(String(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  const showResult = result !== null && expr !== String(result) && /[+\-×÷%]/.test(expr.replace(/^-/, ""));

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="الآلة الحاسبة"
        aria-expanded={open}
        title="الآلة الحاسبة"
        className={`rounded-lg p-2 transition-colors ${open ? "bg-primary-50 text-primary-700" : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"}`}
      >
        <Calculator className="h-5 w-5" />
      </button>

      {open && (
        <div
          ref={panelRef}
          tabIndex={-1}
          onKeyDown={onKey}
          role="dialog"
          aria-label="الآلة الحاسبة"
          className="fixed inset-x-3 top-16 z-50 rounded-2xl border border-gray-200 bg-white p-3 shadow-xl outline-none sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-72"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-700">الآلة الحاسبة</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق" className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* display */}
          <div dir="ltr" className="mb-3 rounded-xl bg-gray-50 px-3 py-2 text-left">
            <p className="h-4 truncate text-xs text-gray-400">{last && !expr.match(/[+\-×÷%]/) ? `${last.expr} =` : ""}</p>
            <p className="truncate font-mono text-2xl font-semibold tabular-nums text-gray-900">{expr || "0"}</p>
            <div className="flex h-5 items-center justify-between">
              <span className="truncate font-mono text-sm tabular-nums text-primary-700">{showResult ? `= ${fmt(result)}` : ""}</span>
              {result !== null && (
                <button type="button" onClick={copy} title="نسخ الناتج" className="flex items-center gap-1 rounded px-1 text-xs text-gray-500 hover:bg-gray-200 hover:text-gray-700">
                  {copied ? <Check className="h-3.5 w-3.5 text-primary-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "تم النسخ" : "نسخ"}
                </button>
              )}
            </div>
          </div>

          {/* keys */}
          <div dir="ltr" className="grid grid-cols-4 gap-1.5">
            {KEYS.flat().map((k) =>
              k ? (
                <button
                  key={k}
                  type="button"
                  onClick={() => press(k)}
                  aria-label={k === "⌫" ? "مسح آخر رقم" : k === "C" ? "مسح الكل" : k}
                  className={`h-11 rounded-lg text-lg font-semibold transition-colors active:scale-95 ${
                    k === "="
                      ? "bg-primary-600 text-white hover:bg-primary-700"
                      : OPS.includes(k as Op) || k === "%"
                        ? "bg-primary-50 text-primary-700 hover:bg-primary-100"
                        : k === "C" || k === "⌫"
                          ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          : "bg-white text-gray-900 ring-1 ring-inset ring-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {k === "⌫" ? <Delete className="mx-auto h-5 w-5" /> : k === "-" ? "−" : k}
                </button>
              ) : null
            )}
          </div>
          <p className="mt-2 text-center text-[11px] text-gray-400">تعمل بلوحة المفاتيح · <bdi dir="ltr">200 + 14% = 228</bdi></p>
        </div>
      )}
    </div>
  );
};

export default HeaderCalculator;
