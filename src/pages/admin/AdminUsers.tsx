import React, { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { adminService, ROLE_LABEL } from "../../services/adminService";
import { Empty, Loading, LoadError, Pager } from "../../components/ui/DataParts";
import PageHeader from "../../components/ui/PageHeader";
import { formatNumber } from "../../utils/currencyUtils";
import { ago, card, input, useDebounced } from "./adminUi";
import UserActions from "./UserActions";

const FILTERS = [
  { key: "", label: "الكل" },
  { key: "banned", label: "المحظورون" },
  { key: "admins", label: "مديرو النظام" },
];

/** Every person who can sign in: find, ban, sign out everywhere */
const AdminUsers: React.FC = () => {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());
  const { data, isLoading, error, isFetching } = useQuery({
    queryKey: ["admin", "users", { q, filter, page }],
    queryFn: () => adminService.users({ search: q || undefined, filter: filter || undefined, page }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="space-y-5">
      <PageHeader title="المستخدمون" subtitle={data ? `${formatNumber(data.total)} مستخدم` : " "} />
      <div className={`${card} flex flex-col gap-3 p-3 md:flex-row md:items-center`}>
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="الاسم، اسم المستخدم، البريد، الهاتف أو الرقم"
            aria-label="بحث في المستخدمين"
            className={`${input} pr-9`}
          />
        </label>
        <div className="flex gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key || "all"}
              type="button"
              onClick={() => {
                setFilter(f.key);
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${filter === f.key ? "border-primary-600 bg-primary-600 text-white" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <LoadError />
      ) : isLoading || !data ? (
        <Loading />
      ) : !data.rows.length ? (
        <div className={card}>
          <Empty text="لا يوجد مستخدمون يطابقون البحث" />
        </div>
      ) : (
        <div className={`${card} overflow-hidden ${isFetching ? "opacity-70" : ""}`}>
          <ul className="divide-y divide-gray-100">
            {data.rows.map((u) => (
              <li key={u.id} className="flex flex-col gap-2 px-5 py-3 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-900">{u.fullname}</span>
                    <span className="text-xs text-gray-400">#{u.id}</span>
                    {u.role === "admin" && <span className="rounded-full bg-gray-900 px-2 py-0.5 text-xs text-white">مدير نظام</span>}
                    {u.banned && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">محظور</span>}
                  </div>
                  <p className="text-xs text-gray-500">
                    <span dir="ltr">{u.username}</span>
                    {(u.phone || u.email) && (
                      <>
                        {" · "}
                        <span dir="ltr">{u.phone || u.email}</span>
                      </>
                    )}
                    {" · "}آخر دخول: {ago(u.lastSeen)}
                  </p>
                  {u.banned && u.bannedReason && <p className="text-xs text-red-600">سبب الحظر: {u.bannedReason}</p>}
                  {u.companies.length > 0 && (
                    <p className="mt-0.5 flex flex-wrap gap-1.5 text-xs">
                      {u.companies.map((c) => (
                        <Link key={c.id} to={`/admin/companies/${c.id}`} className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-700 hover:bg-primary-50 hover:text-primary-700">
                          {c.name} · {ROLE_LABEL[c.role] ?? c.role}
                        </Link>
                      ))}
                    </p>
                  )}
                </div>
                <UserActions user={u} />
              </li>
            ))}
          </ul>
          <Pager page={data.page} limit={data.pageSize} total={data.total} onPage={setPage} />
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
