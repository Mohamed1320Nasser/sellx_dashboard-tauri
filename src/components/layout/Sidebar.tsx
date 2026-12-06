import { Link } from 'react-router-dom';
import { APP_VERSION } from '../../utils/appVersion';
import React, { useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { NAV_GROUPS, NAV_TOP, PAGES, type Perm } from '../../config/pages';
import { Menu, X, FileText, User } from 'lucide-react';
import { shortcutFor } from '../../utils/shortcuts';
import { useAlerts } from '../../hooks/api/useAlerts';
import { useDailyDigest, useUnseenDigest } from '../../hooks/api/useDailyDigest';
import { usePermissionStore } from '../../stores/permissionStore';
import { useAiStatus } from '../../hooks/api/useAiStatus';
import { aiOn } from '../../services/invoiceAiService';
import { useSessionAuthStore } from '../../stores/sessionAuthStore';
import { useUIStore } from '../../stores/uiStore';
import { PermissionGuard } from '../common/PermissionGuard';

interface NavigationItem {
    name: string;
    href: string;
    icon: React.ComponentType<any>;
    permission?: keyof import('../../stores/permissionStore').UserPermissions;
    permissions?: (keyof import('../../stores/permissionStore').UserPermissions)[];
    requireAll?: boolean;
    children?: NavigationItem[];
}

// built from config/pages: the same names and permissions as the header, the page guard and the search
const toItem = (path: string): NavigationItem => {
    const def = PAGES[path];
    return { name: def.title, href: path, icon: def.icon ?? FileText, permission: def.permission ?? undefined };
};
const navigationItems: NavigationItem[] = [
    ...NAV_TOP.map(toItem),
    ...NAV_GROUPS.map((g) => {
        const children = g.items.map(toItem);
        const perms = [...new Set(children.map((c) => c.permission).filter(Boolean))] as Perm[];
        return { name: g.name, href: `group:${g.name}`, icon: g.icon, permissions: perms, children };
    }),
];
const NAV_HREFS = navigationItems.flatMap((i) => (i.children ? i.children.map((c) => c.href) : [i.href]));
/** the menu item for a URL: the longest one it starts with (/sales/12 → المبيعات, /sales/create → نقطة البيع) */
const activeHrefFor = (pathname: string) =>
    NAV_HREFS.filter((h) => (h === '/' ? pathname === '/' : pathname === h || pathname.startsWith(h + '/'))).sort((a, b) => b.length - a.length)[0];

// Store scroll position outside component to persist across renders
const SIDEBAR_SCROLL_KEY = 'sidebar-scroll-position';

const Sidebar: React.FC = () => {
    const { user } = useSessionAuthStore();
    const { sidebarCollapsed, toggleSidebar } = useUIStore();
    const navRef = useRef<HTMLElement>(null);
    const { data: alerts } = useAlerts();
    const alertCount = alerts ? (alerts.counts.shifts ?? 0) + alerts.counts.lowStock + alerts.counts.overdueSales + alerts.counts.duplicateProducts + alerts.counts.duplicatePhones : 0;
    // the AI assistant: only in shops with the add-on; a dot for a summary not opened yet
    const { isSuccess: hasDigest, companyId } = useDailyDigest();
    const canAsk = usePermissionStore((s) => s.hasPermission('canViewAnalytics'));
    const { data: aiStatus } = useAiStatus(canAsk ? companyId : undefined);
    const hasAi = hasDigest || aiOn(aiStatus, 'shop_ask');
    const newDigest = useUnseenDigest();
    const isRestoringRef = useRef(false);

    // Restore scroll position on mount
    useEffect(() => {
        const navElement = navRef.current;
        if (!navElement) return;

        const savedPosition = sessionStorage.getItem(SIDEBAR_SCROLL_KEY);
        if (savedPosition) {
            const position = parseInt(savedPosition, 10);
            if (position > 0) {
                isRestoringRef.current = true;
                // Multiple attempts to ensure scroll is restored after render
                requestAnimationFrame(() => {
                    navElement.scrollTop = position;
                    setTimeout(() => {
                        navElement.scrollTop = position;
                        isRestoringRef.current = false;
                    }, 50);
                });
            }
        }
    }, []);

    // the current page's item stays visible (after a reload, or when the rail switches mode)
    const { pathname } = useLocation();
    const activeHref = activeHrefFor(pathname);
    useEffect(() => {
        const nav = navRef.current;
        if (!nav) return;
        const t = setTimeout(() => {
            const active = nav.querySelector<HTMLElement>('a[aria-current="page"]');
            if (!active) return;
            const a = active.getBoundingClientRect();
            const n = nav.getBoundingClientRect();
            if (a.top < n.top || a.bottom > n.bottom) active.scrollIntoView({ block: 'center' });
        }, 120);
        return () => clearTimeout(t);
    }, [pathname, sidebarCollapsed]);

    // Save scroll position on scroll
    useEffect(() => {
        const navElement = navRef.current;
        if (!navElement) return;

        const handleScroll = () => {
            if (!isRestoringRef.current) {
                sessionStorage.setItem(SIDEBAR_SCROLL_KEY, navElement.scrollTop.toString());
            }
        };

        navElement.addEventListener('scroll', handleScroll, { passive: true });
        return () => navElement.removeEventListener('scroll', handleScroll);
    }, []);

    const renderNavigationItem = (item: NavigationItem, level = 0) => {
        const Icon = item.icon;
        const hasChildren = item.children && item.children.length > 0;
        const isActive = item.href === activeHref;

        // Use PermissionGuard to check permissions
        return (
            <PermissionGuard
                key={item.href}
                permission={item.permission}
                permissions={item.permissions}
                requireAll={item.requireAll}
                hide={true}
            >
                {/* If item has children, render as a non-clickable header */}
                {hasChildren && level === 0 && sidebarCollapsed ? (
                    // collapsed rail: the group's pages as icons (with tooltips), the group shown as a divider
                    <div className="space-y-1 border-t border-secondary-700/60 pt-2 first:border-t-0 first:pt-0" role="group" aria-label={item.name}>
                        {item.children!.map((child) => renderNavigationItem(child, level + 1))}
                    </div>
                ) : hasChildren && level === 0 ? (
                    <div className="relative group">
                        <div className={`flex items-center px-3 py-2.5 text-sm font-semibold text-gray-300 bg-secondary-800/50 rounded-xl mb-2 transition-all duration-200 ${sidebarCollapsed ? 'justify-center' : ''}`}>
                            <Icon className={`w-5 h-5 ${sidebarCollapsed ? 'mx-auto' : 'ml-2'}`} />
                            {!sidebarCollapsed && (
                                <span className="truncate">{item.name}</span>
                            )}
                        </div>

                        {/* Tooltip for collapsed state */}
                        {sidebarCollapsed && (
                            <div className="absolute right-full top-1/2 transform -translate-y-1/2 mr-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 shadow-xl">
                                {item.name}
                            </div>
                        )}

                        {!sidebarCollapsed && (
                            <div className="mt-1 space-y-1 mr-4">
                                {item.children.map((child) => renderNavigationItem(child, level + 1))}
                            </div>
                        )}
                    </div>
                ) : (
                    /* If item has no children or is a child item, render as clickable link */
                    <div className="relative group">
                        <Link
                            to={item.href}
                            aria-current={isActive ? 'page' : undefined}
                            className={
                                `flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 transform ${
                                    isActive
                                        ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30 border-r-4 border-primary-400'
                                        : 'text-gray-300 hover:bg-secondary-700/70 hover:text-white'
                                } ${level > 0 && !sidebarCollapsed ? 'mr-4' : ''} ${sidebarCollapsed ? 'justify-center' : ''}`
                            }
                            title={sidebarCollapsed ? item.name : undefined}
                            aria-label={sidebarCollapsed ? item.name : undefined}
                        >
                            {(
                                <>
                                    <Icon className={`w-5 h-5 transition-colors duration-200 ${sidebarCollapsed ? 'mx-auto' : 'ml-2'} ${isActive ? 'text-white' : 'text-gray-400'}`} />
                                    {!sidebarCollapsed && (
                                        <span className="truncate">{item.name}</span>
                                    )}
                                    {!sidebarCollapsed && item.href === '/assistant' && newDigest > 0 && (
                                        <span className="mr-2 h-2 w-2 rounded-full bg-primary-400" title="ملخص جديد" />
                                    )}
                                    {!sidebarCollapsed && item.href === '/alerts' && alertCount > 0 && (
                                        <span className="mr-2 rounded-full bg-amber-500 px-1.5 text-[11px] font-bold leading-5 text-white">{alertCount > 99 ? '99+' : alertCount}</span>
                                    )}
                                    {!sidebarCollapsed && shortcutFor(item.href) && (
                                        <kbd className={`mr-auto rounded border max-md:hidden px-1 font-mono text-[10px] leading-4 ${isActive ? 'border-white/30 text-white/80' : 'border-secondary-600 text-gray-500'}`} dir="ltr">
                                            {shortcutFor(item.href)!.label}
                                        </kbd>
                                    )}
                                </>
                            )}
                        </Link>

                        {/* Tooltip for collapsed state */}
                        {sidebarCollapsed && (
                            <div className="absolute right-full top-1/2 transform -translate-y-1/2 mr-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 shadow-xl">
                                {item.name}
                            </div>
                        )}
                    </div>
                )}
            </PermissionGuard>
        );
    };

    return (
        <>
            {/* Mobile sidebar overlay */}
            {!sidebarCollapsed && (
                <div
                    className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden transition-opacity duration-300 ease-in-out"
                    onClick={toggleSidebar}
                />
            )}

            {/* Fixed Sidebar with Independent Scrolling - Modern Dark Design */}
            <div
                className={`h-screen bg-gradient-to-b from-secondary-900 via-secondary-800 to-secondary-900 border-l border-secondary-700 shadow-2xl transition-all duration-300 ease-in-out ${
                    sidebarCollapsed
                        ? 'w-16 max-md:hidden'
                        : 'w-64 max-md:w-[80vw] max-md:max-w-xs'
                } fixed inset-y-0 right-0 z-50 lg:z-auto flex-shrink-0`}
            >
                <div className="h-full flex flex-col overflow-x-hidden">
                    {/* Modern Header - Dark Theme */}
                    <div className={`flex items-center border-b border-secondary-700/50 flex-shrink-0 ${sidebarCollapsed ? 'justify-center px-2 py-4' : 'justify-between p-4'}`}>
                        {!sidebarCollapsed ? (
                            <div className="flex items-center space-x-3 space-x-reverse">
                                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-xl">
                                    <span className="text-white font-bold text-lg">S</span>
                                </div>
                                <div>
                                    <h1 className="text-xl font-bold text-white">
                                        SellX
                                    </h1>
                                    <p className="text-xs text-gray-400">نظام إدارة المبيعات</p>
                                </div>
                            </div>
                        ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center shadow-xl mx-auto">
                                <span className="text-white font-bold text-lg">S</span>
                            </div>
                        )}
                        {!sidebarCollapsed && (
                        <button
                            onClick={toggleSidebar}
                            aria-label="إغلاق القائمة"
                            className="p-2 rounded-lg hover:bg-secondary-700/50 text-gray-400 hover:text-white transition-all duration-200 lg:hidden"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        )}
                    </div>

                    {/* Fixed Navigation with Independent Scrolling */}
                    <nav
                        ref={navRef}
                        className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-sidebar"
                    >
                        {navigationItems.filter((item) => item.href !== '/assistant' || hasAi).map((item) => renderNavigationItem(item))}
                    </nav>

                    {/* Modern Footer with User Info - Dark Theme */}
                    <div className="border-t border-secondary-700/50 bg-secondary-900/50 flex-shrink-0">
                        {!sidebarCollapsed ? (
                            <div className="p-3">
                                {/* User Profile Section */}
                                <div className="flex items-center space-x-3 space-x-reverse mb-3 p-2 rounded-xl bg-secondary-800/50 hover:bg-secondary-800 transition-all duration-200">
                                    <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg">
                                        <User className="w-4 h-4 text-white" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-white truncate">
                                            {user?.fullname || 'المستخدم'}
                                        </p>
                                        <p className="text-xs text-gray-400 truncate">
                                            {user?.email || 'user@example.com'}
                                        </p>
                                    </div>
                                </div>

                                {/* Toggle + version */}
                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={toggleSidebar}
                                        className="flex flex-1 items-center justify-center p-2 text-gray-400 hover:bg-secondary-700/50 hover:text-white rounded-lg transition-all duration-200 text-xs"
                                    >
                                        <Menu className="w-4 h-4 ml-1" />
                                        <span className="text-xs">طي القائمة</span>
                                    </button>
                                    <Link
                                        to="/settings/versions"
                                        title="سجل الإصدارات"
                                        className="rounded-lg px-2 py-2 text-xs text-gray-400 transition-colors hover:bg-secondary-700/50 hover:text-white"
                                    >
                                        الإصدار <bdi dir="ltr">{APP_VERSION}</bdi>
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <div className="p-2">
                                {/* Collapsed User Icon */}
                                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center mx-auto mb-2 shadow-lg">
                                    <User className="w-4 h-4 text-white" />
                                </div>
                                <Link to="/settings/versions" title={`الإصدار ${APP_VERSION} · سجل الإصدارات`} className="mb-1 block text-center text-[10px] text-gray-500 hover:text-white" dir="ltr">
                                    {APP_VERSION}
                                </Link>
                                <button
                                    type="button"
                                    onClick={toggleSidebar}
                                    aria-label="إظهار القائمة كاملة"
                                    title="إظهار القائمة كاملة"
                                    className="w-full flex items-center justify-center p-2 text-gray-400 hover:bg-secondary-700/50 hover:text-white rounded-lg transition-all duration-200"
                                >
                                    <Menu className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default Sidebar;
