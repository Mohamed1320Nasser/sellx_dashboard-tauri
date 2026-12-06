import React from 'react';
import { CARD } from '../ui/historyRange';
import { shopToday } from './reportDates';
import { PRESET_LABELS, type Period } from './usePeriod';

/** the quick choices, for the page header */
export const PeriodChoices: React.FC<{ period: Period }> = ({ period }) => (
  <div role="radiogroup" aria-label="الفترة" className="no-scrollbar flex h-9 min-w-0 max-w-full overflow-x-auto rounded-lg border border-gray-200 bg-white text-sm font-medium">
    {period.presets.map((p, i) => (
      <button
        key={p}
        type="button"
        role="radio"
        aria-checked={period.preset === p}
        onClick={() => period.choose(p)}
        className={`shrink-0 whitespace-nowrap px-2.5 sm:px-3 ${i > 0 ? 'border-r border-gray-200' : ''} ${
          period.preset === p ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-50'
        }`}
      >
        {PRESET_LABELS[p]}
      </button>
    ))}
  </div>
);

const dateInput =
  'h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-300';

/** the from/to fields, shown under the header when "فترة" is chosen */
export const PeriodRange: React.FC<{ period: Period }> = ({ period }) => {
  if (period.preset !== 'custom') return null;
  const [from, to] = period.range;
  return (
    <div className={`${CARD} flex flex-wrap items-center gap-2 px-4 py-3 text-sm`}>
      <label className="flex items-center gap-2 text-gray-600">
        من
        <input type="date" value={from} max={shopToday()} onChange={e => period.setRange([e.target.value, to])} className={dateInput} />
      </label>
      <label className="flex items-center gap-2 text-gray-600">
        إلى
        <input type="date" value={to} max={shopToday()} onChange={e => period.setRange([from, e.target.value])} className={dateInput} />
      </label>
      {!period.valid && <span className="text-xs font-medium text-red-600">تاريخ البداية بعد تاريخ النهاية</span>}
    </div>
  );
};
