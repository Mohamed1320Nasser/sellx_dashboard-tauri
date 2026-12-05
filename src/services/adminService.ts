import { apiClient } from "./apiClient";
import type { BuilderResult } from "./reportBuilderService";

export type CompanyStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
export type AiSwitch = "invoice_read" | "product_import" | "shop_ask" | "daily_digest";
export type AiCounted = Exclude<AiSwitch, "daily_digest">;

export interface Paged<T> {
  page: number;
  pageSize: number;
  total: number;
  rows: T[];
}

export interface AdminOverview {
  companies: Partial<Record<CompanyStatus, number>>;
  newThisMonth: number;
  users: number;
  banned: number;
  activeToday: number;
  salesToday: { total: number; count: number };
  ai: {
    shops: number;
    month: string;
    usage: { feature: string; count: number; cost: number }[];
    cost: number;
    top: { companyId: number; name: string; count: number }[];
    digestsLastNight: number;
  };
  pending: { id: number; name: string; phone: string | null; createdAt: string }[];
}

export interface AdminCompanyRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: CompanyStatus;
  createdAt: string;
  aiEnabled: boolean;
  suspendedReason: string | null;
  owner: { fullname: string; phone: string | null; email: string } | null;
  users: number;
  lastSaleAt: string | null;
  sales30: number;
}

