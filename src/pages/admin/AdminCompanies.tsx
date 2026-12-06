import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Bot, Search } from "lucide-react";
import { adminService, STATUS_LABEL, type CompanyStatus } from "../../services/adminService";
import { Empty, Loading, LoadError, Pager } from "../../components/ui/DataParts";
import PageHeader from "../../components/ui/PageHeader";
import { formatNumber } from "../../utils/currencyUtils";
import { ago, card, fmtDate, input, StatusPill, useDebounced } from "./adminUi";

const STATUSES: ("" | CompanyStatus)[] = ["", "PENDING", "APPROVED", "SUSPENDED", "REJECTED"];

/** Every shop on SellX: find one by its name, phone, owner or number */
const AdminCompanies: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const ai = params.get("ai") ?? "";
  const page = Number(params.get("page")) || 1;
  const [search, setSearch] = useState(params.get("q") ?? "");
  const q = useDebounced(search.trim());

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== "page") next.delete("page");
    setParams(next, { replace: true });
  };

  const { data, isLoading, error, isFetching } = useQuery({
    queryKey: ["admin", "companies", { q, status, ai, page }],
    queryFn: () => adminService.companies({ search: q || undefined, status: status || undefined, ai: ai || undefined, page }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="space-y-5">
      <PageHeader title="المحلات" subtitle={data ? `${formatNumber(data.total)} محل` : " "} />

      <div className={`${card} flex flex-col gap-3 p-3 md:flex-row md:items-center`}>
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (page !== 1) set("page", "");
            }}
            placeholder="اسم المحل، الهاتف، البريد، صاحب المحل أو رقم المحل"
            aria-label="بحث في المحلات"
            className={`${input} pr-9`}
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="الحالة">
          {STATUSES.map((s) => (
            <button
              key={s || "all"}
              type="button"
              onClick={() => set("status", s)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                status === s ? "border-primary-600 bg-primary-600 text-white" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              {s ? STATUS_LABEL[s] : "الكل"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => set("ai", ai === "on" ? "" : "on")}
            className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition ${
              ai === "on" ? "border-primary-600 bg-primary-50 text-primary-700" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            <Bot className="h-3.5 w-3.5" /> الذكاء الاصطناعي
          </button>
        </div>
      </div>

      {error ? (
        <LoadError />
      ) : isLoading || !data ? (
        <Loading />
      ) : !data.rows.length ? (
        <div className={card}>
          <Empty text={q || status || ai ? "لا توجد محلات تطابق البحث" : "لا توجد محلات بعد"} />
        </div>
      ) : (
        <div className={`${card} overflow-hidden ${isFetching ? "opacity-70" : ""}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500">
                <tr>
                  <th className="px-4 py-2.5 text-start font-semibold">المحل</th>
                  <th className="px-4 py-2.5 text-start font-semibold">صاحب المحل</th>
                  <th className="px-4 py-2.5 text-start font-semibold">الحالة</th>
                  <th className="px-4 py-2.5 text-start font-semibold">المستخدمون</th>
                  <th className="px-4 py-2.5 text-start font-semibold">آخر بيع</th>
                  <th className="px-4 py-2.5 text-start font-semibold">فواتير 30 يوم</th>
                  <th className="px-4 py-2.5 text-start font-semibold">التسجيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.rows.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3">
                      <Link to={`/admin/companies/${c.id}`} className="font-semibold text-gray-900 hover:text-primary-700">
                        {c.name}
                      </Link>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <span>#{c.id}</span>
                        {c.phone && <span dir="ltr">{c.phone}</span>}
                        {c.aiEnabled && <Bot className="h-3.5 w-3.5 text-primary-600" aria-label="الذكاء الاصطناعي مفعّل" />}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {c.owner ? (
                        <>
                          <div className="text-gray-800">{c.owner.fullname}</div>
                          <div className="text-xs text-gray-500" dir="ltr">
                            {c.owner.phone || c.owner.email}
                          </div>
                        </>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={c.status} />
                      {c.status === "SUSPENDED" && c.suspendedReason && <div className="mt-1 max-w-[180px] truncate text-xs text-gray-500" title={c.suspendedReason}>{c.suspendedReason}</div>}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatNumber(c.users)}</td>
                    <td className="px-4 py-3 text-gray-600">{c.lastSaleAt ? ago(c.lastSaleAt) : "لم يبع بعد"}</td>
                    <td className="px-4 py-3 tabular-nums">{formatNumber(c.sales30)}</td>
                    <td className="px-4 py-3 text-gray-600">{fmtDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} limit={data.pageSize} total={data.total} onPage={(p) => set("page", String(p))} />
        </div>
      )}
    </div>
  );
};

export default AdminCompanies;
