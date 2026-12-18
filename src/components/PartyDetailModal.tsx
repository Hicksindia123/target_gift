import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Circle, MapPin, Sparkles, X } from 'lucide-react';
import { TIER_META } from '../engine/tierMeta';
import { formatINR, formatPct, formatQty } from '../lib/formatters';
import type { DispatchRecord, PartyRecord, Tier } from '../types';
import { Phase2DispatchPanel } from './Phase2DispatchPanel';
import { ProgressBar, TierBadge } from './TierBadge';

interface PartyDetailModalProps {
  party: PartyRecord | null;
  dispatchRecord?: DispatchRecord;
  onSaveDispatch?: (record: DispatchRecord) => void;
  onDeleteDispatch?: (partyId: string) => void;
  onClose: () => void;
}

interface LadderStep {
  tier: Exclude<Tier, 'NONE'>;
  title: string;
  achieved: boolean;
  available: boolean;
  saleTarget: number | null;
  dmtTarget: number | null;
  giftDisplay: string;
  gapSummary: string;
}

export function PartyDetailModal({
  party,
  dispatchRecord,
  onSaveDispatch,
  onDeleteDispatch,
  onClose,
}: PartyDetailModalProps) {
  useEffect(() => {
    if (!party) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [party, onClose]);

  if (!party) return null;

  const { eligibility } = party;

  const formatGiftSlot = (val: number | null, label?: string | null) => {
    if (val !== null) return formatINR(val);
    if (label) return label;
    return '—';
  };

  const stdGiftText = formatGiftSlot(party.giftStandard, party.giftStandardLabel);
  const stdDmtGiftText = formatGiftSlot(party.giftStandardDmt, party.giftStandardDmtLabel);
  const altGiftText = formatGiftSlot(party.giftAlt, party.giftAltLabel);
  const altDmtGiftText = formatGiftSlot(party.giftAltDmt, party.giftAltDmtLabel);

  const saleVal = party.saleSoFar ?? 0;
  const dmtVal = party.dmtSoldQty ?? 0;

  const buildLadderGap = (
    saleTarget: number | null,
    dmtTarget: number | null,
    achieved: boolean,
    available: boolean
  ): string => {
    if (!available) return 'Not applicable for this party';
    if (achieved) return 'Unlocked ✓';
    const parts: string[] = [];
    if (saleTarget !== null && saleTarget > 0 && saleVal < saleTarget) {
      parts.push(`${formatINR(saleTarget - saleVal)} more sale`);
    }
    if (dmtTarget !== null && dmtTarget > 0 && dmtVal < dmtTarget) {
      parts.push(`${formatQty(dmtTarget - dmtVal)} more DMT-102`);
    }
    return parts.length > 0 ? `Need ${parts.join(' + ')}` : 'Ready';
  };

  const hasStdDmt =
    party.dmtTargetQty !== null &&
    party.dmtTargetQty > 0 &&
    (party.giftStandardDmt !== null || Boolean(party.giftStandardDmtLabel));
  const hasAlt = party.altTarget !== null && party.altTarget > 0;
  const hasAltDmt =
    hasAlt &&
    party.altDmtQty !== null &&
    party.altDmtQty > 0 &&
    (party.giftAltDmt !== null || Boolean(party.giftAltDmtLabel));

  const ladder: LadderStep[] = [
    {
      tier: 'STANDARD',
      title: 'Standard Target',
      achieved: eligibility.saleMetStandard,
      available: party.standardTarget !== null && party.standardTarget > 0,
      saleTarget: party.standardTarget,
      dmtTarget: null,
      giftDisplay: stdGiftText,
      gapSummary: buildLadderGap(
        party.standardTarget,
        null,
        eligibility.saleMetStandard,
        party.standardTarget !== null && party.standardTarget > 0
      ),
    },
    {
      tier: 'STANDARD_DMT',
      title: 'Standard + DMT-102',
      achieved: eligibility.saleMetStandard && eligibility.dmtMetStandard && hasStdDmt,
      available: hasStdDmt,
      saleTarget: party.standardTarget,
      dmtTarget: party.dmtTargetQty,
      giftDisplay: stdDmtGiftText,
      gapSummary: buildLadderGap(
        party.standardTarget,
        party.dmtTargetQty,
        eligibility.saleMetStandard && eligibility.dmtMetStandard && hasStdDmt,
        hasStdDmt
      ),
    },
    {
      tier: 'ALT',
      title: 'Alternate Target',
      achieved: eligibility.saleMetAlt,
      available: hasAlt,
      saleTarget: party.altTarget,
      dmtTarget: null,
      giftDisplay: altGiftText,
      gapSummary: buildLadderGap(party.altTarget, null, eligibility.saleMetAlt, hasAlt),
    },
    {
      tier: 'ALT_DMT',
      title: 'Alternate + DMT-102',
      achieved: eligibility.saleMetAlt && eligibility.dmtMetAlt && hasAltDmt,
      available: hasAltDmt,
      saleTarget: party.altTarget,
      dmtTarget: party.altDmtQty,
      giftDisplay: altDmtGiftText,
      gapSummary: buildLadderGap(
        party.altTarget,
        party.altDmtQty,
        eligibility.saleMetAlt && eligibility.dmtMetAlt && hasAltDmt,
        hasAltDmt
      ),
    },
  ];

  const eligibleGiftDisplay =
    eligibility.tier === 'NONE'
      ? '—'
      : eligibility.giftLabel ?? formatINR(eligibility.giftValue);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071529]/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="party-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#B4CBE8] bg-white shadow-2xl"
      >
        {/* Navy Modal Header */}
        <div className="bg-[#0B1F3A] text-white px-6 py-5 flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 id="party-modal-title" className="text-lg font-extrabold text-white">
                {party.partyName}
              </h2>
              <TierBadge tier={eligibility.tier} />
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-white/75">
              <MapPin className="h-3.5 w-3.5" />
              <span>
                {party.city}, {party.state}
              </span>
              <span className="opacity-40">•</span>
              <span>Sheet Row #{party.rowNumber}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-white/75 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#D0DDF0] bg-[#F8FAFD] p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#4A6385]">
                Sale Achieved (Col P)
              </div>
              <div className="mt-1 font-mono-num text-base font-extrabold text-[#0B1F3A]">
                {formatINR(party.saleSoFar)}
              </div>
              <div className="mt-1 text-[11px] text-[#4A6385]">
                vs {formatINR(party.standardTarget)} (
                {formatPct(eligibility.progress.saleVsStandardPct)})
              </div>
            </div>

            <div className="rounded-xl border border-[#D0DDF0] bg-[#F8FAFD] p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#4A6385]">
                DMT-102 Sold (Col Q)
              </div>
              <div className="mt-1 font-mono-num text-base font-extrabold text-[#0B1F3A]">
                {formatQty(party.dmtSoldQty)}
              </div>
              <div className="mt-1 text-[11px] text-[#4A6385]">
                vs {formatQty(party.dmtTargetQty)} (
                {formatPct(eligibility.progress.dmtVsStandardPct)})
              </div>
            </div>

            <div className="rounded-xl border border-[#0B1F3A] bg-[#EDF3FC] p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1D4680]">
                Eligible Gift
              </div>
              <div className="mt-1 font-mono-num text-base font-extrabold text-[#0B1F3A]">
                {eligibleGiftDisplay}
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#1D4680]">
                {eligibility.humanLabel}
              </div>
            </div>
          </div>

          {/* Next Unlock Callout */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#B4CBE8] bg-[#EDF3FC] p-3.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0B1F3A]" />
            <div className="text-xs">
              <span className="font-extrabold text-[#0B1F3A]">Next Unlock Analysis: </span>
              <span className="font-medium text-[#1D4680]">{eligibility.nextUnlock.text}</span>
            </div>
          </div>

          {/* Full Tier Ladder */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4A6385] mb-3">
              Full Tier Ladder
            </h3>
            <div className="space-y-2.5">
              {ladder.map((step) => {
                const meta = TIER_META[step.tier];
                const isCurrent = eligibility.tier === step.tier;
                const salePct =
                  step.saleTarget && step.saleTarget > 0 && party.saleSoFar !== null
                    ? (party.saleSoFar / step.saleTarget) * 100
                    : null;
                const dmtPct =
                  step.dmtTarget && step.dmtTarget > 0 && party.dmtSoldQty !== null
                    ? (party.dmtSoldQty / step.dmtTarget) * 100
                    : null;

                return (
                  <div
                    key={step.tier}
                    className={`rounded-xl border p-3.5 transition ${
                      !step.available
                        ? 'border-[#E6EEF8] bg-[#F8FAFD] opacity-55'
                        : isCurrent
                          ? 'border-[#0B1F3A] bg-[#EDF3FC]'
                          : 'border-[#D0DDF0] bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {step.achieved ? (
                          <CheckCircle2 className="h-4 w-4 text-[#0B1F3A] shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-[#94A8C4] shrink-0" />
                        )}
                        <span className="text-xs font-extrabold text-[#0B1F3A]">
                          {step.title}
                        </span>
                        {isCurrent && (
                          <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Current Tier
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="font-mono-num text-xs font-extrabold text-[#0B1F3A]">
                          Gift: {step.giftDisplay}
                        </span>
                      </div>
                    </div>

                    {step.available && (
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <div className="flex justify-between text-[11px] text-[#4A6385] mb-1">
                            <span>Sale Target: {formatINR(step.saleTarget)}</span>
                            <span className="font-mono-num font-bold text-[#0B1F3A]">
                              {formatPct(salePct)}
                            </span>
                          </div>
                          <ProgressBar pct={salePct} colorClass={meta.barClass} />
                        </div>
                        {step.dmtTarget !== null && step.dmtTarget > 0 && (
                          <div>
                            <div className="flex justify-between text-[11px] text-[#4A6385] mb-1">
                              <span>DMT Target: {formatQty(step.dmtTarget)}</span>
                              <span className="font-mono-num font-bold text-[#0B1F3A]">
                                {formatPct(dmtPct)}
                              </span>
                            </div>
                            <ProgressBar pct={dmtPct} colorClass={meta.barClass} />
                          </div>
                        )}
                      </div>
                    )}

                    <p className="mt-2 text-[11px] font-semibold text-[#1D4680]">
                      {step.gapSummary}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <Phase2DispatchPanel
            party={party}
            existingRecord={dispatchRecord}
            onSaved={onSaveDispatch}
            onDeleted={onDeleteDispatch}
          />
        </div>
      </motion.div>
    </div>
  );
}
