import { CheckCircle2, Clock } from 'lucide-react';
import { TIER_META } from '../engine/tierMeta';
import type { Tier } from '../types';

export function TierBadge({ tier, compact = false }: { tier: Tier; compact?: boolean }) {
  const meta = TIER_META[tier];
  const isEligible = tier !== 'NONE';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${meta.badgeClasses}`}
    >
      {isEligible ? (
        <CheckCircle2 className="h-3 w-3 shrink-0" />
      ) : (
        <Clock className="h-3 w-3 shrink-0 opacity-75" />
      )}
      <span>{compact ? meta.shortLabel : meta.title}</span>
    </span>
  );
}

interface ProgressBarProps {
  pct: number | null;
  colorClass?: string;
  heightClass?: string;
}

export function ProgressBar({
  pct,
  colorClass = 'bg-sky-500',
  heightClass = 'h-1.5',
}: ProgressBarProps) {
  const clamped = pct === null ? 0 : Math.min(100, Math.max(0, pct));
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800 ${heightClass}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`${heightClass} rounded-full transition-all duration-300 ${colorClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
