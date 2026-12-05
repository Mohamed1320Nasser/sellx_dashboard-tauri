import React, { Suspense, useEffect, useRef } from 'react';
import AnnouncementBar from './AnnouncementBar';
import Sidebar from './Sidebar';
import Header from './Header';
import DesktopUpdateBanner from './DesktopUpdateBanner';
import WhatsNewBar from './WhatsNewBar';
import CommandPalette from '../common/CommandPalette';
import MobileNav from './MobileNav';
import { watchStackTables } from '../../utils/stackTables';
import { useUIStore } from '../../stores/uiStore';
import { usePermissions } from '../../hooks/usePermissions';
import { useLocation } from 'react-router-dom';
import { CompanySuspendedPanel, OfflineBar, OfflinePagePanel, usePageNeedsInternet } from '../offline/OfflineBar';
import { useOfflineStore } from '../../offline/runtime';
import ErrorBoundary from '../ErrorBoundary';
import { ForbiddenState } from '../common/PageStates';
import { usePermissionStore } from '../../stores/permissionStore';
import { permissionFor } from '../../constants/routeAccess';

interface LayoutProps {
    children: React.ReactNode;
    /** Tight page padding for full-screen work pages; by default the POS */
    compact?: boolean;
}

const Layout: React.FC<LayoutProps> = ({ children, compact: compactProp }) => {
    const { sidebarCollapsed, setSidebarCollapsed } = useUIStore();
    const permissionsLoaded = useRef(false);
    const { pathname } = useLocation();
    const compact = compactProp ?? pathname === '/sales/create';
    const needsInternet = usePageNeedsInternet(pathname);
    const suspended = useOfflineStore(s => !!s.suspended);
    // pages are guarded by the same rules as the sidebar (once the role is known)
    const needed = permissionFor(pathname);
    const allowed = usePermissionStore(s => !needed || !s.permissions || !!s.permissions[needed]);
    
    // Load user permissions only once per session
    const { isLoading } = usePermissions();
    
    // Track if permissions have been loaded to prevent unnecessary re-renders
    useEffect(() => {
        if (!isLoading && !permissionsLoaded.current) {
            permissionsLoaded.current = true;
        }
    }, [isLoading]);

    // phones: report tables read as cards (label · value)
    const mainRef = useRef<HTMLElement>(null);
    useEffect(() => (mainRef.current ? watchStackTables(mainRef.current) : undefined), []);

    // under 1024px the sidebar is a drawer over the page: closed on open and after each navigation
    useEffect(() => {
        if (window.innerWidth < 1024) setSidebarCollapsed(true);
    }, [pathname, setSidebarCollapsed]);

    return (
        <div className="w-full min-h-screen bg-gray-50" dir="rtl">
            {/* Sidebar - Fixed Position */}
            <Sidebar />
            {/* Ctrl+K search and Alt+letter page shortcuts */}
            <MobileNav />
            <CommandPalette />

            {/* Main content area with margin for fixed sidebar */}
            <div className={`flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
                sidebarCollapsed ? 'md:mr-16' : 'md:mr-16 lg:mr-64'
            }`}>
                {/* Sticky Header */}
                <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm">
                    <Header compact={compact} />
                </div>

                {/* Page content with professional spacing */}
                <main ref={mainRef} className="min-w-0 flex-1 overflow-x-clip bg-gray-50">
                    {/* phones: room under the page for the bottom bar */}
                    <div className={`${compact ? "px-3 py-3" : "px-4 py-4 sm:pl-8 sm:pr-6 sm:py-6 lg:pl-12 lg:pr-8"} ${compact ? "md:pb-3" : "md:pb-6"} pb-24 transition-all duration-300 ease-in-out`}>
                        <OfflineBar />
                        <DesktopUpdateBanner />
                        <WhatsNewBar />
                        <AnnouncementBar />
                        {suspended ? (
                            <CompanySuspendedPanel />
                        ) : !allowed ? (
                            <ForbiddenState />
                        ) : needsInternet ? (
                            <OfflinePagePanel />
                        ) : (
                            // an error in one page stays in that page: the sidebar and header keep working
                            <ErrorBoundary variant="page" resetKey={pathname}>
                                {/* a page still loading shows here, inside the layout */}
                                <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-b-2 border-primary-600" /></div>}>
                                    {children}
                                </Suspense>
                            </ErrorBoundary>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Layout;
