import { ArrowLeftRight, ClipboardCheck, type LucideIcon, Minus, RotateCcw, TrendingDown, TrendingUp } from 'lucide-react';

export interface MovementTypeInfo {
  label: string;
  /** chip: background + text + border */
  chip: string;
  /** solid dot / bar */
  dot: string;
  icon: LucideIcon;
}

/** Every stock movement type, in the order filters show them. Unknown types (a newer backend) fall back, never crash. */
export const MOVEMENT_TYPES: Record<string, MovementTypeInfo> = {
  PURCHASE: { label: 'شراء', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', icon: TrendingUp },
  SALE: { label: 'بيع', chip: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500', icon: TrendingDown },
  RETURN: { label: 'مرتجع', chip: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-500', icon: RotateCcw },
  ADJUSTMENT: { label: 'تعديل', chip: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500', icon: Minus },
  STOCKTAKE: { label: 'جرد', chip: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-500', icon: ClipboardCheck },
  TRANSFER: { label: 'تحويل', chip: 'bg-primary-50 text-primary-700 border-primary-200', dot: 'bg-primary-500', icon: ArrowLeftRight },
};

export const MOVEMENT_ORDER = Object.keys(MOVEMENT_TYPES);

export const movementType = (type: string | null | undefined): MovementTypeInfo =>
  MOVEMENT_TYPES[type ?? ''] ?? { label: type || '—', chip: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-400', icon: Minus };
