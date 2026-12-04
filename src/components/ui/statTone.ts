import type { TileTone } from './DataParts';

/** older cards passed a hex colour: red and amber keep their meaning, every other colour becomes the brand */
export function toneOfColor(color?: string): TileTone {
  const c = (color || '').toLowerCase();
  if (['#ef4444', '#dc2626', '#f87171', 'danger', 'red'].includes(c)) return 'bad';
  if (['#f59e0b', '#d97706', '#eab308', 'warning', 'yellow', 'amber'].includes(c)) return 'warn';
  if (['success'].includes(c)) return 'good';
  return 'default';
}
