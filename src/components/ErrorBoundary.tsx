import React from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** "page": an error inside one page, shown in the page area (the sidebar and header stay) */
  variant?: 'app' | 'page';
  /** a new value (the route) clears the error */
  resetKey?: string;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (this.state.hasError && prev.resetKey !== this.props.resetKey) this.setState({ hasError: false, error: undefined });
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, errorInfo);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const page = this.props.variant === 'page';
    return (
      <div className={`flex items-center justify-center ${page ? 'py-16' : 'min-h-screen bg-gray-50'}`} dir="rtl">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
            <AlertTriangle className="h-6 w-6 text-red-600" />
          </div>
          <h2 className="mb-2 text-lg font-bold text-gray-900">{page ? 'تعذر عرض هذه الصفحة' : 'خطأ في التطبيق'}</h2>
          <p className="mb-5 text-sm text-gray-600">حدث خطأ غير متوقع. جرّب مرة أخرى، وإن تكرر أبلغ الدعم.</p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => (page ? this.setState({ hasError: false, error: undefined }) : window.location.reload())}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
            >
              <RefreshCw className="h-4 w-4" /> إعادة المحاولة
            </button>
            <a href="/" className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              <Home className="h-4 w-4" /> الرئيسية
            </a>
          </div>
          {import.meta.env.DEV && this.state.error && (
            <details className="mt-4 text-left" dir="ltr">
              <summary className="cursor-pointer text-sm text-gray-600">تفاصيل الخطأ (وضع التطوير)</summary>
              <pre className="mt-2 overflow-auto rounded bg-gray-100 p-2 text-xs text-red-600">{this.state.error.stack}</pre>
            </details>
          )}
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
