import React, { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { adminService, SOURCE_LABEL } from "../../services/adminService";
import { Empty, Loading, LoadError } from "../../components/ui/DataParts";
import { formatCurrency, formatNumber } from "../../utils/currencyUtils";
import { card, fmtDate } from "./adminUi";

const SOURCES = Object.entries(SOURCE_LABEL).map(([key, label]) => ({ key, label }));

const cell = (v: string | number | null, kind: string) => {
  if (v === null || v === "") return "—";
  if (kind === "money") return formatCurrency(Number(v));
  if (kind === "number") return formatNumber(Number(v));
  if (kind === "date") return fmtDate(String(v));
  return String(v);
};

/** a shop's own report, read only, to help with a support question (each opening is saved in the admin log) */
const SupportView: React.FC<{ companyId: number }> = ({ companyId }) => {
  const [source, setSource] = useState("sales");
  const [range, setRange] = useState<{ from?: string; to?: string }>({});
  const { data, isLoading, error, isFetching } = useQuery({
    queryKey: ["admin", "support", companyId, source, range],
    queryFn: () => adminService.support(companyId, { source, ...range }),
    placeholderData: keepPreviousData,
    // each load is logged: only when asked, never in the background
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  return (
    <section className={`${card} overflow-hidden`}>
      <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-3 md:flex-row md:items-center md:justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold text-gray-900">
          <Eye className="h-5 w-5 text-gray-500" /> بيانات المحل (للعرض فقط)
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {SOURCES.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSource(s.key)}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${source === s.key ? "border-primary-600 bg-primary-600 text-white" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
            >
              {s.label}
            </button>
          ))}
          {data?.from && (
            <>
              <input type="date" value={range.from ?? data.from} max={range.to ?? data.to ?? undefined} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value || undefined }))} className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs text-gray-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100" aria-label="من" />
              <input type="date" value={range.to ?? data.to ?? ""} min={range.from ?? data.from} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value || undefined }))} className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs text-gray-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100" aria-label="إلى" />
            </>
          )}
        </div>
      </div>
      <p className="bg-amber-50/60 px-5 py-1.5 text-xs text-amber-800">لا يمكن تعديل أي شيء من هنا، وكل عرض يُسجَّل في سجل الإدارة.</p>
      {error ? (
        <LoadError />
      ) : isLoading || !data ? (
        <Loading />
      ) : !data.rows.length ? (
        <Empty text="لا توجد بيانات في هذه الفترة" />
      ) : (
        <div className={`max-h-[420px] overflow-auto ${isFetching ? "opacity-70" : ""}`}>
          <table className="w-full min-w-[640px] text-sm">
            <thead className="sticky top-0 bg-gray-50 text-xs text-gray-500">
              <tr>
                {data.columns.map((col) => (
                  <th key={col.key} className="px-4 py-2 text-start font-semibold">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.rows.map((r, i) => (
                <tr key={i}>
                  {data.columns.map((col) => (
                    <td key={col.key} className={`px-4 py-2 ${col.kind === "money" || col.kind === "number" ? "tabular-nums" : ""}`}>
                      {cell(r[col.key], col.kind)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-2 text-xs text-gray-500">
            {formatNumber(data.count)} صف{data.count > data.rows.length && ` · يظهر أول ${formatNumber(data.rows.length)}`}
          </p>
        </div>
      )}
    </section>
  );
};

export default SupportView;
