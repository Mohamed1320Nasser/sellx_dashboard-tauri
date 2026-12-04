import React from 'react';
import { CalendarClock } from 'lucide-react';

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** the product already has stock: say what happens to it */
  hasStock?: boolean;
  /** already on for a saved product */
  wasOn?: boolean;
}

/** "Track expiry dates" for a product: batches with dates, sold oldest expiry first */
const ExpiryTrackingField: React.FC<Props> = ({ checked, onChange, hasStock, wasOn }) => (
  <label
    className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3 transition-colors ${
      checked ? 'border-primary-500 bg-primary-50' : 'border-gray-200 bg-white hover:border-gray-300'
    }`}
  >
    <input
      type="checkbox"
      checked={checked}
      onChange={e => onChange(e.target.checked)}
      className="mt-1 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
    />
    <CalendarClock className={`mt-0.5 h-5 w-5 flex-shrink-0 ${checked ? 'text-primary-600' : 'text-gray-400'}`} />
    <span className="min-w-0">
      <span className={`block text-sm font-semibold ${checked ? 'text-primary-700' : 'text-gray-800'}`}>يتتبع تاريخ الصلاحية</span>
      <span className="mt-0.5 block text-xs leading-5 text-gray-500">
        كل شراء يُسجَّل بتاريخ صلاحيته، والبيع يخرج الأقرب انتهاءً أولاً، والمنتهي لا يُباع. للأغذية والأدوية ومستحضرات التجميل.
      </span>
      {checked && hasStock && !wasOn && (
        <span className="mt-1 block text-xs text-amber-700">الكمية الحالية تُسجَّل كدفعة بدون تاريخ — حدّد تاريخها من صفحة المنتج.</span>
      )}
      {!checked && wasOn && (
        <span className="mt-1 block text-xs text-amber-700">إيقاف التتبع يُبقي الدفعات المسجلة لكن البيع لن يراعي الصلاحية.</span>
      )}
    </span>
  </label>
);

export default ExpiryTrackingField;
