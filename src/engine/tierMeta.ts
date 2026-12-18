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

/**
 * Pure Navy Blue & White tier progression palette.
 * Tier depth increases cleanly from soft ice-white/navy to solid midnight navy.
 */
export const TIER_META: Record<Tier, TierMeta> = {
  NONE: {
    tier: 'NONE',
    rank: 0,
    shortLabel: 'Not Eligible',
    title: 'Not yet eligible',
    chartColor: '#94A8C4',
    badgeClasses:
      'bg-[#F4F7FB] text-[#4A6385] ring-1 ring-inset ring-[#D0DDF0]',
    dotClass: 'bg-[#94A8C4]',
    barClass: 'bg-[#94A8C4]',
  },
  STANDARD: {
    tier: 'STANDARD',
    rank: 1,
    shortLabel: 'Standard',
    title: 'Standard',
    chartColor: '#4A7BC0',
    badgeClasses:
      'bg-[#EDF3FC] text-[#1D4680] ring-1 ring-inset ring-[#B4CBE8]',
    dotClass: 'bg-[#4A7BC0]',
    barClass: 'bg-[#4A7BC0]',
  },
  STANDARD_DMT: {
    tier: 'STANDARD_DMT',
    rank: 2,
    shortLabel: 'Std + DMT',
    title: 'Standard + DMT-102',
    chartColor: '#24579B',
    badgeClasses:
      'bg-[#DCE7F7] text-[#0F2C56] ring-1 ring-inset ring-[#89ACDA]',
    dotClass: 'bg-[#24579B]',
    barClass: 'bg-[#24579B]',
  },
  ALT: {
    tier: 'ALT',
    rank: 3,
    shortLabel: 'Alternate',
    title: 'Alternate',
    chartColor: '#133566',
    badgeClasses:
      'bg-[#133566] text-white ring-1 ring-inset ring-[#133566]',
    dotClass: 'bg-[#133566]',
    barClass: 'bg-[#133566]',
  },
  ALT_DMT: {
    tier: 'ALT_DMT',
    rank: 4,
    shortLabel: 'Alt + DMT',
    title: 'Alternate + DMT-102',
    chartColor: '#0B1F3A',
    badgeClasses:
      'bg-[#0B1F3A] text-white ring-1 ring-inset ring-[#0B1F3A]',
    dotClass: 'bg-[#0B1F3A]',
    barClass: 'bg-[#0B1F3A]',
  },
};
