import { config } from '../config';
import { formatINR, formatQty } from '../lib/formatters';
import type {
  EligibilityResult,
  GiftKind,
  GiftStackingMode,
  NextUnlockAnalysis,
  PartyInputRow,
  Tier,
  TierProgress,
} from '../types';
import { TIER_META } from './tierMeta';

export interface ComputeEligibilityOptions {
  giftStacking?: GiftStackingMode;
}

interface GiftSlot {
  value: number | null;
  label: string | null;
}

function hasDefinedGift(slot: GiftSlot): boolean {
  return slot.value !== null || Boolean(slot.label && slot.label.trim().length > 0);
}

function resolveFirstDefinedGift(candidates: GiftSlot[]): GiftSlot {
  for (const candidate of candidates) {
    if (hasDefinedGift(candidate)) {
      return candidate;
    }
  }
  return { value: null, label: null };
}

function formatSlotDisplay(slot: GiftSlot): string | null {
  if (slot.value !== null) {
    return formatINR(slot.value);
  }
  if (slot.label) {
    return slot.label;
  }
  return null;
}

function computePercent(actual: number | null, target: number | null): number | null {
  if (actual === null || target === null || target <= 0) {
    return null;
  }
  return (actual / target) * 100;
}

function buildGapText(
  saleRemaining: number | null,
  dmtRemaining: number | null,
  targetTitle: string,
  giftDisplay: string | null
): string {
  const parts: string[] = [];
  if (saleRemaining !== null && saleRemaining > 0) {
    parts.push(`${formatINR(saleRemaining)} more sale`);
  }
  if (dmtRemaining !== null && dmtRemaining > 0) {
    parts.push(`${formatQty(dmtRemaining)} more DMT-102`);
  }

  const requirement = parts.length > 0 ? parts.join(' and ') : 'Targets met';
  const suffix = giftDisplay ? ` (${giftDisplay})` : '';
  return `${requirement} to unlock ${targetTitle}${suffix}`;
}

/**
 * Pure source-of-truth business logic for Party Gift Eligibility.
 * Evaluates achieved tier (NONE < STANDARD < STANDARD_DMT < ALT < ALT_DMT),
 * gift value (supporting supersede vs additive stacking and nearest-lower-gift fallback),
 * progress percentages, and next-unlock gap analysis.
 */
