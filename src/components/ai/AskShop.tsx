import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpLeft, ChevronDown, ChevronUp, CornerDownLeft, Loader2, MessageCircleQuestion, Sparkles, UserRound, X } from "lucide-react";
import { shopAskService, type ShopAnswer } from "../../services/shopAskService";
import type { AiStatus } from "../../services/invoiceAiService";
import { handleApiError } from "../../utils/errorHandler";
import { formatCurrency, formatNumber } from "../../utils/currencyUtils";

interface Props {
  companyId: number;
  status?: AiStatus;
  /** asked once when the card opens (typed on the dashboard) */
  initialQuestion?: string;
  /** how many answers stay on screen */
  keep?: number;
}

interface Asked {
  id: number;
  question: string;
  reply: ShopAnswer;
}

const EXAMPLES = ["كم بعت النهارده؟", "كم ربحت الشهر ده مقارنة باللي قبله؟", "إيه الأصناف اللي قربت تخلص؟", "مين عليه فلوس؟", "أكتر يوم بعت فيه الشهر ده؟"];
const COLLAPSED_ROWS = 5;

const isArabic = (t: string) => /[؀-ۿ]/.test(t);

/** A cell of the answer's table, formatted like the report builder shows it */
const cell = (v: string | number | null | undefined, kind: string, key: string, groupBy?: string) => {
  if (v == null || v === "") return "—";
  if (key === "group" && groupBy === "day" && /^\d{4}-\d{2}-\d{2}$/.test(String(v)))
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${v}T00:00:00Z`));
  if (key === "group" && groupBy === "month" && /^\d{4}-\d{2}$/.test(String(v)))
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${v}-01T00:00:00Z`));
  if (kind === "money") return formatCurrency(Number(v));
  if (kind === "number") return formatNumber(Number(v));
  if (kind === "date" && /^\d{4}-\d{2}-\d{2}$/.test(String(v)))
    return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${v}T00:00:00Z`));
  return String(v);
};

const period = (from: string | null, to: string | null) => {
  if (!from || !to) return "الرصيد الحالي";
  const d = (x: string) => new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${x}T00:00:00Z`));
  return from === to ? d(to) : `${d(from)} – ${d(to)}`;
};

