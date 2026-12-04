/** "3 ديسمبر 2026" for a yyyy-MM-dd expiry day */
export const expiryLabel = (day: string | null) =>
  day
    ? new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))
    : 'بدون تاريخ';

/** "منتهي منذ 3 يوم" / "ينتهي اليوم" / "باقي 12 يوم" */
export function daysLeftLabel(days: number | null) {
  if (days === null) return 'حدّد التاريخ';
  if (days < 0) return `منتهي منذ ${-days} يوم`;
  if (days === 0) return 'ينتهي اليوم';
  return `باقي ${days} يوم`;
}
