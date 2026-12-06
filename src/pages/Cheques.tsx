import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Search, XCircle } from "lucide-react";
import { Button, Modal, PageHeader } from "../components/ui";
import { Empty, Loading, LoadError, Pager, Th, Tile } from "../components/ui/DataParts";
import { AccountSelect } from "../components/common/AccountPicker";
import { useBounceCheque, useCheques, useClearCheque, useTreasury } from "../hooks/api/useTreasury";
import type { Cheque, ChequeStatus } from "../services/treasuryService";
import { formatCurrency } from "../utils/currencyUtils";
import { formatDate, toLocalDay } from "../utils/dateUtils";

const PAGE = 25;
const input = "input-field text-sm";

const STATUS: Record<ChequeStatus, { label: string; cls: string }> = {
  PENDING: { label: "لم يُصرف", cls: "bg-amber-100 text-amber-800" },
  CLEARED: { label: "صُرف", cls: "bg-emerald-100 text-emerald-700" },
  BOUNCED: { label: "مرتد", cls: "bg-red-100 text-red-700" },
};

/** Cheques received from customers and given to suppliers: waiting, cashed, or bounced */
const Cheques: React.FC = () => {
  const [direction, setDirection] = useState<"IN" | "OUT">("IN");
  const [status, setStatus] = useState<ChequeStatus | "">("PENDING");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [clearing, setClearing] = useState<Cheque | null>(null);
  const [bouncing, setBouncing] = useState<Cheque | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setSearch(typed.trim()), 300);
    return () => clearTimeout(t);
  }, [typed]);
  useEffect(() => setPage(1), [direction, status, search]);
  const { data, isLoading, isError } = useCheques({ page, limit: PAGE, direction, status: status || undefined, search: search || undefined });
  const today = data?.today ?? toLocalDay(new Date());
  const incoming = direction === "IN";

  return (
    <>
      <div className="space-y-5" dir="rtl">
        <PageHeader
          title="الشيكات"
          subtitle="الشيك يسدد الفاتورة عند استلامه، ولا يدخل البنك إلا عند صرفه. لو ارتد تُلغى دفعاته وترجع الفواتير مستحقة."
        />

        <div className="tile-row grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile index={0} icon={ArrowDownLeft} sub="من العملاء، تنتظر الصرف" label="شيكات لنا لم تُصرف" value={formatCurrency(data?.pending.incoming ?? 0)} tone="good" />
          <Tile index={1} icon={ArrowUpRight} sub="للموردين، تنتظر الصرف" label="شيكات علينا لم تُصرف" value={formatCurrency(data?.pending.outgoing ?? 0)} tone="warn" />
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex gap-1 overflow-x-auto border-b border-gray-200 px-3">
            {(
              [
                ["IN", "واردة (من العملاء)"],
                ["OUT", "صادرة (للموردين)"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setDirection(k)}
                className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium ${
                  direction === k ? "border-primary-600 text-primary-700" : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="space-y-4 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
                <input
                  className={`${input} pr-9`}
                  placeholder={`ابحث برقم الشيك أو البنك أو ${incoming ? "العميل" : "المورد"}`}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                />
              </div>
              <select className={`${input} w-auto`} value={status} onChange={(e) => setStatus(e.target.value as ChequeStatus | "")}>
                <option value="PENDING">لم تُصرف</option>
                <option value="CLEARED">صُرفت</option>
                <option value="BOUNCED">مرتدة</option>
                <option value="">الكل</option>
              </select>
            </div>

            {isLoading ? (
              <Loading />
            ) : isError ? (
              <LoadError />
            ) : !data?.list.length ? (
              <Empty
                text={
                  search
                    ? "لا نتائج لهذا البحث"
                    : incoming
                      ? "لا توجد شيكات. سجّل تحصيلاً بطريقة «شيك» من صفحة العميل أو الفاتورة."
                      : "لا توجد شيكات. سجّل دفعة للمورد بطريقة «شيك» من فاتورة الشراء."
                }
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="rtable w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50">
                        <Th>رقم الشيك</Th>
                        <Th>{incoming ? "العميل" : "المورد"}</Th>
                        <Th>الاستحقاق</Th>
                        <Th end>المبلغ</Th>
                        <Th>الفواتير</Th>
                        <Th>الحالة</Th>
                        <Th />
                      </tr>
                    </thead>
                    <tbody>
                      {data.list.map((c) => {
                        const overdue = c.status === "PENDING" && c.dueDay < today;
                        const dueToday = c.status === "PENDING" && c.dueDay === today;
                        const party = c.client ?? c.supplier;
                        return (
                          <tr key={c.id} className="border-b border-gray-100 align-top last:border-0">
                            <td className="px-4 py-2">
                              <p className="font-medium text-gray-900" dir="ltr">
                                {c.number}
                              </p>
                              <p className="text-xs text-gray-500">{c.bankName}</p>
                            </td>
                            <td className="px-4 py-2">
                              {party ? (
                                <Link to={c.client ? `/clients/${c.client.id}/statement` : `/suppliers/${c.supplier!.id}/statement`} className="text-primary-700 hover:underline">
                                  {party.name}
                                </Link>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2">
                              <span className={overdue ? "font-semibold text-red-600" : dueToday ? "font-semibold text-amber-700" : "text-gray-700"}>{formatDate(c.dueDay)}</span>
                              {overdue && <p className="text-xs text-red-600">متأخر</p>}
                              {dueToday && <p className="text-xs text-amber-700">اليوم</p>}
                            </td>
                            <td className="px-4 py-2 text-left font-semibold">{formatCurrency(c.amount)}</td>
                            <td className="px-4 py-2 text-xs">
                              {c.payments.length ? (
                                <div className="flex flex-wrap gap-1">
                                  {c.payments.map((p) =>
                                    p.sale ? (
                                      <Link key={p.id} to={`/sales/${p.sale.id}`} className="rounded bg-gray-100 px-1.5 py-0.5 text-primary-700 hover:underline">
                                        {p.sale.receiptNumber}
                                      </Link>
                                    ) : p.purchase ? (
                                      <Link key={p.id} to={`/purchases/${p.purchase.id}`} className="rounded bg-gray-100 px-1.5 py-0.5 text-primary-700 hover:underline">
                                        {p.purchase.invoiceNumber}
                                      </Link>
                                    ) : null
                                  )}
                                </div>
                              ) : (
                                <span className="text-gray-400">{c.status === "BOUNCED" ? "أُلغيت" : "—"}</span>
                              )}
                            </td>
                            <td className="px-4 py-2">
                              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[c.status].cls}`}>{STATUS[c.status].label}</span>
                              {c.status === "CLEARED" && c.account && <p className="mt-1 text-xs text-gray-500">{c.account.name}</p>}
                              {c.status === "BOUNCED" && c.bounceReason && <p className="mt-1 text-xs text-gray-500">{c.bounceReason}</p>}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2">
                              {c.status === "PENDING" && (
                                <div className="flex gap-1">
                                  <Button size="sm" variant="outline" onClick={() => setClearing(c)}>
                                    <CheckCircle2 className="ml-1 h-4 w-4 text-emerald-600" /> صُرف
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={() => setBouncing(c)}>
                                    <XCircle className="ml-1 h-4 w-4 text-red-600" /> ارتد
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <Pager page={page} limit={PAGE} total={data.count} onPage={setPage} />
              </>
            )}
          </div>
        </div>
      </div>
      {clearing && <ClearModal cheque={clearing} onClose={() => setClearing(null)} />}
      {bouncing && <BounceModal cheque={bouncing} onClose={() => setBouncing(null)} />}
    </>
  );
};

const ClearModal: React.FC<{ cheque: Cheque; onClose: () => void }> = ({ cheque, onClose }) => {
  const { active } = useTreasury();
  const banks = active.filter((a) => a.type === "BANK");
  const [accountId, setAccountId] = useState("");
  const [date, setDate] = useState(toLocalDay(new Date()));
  const clear = useClearCheque();
  useEffect(() => {
    if (!accountId && banks.length) setAccountId((banks.find((a) => a.isDefault) ?? banks[0]).id);
  }, [banks, accountId]);
  const incoming = cheque.direction === "IN";

  return (
    <Modal isOpen onClose={onClose} title={`صرف الشيك ${cheque.number}`} size="sm">
      <form
        className="space-y-4"
        dir="rtl"
        onSubmit={(e) => {
          e.preventDefault();
          clear.mutate({ id: cheque.id, accountId: accountId || undefined, date }, { onSuccess: onClose });
        }}
      >
        <p className="text-sm text-gray-700">
          {incoming ? "يُضاف" : "يُخصم"} <b>{formatCurrency(cheque.amount)}</b> {incoming ? "إلى" : "من"} الحساب البنكي.
        </p>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">{incoming ? "أُودع في" : "صُرف من"}</label>
          {banks.length ? (
            <AccountSelect accounts={banks} value={accountId} onChange={setAccountId} />
          ) : (
            <p className="text-xs text-gray-500">سيُنشأ «الحساب البنكي» تلقائياً. يمكنك تعديل اسمه ورصيده من صفحة الخزينة.</p>
          )}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">تاريخ الصرف</label>
          <input type="date" className={input} value={date} max={toLocalDay(new Date())} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" loading={clear.isPending}>
            تأكيد الصرف
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const BounceModal: React.FC<{ cheque: Cheque; onClose: () => void }> = ({ cheque, onClose }) => {
  const [reason, setReason] = useState("");
  const bounce = useBounceCheque();
  const party = cheque.client?.name ?? cheque.supplier?.name;
  return (
    <Modal isOpen onClose={onClose} title={`الشيك ${cheque.number} مرتد`} size="sm">
      <form
        className="space-y-4"
        dir="rtl"
        onSubmit={(e) => {
          e.preventDefault();
          bounce.mutate({ id: cheque.id, reason: reason.trim() || undefined }, { onSuccess: onClose });
        }}
      >
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          تُلغى {cheque.payments.length > 1 ? `دفعاته الـ ${cheque.payments.length}` : "دفعته"} ({formatCurrency(cheque.amount)}) وترجع{" "}
          {cheque.payments.length > 1 ? "الفواتير مستحقة" : "الفاتورة مستحقة"} {cheque.direction === "IN" ? `على ${party ?? "العميل"}` : `لـ ${party ?? "المورد"}`}. لا يمكن التراجع.
        </p>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">السبب (اختياري)</label>
          <input autoFocus className={input} value={reason} maxLength={200} placeholder="مثل: رصيد غير كاف" onChange={(e) => setReason(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="destructive" loading={bounce.isPending}>
            تسجيل الارتداد
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default Cheques;