export function computeEligibility(
  row: PartyInputRow,
  opts: ComputeEligibilityOptions = {}
): EligibilityResult {
  const giftStacking: GiftStackingMode = opts.giftStacking ?? config.GIFT_STACKING;

  const saleSoFar = row.saleSoFar;
  const dmtSoldQty = row.dmtSoldQty;
  const standardTarget = row.standardTarget;
  const dmtTargetQty = row.dmtTargetQty;
  const altTarget = row.altTarget;
  const altDmtQty = row.altDmtQty;

  const slotStd: GiftSlot = { value: row.giftStandard, label: row.giftStandardLabel ?? null };
  const slotStdDmt: GiftSlot = { value: row.giftStandardDmt, label: row.giftStandardDmtLabel ?? null };
  const slotAlt: GiftSlot = { value: row.giftAlt, label: row.giftAltLabel ?? null };
  const slotAltDmt: GiftSlot = { value: row.giftAltDmt, label: row.giftAltDmtLabel ?? null };

  // Core achievement flags (per specification)
  const saleMetStandard =
    saleSoFar !== null && standardTarget !== null && saleSoFar >= standardTarget;
  const dmtMetStandard =
    dmtTargetQty !== null && dmtTargetQty > 0 && dmtSoldQty !== null && dmtSoldQty >= dmtTargetQty;
  const saleMetAlt =
    altTarget !== null && altTarget > 0 && saleSoFar !== null && saleSoFar >= altTarget;
  const dmtMetAlt =
    altDmtQty !== null && altDmtQty > 0 && dmtSoldQty !== null && dmtSoldQty >= altDmtQty;

  // Determine highest achieved tier: NONE < STANDARD < STANDARD_DMT < ALT < ALT_DMT
  let tier: Tier = 'NONE';
  if (saleMetAlt) {
    tier = dmtMetAlt && hasDefinedGift(slotAltDmt) ? 'ALT_DMT' : 'ALT';
  } else if (saleMetStandard) {
    tier = dmtMetStandard && hasDefinedGift(slotStdDmt) ? 'STANDARD_DMT' : 'STANDARD';
  }

  // Resolve final gift value & label with nearest-lower-gift fallback and stacking mode
  let giftValue: number | null = 0;
  let giftLabel: string | null = null;
  let giftKind: GiftKind = 'NONE';

  if (tier === 'NONE') {
    giftValue = 0;
    giftLabel = null;
    giftKind = 'NONE';
  } else if (giftStacking === 'additive' && (tier === 'ALT' || tier === 'ALT_DMT')) {
    const stdSlot: GiftSlot = saleMetStandard
      ? dmtMetStandard
        ? resolveFirstDefinedGift([slotStdDmt, slotStd])
        : resolveFirstDefinedGift([slotStd])
      : { value: null, label: null };

    const altSlot: GiftSlot =
      tier === 'ALT_DMT'
        ? resolveFirstDefinedGift([slotAltDmt, slotAlt])
        : resolveFirstDefinedGift([slotAlt]);

    if (!hasDefinedGift(altSlot) && !hasDefinedGift(stdSlot)) {
      const fallback = resolveFirstDefinedGift([slotAltDmt, slotAlt, slotStdDmt, slotStd]);
      giftValue = fallback.value;
      giftLabel = fallback.label;
    } else if (stdSlot.value !== null && altSlot.value !== null) {
      giftValue = stdSlot.value + altSlot.value;
      giftLabel = null;
    } else if (stdSlot.value !== null || altSlot.value !== null) {
      giftValue = (stdSlot.value ?? 0) + (altSlot.value ?? 0);
      const itemText = altSlot.label ?? stdSlot.label;
      giftLabel = itemText ? `${formatINR(giftValue)} + ${itemText}` : null;
    } else {
      giftValue = null;
      giftLabel = [stdSlot.label, altSlot.label].filter(Boolean).join(' + ') || null;
    }

    giftKind = giftValue !== null ? 'NUMERIC' : giftLabel ? 'ITEM' : 'NONE';
  } else {
    // Default 'supersede' mode: highest achieved tier, falling back to nearest lower defined gift
    let resolved: GiftSlot;
    if (tier === 'ALT_DMT') {
      resolved = resolveFirstDefinedGift([slotAltDmt, slotAlt, slotStdDmt, slotStd]);
    } else if (tier === 'ALT') {
      resolved = resolveFirstDefinedGift([slotAlt, slotStdDmt, slotStd]);
    } else if (tier === 'STANDARD_DMT') {
      resolved = resolveFirstDefinedGift([slotStdDmt, slotStd]);
    } else {
      resolved = resolveFirstDefinedGift([slotStd]);
    }

    giftValue = resolved.value;
    giftLabel = resolved.label;
    giftKind = giftValue !== null ? 'NUMERIC' : giftLabel ? 'ITEM' : 'NONE';
  }

  const giftDisplay =
    tier === 'NONE'
      ? null
      : giftLabel ?? (giftValue !== null ? formatINR(giftValue) : null);

  let humanLabel: string;
  switch (tier) {
    case 'NONE':
      humanLabel = 'Not yet eligible';
      break;
    case 'STANDARD':
      humanLabel = `Standard ✓ (${giftDisplay ?? '—'})`;
      break;
    case 'STANDARD_DMT':
      humanLabel = `Standard + DMT-102 ✓ (${giftDisplay ?? '—'})`;
      break;
    case 'ALT':
      humanLabel = `Alternate ✓ (${giftDisplay ?? '—'})`;
      break;
    case 'ALT_DMT':
      humanLabel = `Alternate + DMT-102 ✓ (${giftDisplay ?? '—'})`;
      break;
  }

  const progress: TierProgress = {
    saleVsStandardPct: computePercent(saleSoFar, standardTarget),
    saleVsAltPct: computePercent(saleSoFar, altTarget),
    dmtVsStandardPct: computePercent(dmtSoldQty, dmtTargetQty),
    dmtVsAltPct: computePercent(dmtSoldQty, altDmtQty),
  };

  // Next unlock gap analysis
  const nextUnlock = computeNextUnlock({
    tier,
    saleSoFar,
    dmtSoldQty,
    standardTarget,
    dmtTargetQty,
    altTarget,
    altDmtQty,
    dmtMetStandard,
    dmtMetAlt,
    slotStd,
    slotStdDmt,
    slotAlt,
    slotAltDmt,
  });

  const meta = TIER_META[tier];

  return {
    tier,
    tierRank: meta.rank,
    tierShortLabel: meta.shortLabel,
    humanLabel,
    giftValue,
    giftLabel,
    giftKind,
    saleMetStandard,
    dmtMetStandard,
    saleMetAlt,
    dmtMetAlt,
    progress,
    nextUnlock,
  };
}

