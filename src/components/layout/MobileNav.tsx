import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BarChart3, LayoutDashboard, Menu, MonitorSmartphone, Receipt, type LucideIcon } from 'lucide-react';
import { useUIStore } from '../../stores/uiStore';
import { usePermissionStore } from '../../stores/permissionStore';
import type { Perm } from '../../config/pages';

const ITEMS: { href: string; label: string; icon: LucideIcon; permission: Perm; match: (p: string) => boolean }[] = [
  { href: '/', label: 'الرئيسية', icon: LayoutDashboard, permission: 'canViewDashboard', match: (p) => p === '/' },
  { href: '/sales/create', label: 'البيع', icon: MonitorSmartphone, permission: 'canCreateSales', match: (p) => p === '/sales/create' },
  { href: '/sales', label: 'الفواتير', icon: Receipt, permission: 'canViewSales', match: (p) => p === '/sales' || /^\/sales\/\d/.test(p) },
  { href: '/reports', label: 'التقارير', icon: BarChart3, permission: 'canViewFinancialReports', match: (p) => p.startsWith('/reports') || p === '/financial-reports' },
];

/** Phones only: the four places used most, and "More" for the full menu */
const MobileNav: React.FC = () => {
  const { pathname } = useLocation();
  const { setSidebarCollapsed, sidebarCollapsed } = useUIStore();
  const perms = usePermissionStore((s) => s.permissions);
  const items = ITEMS.filter((i) => !perms || perms[i.permission]);
  if (pathname === '/sales/create') return null;
  const item = 'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors';

  return (
    <nav
      aria-label="التنقل السريع"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {items.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname) && sidebarCollapsed;
        return (
          <Link key={href} to={href} aria-current={active ? 'page' : undefined} className={`${item} ${active ? 'text-primary-700' : 'text-gray-500'}`}>
            <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active ? 'bg-primary-50' : ''}`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="truncate">{label}</span>
          </Link>
        );
      })}
      <button type="button" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} aria-expanded={!sidebarCollapsed} className={`${item} ${!sidebarCollapsed ? 'text-primary-700' : 'text-gray-500'}`}>
        <span className={`flex h-7 w-12 items-center justify-center rounded-full ${!sidebarCollapsed ? 'bg-primary-50' : ''}`}>
          <Menu className="h-5 w-5" />
        </span>
        <span>المزيد</span>
      </button>
    </nav>
  );
};

export default MobileNav;
