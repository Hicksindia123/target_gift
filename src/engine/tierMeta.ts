import type { Tier } from '../types';

export interface TierMeta {
  tier: Tier;
  rank: number;
  shortLabel: string;
  title: string;
  chartColor: string;
  badgeClasses: string;
  dotClass: string;
  barClass: string;
}

export const TIER_ORDER: Tier[] = [
  'NONE',
  'STANDARD',
  'STANDARD_DMT',
  'ALT',
  'ALT_DMT',
];

export const TIER_META: Record<Tier, TierMeta> = {
  NONE: {
    tier: 'NONE',
    rank: 0,
    shortLabel: 'Not Eligible',
    title: 'Not yet eligible',
    chartColor: '#64748b',
    badgeClasses:
      'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:ring-slate-700',
    dotClass: 'bg-slate-400',
    barClass: 'bg-slate-400',
  },
  STANDARD: {
    tier: 'STANDARD',
    rank: 1,
    shortLabel: 'Standard',
    title: 'Standard',
    chartColor: '#0ea5e9',
    badgeClasses:
      'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800',
    dotClass: 'bg-sky-500',
    barClass: 'bg-sky-500',
  },
  STANDARD_DMT: {
    tier: 'STANDARD_DMT',
    rank: 2,
    shortLabel: 'Std + DMT',
    title: 'Standard + DMT-102',
    chartColor: '#10b981',
    badgeClasses:
      'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800',
    dotClass: 'bg-emerald-500',
    barClass: 'bg-emerald-500',
  },
  ALT: {
    tier: 'ALT',
    rank: 3,
    shortLabel: 'Alternate',
    title: 'Alternate',
    chartColor: '#f59e0b',
    badgeClasses:
      'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
    dotClass: 'bg-amber-500',
    barClass: 'bg-amber-500',
  },
  ALT_DMT: {
    tier: 'ALT_DMT',
    rank: 4,
    shortLabel: 'Alt + DMT',
    title: 'Alternate + DMT-102',
    chartColor: '#8b5cf6',
    badgeClasses:
      'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-800',
    dotClass: 'bg-violet-500',
    barClass: 'bg-violet-500',
  },
};