export interface AdminLogRow {
  id: number;
  adminId: number;
  adminName: string;
  action: string;
  targetType: string;
  targetId: string | null;
  label: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminCompanyUser {
  id: number;
  fullname: string;
  username: string;
  email: string;
  phone: string | null;
  role: "CASHIER" | "MANAGER" | "ADMIN";
  isActive: boolean;
  banned: boolean;
  bannedReason: string | null;
  lastSeen: string | null;
}

export interface AdminAi {
  enabled: boolean;
  serverReady: boolean;
  off: AiSwitch[];
  limits: Partial<Record<AiCounted, number>>;
  defaults: Record<AiCounted, number>;
  features: Record<AiCounted, { on: boolean; used: number; limit: number }> & { daily_digest: { on: boolean } };
  history: ({ month: string } & Record<AiCounted, number>)[];
}

export interface AdminCompany {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  status: CompanyStatus;
  createdAt: string;
  approvedAt: string | null;
  suspendedAt: string | null;
  suspendedReason: string | null;
  digestEmail: boolean;
  offlineEnabled: boolean;
  users: AdminCompanyUser[];
  stats: { products: number; clients: number; sales30: { count: number; total: number }; lastSaleAt: string | null; devices: number; warehouses: number };
  ai: AdminAi;
  log: AdminLogRow[];
}

export interface AdminUserRow {
  id: number;
  fullname: string;
  username: string;
  email: string;
  phone: string | null;
  role: "user" | "admin" | "system" | "tester";
  banned: boolean;
  bannedAt: string | null;
  bannedReason: string | null;
  createdAt: string;
  companies: { id: number; name: string; status: CompanyStatus; role: string; isActive: boolean }[];
  lastSeen: string | null;
}

export interface Announcement {
  id: number;
  message: string;
  level: "INFO" | "WARNING";
  startsAt: string;
  endsAt: string | null;
  active: boolean;
  createdAt: string;
  adminName?: string;
}

export type SupportView = BuilderResult & { company: { id: number; name: string }; sources: { key: string; label: string }[] };

const data = <T,>(p: Promise<any>): Promise<T> => p.then((r) => r.data.data as T);

/** The super admin panel (every call is refused for anyone else) */
export const adminService = {
  overview: () => data<AdminOverview>(apiClient.get("/admin/overview")),
  companies: (q: { search?: string; status?: string; ai?: string; page?: number }) => data<Paged<AdminCompanyRow>>(apiClient.get("/admin/companies", { params: q })),
  company: (id: number) => data<AdminCompany>(apiClient.get(`/admin/companies/${id}`)),
  approve: (id: number, approved: boolean, reason?: string) => data(apiClient.post(`/admin/companies/${id}/approve`, { approved, ...(reason && { reason }) })),
  suspend: (id: number, reason: string) => data(apiClient.put(`/admin/companies/${id}/suspend`, { reason })),
  reactivate: (id: number) => data(apiClient.put(`/admin/companies/${id}/reactivate`, {})),
  setAi: (id: number, body: { enabled: boolean; off: AiSwitch[]; limits: Partial<Record<AiCounted, number | null>> }) => data<AdminAi>(apiClient.put(`/admin/companies/${id}/ai`, body)),
  support: (id: number, q: { source: string; from?: string; to?: string }) => data<SupportView>(apiClient.get(`/admin/companies/${id}/support`, { params: q })),
  users: (q: { search?: string; filter?: string; page?: number }) => data<Paged<AdminUserRow>>(apiClient.get("/admin/users", { params: q })),
  ban: (id: number, reason: string) => data(apiClient.put(`/admin/users/${id}/ban`, { reason })),
  unban: (id: number) => data(apiClient.put(`/admin/users/${id}/unban`, {})),
  signOut: (id: number) => data<{ sessions: number }>(apiClient.post(`/admin/users/${id}/sign-out`, {})),
  log: (q: { action?: string; targetType?: string; page?: number }) => data<Paged<AdminLogRow>>(apiClient.get("/admin/log", { params: q })),
  announcements: () => data<Announcement[]>(apiClient.get("/admin/announcements")),
  createAnnouncement: (body: { message: string; level: string; startsAt?: string | null; endsAt?: string | null }) => data<Announcement>(apiClient.post("/admin/announcements", body)),
  updateAnnouncement: (id: number, body: Partial<{ message: string; level: string; startsAt: string | null; endsAt: string | null; active: boolean }>) =>
    data<Announcement>(apiClient.put(`/admin/announcements/${id}`, body)),
  /** for every signed-in user: the messages shown at the top of the app */
  activeAnnouncements: () => data<Pick<Announcement, "id" | "message" | "level">[]>(apiClient.get("/announcements/active")),
};

export const STATUS_LABEL: Record<CompanyStatus, string> = { PENDING: "في انتظار الموافقة", APPROVED: "مفعّل", REJECTED: "مرفوض", SUSPENDED: "موقوف" };
export const STATUS_TONE: Record<CompanyStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-gray-100 text-gray-600 border-gray-200",
  SUSPENDED: "bg-red-50 text-red-700 border-red-200",
};
export const AI_LABEL: Record<AiSwitch, string> = {
  invoice_read: "قراءة فواتير الموردين",
  product_import: "إضافة الأصناف من صورة أو Excel",
  shop_ask: "اسأل محلك",
  daily_digest: "ملخص اليوم الليلي",
};
export const ACTION_LABEL: Record<string, string> = {
  COMPANY_APPROVE: "موافقة على محل",
  COMPANY_REJECT: "رفض محل",
  COMPANY_SUSPEND: "إيقاف محل",
  COMPANY_REACTIVATE: "إعادة تفعيل محل",
  AI_SETTINGS: "إعدادات الذكاء الاصطناعي",
  USER_BAN: "حظر مستخدم",
  USER_UNBAN: "رفع الحظر",
  USER_SIGN_OUT: "إخراج من كل الأجهزة",
  SUPPORT_VIEW: "عرض بيانات للدعم",
  ANNOUNCEMENT_CREATE: "إعلان جديد",
  ANNOUNCEMENT_EDIT: "تعديل إعلان",
};
export const SOURCE_LABEL: Record<string, string> = { sales: "المبيعات", purchases: "المشتريات", expenses: "المصروفات", products: "الأصناف", clients: "العملاء" };
export const ROLE_LABEL: Record<string, string> = { ADMIN: "صاحب المحل", MANAGER: "مدير", CASHIER: "كاشير" };
