import React, { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminService, ACTION_LABEL, SOURCE_LABEL } from "../../services/adminService";
import { Empty, Loading, LoadError, Pager } from "../../components/ui/DataParts";
import PageHeader from "../../components/ui/PageHeader";
import { card, fmtDateTime } from "./adminUi";

/** What every super admin did: who, what, on which shop or person, why, from where */
const AdminLog: React.FC = () => {
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, error, isFetching } = useQuery({
    queryKey: ["admin", "log", { action, page }],
    queryFn: () => adminService.log({ action: action || undefined, page }),
    placeholderData: keepPreviousData,
  });

  const target = (t: string, id: string | null, label: string | null) =>
    t === "COMPANY" && id ? (
      <Link to={`/admin/companies/${id}`} className="text-primary-700 hover:underline">
        {label ?? `#${id}`}
      </Link>
    ) : (
      <span>{label ?? (id ? `#${id}` : "—")}</span>
    );

  return (
    <div className="space-y-5">
      <PageHeader title="سجل الإدارة" subtitle="كل ما قام به مديرو النظام">
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
          aria-label="نوع العملية"
        >
          <option value="">كل العمليات</option>
          {Object.entries(ACTION_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </PageHeader>
      {error ? (
        <LoadError />
      ) : isLoading || !data ? (
        <Loading />
      ) : !data.rows.length ? (
        <div className={card}>
          <Empty text="لا توجد عمليات بعد" />
        </div>
      ) : (
        <div className={`${card} overflow-hidden ${isFetching ? "opacity-70" : ""}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500">
                <tr>
                  <th className="px-4 py-2.5 text-start font-semibold">الوقت</th>
                  <th className="px-4 py-2.5 text-start font-semibold">العملية</th>
                  <th className="px-4 py-2.5 text-start font-semibold">على</th>
                  <th className="px-4 py-2.5 text-start font-semibold">السبب / التفاصيل</th>
                  <th className="px-4 py-2.5 text-start font-semibold">بواسطة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.rows.map((l) => {
                  const d = l.details ?? {};
                  const detail =
                    typeof d.reason === "string"
                      ? d.reason
                      : typeof d.source === "string"
                        ? [SOURCE_LABEL[d.source] ?? d.source, d.from && d.to ? `${d.from} → ${d.to}` : ""].filter(Boolean).join(" · ")
                        : typeof d.sessions === "number"
                          ? `${d.sessions} جهاز`
                          : "";
                  return (
                    <tr key={l.id}>
                      <td className="whitespace-nowrap px-4 py-2.5 text-gray-600">{fmtDateTime(l.createdAt)}</td>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{ACTION_LABEL[l.action] ?? l.action}</td>
                      <td className="px-4 py-2.5">{target(l.targetType, l.targetId, l.label)}</td>
                      <td className="max-w-[280px] truncate px-4 py-2.5 text-gray-600" title={detail}>
                        {detail || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-gray-600">{l.adminName}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} limit={data.pageSize} total={data.total} onPage={setPage} />
        </div>
      )}
    </div>
  );
};

export default AdminLog;
