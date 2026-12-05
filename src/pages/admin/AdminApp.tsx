import React, { Suspense, lazy } from "react";
import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Building2, LayoutDashboard, LogOut, Megaphone, ScrollText, ShieldCheck, Users } from "lucide-react";
import { useSessionAuthStore } from "../../stores/sessionAuthStore";
import { Loading } from "../../components/ui/DataParts";

const AdminOverview = lazy(() => import("./AdminOverview"));
const AdminCompanies = lazy(() => import("./AdminCompanies"));
const AdminCompany = lazy(() => import("./AdminCompany"));
const AdminUsers = lazy(() => import("./AdminUsers"));
const AdminAnnouncements = lazy(() => import("./AdminAnnouncements"));
const AdminLog = lazy(() => import("./AdminLog"));

const NAV = [
  { to: "/admin", label: "نظرة عامة", icon: LayoutDashboard, end: true },
  { to: "/admin/companies", label: "المحلات", icon: Building2 },
  { to: "/admin/users", label: "المستخدمون", icon: Users },
  { to: "/admin/announcements", label: "الإعلانات", icon: Megaphone },
  { to: "/admin/log", label: "سجل الإدارة", icon: ScrollText },
];

/** The super admin's own area: no shop sidebar, no shop data calls; every page talks to /admin on the server */
const AdminApp: React.FC = () => {
  const { user, logout } = useSessionAuthStore();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-900 text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-bold text-gray-900">SellX · مدير النظام</p>
              <p className="text-xs text-gray-500">{user?.fullname}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login", { replace: true });
            }}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            <LogOut className="h-4 w-4" />
            خروج
          </button>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3" aria-label="أقسام لوحة الإدارة">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? "border-primary-600 text-primary-700" : "border-transparent text-gray-500 hover:text-gray-800"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/admin" element={<AdminOverview />} />
            <Route path="/admin/companies" element={<AdminCompanies />} />
            <Route path="/admin/companies/:id" element={<AdminCompany />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/announcements" element={<AdminAnnouncements />} />
            <Route path="/admin/log" element={<AdminLog />} />
            {/* shop pages need a shop: a super admin always lands here */}
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
};

export default AdminApp;