/** "Ask your shop": the owner asks in plain words; the answer comes from the shop's own reports */
const AskShop: React.FC<Props> = ({ companyId, status, initialQuestion, keep = 10 }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const [history, setHistory] = useState<Asked[]>([]);
  const usage = status?.features.shop_ask;
  const left = usage ? usage.limit - usage.used : null;

  const ask = async (q: string, clientId?: number) => {
    const text = q.replace(/\s+/g, " ").trim();
    if (text.length < 3 || asking) return;
    setAsking(text);
    setQuestion("");
    try {
      const reply = await shopAskService.ask(companyId, text, clientId);
      setHistory(h => [{ id: Date.now(), question: text, reply }, ...h].slice(0, keep));
      queryClient.invalidateQueries({ queryKey: ["ai-status", companyId] });
    } catch (e) {
      handleApiError(e);
      setQuestion(text); // keep what was typed, to try again
    } finally {
      setAsking(null);
      inputRef.current?.focus();
    }
  };

  const handedOver = useRef(false);
  useEffect(() => {
    if (!initialQuestion || handedOver.current) return;
    handedOver.current = true;
    ask(initialQuestion);
  }, [initialQuestion]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="overflow-hidden rounded-2xl border border-primary-100 bg-gradient-to-l from-primary-50/70 via-white to-white shadow-sm" aria-label="اسأل محلك">
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
            <span className="ai-btn flex h-7 w-7 items-center justify-center rounded-lg">
              <Sparkles className="ai-star h-4 w-4" />
            </span>
            اسأل محلك
            <span className="rounded-md bg-primary-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-primary-700">AI</span>
          </h2>
          {usage && (
            <span className={`text-xs ${left !== null && left <= 0 ? "text-red-600" : "text-gray-500"}`}>
              {left !== null && left <= 0 ? "انتهت أسئلة هذا الشهر" : `${formatNumber(usage.used)} / ${formatNumber(usage.limit)} سؤال هذا الشهر`}
            </span>
          )}
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            ask(question);
          }}
          className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm focus-within:border-primary-300 focus-within:ring-2 focus-within:ring-primary-100"
        >
          <MessageCircleQuestion className="ms-2 h-5 w-5 flex-shrink-0 text-gray-400" />
          <input
            ref={inputRef}
            value={question}
            onChange={e => setQuestion(e.target.value)}
            maxLength={300}
            dir="auto"
            disabled={!!asking || (left !== null && left <= 0)}
            placeholder="اسأل عن مبيعاتك أو أرباحك أو مخزونك… مثلاً: كم ربحت الأسبوع ده؟"
            aria-label="سؤالك"
            className="min-w-0 flex-1 border-0 bg-transparent px-1 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0"
          />
          <button
            type="submit"
            disabled={!!asking || question.trim().length < 3}
            className="flex h-9 flex-shrink-0 items-center gap-1.5 rounded-lg bg-primary-600 px-3 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
          >
            {asking ? <Loader2 className="h-4 w-4 animate-spin" /> : <CornerDownLeft className="h-4 w-4" />}
            اسأل
          </button>
        </form>

        {!history.length && !asking && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
            {EXAMPLES.map(x => (
              <button
                key={x}
                type="button"
                onClick={() => ask(x)}
                disabled={left !== null && left <= 0}
                className="flex-shrink-0 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-600 transition hover:border-primary-300 hover:text-primary-700 disabled:opacity-50"
              >
                {x}
              </button>
            ))}
          </div>
        )}

        {asking && (
          <div className="mt-4 rounded-xl border border-gray-100 bg-white p-4" role="status" aria-live="polite">
            <p className="text-xs text-gray-500" dir="auto">{asking}</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-gray-700">
              <Sparkles className="h-4 w-4 animate-pulse text-primary-600" />
              أبحث في تقاريرك
              <span className="inline-flex gap-0.5" aria-hidden>
                {[0, 1, 2].map(i => (
                  <span key={i} className="h-1 w-1 animate-bounce rounded-full bg-primary-500" style={{ animationDelay: `${i * 150}ms` }} />
                ))}
              </span>
            </p>
          </div>
        )}

        <div className="mt-3 space-y-3">
          {history.map((h, n) => (
            <AnswerCard
              key={h.id}
              item={h}
              faded={n > 0}
              onAsk={ask}
              onOpen={(config, clientName) => navigate("/reports/builder", { state: { config, clientName } })}
              onRemove={() => setHistory(list => list.filter(x => x.id !== h.id))}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

const AnswerCard: React.FC<{
  item: Asked;
  faded: boolean;
  onAsk: (q: string, clientId?: number) => void;
  onOpen: (config: Extract<ShopAnswer, { answered: true }>["config"], clientName?: string) => void;
  onRemove: () => void;
}> = ({ item, faded, onAsk, onOpen, onRemove }) => {
  const [open, setOpen] = useState(false);
  const r = item.reply;
  const dir = isArabic(item.question) ? "rtl" : "ltr";
  return (
    <article className={`rounded-xl border bg-white p-4 transition ${faded ? "border-gray-100 opacity-80" : "border-primary-100 shadow-sm"}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-gray-500" dir="auto">{item.question}</p>
        <button type="button" onClick={onRemove} className="rounded p-0.5 text-gray-300 hover:bg-gray-100 hover:text-gray-500" aria-label="إخفاء الإجابة">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="mt-1.5 text-[15px] leading-relaxed text-gray-900" dir={dir}>{r.answer}</p>

      {"suggestions" in r ? (
        <>
          {!!r.choices?.length && (
            <div className="mt-3 flex flex-wrap gap-2">
              {r.choices.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onRemove(); // the "which one?" card is answered by the new answer
                    onAsk(item.question, c.id);
                  }}
                  className="flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800 hover:bg-primary-100"
                >
                  <UserRound className="h-3.5 w-3.5" />
                  {c.name}
                </button>
              ))}
            </div>
          )}
          {r.suggestions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {r.suggestions.map(s => (
              <button key={s} type="button" onClick={() => onAsk(s)} className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-600 hover:border-primary-300 hover:text-primary-700" dir="auto">
                {s}
              </button>
            ))}
          </div>
          )}
        </>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
            <span>
              حسب: تقرير {r.result.title} · {period(r.result.from, r.result.to)}
            </span>
            {r.compare && <span>مقارنة بـ {period(r.compare.from, r.compare.to)}</span>}
          </div>
          {r.result.count > 0 && (summaryOnly(r) ? <Totals r={r} /> : <ResultTable r={r} open={open} />)}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {!summaryOnly(r) && r.result.count > COLLAPSED_ROWS && (
              <button type="button" onClick={() => setOpen(o => !o)} className="flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-gray-900">
                {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {open ? "أقل" : `عرض ${formatNumber(Math.min(r.result.count, r.result.shown))} سطر`}
              </button>
            )}
            <button type="button" onClick={() => onOpen(r.config, r.customer?.name)} className="flex items-center gap-1 text-xs font-semibold text-primary-700 hover:text-primary-800">
              افتح التقرير كاملاً
              <ArrowUpLeft className="h-3.5 w-3.5" />
            </button>
            {!!r.similar?.length && (
              <span className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                تقصد عميل تاني؟
                {r.similar.map(c => (
                  <button key={c.id} type="button" onClick={() => onAsk(item.question, c.id)} className="rounded-full border border-gray-200 px-2 py-0.5 text-gray-700 hover:border-primary-300 hover:text-primary-700">
                    {c.name}
                  </button>
                ))}
              </span>
            )}
          </div>
        </>
      )}
    </article>
  );
};

/** "how much" answers: no group and no named column, so the rows are anonymous; their totals say it all */
const summaryOnly = (r: Extract<ShopAnswer, { answered: true }>) =>
  !r.config.groupBy && !r.result.columns.some(c => c.kind === "text" || c.kind === "date");

const Totals: React.FC<{ r: Extract<ShopAnswer, { answered: true }> }> = ({ r }) => (
  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
    {r.result.columns
      .filter(c => r.result.totals[c.key] != null)
      .map(c => {
        const now = r.result.totals[c.key];
        const before = r.compare ? r.compare.totals[c.key] ?? 0 : null;
        const pct = before ? Math.round(((now - before) / Math.abs(before)) * 1000) / 10 : null;
        return (
          <div key={c.key} className="rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2">
            <p className="text-xs text-gray-500">{c.label}</p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-gray-900">{cell(now, c.kind, c.key)}</p>
            {before !== null && (
              <p className="mt-0.5 text-xs text-gray-500">
                قبلها {cell(before, c.kind, c.key)}
                {pct !== null && (
                  <span className={`ms-1 font-semibold ${pct > 0 ? "text-emerald-600" : pct < 0 ? "text-red-600" : "text-gray-500"}`} dir="ltr">
                    {pct > 0 ? "+" : ""}
                    {pct}%
                  </span>
                )}
              </p>
            )}
          </div>
        );
      })}
    {/* one customer's balance: their own invoice count is already a column */}
    {!(r.customer && r.config.source === "clients") && (
      <div className="rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2">
        <p className="text-xs text-gray-500">عدد الفواتير/السطور</p>
        <p className="mt-0.5 text-base font-bold tabular-nums text-gray-900">{formatNumber(r.result.count)}</p>
        {r.compare && <p className="mt-0.5 text-xs text-gray-500">قبلها {formatNumber(r.compare.count)}</p>}
      </div>
    )}
  </div>
);

const ResultTable: React.FC<{ r: Extract<ShopAnswer, { answered: true }>; open: boolean }> = ({ r, open }) => {
  const rows = r.result.rows.slice(0, open ? r.result.shown : COLLAPSED_ROWS);
  const cols = r.result.columns;
  const totals = cols.some(c => r.result.totals[c.key] != null) && r.result.count > 1;
  return (
    <div className="mt-3 overflow-x-auto rounded-lg border border-gray-100">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-xs text-gray-500">
          <tr>
            {cols.map(c => (
              <th key={c.key} className="whitespace-nowrap px-3 py-2 text-start font-medium">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {rows.map((row, i) => (
            <tr key={i}>
              {cols.map(c => (
                <td key={c.key} className={`whitespace-nowrap px-3 py-1.5 ${c.kind === "money" || c.kind === "number" ? "tabular-nums" : ""}`}>
                  {cell(row[c.key], c.kind, c.key, r.config.groupBy)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {totals && (
          <tfoot className="border-t border-gray-100 bg-gray-50/60 text-xs font-semibold text-gray-700">
            <tr>
              {cols.map((c, i) => (
                <td key={c.key} className="whitespace-nowrap px-3 py-1.5 tabular-nums">
                  {r.result.totals[c.key] != null ? cell(r.result.totals[c.key], c.kind, c.key) : i === 0 ? "الإجمالي" : ""}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
};

export default AskShop;
