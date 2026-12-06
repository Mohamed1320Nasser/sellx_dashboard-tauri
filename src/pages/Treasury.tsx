import React, { useEffect, useState } from "react";
import { HeaderAction, PageHeader } from '../components/ui';
import { Link } from "react-router-dom";
import { ArrowDownCircle, ArrowLeftRight, ArrowUpCircle, Banknote, Building2, Edit3, FileText, Plus, Power, Smartphone, Star, Trash2, Undo2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button, ConfirmDialog, Modal } from "../components/ui";
import { Empty, Loading, LoadError, Pager, Th, Tile } from "../components/ui/DataParts";
import { useSessionAuthStore } from "../stores/sessionAuthStore";
import {
  useAccountFlags,
  useDeleteAccount,
  useDeleteEntry,
  useSaveAccount,
  useStatement,
  useTreasury,
  useTreasuryEntry,
  useTreasuryTransfer,
} from "../hooks/api/useTreasury";
import type { AccountType, TreasuryAccount, TreasuryEntry } from "../services/treasuryService";
import { AccountSelect } from "../components/common/AccountPicker";
import { formatCurrency } from "../utils/currencyUtils";
import { formatDateTime, toLocalDay } from "../utils/dateUtils";

const PAGE = 25;
const input = "input-field text-sm";

const ACCOUNT_TYPES: Record<AccountType, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  CASH: { label: "خزنة نقدية", icon: Banknote },
  BANK: { label: "حساب بنكي", icon: Building2 },
  WALLET: { label: "محفظة إلكترونية", icon: Smartphone },
};

const KIND_LABELS: Record<string, string> = {
  OPENING: "رصيد افتتاحي",
  SALE: "بيع",
  CLIENT_PAYMENT: "تحصيل من عميل",
  SUPPLIER_PAYMENT: "دفع لمورد",
  EXPENSE: "مصروف",
  REFUND: "مرتجع بيع",
  SUPPLIER_REFUND: "مرتجع شراء",
  SHIFT_OPEN: "فتح وردية",
  SHIFT_CLOSE: "إغلاق وردية",
  DRAWER: "من درج الوردية",
  TRANSFER: "تحويل",
  CHEQUE: "شيك",
  DEPOSIT: "إيداع",
  WITHDRAWAL: "سحب",
};

const money = (n: number) => <span className={n < 0 ? "text-red-600" : ""}>{formatCurrency(n)}</span>;

