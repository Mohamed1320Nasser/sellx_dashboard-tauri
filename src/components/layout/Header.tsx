import React, { useState, useEffect, useRef } from 'react';
import { Menu, Bell, User, LogOut, ChevronDown, Home, ChevronLeft, Settings, Shield, Mail, Phone, Search } from 'lucide-react';
import { openCommandPalette } from '../common/CommandPalette';
import HeaderCalculator from './HeaderCalculator';
import { SEARCH_SHORTCUT } from '../../utils/shortcuts';
import { useAlerts } from '../../hooks/api/useAlerts';
import { useUnseenDigest } from '../../hooks/api/useDailyDigest';
import { usePermissionStore } from '../../stores/permissionStore';
import { useSessionAuthStore } from '../../stores/sessionAuthStore';
import { useUIStore } from '../../stores/uiStore';
import { useLocation, useNavigate } from 'react-router-dom';
import { pageTitle as pageTitle_ } from '../../config/pages';

/** compact: the POS, where every pixel of height goes to the work area */
const Header: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
    const { logout, getCurrentUser } = useSessionAuthStore();
    const currentUser = getCurrentUser();
    const role = currentUser?.role;
    const { toggleSidebar, sidebarCollapsed } = useUIStore();
    const [showUserMenu, setShowUserMenu] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const userMenuRef = useRef<HTMLDivElement>(null);
    const canSeeAlerts = usePermissionStore((s) => s.hasPermission('canViewAnalytics'));
    const canManageSettings = usePermissionStore((s) => s.hasPermission('canManageUserRoles'));
    const { data: alerts } = useAlerts();
    // + 1 for a new nightly summary (AI add-on), shown at the top of the alerts page
    const unseenDigest = useUnseenDigest();
    const alertCount = (alerts ? (alerts.counts.shifts ?? 0) + alerts.counts.lowStock + alerts.counts.overdueSales + alerts.counts.duplicateProducts + alerts.counts.duplicatePhones : 0) + unseenDigest;

    // Close user menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
                setShowUserMenu(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);


    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };


    // Get page-specific content
    const getPageContent = () => {
        const path = location.pathname;
        
        // one name per page, from config/pages (an unknown address shows only «الرئيسية»)
        const pageTitle = pageTitle_(path);

        return {
            title: pageTitle,
            showBreadcrumb: path !== '/'
        };
    };

    const pageContent = getPageContent();

    return (
        <header className={`px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:pl-8 sm:pr-4 lg:pl-12 lg:pr-6 ${compact ? "sm:py-1.5" : "sm:py-4"} bg-white border-b border-gray-200 shadow-sm w-full`}>
            <div className="flex items-center justify-between gap-2 w-full">
                {/* Right side - Sidebar toggle (follows RTL); gives way first on narrow screens */}
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
                    {/* Sidebar toggle */}
                    <button
                        onClick={toggleSidebar}
                        className="p-2 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0"
                        aria-label={sidebarCollapsed ? "إظهار القائمة الجانبية" : "إخفاء القائمة الجانبية"}
                    >
                        <Menu className="w-5 h-5 text-gray-600" />
                    </button>
                    
                    {/* Breadcrumb for non-dashboard pages */}
                    {pageContent.showBreadcrumb && (
                        <div className="flex min-w-0 items-center gap-1.5 text-sm text-gray-500 sm:gap-2">
                            <button
                                onClick={() => navigate('/')}
                                className="flex flex-shrink-0 items-center gap-1 hover:text-gray-700 transition-colors"
                            >
                                <Home className="w-4 h-4" />
                                <span className="hidden sm:inline">الرئيسية</span>
                            </button>
                            {pageContent.title && (
                                <>
                                    <ChevronLeft className="w-4 h-4 flex-shrink-0" />
                                    <span className="min-w-0 truncate whitespace-nowrap font-medium text-gray-700">{pageContent.title}</span>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Left side - Profile and actions (follows RTL) */}
                <div className="flex flex-shrink-0 items-center gap-0.5 sm:gap-2">
                    {/* Search everything (Ctrl+K): looks like a search field, opens the palette */}
                    <button
                        type="button"
                        onClick={openCommandPalette}
                        className="group hidden h-10 w-64 items-center gap-2.5 rounded-xl border border-gray-200 bg-gray-50/80 pl-2 pr-3 text-sm text-gray-400 shadow-inner shadow-gray-100 transition-all hover:border-primary-300 hover:bg-white hover:shadow-sm focus-visible:border-primary-400 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-200 md:flex lg:w-80"
                        title="ابحث عن صفحة أو منتج أو عميل أو فاتورة"
                    >
                        <Search className="h-4 w-4 flex-shrink-0 text-gray-400 transition-colors group-hover:text-primary-600" />
                        <span className="min-w-0 flex-1 truncate text-right">ابحث عن منتج، عميل، فاتورة…</span>
                        <kbd className="flex-shrink-0 rounded-md border border-gray-200 bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-gray-500 shadow-sm" dir="ltr">{SEARCH_SHORTCUT}</kbd>
                    </button>
                    <button type="button" onClick={openCommandPalette} className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg" aria-label="بحث عام">
                        <Search className="w-5 h-5" />
                    </button>

                    <HeaderCalculator />

                    {/* Smart alerts */}
                    {canSeeAlerts && (
                        <button
                            type="button"
                            onClick={() => navigate(unseenDigest ? '/assistant#summary' : '/alerts')}
                            className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg flex-shrink-0 transition-colors"
                            title={alertCount ? `${alertCount} تنبيه` : 'لا توجد تنبيهات'}
                            aria-label="التنبيهات"
                        >
                            <Bell className="w-5 h-5" />
                            {alertCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] rounded-full bg-red-500 px-1 text-center text-[10px] font-bold leading-[18px] text-white">
                                    {alertCount > 99 ? '99+' : alertCount}
                                </span>
                            )}
                        </button>
                    )}

                    {/* Profile Section */}
                    <div className="relative" ref={userMenuRef}>
                        <button
                            type="button"
                            onClick={() => setShowUserMenu(!showUserMenu)}
                            aria-haspopup="menu"
                            aria-expanded={showUserMenu}
                            aria-label="قائمة الحساب"
                            className="flex items-center gap-3 rounded-lg p-1 hover:bg-gray-50 transition-colors sm:p-2"
                        >
                            {/* Profile Avatar */}
                            <div className="relative">
                                <div className="h-9 w-9 sm:h-10 sm:w-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center shadow-sm">
                                    <User className="w-5 h-5 text-white" />
                                </div>
                                {/* Online status indicator */}
                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                            </div>
                            
                            {/* Profile Info */}
                            <div className="hidden sm:block text-right min-w-0">
                                <p className="text-sm font-semibold text-gray-900 truncate max-w-32">
                                    {currentUser?.fullname || currentUser?.name || currentUser?.email?.split('@')[0] || 'المستخدم'}
                                </p>
                                <p className="text-xs text-gray-500 truncate max-w-32">
                                    {currentUser?.company?.name || ''}
                                </p>
                            </div>
                            
                            <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform max-sm:hidden ${showUserMenu ? 'rotate-180' : ''}`} />
                        </button>

                        {/* Enhanced Profile Menu */}
                        {showUserMenu && (
                            <div className="absolute top-full left-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                                {/* Profile Header */}
                                <div className="px-6 py-4 bg-primary-50 border-b border-gray-100">
                                    <div className="flex items-center space-x-3 space-x-reverse">
                                        <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center shadow-sm">
                                            <User className="w-6 h-6 text-white" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-sm font-bold text-gray-900 truncate">
                                                {currentUser?.fullname || currentUser?.name || currentUser?.email?.split('@')[0] || 'المستخدم'}
                                            </h3>
                                            <p className="text-xs text-gray-600 truncate">
                                                {currentUser?.company?.name || ''}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Profile Details */}
                                <div className="px-6 py-3 bg-gray-50 border-b border-gray-100">
                                    <div className="space-y-2">
                                        {currentUser?.email && (
                                            <div className="flex items-center space-x-2 space-x-reverse text-xs text-gray-600">
                                                <Mail className="w-3 h-3" />
                                                <span className="truncate">{currentUser.email}</span>
                                            </div>
                                        )}
                                        {currentUser?.phone && (
                                            <div className="flex items-center space-x-2 space-x-reverse text-xs text-gray-600">
                                                <Phone className="w-3 h-3" />
                                                <span>{currentUser.phone}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center space-x-2 space-x-reverse text-xs text-gray-600">
                                            <Shield className="w-3 h-3" />
                                            <span>{role === 'ADMIN' ? 'مدير النظام' : role === 'MANAGER' ? 'مدير' : role === 'CASHIER' ? 'أمين صندوق' : 'مستخدم'}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Menu Actions */}
                                <div className="py-2">
                                    {canManageSettings && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowUserMenu(false);
                                                    navigate('/settings/company');
                                                }}
                                                className="flex items-center w-full px-6 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                            >
                                                <Settings className="w-4 h-4 ml-3" />
                                                إعدادات الشركة
                                            </button>
                                            <div className="border-t border-gray-100 my-1"></div>
                                        </>
                                    )}

                                    <button
                                        onClick={() => {
                                            setShowUserMenu(false);
                                            handleLogout();
                                        }}
                                        className="flex items-center w-full px-6 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                    >
                                        <LogOut className="w-4 h-4 ml-3" />
                                        تسجيل الخروج
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
