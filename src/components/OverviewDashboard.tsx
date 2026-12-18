import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Gift,
  IndianRupee,
  MapPin,
  Package,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TIER_META, TIER_ORDER } from '../engine/tierMeta';
import { formatINR, formatINRCompact, formatPct, formatQty } from '../lib/formatters';
import type { DispatchRecord, PartyRecord, Tier } from '../types';
import { ProgressBar } from './TierBadge';

interface OverviewDashboardProps {
  parties: PartyRecord[];
  dispatchMap: Record<string, DispatchRecord>;
  periodLabel: string;
  onSelectTierFilter: (tier: Tier) => void;
  onSelectParty: (party: PartyRecord) => void;
}

export function OverviewDashboard({
  parties,
  dispatchMap,
  periodLabel,
  onSelectTierFilter,
  onSelectParty,
}: OverviewDashboardProps) {
  const [drillState, setDrillState] = useState<string | null>(null);

  const stats = useMemo(() => {
    const tierCounts: Record<Tier, number> = {
      NONE: 0,
      STANDARD: 0,
      STANDARD_DMT: 0,
      ALT: 0,
      ALT_DMT: 0,
    };

    let committedGiftValue = 0;
    let numericGiftCount = 0;
    let itemGiftEligibleCount = 0;
    let totalSale = 0;
    let totalStdTarget = 0;
    let totalDmtSold = 0;
    let totalDmtTarget = 0;
    let sentCount = 0;
    let deliveredCount = 0;

    const stateTotals = new Map<string, number>();

    for (const p of parties) {
      tierCounts[p.eligibility.tier] += 1;

      if (p.eligibility.tier !== 'NONE') {
        if (p.eligibility.giftValue !== null) {
          committedGiftValue += p.eligibility.giftValue;
          numericGiftCount += 1;
          if (p.state && p.state !== '—') {
            stateTotals.set(p.state, (stateTotals.get(p.state) ?? 0) + p.eligibility.giftValue);
          }
        } else if (p.eligibility.giftLabel) {
          itemGiftEligibleCount += 1;
        }
      }

      const d = dispatchMap[p.id];
      if (d) {
        if (d.delivered || d.status === 'delivered') {
          deliveredCount += 1;
          sentCount += 1;
        } else if (d.giftSent || d.status === 'dispatched') {
          sentCount += 1;
        }
      }

      if (p.saleSoFar !== null) totalSale += p.saleSoFar;
      if (p.standardTarget !== null) totalStdTarget += p.standardTarget;
      if (p.dmtSoldQty !== null) totalDmtSold += p.dmtSoldQty;
      if (p.dmtTargetQty !== null) totalDmtTarget += p.dmtTargetQty;
    }

    let topState = '—';
    let topStateVal = 0;
    for (const [st, val] of stateTotals.entries()) {
      if (val > topStateVal) {
        topStateVal = val;
        topState = st;
      }
    }

    const totalParties = parties.length;
    const eligibleCount = totalParties - tierCounts.NONE;
    const conversionPct = totalParties > 0 ? (eligibleCount / totalParties) * 100 : 0;
    const avgGift = numericGiftCount > 0 ? committedGiftValue / numericGiftCount : 0;
    const saleAchievementPct = totalStdTarget > 0 ? (totalSale / totalStdTarget) * 100 : null;
    const dmtAchievementPct = totalDmtTarget > 0 ? (totalDmtSold / totalDmtTarget) * 100 : null;

    return {
      totalParties,
      eligibleCount,
      conversionPct,
      avgGift,
      topState,
      topStateVal,
      sentCount,
      deliveredCount,
      tierCounts,
      committedGiftValue,
      itemGiftEligibleCount,
      totalSale,
      totalStdTarget,
      saleAchievementPct,
      totalDmtSold,
      totalDmtTarget,
      dmtAchievementPct,
    };
  }, [parties, dispatchMap]);

  const funnelData = useMemo(() => {
    const total = Math.max(1, parties.length);
    return TIER_ORDER.map((tier) => ({
      tier,
      name: TIER_META[tier].title,
      shortName: TIER_META[tier].shortLabel,
      count: stats.tierCounts[tier],
      pct: (stats.tierCounts[tier] / total) * 100,
      color: TIER_META[tier].chartColor,
    }));
  }, [parties.length, stats.tierCounts]);

  const donutData = useMemo(() => funnelData.filter((d) => d.count > 0), [funnelData]);

  const stateList = useMemo(() => {
    const set = new Set<string>();
    for (const p of parties) {
      if (p.state && p.state !== '—') set.add(p.state);
    }
    return Array.from(set).sort();
  }, [parties]);

  const geoChartData = useMemo(() => {
    const map = new Map<
      string,
      { name: string; giftValue: number; eligibleCount: number; itemCount: number }
    >();

    for (const p of parties) {
      if (p.eligibility.tier === 'NONE') continue;
      if (drillState && p.state !== drillState) continue;

      const key = drillState ? p.city || '—' : p.state || '—';
      const entry = map.get(key) ?? {
        name: key,
        giftValue: 0,
        eligibleCount: 0,
        itemCount: 0,
      };
      entry.eligibleCount += 1;
      if (p.eligibility.giftValue !== null) {
        entry.giftValue += p.eligibility.giftValue;
      } else if (p.eligibility.giftLabel) {
        entry.itemCount += 1;
      }
      map.set(key, entry);
    }

    return Array.from(map.values())
      .sort((a, b) => b.giftValue - a.giftValue || b.eligibleCount - a.eligibleCount)
      .slice(0, 12);
  }, [parties, drillState]);

  const closestToUnlock = useMemo(() => {
    return parties
      .filter((p) => {
        const nu = p.eligibility.nextUnlock;
        return (
          nu.nextTier !== null &&
          nu.progressToNextPct !== null &&
          nu.progressToNextPct > 0 &&
          nu.progressToNextPct < 100
        );
      })
      .sort((a, b) => {
        const pctDiff =
          (b.eligibility.nextUnlock.progressToNextPct ?? 0) -
          (a.eligibility.nextUnlock.progressToNextPct ?? 0);
        if (Math.abs(pctDiff) > 0.01) return pctDiff;
        const aGap =
          (a.eligibility.nextUnlock.saleRemaining ?? 0) +
          (a.eligibility.nextUnlock.dmtRemaining ?? 0);
        const bGap =
          (b.eligibility.nextUnlock.saleRemaining ?? 0) +
          (b.eligibility.nextUnlock.dmtRemaining ?? 0);
        return aGap - bGap;
      })
      .slice(0, 8);
  }, [parties]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* Executive Navy Insight Strip */}
      <div className="rounded-2xl bg-[#0B1F3A] text-white p-5 sm:p-6 shadow-lg shadow-[#0B1F3A]/10 relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">
              {periodLabel} Executive Snapshot
            </div>
            <h2 className="mt-1 text-lg sm:text-xl font-extrabold tracking-tight text-white">
              {formatQty(stats.eligibleCount)} of {formatQty(stats.totalParties)} parties eligible
              for gifts ({formatPct(stats.conversionPct)})
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 lg:gap-4">
            <div className="rounded-xl bg-white/10 px-4 py-2.5 ring-1 ring-white/15">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                Top State
              </div>
              <div className="mt-0.5 text-sm font-bold text-white truncate">
                {stats.topState}
              </div>
              <div className="font-mono-num text-[11px] text-white/80">
                {stats.topStateVal > 0 ? formatINRCompact(stats.topStateVal) : '—'}
              </div>
            </div>

            <div className="rounded-xl bg-white/10 px-4 py-2.5 ring-1 ring-white/15">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                Avg Numeric Gift
              </div>
              <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
                {stats.avgGift > 0 ? formatINR(stats.avgGift) : '—'}
              </div>
              <div className="text-[11px] text-white/80">per eligible party</div>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-xl bg-white/10 px-4 py-2.5 ring-1 ring-white/15">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-white/70">
                <Truck className="h-3 w-3" />
                Dispatch Progress
              </div>
              <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
                {formatQty(stats.sentCount)} Sent • {formatQty(stats.deliveredCount)} Delivered
              </div>
              <div className="text-[11px] text-white/80">
                of {formatQty(stats.eligibleCount)} eligible
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top 4 Headline KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#D0DDF0] border-t-4 border-t-[#0B1F3A] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A6385]">
              Total Parties
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDF3FC] text-[#0B1F3A]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="font-mono-num text-2xl font-extrabold text-[#0B1F3A]">
              {formatQty(stats.totalParties)}
            </span>
            <span className="text-xs font-semibold text-[#1D4680]">
              {formatQty(stats.eligibleCount)} eligible ({formatPct(stats.conversionPct)})
            </span>
          </div>
          <div className="mt-3">
            <ProgressBar pct={stats.conversionPct} colorClass="bg-[#0B1F3A]" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#D0DDF0] border-t-4 border-t-[#133566] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A6385]">
              Committed Gift Value
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDF3FC] text-[#0B1F3A]">
              <Gift className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className="font-mono-num text-2xl font-extrabold text-[#0B1F3A]"
              title={formatINR(stats.committedGiftValue)}
            >
              {formatINRCompact(stats.committedGiftValue)}
            </span>
            <span className="font-mono-num text-xs text-[#4A6385]">
              {formatINR(stats.committedGiftValue)}
            </span>
          </div>
          <p className="mt-2.5 text-xs text-[#4A6385]">
            Sum across numeric eligible gifts
            {stats.itemGiftEligibleCount > 0 && (
              <span className="font-semibold text-[#0B1F3A]">
                {' '}
                + {stats.itemGiftEligibleCount} item gift
                {stats.itemGiftEligibleCount > 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-[#D0DDF0] border-t-4 border-t-[#24579B] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A6385]">
              Sale vs Standard Target
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDF3FC] text-[#0B1F3A]">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className="font-mono-num text-2xl font-extrabold text-[#0B1F3A]"
              title={formatINR(stats.totalSale)}
            >
              {formatINRCompact(stats.totalSale)}
            </span>
            <span className="text-xs text-[#4A6385]">
              / {formatINRCompact(stats.totalStdTarget)} (
              {formatPct(stats.saleAchievementPct)})
            </span>
          </div>
          <div className="mt-3">
            <ProgressBar pct={stats.saleAchievementPct} colorClass="bg-[#24579B]" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#D0DDF0] border-t-4 border-t-[#4A7BC0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A6385]">
              Total DMT-102 Sold
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDF3FC] text-[#0B1F3A]">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-extrabold text-[#0B1F3A]">
              {formatQty(stats.totalDmtSold)}
            </span>
            <span className="text-xs text-[#4A6385]">
              / {formatQty(stats.totalDmtTarget)} ({formatPct(stats.dmtAchievementPct)})
            </span>
          </div>
          <div className="mt-3">
            <ProgressBar pct={stats.dmtAchievementPct} colorClass="bg-[#4A7BC0]" />
          </div>
        </div>
      </div>

      {/* 5 Tier Breakdown Cards (clickable drill-through to Parties table) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {TIER_ORDER.map((tier) => {
          const meta = TIER_META[tier];
          const count = stats.tierCounts[tier];
          const share = stats.totalParties > 0 ? (count / stats.totalParties) * 100 : 0;
          return (
            <button
              key={tier}
              type="button"
              onClick={() => onSelectTierFilter(tier)}
              className="group rounded-xl border border-[#D0DDF0] bg-white p-4 text-left transition hover:border-[#0B1F3A] hover:shadow-md hover:shadow-[#0B1F3A]/5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotClass}`} />
                  <span className="truncate text-xs font-bold text-[#0B1F3A]">
                    {meta.title}
                  </span>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#94A8C4] transition group-hover:text-[#0B1F3A]" />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="font-mono-num text-xl font-extrabold text-[#0B1F3A]">
                  {formatQty(count)}
                </span>
                <span className="text-[11px] font-semibold text-[#4A6385]">
                  {formatPct(share)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Row 1: Eligibility Funnel & Status Distribution Donut */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-[#D0DDF0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1F3A]">
                Eligibility Funnel
              </h2>
              <p className="text-xs text-[#4A6385]">
                Party progression across tiers (click any bar to filter Parties Grid)
              </p>
            </div>
            <Award className="h-4 w-4 text-[#1D4680]" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={funnelData}
                layout="vertical"
                margin={{ top: 4, right: 28, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E6EEF8" />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={136}
                  tick={{ fontSize: 12, fill: '#0B1F3A', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F4F7FB' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as (typeof funnelData)[number];
                    return (
                      <div className="rounded-xl border border-[#0B1F3A] bg-[#0B1F3A] px-3 py-2 text-xs text-white shadow-lg">
                        <div className="font-bold">{item.name}</div>
                        <div className="mt-1 text-white/85">
                          {formatQty(item.count)} parties ({formatPct(item.pct)})
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="count"
                  radius={[0, 8, 8, 0]}
                  barSize={26}
                  onClick={(entry) => {
                    if (entry?.tier) onSelectTierFilter(entry.tier as Tier);
                  }}
                  className="cursor-pointer"
                >
                  {funnelData.map((d) => (
                    <Cell key={d.tier} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#D0DDF0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1F3A]">
                Status Distribution
              </h2>
              <p className="text-xs text-[#4A6385]">
                Share of parties by highest achieved tier
              </p>
            </div>
            <CheckCircle2 className="h-4 w-4 text-[#0B1F3A]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-2">
            <div className="relative h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {donutData.map((d) => (
                      <Cell key={d.tier} fill={d.color} stroke="#ffffff" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as (typeof funnelData)[number];
                      return (
                        <div className="rounded-xl border border-[#0B1F3A] bg-[#0B1F3A] px-3 py-2 text-xs text-white shadow-lg">
                          <div className="font-bold">{item.name}</div>
                          <div className="mt-1 text-white/85">
                            {formatQty(item.count)} ({formatPct(item.pct)})
                          </div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono-num text-xl font-extrabold text-[#0B1F3A]">
                  {formatQty(stats.eligibleCount)}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#4A6385]">
                  Eligible
                </span>
              </div>
            </div>

            <div className="space-y-2 pr-2">
              {funnelData.map((item) => (
                <button
                  key={item.tier}
                  type="button"
                  onClick={() => onSelectTierFilter(item.tier)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition hover:bg-[#F4F7FB]"
                >
                  <span className="flex items-center gap-2 truncate font-medium text-[#0B1F3A]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="font-mono-num font-bold text-[#0B1F3A] ml-2">
                    {item.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Gift Value by State (Drill to City) & Closest to Next Unlock */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-[#D0DDF0] bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                {drillState && (
                  <button
                    type="button"
                    onClick={() => setDrillState(null)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#0B1F3A] bg-[#0B1F3A] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#133566]"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    All States
                  </button>
                )}
                <h2 className="text-sm font-extrabold text-[#0B1F3A]">
                  {drillState
                    ? `Gift Value by City — ${drillState}`
                    : 'Gift Value by State (click bar to drill to city)'}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[#4A6385]">
                Committed numeric gift payouts across eligible parties
              </p>
            </div>

            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#1D4680]" />
              <select
                value={drillState ?? ''}
                onChange={(e) => setDrillState(e.target.value || null)}
                aria-label="Filter state for city drilldown"
                className="rounded-lg border border-[#C6D6EC] bg-[#F8FAFD] px-2.5 py-1 text-xs font-semibold text-[#0B1F3A]"
              >
                <option value="">All States</option>
                {stateList.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {geoChartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-[#4A6385]">
              No eligible gift payouts recorded{drillState ? ` in ${drillState}` : ''} yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={geoChartData}
                  margin={{ top: 8, right: 12, left: 6, bottom: 32 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6EEF8" />
                  <XAxis
                    dataKey="name"
                    angle={-25}
                    textAnchor="end"
                    interval={0}
                    height={56}
                    tick={{ fontSize: 11, fill: '#0B1F3A', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) => formatINRCompact(v)}
                    tick={{ fontSize: 11, fill: '#4A6385' }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip
                    cursor={{ fill: '#F4F7FB' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as (typeof geoChartData)[number];
                      return (
                        <div className="rounded-xl border border-[#0B1F3A] bg-[#0B1F3A] px-3 py-2 text-xs text-white shadow-lg">
                          <div className="font-bold">{item.name}</div>
                          <div className="mt-1 font-mono-num font-bold">
                            {formatINR(item.giftValue)}
                          </div>
                          <div className="text-white/80">
                            {item.eligibleCount} eligible part
                            {item.eligibleCount === 1 ? 'y' : 'ies'}
                            {item.itemCount > 0 ? ` (${item.itemCount} item gift)` : ''}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="giftValue"
                    fill="#133566"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                    className={!drillState ? 'cursor-pointer' : undefined}
                    onClick={(entry) => {
                      if (!drillState && entry?.name) {
                        setDrillState(String(entry.name));
                      }
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Closest to Next Unlock */}
        <div className="lg:col-span-5 rounded-2xl border border-[#D0DDF0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1F3A]">
                Closest to Next Unlock
              </h2>
              <p className="text-xs text-[#4A6385]">
                Parties nearest to crossing their next gift threshold
              </p>
            </div>
            <Sparkles className="h-4 w-4 text-[#1D4680]" />
          </div>

          {closestToUnlock.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-[#4A6385]">
              No parties currently approaching a next tier.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {closestToUnlock.map((party) => {
                const nu = party.eligibility.nextUnlock;
                const nextMeta = nu.nextTier ? TIER_META[nu.nextTier] : null;
                return (
                  <button
                    key={party.id}
                    type="button"
                    onClick={() => onSelectParty(party)}
                    className="w-full rounded-xl border border-[#D6E1F0] bg-[#F8FAFD] p-3 text-left transition hover:border-[#0B1F3A] hover:bg-[#EDF3FC]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#0B1F3A]">
                          {party.partyName}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#4A6385]">
                          {party.city}, {party.state}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0B1F3A] px-2 py-0.5 font-mono-num text-[11px] font-bold text-white">
                        <TrendingUp className="h-3 w-3" />
                        {formatPct(nu.progressToNextPct)}
                      </span>
                    </div>
                    <div className="mt-2">
                      <ProgressBar
                        pct={nu.progressToNextPct}
                        colorClass={nextMeta?.barClass ?? 'bg-[#1D4680]'}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-[#133566]">
                      {nu.text}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
