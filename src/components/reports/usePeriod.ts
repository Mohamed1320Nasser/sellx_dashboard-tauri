import { useState } from 'react';
import { dayLabel, shiftDay, shopToday } from './reportDates';

/** The period of a report in shop days: quick choices, or any range */
export type Preset = 'today' | 'yesterday' | '7' | 'month' | '30' | '90' | 'custom';
export const PRESET_LABELS: Record<Preset, string> = {
  today: 'اليوم',
  yesterday: 'أمس',
  '7': '7 أيام',
  month: 'هذا الشهر',
  '30': '30 يوم',
  '90': '90 يوم',
  custom: 'فترة',
};

/** the one set of period choices, in one order, on every report and the dashboard */
export const PERIOD_PRESETS: Preset[] = ['today', 'yesterday', '7', 'month', '30', '90', 'custom'];

export const rangeOf = (p: Exclude<Preset, 'custom'>): [string, string] => {
  const today = shopToday();
  if (p === 'today') return [today, today];
  if (p === 'yesterday') return [shiftDay(today, -1), shiftDay(today, -1)];
  if (p === '7') return [shiftDay(today, -6), today];
  if (p === '30') return [shiftDay(today, -29), today];
  if (p === '90') return [shiftDay(today, -89), today];
  return [`${today.slice(0, 8)}01`, today];
};

/** "الخميس، 3 ديسمبر 2026" or "… – …" */
const short = (day: string, withYear: boolean) =>
  new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', ...(withYear && { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
/** one day in full; a range short, the year once when both ends share it: "4 نوفمبر – 3 ديسمبر 2026" */
const periodLabel = ([from, to]: [string, string]) =>
  from === to ? dayLabel(from) : `${short(from, from.slice(0, 4) !== to.slice(0, 4))} – ${short(to, true)}`;

/** the chosen period, with its own state; `valid` is false while the start is after the end */
export function usePeriod(initial: Exclude<Preset, 'custom'>, presets: Preset[] = PERIOD_PRESETS) {
  const [preset, setPreset] = useState<Preset>(initial);
  const [range, setRange] = useState<[string, string]>(() => rangeOf(initial));
  const choose = (p: Preset) => {
    setPreset(p);
    if (p !== 'custom') setRange(rangeOf(p));
  };
  const valid = !!range[0] && !!range[1] && range[0] <= range[1];
  return { preset, presets, range, setRange, choose, valid, label: periodLabel(range) };
}

export type Period = ReturnType<typeof usePeriod>;
