import React from 'react';
import { LucideIcon } from 'lucide-react';
import { Tile } from './DataParts';
import { toneOfColor } from './statTone';

interface StatsCardProps {
  title: string;
  value: string | number;
  change?: { value: number; type: 'increase' | 'decrease' };
  icon: LucideIcon;
  color?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger';
  loading?: boolean;
}

/**
 * Older API (hex/colour names) kept for StatementView.
 * @deprecated use StatTile with `tone` / `iconTone`.
 */
const StatsCard: React.FC<StatsCardProps> = ({ title, value, change, icon, color = 'primary', loading = false }) => (
  <Tile
    label={title}
    icon={icon}
    iconTone={toneOfColor(color)}
    value={loading ? '...' : value}
    sub={
      change && !loading ? (
        <span className={change.type === 'increase' ? 'font-semibold text-emerald-700' : 'font-semibold text-red-600'}>
          {change.type === 'increase' ? '+' : ''}
          {change.value}%
        </span>
      ) : undefined
    }
  />
);

export default StatsCard;