/** Where the money is: cash boxes, bank accounts and wallets, with their statements */
const Treasury: React.FC = () => {
  const { user } = useSessionAuthStore();
  const isOwner = user?.role === "ADMIN";
  const { data, list, active, isLoading, isError } = useTreasury();
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<TreasuryAccount | "new" | null>(null);
  const [transfer, setTransfer] = useState(false);
  const [entry, setEntry] = useState<"IN" | "OUT" | null>(null);
  const [confirm, setConfirm] = useState<{ a: TreasuryAccount; kind: "delete" | "stop" } | null>(null);
  const flags = useAccountFlags();
  const remove = useDeleteAccount();

  useEffect(() => {
    if (!list.length) return;
    if (!selected || !list.some((a) => a.id === selected)) setSelected(list[0].id);
  }, [list, selected]);
  const current = list.find((a) => a.id === selected) ?? null;
  const totals = data?.totals;
  const cheques = data?.cheques;

  return (
    <>
      <div className="space-y-5" dir="rtl">
        <PageHeader title="الخزينة والحسابات" subtitle="فلوس المحل في الخزن والبنوك والمحافظ. نقدية الوردية المفتوحة تبقى في الدرج وتدخل الخزنة عند إغلاقها.">
          {/* phones: the four actions as an even 2×2 block */}
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap [&>*]:justify-center">
            {isOwner && (
              <>
                <HeaderAction icon={Plus} label="حساب جديد" onClick={() => setForm("new")} />
                <HeaderAction icon={ArrowDownCircle} label="إيداع" onClick={() => setEntry("IN")} />
                <HeaderAction icon={ArrowUpCircle} label="سحب" onClick={() => setEntry("OUT")} />
              </>
            )}
            <HeaderAction icon={ArrowLeftRight} label="تحويل بين حسابين" tone="primary" onClick={() => setTransfer(true)} disabled={active.length < 2} />
          </div>
        </PageHeader>

        {isLoading ? (
          <Loading />
        ) : isError ? (
          <LoadError />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <Tile label="الإجمالي" value={money(totals?.all ?? 0)} />
              <Tile label="في الخزن" value={money(totals?.cash ?? 0)} />
              <Tile label="في البنوك" value={money(totals?.bank ?? 0)} />
              <Tile label="في المحافظ" value={money(totals?.wallet ?? 0)} />
              <Link to="/cheques" className="block">
                <Tile
                  label="شيكات لم تُصرف"
                  value={formatCurrency((cheques?.incoming.amount ?? 0) - (cheques?.outgoing.amount ?? 0))}
                  sub={`لنا ${cheques?.incoming.count ?? 0} · علينا ${cheques?.outgoing.count ?? 0}`}
                />
              </Link>
            </div>

            {!!data?.drawers?.count && (
              <Link
                to="/shifts"
                className={`block rounded-xl border px-4 py-3 text-sm ${data.drawers.expectedCash < 0 ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}
              >
                <p className="font-semibold">
                  {data.drawers.count === 1 ? "وردية مفتوحة" : `${data.drawers.count} ورديات مفتوحة`}: النقد المتوقع في الدرج{" "}
                  <bdi>{formatCurrency(data.drawers.expectedCash)}</bdi> ولم يدخل الخزنة بعد
                </p>
                <p className="mt-0.5 text-xs opacity-80">
                  مبيعات الكاش ودفعات الموردين النقدية أثناء الوردية تتسجل في الدرج، وتدخل الخزنة عند إغلاق الوردية.
                  {data.drawers.expectedCash < 0 ? " المتوقع بالسالب: خرج من الدرج أكثر مما دخل، اقفل الوردية وعدّ الدرج وسجّل الفرق." : " اقفل الوردية لترحيلها."}
                </p>
              </Link>
            )}

            {active.length < 2 && (
              <p className="rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-800">
                كل المدفوعات تذهب للحساب الافتراضي لنوعها: النقدي للخزنة، والفيزا والتحويل للبنك، والمحافظ للمحفظة.
                {isOwner ? " أضف حساباتك البنكية ومحافظك برصيدها الافتتاحي لتظهر الأرصدة صحيحة." : ""}
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((a) => {
                const Icon = ACCOUNT_TYPES[a.type].icon;
                return (
                  <div
                    key={a.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelected(a.id)}
                    onKeyDown={(e) => e.key === "Enter" && setSelected(a.id)}
                    className={`cursor-pointer rounded-2xl border bg-white p-4 shadow-sm transition ${
                      selected === a.id ? "border-primary-500 ring-2 ring-primary-100" : "border-gray-200 hover:border-gray-300"
                    } ${a.isActive ? "" : "opacity-70"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Icon className="h-4 w-4 shrink-0 text-gray-500" />
                          <span className="truncate font-semibold text-gray-900">{a.name}</span>
                          {a.isDefault && <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-700">افتراضي</span>}
                          {!a.isActive && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">موقوف</span>}
                        </div>
                        <p className="mt-1 truncate text-xs text-gray-500">
                          {ACCOUNT_TYPES[a.type].label}
                          {a.bankName ? ` · ${a.bankName}` : ""}
                          {a.accountNumber ? ` · ${a.accountNumber}` : ""}
                        </p>
                      </div>
                      {isOwner && (
                        <div className="flex shrink-0 gap-1" onClick={(e) => e.stopPropagation()}>
                          <IconBtn title="تعديل" onClick={() => setForm(a)} icon={Edit3} />
                          {!a.isDefault && a.isActive && (
                            <IconBtn
                              title="اجعله الافتراضي"
                              icon={Star}
                              onClick={() => flags.mutate({ id: a.id, isDefault: true }, { onSuccess: () => toast.success(`«${a.name}» هو الافتراضي الآن`) })}
                            />
                          )}
                          {!a.isDefault && (
                            <IconBtn
                              title={a.isActive ? "إيقاف" : "تشغيل"}
                              icon={Power}
                              onClick={() =>
                                a.isActive ? setConfirm({ a, kind: "stop" }) : flags.mutate({ id: a.id, isActive: true }, { onSuccess: () => toast.success(`تم تشغيل «${a.name}»`) })
                              }
                            />
                          )}
                          {!a.isDefault && <IconBtn title="حذف" onClick={() => setConfirm({ a, kind: "delete" })} icon={Trash2} danger />}
                        </div>
                      )}
                    </div>
                    <p className={`mt-3 text-2xl font-bold ${a.balance < 0 ? "text-red-600" : "text-gray-900"}`}>{formatCurrency(a.balance)}</p>
                  </div>
                );
              })}
            </div>

            {current && <StatementPanel account={current} canUndo={isOwner} />}
          </>
        )}
      </div>

      {form && <AccountForm account={form === "new" ? null : form} onClose={() => setForm(null)} />}
      {transfer && <TransferModal accounts={active} defaultFrom={current?.isActive ? current.id : undefined} onClose={() => setTransfer(false)} />}
      {entry && <EntryModal accounts={active} direction={entry} defaultAccount={current?.isActive ? current.id : undefined} onClose={() => setEntry(null)} />}
      <ConfirmDialog
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        type={confirm?.kind === "delete" ? "danger" : "warning"}
        title={confirm?.kind === "delete" ? "حذف حساب" : "إيقاف حساب"}
        message={
          confirm?.kind === "delete"
            ? `حذف «${confirm.a.name}»؟ يُحذف فقط الحساب الذي ليس عليه أي حركة ورصيده صفر.`
            : `إيقاف «${confirm?.a.name}»؟ لن يظهر في الاختيارات ويبقى كشف حسابه. يجب أن يكون رصيده صفراً.`
        }
        confirmText={confirm?.kind === "delete" ? "حذف" : "إيقاف"}
        isLoading={remove.isPending || flags.isPending}
        onConfirm={() => {
          if (!confirm) return;
          const done = { onSuccess: () => setConfirm(null) };
          if (confirm.kind === "delete") remove.mutate(confirm.a.id, done);
          else flags.mutate({ id: confirm.a.id, isActive: false }, { onSuccess: () => { setConfirm(null); toast.success(`تم إيقاف «${confirm.a.name}»`); } });
        }}
      />
    </>
  );
};

const IconBtn: React.FC<{ title: string; onClick: () => void; icon: React.ComponentType<{ className?: string }>; danger?: boolean }> = ({ title, onClick, icon: Icon, danger }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onClick={onClick}
    className={`rounded-md p-1.5 ${danger ? "text-gray-400 hover:bg-red-50 hover:text-red-600" : "text-gray-400 hover:bg-gray-100 hover:text-gray-700"}`}
  >
    <Icon className="h-4 w-4" />
  </button>
);

const daysAgo = (n: number) => toLocalDay(new Date(Date.now() - n * 86_400_000));

const StatementPanel: React.FC<{ account: TreasuryAccount; canUndo: boolean }> = ({ account, canUndo }) => {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(toLocalDay(new Date()));
  const [page, setPage] = useState(1);
  const [undo, setUndo] = useState<TreasuryEntry | null>(null);
  const remove = useDeleteEntry();
  useEffect(() => setPage(1), [account.id, from, to]);
  const badRange = !!from && !!to && from > to;
  const { data, isLoading, isError } = useStatement(badRange ? null : account.id, { page, limit: PAGE, from: from || undefined, to: to || undefined });
  const undoable = (e: TreasuryEntry) => canUndo && (e.reference.startsWith("transfer:") || e.reference.startsWith("manual:"));

  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
        <h2 className="flex items-center gap-2 font-semibold text-gray-900">
          <FileText className="h-4 w-4 text-gray-500" /> كشف حساب «{account.name}»
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
          <span>من</span>
          <input type="date" className={`${input} w-auto`} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          <span>إلى</span>
          <input type="date" className={`${input} w-auto`} value={to} min={from} max={toLocalDay(new Date())} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      <div className="space-y-4 p-4">
        {badRange ? (
          <p className="text-sm text-red-600">تاريخ البداية بعد تاريخ النهاية</p>
        ) : isLoading ? (
          <Loading />
        ) : isError || !data ? (
          <LoadError />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile label="رصيد أول المدة" value={money(data.opening)} />
              <Tile label="داخل" value={formatCurrency(data.totalIn)} tone="good" />
              <Tile label="خارج" value={formatCurrency(data.totalOut)} tone="bad" />
              <Tile label="رصيد آخر المدة" value={money(data.closing)} />
            </div>
            {!data.list.length ? (
              <Empty text="لا توجد حركات في هذه الفترة" />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="rtable w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50">
                        <Th>التاريخ</Th>
                        <Th>النوع</Th>
                        <Th>البيان</Th>
                        <Th end>داخل</Th>
                        <Th end>خارج</Th>
                        <Th end>الرصيد</Th>
                        <Th>بواسطة</Th>
                        {canUndo && <Th />}
                      </tr>
                    </thead>
                    <tbody>
                      {data.list.map((e) => (
                        <tr key={e.id} className="border-b border-gray-100 last:border-0">
                          <td className="whitespace-nowrap px-4 py-2 text-gray-600">{formatDateTime(e.entryDate)}</td>
                          <td className="whitespace-nowrap px-4 py-2">
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700">{KIND_LABELS[e.kind] ?? e.kind}</span>
                          </td>
                          <td className="px-4 py-2 text-gray-800">{e.description}</td>
                          <td className="px-4 py-2 text-left font-medium text-emerald-700">{e.amount > 0 ? formatCurrency(e.amount) : ""}</td>
                          <td className="px-4 py-2 text-left font-medium text-red-600">{e.amount < 0 ? formatCurrency(-e.amount) : ""}</td>
                          <td className="px-4 py-2 text-left font-semibold">{money(e.balance)}</td>
                          <td className="whitespace-nowrap px-4 py-2 text-gray-600">{e.user?.fullname ?? "—"}</td>
                          {canUndo && (
                            <td className="px-2 py-2">
                              {undoable(e) && <IconBtn title="إلغاء الحركة" icon={Undo2} danger onClick={() => setUndo(e)} />}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pager page={page} limit={PAGE} total={data.count} onPage={setPage} />
              </>
            )}
          </>
        )}
      </div>
      <ConfirmDialog
        isOpen={!!undo}
        onClose={() => setUndo(null)}
        type="warning"
        title="إلغاء حركة"
        message={
          undo?.kind === "TRANSFER"
            ? `إلغاء التحويل «${undo.description}»؟ يُلغى من الحسابين معاً.`
            : `إلغاء «${undo?.description}» بمبلغ ${formatCurrency(Math.abs(undo?.amount ?? 0))}؟`
        }
        confirmText="إلغاء الحركة"
        isLoading={remove.isPending}
        onConfirm={() => undo && remove.mutate(undo.id, { onSuccess: () => setUndo(null) })}
      />
    </div>
  );
};

const Field: React.FC<{ label: string; error?: string; hint?: string; children: React.ReactNode }> = ({ label, error, hint, children }) => (
  <div>
    <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
    {children}
    {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-gray-500">{hint}</p> : null}
  </div>
);

const parseAmount = (v: string) => {
  const n = parseFloat(v.replace(/,/g, "").trim());
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

const AccountForm: React.FC<{ account: TreasuryAccount | null; onClose: () => void }> = ({ account, onClose }) => {
  const [name, setName] = useState(account?.name ?? "");
  const [type, setType] = useState<AccountType>(account?.type ?? "BANK");
  const [opening, setOpening] = useState(account ? String(account.openingBalance) : "");
  const [bankName, setBankName] = useState(account?.bankName ?? "");
  const [accountNumber, setAccountNumber] = useState(account?.accountNumber ?? "");
  const [notes, setNotes] = useState(account?.notes ?? "");
  const [errors, setErrors] = useState<{ name?: string; opening?: string }>({});
  const save = useSaveAccount();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    const amount = opening.trim() ? parseAmount(opening) : 0;
    const errs: typeof errors = {};
    if (!clean) errs.name = "اكتب اسم الحساب";
    else if (clean.length > 80) errs.name = "الاسم 80 حرفاً على الأكثر";
    if (Number.isNaN(amount)) errs.opening = "اكتب رقماً صحيحاً";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    save.mutate(
      { id: account?.id, name: clean, type, openingBalance: amount, bankName: bankName.trim() || undefined, accountNumber: accountNumber.trim() || undefined, notes: notes.trim() || undefined },
      { onSuccess: onClose }
    );
  };

  return (
    <Modal isOpen onClose={onClose} title={account ? "تعديل الحساب" : "حساب جديد"} size="sm">
      <form onSubmit={submit} className="space-y-4" dir="rtl">
        {!account && (
          <Field label="النوع">
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(ACCOUNT_TYPES) as AccountType[]).map((t) => {
                const Icon = ACCOUNT_TYPES[t].icon;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-xs font-medium ${
                      type === t ? "border-primary-500 bg-primary-50 text-primary-700" : "border-gray-200 text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {ACCOUNT_TYPES[t].label}
                  </button>
                );
              })}
            </div>
          </Field>
        )}
        <Field label="الاسم *" error={errors.name}>
          <input
            autoFocus
            className={`${input} ${errors.name ? "border-red-400" : ""}`}
            value={name}
            maxLength={80}
            placeholder={type === "CASH" ? "مثل: خزنة الفرع" : type === "BANK" ? "مثل: بنك مصر - جاري" : "مثل: فودافون كاش"}
            onChange={(e) => {
              setName(e.target.value);
              setErrors((x) => ({ ...x, name: undefined }));
            }}
          />
        </Field>
        <Field label="الرصيد الافتتاحي" error={errors.opening} hint="المبلغ الموجود فيه قبل البدء في تسجيل الحركات على السيستم">
          <input
            inputMode="decimal"
            className={`${input} ${errors.opening ? "border-red-400" : ""}`}
            value={opening}
            placeholder="0"
            onChange={(e) => {
              setOpening(e.target.value);
              setErrors((x) => ({ ...x, opening: undefined }));
            }}
          />
        </Field>
        {type !== "CASH" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={type === "BANK" ? "البنك" : "الشركة"}>
              <input className={input} value={bankName} maxLength={80} onChange={(e) => setBankName(e.target.value)} />
            </Field>
            <Field label={type === "BANK" ? "رقم الحساب" : "رقم المحفظة"}>
              <input className={input} dir="ltr" value={accountNumber} maxLength={60} onChange={(e) => setAccountNumber(e.target.value)} />
            </Field>
          </div>
        )}
        <Field label="ملاحظات">
          <input className={input} value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" loading={save.isPending}>
            حفظ
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const TransferModal: React.FC<{ accounts: TreasuryAccount[]; defaultFrom?: string; onClose: () => void }> = ({ accounts, defaultFrom, onClose }) => {
  const [from, setFrom] = useState(defaultFrom ?? accounts.find((a) => a.type === "CASH" && a.isDefault)?.id ?? accounts[0]?.id ?? "");
  const [to, setTo] = useState(accounts.find((a) => a.id !== (defaultFrom ?? from) && a.type === "BANK")?.id ?? accounts.find((a) => a.id !== from)?.id ?? "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(toLocalDay(new Date()));
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const move = useTreasuryTransfer();
  const source = accounts.find((a) => a.id === from);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseAmount(amount);
    if (!from || !to) return setError("اختر الحسابين");
    if (from === to) return setError("اختر حسابين مختلفين");
    if (!(n > 0)) return setError("اكتب المبلغ");
    if (source && n > source.balance + 0.005) return setError(`رصيد «${source.name}» ${formatCurrency(source.balance)} لا يكفي`);
    move.mutate({ fromAccountId: from, toAccountId: to, amount: n, date, notes: notes.trim() || undefined }, { onSuccess: onClose });
  };

  return (
    <Modal isOpen onClose={onClose} title="تحويل بين حسابين" size="sm">
      <form onSubmit={submit} className="space-y-4" dir="rtl">
        <Field label="من">
          <AccountSelect
            accounts={accounts}
            value={from}
            onChange={(id) => {
              setFrom(id);
              if (id === to) setTo(accounts.find((a) => a.id !== id)?.id ?? "");
              setError("");
            }}
          />
        </Field>
        <Field label="إلى">
          <AccountSelect accounts={accounts} value={to} exclude={from} onChange={(id) => { setTo(id); setError(""); }} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="المبلغ *">
            <input
              autoFocus
              inputMode="decimal"
              className={`${input} ${error ? "border-red-400" : ""}`}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError("");
              }}
            />
          </Field>
          <Field label="التاريخ">
            <input type="date" className={input} value={date} max={toLocalDay(new Date())} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <Field label="ملاحظات">
          <input className={input} value={notes} maxLength={200} placeholder="مثل: إيداع إيراد الأسبوع في البنك" onChange={(e) => setNotes(e.target.value)} />
        </Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" loading={move.isPending}>
            تحويل
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const EntryModal: React.FC<{ accounts: TreasuryAccount[]; direction: "IN" | "OUT"; defaultAccount?: string; onClose: () => void }> = ({ accounts, direction, defaultAccount, onClose }) => {
  const [accountId, setAccountId] = useState(defaultAccount ?? accounts.find((a) => a.type === "CASH" && a.isDefault)?.id ?? accounts[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(toLocalDay(new Date()));
  const [errors, setErrors] = useState<{ amount?: string; reason?: string }>({});
  const save = useTreasuryEntry();
  const account = accounts.find((a) => a.id === accountId);
  const isIn = direction === "IN";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseAmount(amount);
    const errs: typeof errors = {};
    if (!(n > 0)) errs.amount = "اكتب المبلغ";
    else if (!isIn && account && n > account.balance + 0.005) errs.amount = `رصيد «${account.name}» ${formatCurrency(account.balance)} لا يكفي`;
    if (!reason.trim()) errs.reason = "اكتب السبب";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    save.mutate({ accountId, direction, amount: n, reason: reason.trim(), date }, { onSuccess: onClose });
  };

  return (
    <Modal isOpen onClose={onClose} title={isIn ? "إيداع من صاحب المحل" : "سحب لصاحب المحل"} size="sm">
      <form onSubmit={submit} className="space-y-4" dir="rtl">
        <p className="text-xs text-gray-500">
          {isIn
            ? "فلوس دخلت من خارج البيع: زيادة رأس مال، قرض، فكة. المبيعات والتحصيل تسجل نفسها تلقائياً."
            : "فلوس خرجت لغير مصروف أو مورد: سحب شخصي، سداد قرض. المصروفات والموردين يسجلون أنفسهم تلقائياً."}
        </p>
        <Field label="الحساب">
          <AccountSelect accounts={accounts} value={accountId} onChange={(id) => { setAccountId(id); setErrors({}); }} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="المبلغ *" error={errors.amount}>
            <input
              autoFocus
              inputMode="decimal"
              className={`${input} ${errors.amount ? "border-red-400" : ""}`}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setErrors((x) => ({ ...x, amount: undefined }));
              }}
            />
          </Field>
          <Field label="التاريخ">
            <input type="date" className={input} value={date} max={toLocalDay(new Date())} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <Field label="السبب *" error={errors.reason}>
          <input
            className={`${input} ${errors.reason ? "border-red-400" : ""}`}
            value={reason}
            maxLength={200}
            placeholder={isIn ? "مثل: زيادة رأس مال" : "مثل: سحب شخصي"}
            onChange={(e) => {
              setReason(e.target.value);
              setErrors((x) => ({ ...x, reason: undefined }));
            }}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" loading={save.isPending}>
            {isIn ? "إيداع" : "سحب"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default Treasury;
