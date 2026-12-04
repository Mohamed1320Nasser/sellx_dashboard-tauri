import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Lock, SearchX } from 'lucide-react';

const Frame: React.FC<{ icon: React.ElementType; title: string; text: string }> = ({ icon: Icon, title, text }) => (
  <div className="flex items-center justify-center py-16">
    <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
        <Icon className="h-6 w-6 text-gray-500" />
      </div>
      <h1 className="mb-2 text-lg font-bold text-gray-900">{title}</h1>
      <p className="mb-5 text-sm text-gray-600">{text}</p>
      <Link to="/" className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700">
        <Home className="h-4 w-4" /> الرئيسية
      </Link>
    </div>
  </div>
);

/** the page exists but this user's role may not open it */
export const ForbiddenState: React.FC = () => (
  <Frame icon={Lock} title="ليس لديك صلاحية لفتح هذه الصفحة" text="اطلب من مدير المتجر منحك الصلاحية إن كنت تحتاجها." />
);

/** an address that matches no page */
export const NotFoundState: React.FC = () => <Frame icon={SearchX} title="الصفحة غير موجودة" text="ربما تغيّر الرابط أو كُتب خطأ." />;