interface NextUnlockInput {
  tier: Tier;
  saleSoFar: number | null;
  dmtSoldQty: number | null;
  standardTarget: number | null;
  dmtTargetQty: number | null;
  altTarget: number | null;
  altDmtQty: number | null;
  dmtMetStandard: boolean;
  dmtMetAlt: boolean;
  slotStd: GiftSlot;
  slotStdDmt: GiftSlot;
  slotAlt: GiftSlot;
  slotAltDmt: GiftSlot;
}

function computeNextUnlock(input: NextUnlockInput): NextUnlockAnalysis {
  const {
    tier,
    saleSoFar,
    dmtSoldQty,
    standardTarget,
    dmtTargetQty,
    altTarget,
    altDmtQty,
    dmtMetStandard,
    dmtMetAlt,
    slotStd,
    slotStdDmt,
    slotAlt,
    slotAltDmt,
  } = input;

  const hasStdDmt = dmtTargetQty !== null && dmtTargetQty > 0 && hasDefinedGift(slotStdDmt);
  const hasAlt = altTarget !== null && altTarget > 0;
  const hasAltDmt =
    hasAlt && altDmtQty !== null && altDmtQty > 0 && hasDefinedGift(slotAltDmt);

  if (tier === 'NONE') {
    if (standardTarget !== null && standardTarget > 0) {
      const saleRemaining = Math.max(0, standardTarget - (saleSoFar ?? 0));
      const pct =
        saleSoFar !== null ? Math.min(100, Math.max(0, (saleSoFar / standardTarget) * 100)) : 0;
      const giftDisplay = formatSlotDisplay(resolveFirstDefinedGift([slotStd]));
      return {
        nextTier: 'STANDARD',
        nextTierLabel: TIER_META.STANDARD.title,
        saleRemaining,
        dmtRemaining: 0,
        progressToNextPct: pct,
        text: buildGapText(saleRemaining, 0, TIER_META.STANDARD.title, giftDisplay),
      };
    }

    if (hasAlt && altTarget !== null) {
      const saleRemaining = Math.max(0, altTarget - (saleSoFar ?? 0));
      const pct =
        saleSoFar !== null ? Math.min(100, Math.max(0, (saleSoFar / altTarget) * 100)) : 0;
      const giftDisplay = formatSlotDisplay(
        resolveFirstDefinedGift([slotAlt, slotStdDmt, slotStd])
      );
      return {
        nextTier: 'ALT',
        nextTierLabel: TIER_META.ALT.title,
        saleRemaining,
        dmtRemaining: 0,
        progressToNextPct: pct,
        text: buildGapText(saleRemaining, 0, TIER_META.ALT.title, giftDisplay),
      };
    }

    return {
      nextTier: null,
      nextTierLabel: null,
      saleRemaining: null,
      dmtRemaining: null,
      progressToNextPct: null,
      text: 'No target configured',
    };
  }

  if (tier === 'STANDARD') {
    if (hasStdDmt && dmtTargetQty !== null && !dmtMetStandard) {
      const dmtRemaining = Math.max(0, dmtTargetQty - (dmtSoldQty ?? 0));
      const pct =
        dmtSoldQty !== null ? Math.min(100, Math.max(0, (dmtSoldQty / dmtTargetQty) * 100)) : 0;
      const giftDisplay = formatSlotDisplay(resolveFirstDefinedGift([slotStdDmt, slotStd]));
      return {
        nextTier: 'STANDARD_DMT',
        nextTierLabel: TIER_META.STANDARD_DMT.title,
        saleRemaining: 0,
        dmtRemaining,
        progressToNextPct: pct,
        text: buildGapText(0, dmtRemaining, TIER_META.STANDARD_DMT.title, giftDisplay),
      };
    }

    if (hasAlt && altTarget !== null) {
      const saleRemaining = Math.max(0, altTarget - (saleSoFar ?? 0));
      const pct =
        saleSoFar !== null ? Math.min(100, Math.max(0, (saleSoFar / altTarget) * 100)) : 0;
      const giftDisplay = formatSlotDisplay(
        resolveFirstDefinedGift([slotAlt, slotStdDmt, slotStd])
      );
      return {
        nextTier: 'ALT',
        nextTierLabel: TIER_META.ALT.title,
        saleRemaining,
        dmtRemaining: 0,
        progressToNextPct: pct,
        text: buildGapText(saleRemaining, 0, TIER_META.ALT.title, giftDisplay),
      };
    }

    return {
      nextTier: null,
      nextTierLabel: null,
      saleRemaining: 0,
      dmtRemaining: 0,
      progressToNextPct: 100,
      text: 'Highest available tier achieved ✓',
    };
  }

  if (tier === 'STANDARD_DMT') {
    if (hasAlt && altTarget !== null) {
      const saleRemaining = Math.max(0, altTarget - (saleSoFar ?? 0));
      const pct =
        saleSoFar !== null ? Math.min(100, Math.max(0, (saleSoFar / altTarget) * 100)) : 0;
      // If Alternate DMT exists and Alternate gift itself is blank while Alt+DMT gift is defined,
      // note the Alternate tier first (which falls back if needed)
      const giftDisplay = formatSlotDisplay(
        resolveFirstDefinedGift([slotAlt, slotStdDmt, slotStd])
      );
      return {
        nextTier: 'ALT',
        nextTierLabel: TIER_META.ALT.title,
        saleRemaining,
        dmtRemaining: 0,
        progressToNextPct: pct,
        text: buildGapText(saleRemaining, 0, TIER_META.ALT.title, giftDisplay),
      };
    }

    return {
      nextTier: null,
      nextTierLabel: null,
      saleRemaining: 0,
      dmtRemaining: 0,
      progressToNextPct: 100,
      text: 'Highest available tier achieved ✓',
    };
  }

  if (tier === 'ALT') {
    if (hasAltDmt && altDmtQty !== null && !dmtMetAlt) {
      const dmtRemaining = Math.max(0, altDmtQty - (dmtSoldQty ?? 0));
      const pct =
        dmtSoldQty !== null ? Math.min(100, Math.max(0, (dmtSoldQty / altDmtQty) * 100)) : 0;
      const giftDisplay = formatSlotDisplay(
        resolveFirstDefinedGift([slotAltDmt, slotAlt, slotStdDmt, slotStd])
      );
      return {
        nextTier: 'ALT_DMT',
        nextTierLabel: TIER_META.ALT_DMT.title,
        saleRemaining: 0,
        dmtRemaining,
        progressToNextPct: pct,
        text: buildGapText(0, dmtRemaining, TIER_META.ALT_DMT.title, giftDisplay),
      };
    }

    return {
      nextTier: null,
      nextTierLabel: null,
      saleRemaining: 0,
      dmtRemaining: 0,
      progressToNextPct: 100,
      text: 'Highest available tier achieved ✓',
    };
  }

  return {
    nextTier: null,
    nextTierLabel: null,
    saleRemaining: 0,
    dmtRemaining: 0,
    progressToNextPct: 100,
    text: 'Top tier achieved ✓',
  };
}
