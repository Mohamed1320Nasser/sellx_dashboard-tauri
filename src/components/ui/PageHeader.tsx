import React from 'react';

interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** a small icon before the title */
  icon?: React.ElementType;
  /** buttons on the other side (wrap under the title on narrow screens) */
  children?: React.ReactNode;
}

/** The top of every page: one title size, one subtitle style, actions on the left */
const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, icon: Icon, children }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900 sm:text-2xl">
        {Icon && <Icon className="h-6 w-6 flex-shrink-0 text-primary-600" />}
        <span className="min-w-0">{title}</span>
      </h1>
      {subtitle && <p className="mt-1 text-sm text-gray-600 max-sm:line-clamp-2">{subtitle}</p>}
    </div>
    {children && <div className="flex min-w-0 max-w-full flex-shrink-0 flex-wrap items-center gap-2 [&>*]:min-w-0 [&>*]:max-w-full">{children}</div>}
  </div>
);

export default PageHeader;
