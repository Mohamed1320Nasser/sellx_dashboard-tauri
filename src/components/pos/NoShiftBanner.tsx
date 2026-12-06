import React from "react";
import { AlertTriangle } from "lucide-react";

/** No open shift: selling is allowed, but the cash isn't counted in any drawer. One slim line. */
const NoShiftBanner: React.FC<{ onOpenShift: () => void }> = ({ onOpenShift }) => (
  <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-800">
    <AlertTriangle className="h-4 w-4 flex-shrink-0" />
    <span className="min-w-0 flex-1 truncate">
      <span className="md:hidden">لا توجد وردية مفتوحة</span>
      <span className="max-md:hidden">لا توجد وردية مفتوحة لك: نقدية هذه المبيعات لن تُحسب في أي درج.</span>
    </span>
    <button type="button" onClick={onOpenShift} className="flex-shrink-0 rounded-md px-2 py-0.5 font-semibold max-md:-my-1 max-md:py-2 underline-offset-2 hover:bg-amber-100 hover:underline">
      فتح وردية
    </button>
  </div>
);

export default NoShiftBanner;
