import React from 'react';
import { LucideIcon } from 'lucide-react';
import { RevealButton, useReveal } from './Secret';
import { Tile } from './DataParts';
import { toneOfColor } from './statTone';

interface StatisticsCardProps {
  icon: LucideIcon;
  title: string;
  value: string | number;
  color: string;
  link?: string;
  growth?: {
    value: number;
    isPositive: boolean;
    /** no prior-period baseline: shows "no comparison" instead of a misleading 0% */
    isNeutral?: boolean;
    /** what it is compared with; default "the previous 30 days" */
    label?: string;
  };
  subtitle?: string;
  isLoading?: boolean;
  valueFontSize?: string;
  /** profit and the like: hidden behind an eye button (the screen may face a customer) */
  secret?: boolean;
  index?: number;
}

/**
 * StatTile with a growth line ("↗ 12% than the 30 days before") and an optional hidden value.
 * @deprecated for new pages: use StatTile and pass the growth line as `sub`.
 */
const StatisticsCard: React.FC<StatisticsCardProps> = ({ icon, title, value, color, link, growth, subtitle, isLoading = false, secret = false, index }) => {
  const [shown, toggle] = useReveal();
  const hidden = secret && !shown;
  const growthLine =
    growth && !isLoading ? (
      growth.isNeutral ? (
        <span>لا توجد بيانات مقارنة</span>
      ) : (
        <>
          <span className={`font-semibold ${growth.isPositive ? 'text-emerald-700' : 'text-red-600'}`}>
            {growth.isPositive ? '↗' : '↘'}{' '}
            {/* from almost nothing a percentage reads as alarming (+885%); "9.9 times" says the same thing plainly */}
            {growth.isPositive && growth.value >= 200 ? (
              <><bdi dir="ltr">{Math.round((1 + growth.value / 100) * 10) / 10}</bdi> ضعف</>
            ) : (
              <bdi dir="ltr">{Math.round(Math.abs(growth.value) * 10) / 10}%</bdi>
            )}
          </span>{' '}
          {/* phones: a short word, so the comparison isn't cut off in a half-width tile */}
          <span className="max-sm:hidden">{growth.label || 'عن الـ 30 يوم السابقة'}</span>
          <span className="sm:hidden">عن السابقة</span>
        </>
      )
    ) : null;
  const showSubtitle = !!subtitle && !hidden;
  // the comparison and the details each get their own line, so neither is cut off
  const sub =
    growthLine || showSubtitle ? (
      <>
        {growthLine && <span className="block truncate">{growthLine}</span>}
        {showSubtitle && <span className="block truncate">{subtitle}</span>}
      </>
    ) : undefined;
  return (
    <Tile
      label={title}
      icon={icon}
      iconTone={toneOfColor(color)}
      value={isLoading ? '...' : hidden ? '•••••' : value}
      sub={sub}
      to={link}
      index={index}
      aside={secret && !isLoading ? <RevealButton shown={shown} onToggle={toggle} what={title} /> : undefined}
    />
  );
};

export default StatisticsCard;
