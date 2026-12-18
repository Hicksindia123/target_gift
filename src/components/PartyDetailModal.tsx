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
  const stdDmtGiftText = formatGiftSlot(
    party.giftStandardDmt,
    party.giftStandardDmtLabel
  );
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
      gapSummary: buildLadderGap(
        party.altTarget,
        null,
        eligibility.saleMetAlt,
        hasAlt
      ),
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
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
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="party-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                {party.partyName}
              </h2>
              <TierBadge tier={eligibility.tier} />
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <MapPin className="h-3.5 w-3.5" />
              <span>
                {party.city}, {party.state}
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span>Sheet Row #{party.rowNumber}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Sale Achieved (Col P)
            </div>
            <div className="mt-1 font-mono-num text-base font-bold text-slate-900 dark:text-white">
              {formatINR(party.saleSoFar)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              vs {formatINR(party.standardTarget)} ({formatPct(eligibility.progress.saleVsStandardPct)})
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              DMT-102 Sold (Col Q)
            </div>
            <div className="mt-1 font-mono-num text-base font-bold text-slate-900 dark:text-white">
              {formatQty(party.dmtSoldQty)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              vs {formatQty(party.dmtTargetQty)} ({formatPct(eligibility.progress.dmtVsStandardPct)})
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Eligible Gift
            </div>
            <div className="mt-1 font-mono-num text-base font-bold text-emerald-600 dark:text-emerald-400">
              {eligibleGiftDisplay}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {eligibility.humanLabel}
            </div>
          </div>
        </div>

        {/* Next Unlock Callout */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/70 p-3.5 dark:border-sky-900/60 dark:bg-sky-950/30">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
          <div className="text-xs">
            <span className="font-bold text-slate-900 dark:text-white">Next Unlock Analysis: </span>
            <span className="text-slate-700 dark:text-slate-300">{eligibility.nextUnlock.text}</span>
          </div>
        </div>

        {/* Full Tier Ladder */}
        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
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
                      ? 'border-slate-200/60 bg-slate-50/40 opacity-60 dark:border-slate-800/60 dark:bg-slate-900/30'
                      : isCurrent
                        ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/20'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {step.achieved ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-slate-300 dark:text-slate-600 shrink-0" />
                      )}
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {step.title}
                      </span>
                      {isCurrent && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                          Current Tier
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-mono-num text-xs font-bold text-slate-900 dark:text-white">
                        Gift: {step.giftDisplay}
                      </span>
                    </div>
                  </div>

                  {step.available && (
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                          <span>Sale Target: {formatINR(step.saleTarget)}</span>
                          <span className="font-mono-num">{formatPct(salePct)}</span>
                        </div>
                        <ProgressBar pct={salePct} colorClass={meta.barClass} />
                      </div>
                      {step.dmtTarget !== null && step.dmtTarget > 0 && (
                        <div>
                          <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                            <span>DMT Target: {formatQty(step.dmtTarget)}</span>
                            <span className="font-mono-num">{formatPct(dmtPct)}</span>
                          </div>
                          <ProgressBar pct={dmtPct} colorClass={meta.barClass} />
                        </div>
                      )}
                    </div>
                  )}

                  <p className="mt-2 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {step.gapSummary}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Phase 2 Dispatch Scaffold */}
        <div className="mt-5">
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
