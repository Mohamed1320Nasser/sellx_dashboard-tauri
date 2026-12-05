import React, { useEffect, useState, useMemo, useCallback, lazy, Suspense } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from 'react-hot-toast';
import { PrinterModePrompt } from './components/printer/PrinterModePrompt';
import { queryClient } from './config/queryClient';
import { useSessionAuthStore } from './stores/sessionAuthStore';
import { useUIStore } from './stores/uiStore';
import { usePrinterConfigStore } from './stores/printerConfigStore';
import { initializeAppApi } from './shared/api/init';
import { getBaseURL, resetApiConfig } from './shared/api/config';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import ErrorBoundary from './components/ErrorBoundary';
import { NotFoundState } from './components/common/PageStates';
import { Layout } from './components/layout';
import ScrollToTop from './components/common/ScrollToTop';
import { isTauri } from './services/tauriBridge';
import './utils/clearOldAuth'; // Clear old localStorage auth
import Login from './pages/Login';
const AdminApp = lazy(() => import('./pages/admin/AdminApp'));
import CompanyRegister from './pages/CompanyRegister';
import ForgotPassword from './pages/ForgotPassword';
import VerifyOTP from './pages/VerifyOTP';
import ResetPassword from './pages/ResetPassword';
import SessionDemo from './pages/SessionDemo';
import Dashboard from './pages/Dashboard';
import AppConfig from './pages/Settings/AppConfig';
const Categories = lazy(() => import('./pages/Categories'));
const Products = lazy(() => import('./pages/Products'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const ProductEdit = lazy(() => import('./pages/ProductEdit'));
const ProductCreate = lazy(() => import('./pages/ProductCreate'));
const UserManagement = lazy(() => import('./pages/UserManagement'));
const Suppliers = lazy(() => import('./pages/Suppliers'));
const Clients = lazy(() => import('./pages/Clients'));
const Sales = lazy(() => import('./pages/Sales'));
import SalesCreate from './pages/SalesCreate';
const SalesDetails = lazy(() => import('./pages/SalesDetails'));
const Purchases = lazy(() => import('./pages/Purchases'));
const PurchasesCreate = lazy(() => import('./pages/PurchasesCreate'));
const PurchaseEdit = lazy(() => import('./pages/PurchaseEdit'));
const SupplierStatement = lazy(() => import('./pages/SupplierStatement'));
const PurchasesDetails = lazy(() => import('./pages/PurchasesDetails'));
const Payments = lazy(() => import('./pages/Payments'));
const PaymentCreate = lazy(() => import('./pages/PaymentCreate'));
const PaymentDetails = lazy(() => import('./pages/PaymentDetails'));
const StockMovements = lazy(() => import('./pages/StockMovements'));
const Stocktakes = lazy(() => import('./pages/Stocktakes'));
const Warehouses = lazy(() => import('./pages/Warehouses'));
const Treasury = lazy(() => import('./pages/Treasury'));
const Cheques = lazy(() => import('./pages/Cheques'));
const Commissions = lazy(() => import('./pages/Commissions'));
const ReportBuilder = lazy(() => import('./pages/ReportBuilder'));
const PriceLists = lazy(() => import('./pages/PriceLists'));
const StocktakeDetails = lazy(() => import('./pages/StocktakeDetails'));
const FinancialReports = lazy(() => import('./pages/FinancialReports'));
const CategoryReport = lazy(() => import('./pages/CategoryReport'));
const CustomerStatement = lazy(() => import('./pages/CustomerStatement'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Quotes = lazy(() => import('./pages/Quotes'));
const QuoteCreate = lazy(() => import('./pages/QuoteCreate'));
const QuoteEdit = lazy(() => import('./pages/QuoteEdit'));
const QuoteView = lazy(() => import('./pages/QuoteView'));
const Returns = lazy(() => import('./pages/Returns'));
const SupplierReturns = lazy(() => import("./pages/SupplierReturns"));
const ReturnsCreate = lazy(() => import('./pages/ReturnsCreate'));
const ReturnsDetails = lazy(() => import('./pages/ReturnsDetails'));
const Absences = lazy(() => import('./pages/Absences'));
const Salaries = lazy(() => import('./pages/Salaries'));
const SalaryCreate = lazy(() => import('./pages/SalaryCreate'));
const SalaryEdit = lazy(() => import('./pages/SalaryEdit'));
const SalaryDetails = lazy(() => import('./pages/SalaryDetails'));
const SalaryPay = lazy(() => import('./pages/SalaryPay'));
const CashRegisters = lazy(() => import('./pages/CashRegisters'));
import Shifts from './pages/Shifts';
import PrinterSettings from './pages/Settings/PrinterSettings';
const CompanySettings = lazy(() => import('./pages/Settings/CompanySettings'));
const AuditLog = lazy(() => import('./pages/AuditLog'));
const Versions = lazy(() => import('./pages/Versions'));
const Reports = lazy(() => import('./pages/Reports'));
const EndOfDayReport = lazy(() => import('./pages/EndOfDayReport'));
const AgingReport = lazy(() => import('./pages/AgingReport'));
const SalesByCashierReport = lazy(() => import('./pages/SalesByCashierReport'));
const StockValuationReport = lazy(() => import('./pages/StockValuationReport'));
const SlowMovingReport = lazy(() => import('./pages/SlowMovingReport'));
const ExpiryReport = lazy(() => import('./pages/ExpiryReport'));
const ReorderReport = lazy(() => import('./pages/ReorderReport'));
const Alerts = lazy(() => import('./pages/Alerts'));
const AiAssistant = lazy(() => import('./pages/AiAssistant'));
const TaxSettings = lazy(() => import('./pages/Settings/TaxSettings'));
import NoInternetPage from './pages/NoInternetPage';
import OfflineSettings from './pages/Settings/OfflineSettings';
import { canWorkOffline, startOffline, useOfflineStore } from './offline/runtime';
const Expenses = lazy(() => import('./pages/Expenses'));
const ExpenseCreate = lazy(() => import('./pages/ExpenseCreate'));
const ExpenseEdit = lazy(() => import('./pages/ExpenseEdit'));
const ExpenseDetails = lazy(() => import('./pages/ExpenseDetails'));
const ExpenseCategories = lazy(() => import('./pages/ExpenseCategories'));

const App: React.FC = () => {
    const isAuthenticated = useSessionAuthStore((state) => state.isAuthenticated);
    // the account's own role (not its shop role): "admin" = SellX super admin
    const isSuperAdmin = useSessionAuthStore((state) => state.user?.systemRole === 'admin');
    const isLoading = useSessionAuthStore((state) => state.isLoading);
    const initialize = useSessionAuthStore((state) => state.initialize);
    const { language, setLanguage } = useUIStore();

    // Network status monitoring
    const { isOnline, checkConnection } = useNetworkStatus();
    const [showOfflinePage, setShowOfflinePage] = useState(false);
    // A PC registered for offline selling keeps working: no "no internet" page there
    const offlineReady = useOfflineStore((s) => s.status === 'ready' && !!s.catalogAt) && canWorkOffline();

    // Initialize authentication immediately on first render
    const [isInitialized, setIsInitialized] = useState(false);

    // Handle going online - hide offline page
    const handleOnline = useCallback(() => {
        setShowOfflinePage(false);
    }, []);

    // Show offline page when network is lost (only in desktop)
    useEffect(() => {
        // Only show offline page in desktop app
        if (isTauri && !isOnline && !offlineReady) {
            setShowOfflinePage(true);
        } else if ((isOnline || offlineReady) && showOfflinePage) {
            // Auto-hide when back online
            setShowOfflinePage(false);
        }
    }, [isOnline, showOfflinePage, offlineReady]);

    // Determine router type at runtime - HashRouter for file:// protocol (Electron), BrowserRouter for web
    // This is computed once and memoized to prevent re-renders
    const useHashRouter = useMemo(() => {
        const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
        const shouldUseHash = isFileProtocol || isTauri;
        return shouldUseHash;
    }, []);
    const Router = useHashRouter ? HashRouter : BrowserRouter;

    // Auto-load printer config when company changes
    const company = useSessionAuthStore(state => state.company);
    useEffect(() => {
        if (company?.companyId && isTauri) {
            usePrinterConfigStore.getState().loadConfig(company.companyId).catch(err => {
                console.error('[APP] Failed to load printer config:', err);
            });
        }
    }, [company?.companyId]);

    useEffect(() => {
        if (!isInitialized) {

            // Add debug function to reset config if needed
            if (import.meta.env.DEV) {
              (window as any).resetApiConfig = resetApiConfig;
              (window as any).forceCorrectUrl = async () => {
                await resetApiConfig();
                window.location.reload();
              };
            }
            
            initialize();
            // Offline selling: local database, connection to the server, sending what was recorded
            void startOffline();

            // Add timeout for API initialization to prevent hanging
            Promise.race([
                initializeAppApi(),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('API init timeout')), 3000)
                )
            ]).catch(error => {
                console.warn("API initialization failed or timed out:", error);
                // Continue anyway - web can work without Electron config
            });


            setIsInitialized(true);
        }
        
        // Set initial language and direction
        setLanguage(language);
    }, [language, setLanguage, initialize, isInitialized]);

    // Show offline page when network is down (Electron only)
    if (showOfflinePage) {
        return (
            <ErrorBoundary>
                <NoInternetPage
                    onRetry={() => checkConnection()}
                    onOnline={handleOnline}
                />
            </ErrorBoundary>
        );
    }

    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                <Router future={{ v7_startTransition: true }}>
                    <ScrollToTop />
                    <div className="App w-full h-full">
                    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-b-2 border-primary-600" /></div>}>
                    <Routes>
                        <Route 
                            path="/login" 
                            element={
                                isAuthenticated ? <Navigate to="/" replace /> : <Login />
                            } 
                        />
                        <Route 
                            path="/company/register" 
                            element={
                                isAuthenticated ? <Navigate to="/" replace /> : <CompanyRegister />
                            } 
                        />
                        <Route 
                            path="/session-demo" 
                            element={<SessionDemo />} 
                        />
                        <Route 
                            path="/forgot-password" 
                            element={
                                isAuthenticated ? <Navigate to="/" replace /> : <ForgotPassword />
                            } 
                        />
                        <Route 
                            path="/verify-otp" 
                            element={
                                isAuthenticated ? <Navigate to="/" replace /> : <VerifyOTP />
                            } 
                        />
                        <Route 
                            path="/reset-password" 
                            element={
                                isAuthenticated ? <Navigate to="/" replace /> : <ResetPassword />
                            } 
                        />
                        
                        {/* All routes now use session-based authentication */}
                        <Route 
                            path="/*" 
                            element={
                                isLoading || !isInitialized ? (
                                    <div className="flex items-center justify-center min-h-screen">
                                        <div className="text-center">
                                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
                                            <p className="mt-4 text-gray-600">جاري التحميل...</p>
                                        </div>
                                    </div>
                                ) : isAuthenticated && isSuperAdmin ? (
                                    // the super admin has no shop: their own panel, with its own layout
                                    <AdminApp />
                                ) : isAuthenticated ? (
                                    // one layout for every signed-in page: the sidebar and header stay mounted between pages
                                    <Layout>
                                    <Routes>
                                        <Route path="/" element={<Dashboard />} />
                                        <Route path="/categories" element={<Categories />} />
                                        <Route path="/products" element={<Products />} />
                                        <Route path="/products/:id" element={<ProductDetails />} />
                                        <Route path="/products/:id/edit" element={<ProductEdit />} />
                                        <Route path="/products/create" element={<ProductCreate />} />
                                        <Route path="/users" element={<UserManagement />} />
                                        <Route path="/suppliers" element={<Suppliers />} />
                                        <Route path="/clients" element={<Clients />} />
                                        <Route path="/clients/:id/statement" element={<CustomerStatement />} />
                                        <Route path="/suppliers/:id/statement" element={<SupplierStatement />} />
                                        <Route path="/sales" element={<Sales />} />
                                        <Route path="/sales/create" element={<SalesCreate />} />
                                        <Route path="/sales/:id" element={<SalesDetails />} />
                                        <Route path="/purchases" element={<Purchases />} />
                                        <Route path="/purchases/create" element={<PurchasesCreate />} />
                                        <Route path="/purchases/returns" element={<SupplierReturns />} />
                                        <Route path="/purchases/:id" element={<PurchasesDetails />} />
                                        <Route path="/purchases/:id/edit" element={<PurchaseEdit />} />
                                        <Route path="/payments" element={<Payments />} />
                                        <Route path="/payments/create" element={<PaymentCreate />} />
                                        <Route path="/payments/:id" element={<PaymentDetails />} />
                                        <Route path="/payments/:id/edit" element={<PaymentCreate />} />
                                        <Route path="/stock-movements" element={<StockMovements />} />
                                        <Route path="/stocktakes" element={<Stocktakes />} />
                                        <Route path="/warehouses" element={<Warehouses />} />
                                        <Route path="/treasury" element={<Treasury />} />
                                        <Route path="/cheques" element={<Cheques />} />
                                        <Route path="/commissions" element={<Commissions />} />
                                        <Route path="/reports/builder" element={<ReportBuilder />} />
                                        <Route path="/price-lists" element={<PriceLists />} />
                                        <Route path="/stocktakes/:id" element={<StocktakeDetails />} />
                                        <Route path="/reports" element={<Reports />} />
                                        <Route path="/reports/end-of-day" element={<EndOfDayReport />} />
                                        <Route path="/reports/receivables-aging" element={<AgingReport key="customers" kind="customers" />} />
                                        <Route path="/reports/payables-aging" element={<AgingReport key="suppliers" kind="suppliers" />} />
                                        <Route path="/reports/sales-by-cashier" element={<SalesByCashierReport />} />
                                        <Route path="/reports/stock-valuation" element={<StockValuationReport />} />
                                        <Route path="/reports/slow-moving" element={<SlowMovingReport />} />
                                        <Route path="/reports/expiry" element={<ExpiryReport />} />
                                        <Route path="/reports/reorder" element={<ReorderReport />} />
                                        <Route path="/alerts" element={<Alerts />} />
                                        <Route path="/assistant" element={<AiAssistant />} />
                                        <Route path="/financial-reports" element={<FinancialReports />} />
                                        <Route path="/category-report" element={<CategoryReport />} />
                                        <Route path="/analytics" element={<Analytics />} />
                                        <Route path="/returns" element={<Returns />} />
                                        <Route path="/returns/create" element={<ReturnsCreate />} />
                                        <Route path="/returns/:id" element={<ReturnsDetails />} />
                                        <Route path="/absences" element={<Absences />} />
                                        <Route path="/salaries" element={<Salaries />} />
                                        <Route path="/salaries/create" element={<SalaryCreate />} />
                                        <Route path="/salaries/:id" element={<SalaryDetails />} />
                                        <Route path="/salaries/:id/edit" element={<SalaryEdit />} />
                                        <Route path="/salaries/:id/pay" element={<SalaryPay />} />
                                        <Route path="/quotes" element={<Quotes />} />
                                        <Route path="/quotes/create" element={<QuoteCreate />} />
                                        <Route path="/quotes/:id" element={<QuoteView />} />
                                        <Route path="/quotes/:id/edit" element={<QuoteEdit />} />
                                        <Route path="/settings/app-config" element={<AppConfig />} />
                                        <Route path="/settings/printer" element={<PrinterSettings />} />
                                        <Route path="/settings/company" element={<CompanySettings />} />
                                        <Route path="/settings/audit-log" element={<AuditLog />} />
                                        <Route path="/settings/offline" element={<OfflineSettings />} />
                                        <Route path="/settings/versions" element={<Versions />} />
                                        <Route path="/settings/tax" element={<TaxSettings />} />
                                        <Route path="/cash-registers" element={<CashRegisters />} />
                                        <Route path="/shifts" element={<Shifts />} />
                                        <Route path="/expenses" element={<Expenses />} />
                                        <Route path="/expenses/create" element={<ExpenseCreate />} />
                                        <Route path="/expenses/:id" element={<ExpenseDetails />} />
                                        <Route path="/expenses/:id/edit" element={<ExpenseEdit />} />
                                        <Route path="/expense-categories" element={<ExpenseCategories />} />
                                        <Route path="*" element={<NotFoundState />} />
                                    </Routes>
                                    </Layout>
                                ) : (
                                    <Navigate to="/login" replace />
                                )
                            }
                        />
                    </Routes>
                    </Suspense>

                    <PrinterModePrompt />

                    <Toaster
                        position="top-center"
                        toastOptions={{
                            duration: 4000,
                            style: {
                                background: '#363636',
                                color: '#fff',
                            },
                            success: {
                                duration: 3000,
                                style: {
                                    background: '#10b981',
                                },
                            },
                            error: {
                                duration: 7000, // 7 seconds for error messages
                                style: {
                                    background: '#ef4444',
                                    color: '#fff',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    padding: '16px',
                                    borderRadius: '8px',
                                    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                                },
                            },
                        }}
                    />
                    </div>
                </Router>
                <ReactQueryDevtools initialIsOpen={false} />
            </QueryClientProvider>
        </ErrorBoundary>
    );
};

export default App;