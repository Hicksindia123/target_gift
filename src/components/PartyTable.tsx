import React, { useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FilterX,
  Printer,
  Search,
} from 'lucide-react';
import { config } from '../config';
import { PermissionGuard } from '../auth/PermissionGuard';
import { TIER_META, TIER_ORDER } from '../engine/tierMeta';
import { formatINR, formatPct, formatQty } from '../lib/formatters';
import type { DispatchRecord, GiftKind, PartyRecord, Tier } from '../types';
import { Phase2DispatchPanel } from './Phase2DispatchPanel';
import { EmptyState } from './StateViews';
import { ProgressBar, TierBadge } from './TierBadge';

interface PartyTableProps {
  parties: PartyRecord[];
  tierFilter: Tier | 'ALL';
  onTierFilterChange: (tier: Tier | 'ALL') => void;
  onSelectParty: (party: PartyRecord) => void;
  dispatchMap: Record<string, DispatchRecord>;
  onSaveDispatch: (record: DispatchRecord) => void;
  onDeleteDispatch: (partyId: string) => void;
}

const columnHelper = createColumnHelper<PartyRecord>();

function csvEscape(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function PartyTable({
  parties,
  tierFilter,
  onTierFilterChange,
  onSelectParty,
  dispatchMap,
  onSaveDispatch,
  onDeleteDispatch,
}: PartyTableProps) {
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [cityFilter, setCityFilter] = useState<string>('ALL');
  const [giftTypeFilter, setGiftTypeFilter] = useState<GiftKind | 'ALL'>('ALL');
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'tierRank', desc: true },
    { id: 'saleSoFar', desc: true },
  ]);

  const states = useMemo(() => {
    const s = new Set<string>();
    for (const p of parties) {
      if (p.state && p.state !== '—') s.add(p.state);
    }
    return Array.from(s).sort();
  }, [parties]);

  const cities = useMemo(() => {
    const c = new Set<string>();
    for (const p of parties) {
      if (stateFilter !== 'ALL' && p.state !== stateFilter) continue;
      if (p.city && p.city !== '—') c.add(p.city);
    }
    return Array.from(c).sort();
  }, [parties, stateFilter]);

  const filteredParties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parties.filter((p) => {
      if (tierFilter !== 'ALL' && p.eligibility.tier !== tierFilter) return false;
      if (stateFilter !== 'ALL' && p.state !== stateFilter) return false;
      if (cityFilter !== 'ALL' && p.city !== cityFilter) return false;
      if (giftTypeFilter !== 'ALL' && p.eligibility.giftKind !== giftTypeFilter) return false;
      if (q) {
        const match =
          p.partyName.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.state.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [parties, tierFilter, stateFilter, cityFilter, giftTypeFilter, search]);

  const hasActiveFilters =
    search.trim() !== '' ||
    tierFilter !== 'ALL' ||
    stateFilter !== 'ALL' ||
    cityFilter !== 'ALL' ||
    giftTypeFilter !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    onTierFilterChange('ALL');
    setStateFilter('ALL');
    setCityFilter('ALL');
    setGiftTypeFilter('ALL');
  };

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'expand',
        header: () => <span className="sr-only">Expand</span>,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={row.getToggleExpandedHandler()}
            aria-label={row.getIsExpanded() ? 'Collapse row details' : 'Expand row details'}
            className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            {row.getIsExpanded() ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        ),
        enableSorting: false,
      }),
      columnHelper.accessor('partyName', {
        header: 'Party',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="min-w-[180px] max-w-[260px]">
              <button
                type="button"
                onClick={() => onSelectParty(row)}
                className="group inline-flex items-center gap-1 text-left text-xs font-bold text-slate-900 hover:text-sky-600 dark:text-white dark:hover:text-sky-400"
              >
                <span className="line-clamp-2">{row.partyName}</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-0 transition group-hover:opacity-100" />
              </button>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 md:hidden">
                {row.city}, {row.state}
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor('city', {
        header: 'City',
        cell: (info) => (
          <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('state', {
        header: 'State',
        cell: (info) => (
          <span className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor((row) => row.saleSoFar ?? -1, {
        id: 'saleSoFar',
        header: 'Sale (P) vs Target (E)',
        cell: ({ row }) => {
          const p = row.original;
          const pct = p.eligibility.progress.saleVsStandardPct;
          return (
            <div className="min-w-[155px]">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {formatINR(p.saleSoFar)}
                </span>
                <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                  {formatPct(pct)}
                </span>
              </div>
              <div className="mt-1">
                <ProgressBar
                  pct={pct}
                  colorClass={
                    p.eligibility.saleMetStandard ? 'bg-emerald-500' : 'bg-sky-500'
                  }
                />
              </div>
              <div className="mt-0.5 font-mono-num text-[10px] text-slate-400 dark:text-slate-500">
                Target: {formatINR(p.standardTarget)}
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => row.dmtSoldQty ?? -1, {
        id: 'dmtSoldQty',
        header: 'DMT (Q) vs Target (H)',
        cell: ({ row }) => {
          const p = row.original;
          const pct = p.eligibility.progress.dmtVsStandardPct;
          return (
            <div className="min-w-[130px]">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {formatQty(p.dmtSoldQty)}
                </span>
                <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                  {formatPct(pct)}
                </span>
              </div>
              <div className="mt-1">
                <ProgressBar
                  pct={pct}
                  colorClass={
                    p.eligibility.dmtMetStandard ? 'bg-emerald-500' : 'bg-amber-500'
                  }
                />
              </div>
              <div className="mt-0.5 font-mono-num text-[10px] text-slate-400 dark:text-slate-500">
                Target: {formatQty(p.dmtTargetQty)}
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => row.eligibility.progress.saleVsAltPct ?? -1, {
        id: 'altProgress',
        header: 'Alt Progress (J, L)',
        cell: ({ row }) => {
          const p = row.original;
          if (p.altTarget === null || p.altTarget <= 0) {
            return (
              <span className="text-[11px] text-slate-400 dark:text-slate-500">N/A</span>
            );
          }
          const saleAltPct = p.eligibility.progress.saleVsAltPct;
          const dmtAltPct = p.eligibility.progress.dmtVsAltPct;
          return (
            <div className="min-w-[125px] text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">Sale:</span>
                <span className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">
                  {formatPct(saleAltPct)}
                </span>
              </div>
              <div className="mt-0.5 font-mono-num text-[10px] text-slate-400">
                J: {formatINR(p.altTarget)}
              </div>
              {p.altDmtQty !== null && p.altDmtQty > 0 && (
                <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                  <span>DMT ({formatQty(p.altDmtQty)}):</span>
                  <span className="font-mono-num font-semibold">{formatPct(dmtAltPct)}</span>
                </div>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => row.eligibility.tierRank, {
        id: 'tierRank',
        header: 'Status',
        cell: ({ row }) => <TierBadge tier={row.original.eligibility.tier} />,
      }),
      columnHelper.accessor((row) => row.eligibility.giftValue ?? -1, {
        id: 'giftValue',
        header: 'Eligible Gift Value',
        cell: ({ row }) => {
          const { eligibility } = row.original;
          if (eligibility.tier === 'NONE') {
            return <span className="font-mono-num text-xs text-slate-400">—</span>;
          }
          if (eligibility.giftValue !== null) {
            return (
              <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                {formatINR(eligibility.giftValue)}
              </span>
            );
          }
          if (eligibility.giftLabel) {
            return (
              <span
                className="inline-block max-w-[160px] truncate rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                title={eligibility.giftLabel}
              >
                {eligibility.giftLabel}
              </span>
            );
          }
          return <span className="font-mono-num text-xs text-slate-400">—</span>;
        },
      }),
      columnHelper.accessor((row) => row.eligibility.tierShortLabel, {
        id: 'giftTier',
        header: 'Gift Tier',
        cell: ({ row }) => {
          const p = row.original;
          const dispatch = dispatchMap[p.id];
          return (
            <div className="space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                {p.eligibility.tierShortLabel}
              </span>
              {dispatch && (
                <div>
                  <span
                    className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      dispatch.delivered || dispatch.status === 'delivered'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : dispatch.giftSent || dispatch.status === 'dispatched'
                          ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {dispatch.delivered || dispatch.status === 'delivered'
                      ? 'Delivered ✓'
                      : dispatch.giftSent || dispatch.status === 'dispatched'
                        ? 'Sent ✓'
                        : 'Pending'}
                  </span>
                </div>
              )}
            </div>
          );
        },
      }),
    ],
    [dispatchMap, onSelectParty]
  );

  const table = useReactTable({
    data: filteredParties,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    enableMultiSort: true,
    getRowCanExpand: () => true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 25 },
    },
  });

  const handleExportCsv = () => {
    const sortedRows = table.getSortedRowModel().rows.map((r) => r.original);
    const headers = [
      'Party',
      'City',
      'State',
      'Sale So Far (P)',
      'Standard Target (E)',
      'Sale vs Std %',
      'DMT Sold (Q)',
      'DMT Target (H)',
      'Alt Target (J)',
      'Alt DMT Target (L)',
      'Status Tier',
      'Human Label',
      'Eligible Gift Value',
      'Eligible Gift Item',
      'Next Unlock Gap',
    ];

    const lines = [
      headers.map(csvEscape).join(','),
      ...sortedRows.map((p) =>
        [
          p.partyName,
          p.city,
          p.state,
          p.saleSoFar,
          p.standardTarget,
          p.eligibility.progress.saleVsStandardPct !== null
            ? p.eligibility.progress.saleVsStandardPct.toFixed(1)
            : '',
          p.dmtSoldQty,
          p.dmtTargetQty,
          p.altTarget,
          p.altDmtQty,
          p.eligibility.tier,
          p.eligibility.humanLabel,
          p.eligibility.giftValue,
          p.eligibility.giftLabel ?? '',
          p.eligibility.nextUnlock.text,
        ]
          .map(csvEscape)
          .join(',')
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = config.PERIOD_LABEL.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `party-gift-eligibility-${slug}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Filter & Actions Bar */}
      <div className="no-print rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center flex-1">
            {/* Search */}
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search party, city, or state..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            {/* State Filter */}
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setCityFilter('ALL');
              }}
              aria-label="Filter by state"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All States ({states.length})</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {/* City Filter */}
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              aria-label="Filter by city"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Cities ({cities.length})</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Tier Filter */}
            <select
              value={tierFilter}
              onChange={(e) => onTierFilterChange(e.target.value as Tier | 'ALL')}
              aria-label="Filter by tier"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Tiers</option>
              {TIER_ORDER.map((t) => (
                <option key={t} value={t}>
                  {TIER_META[t].title}
                </option>
              ))}
            </select>

            {/* Gift Type Filter */}
            <select
              value={giftTypeFilter}
              onChange={(e) => setGiftTypeFilter(e.target.value as GiftKind | 'ALL')}
              aria-label="Filter by gift type"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Gift Types</option>
              <option value="NUMERIC">Cash / Value Gift (₹)</option>
              <option value="ITEM">Product / Item Gift</option>
              <option value="NONE">No Gift / Not Eligible</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <FilterX className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PermissionGuard permission="export">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredParties.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV ({filteredParties.length})
              </button>
            </PermissionGuard>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-700 dark:text-slate-200">{filteredParties.length}</strong> of{' '}
            {parties.length} parties • Hold <kbd className="rounded border border-slate-300 px-1 dark:border-slate-700">Shift</kbd> + click headers for multi-sort
          </span>
          {sorting.length > 0 && (
            <span>
              Sorted by:{' '}
              {sorting
                .map((s) => `${s.id} (${s.desc ? 'desc' : 'asc'})`)
                .join(' → ')}
            </span>
          )}
        </div>
      </div>

      {/* Table or Empty */}
      {filteredParties.length === 0 ? (
        <EmptyState
          title="No matching parties found"
          description="Try clearing your search query or adjusting the State, City, Tier, or Gift Type filters."
          actionLabel="Clear All Filters"
          onAction={clearFilters}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr
                    key={headerGroup.id}
                    className="border-b border-slate-200 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-900/90"
                  >
                    {headerGroup.headers.map((header) => {
                      const canSort = header.column.getCanSort();
                      const sortDir = header.column.getIsSorted();
                      const sortIndex = header.column.getSortIndex();
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          className="px-3.5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 select-none"
                        >
                          {canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                            >
                              {flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                              {sortDir === 'asc' ? (
                                <ArrowUp className="h-3 w-3 text-sky-500" />
                              ) : sortDir === 'desc' ? (
                                <ArrowDown className="h-3 w-3 text-sky-500" />
                              ) : (
                                <ArrowUpDown className="h-3 w-3 opacity-40" />
                              )}
                              {sorting.length > 1 && sortIndex >= 0 && (
                                <span className="text-[9px] text-sky-500">
                                  {sortIndex + 1}
                                </span>
                              )}
                            </button>
                          ) : (
                            flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {table.getRowModel().rows.map((row) => {
                  const p = row.original;
                  return (
                    <React.Fragment key={row.id}>
                      <tr className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-3.5 py-3 align-top">
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </td>
                        ))}
                      </tr>

                      {row.getIsExpanded() && (
                        <tr className="bg-slate-50/70 dark:bg-slate-950/60">
                          <td colSpan={columns.length} className="p-4">
                            <ExpandedRowDetail
                              party={p}
                              dispatchRecord={dispatchMap[p.id]}
                              onSaveDispatch={onSaveDispatch}
                              onDeleteDispatch={onDeleteDispatch}
                              onOpenModal={() => onSelectParty(p)}
                            />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {[25, 50, 100, 500].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>
                Page <strong>{table.getState().pagination.pageIndex + 1}</strong> of{' '}
                <strong>{Math.max(1, table.getPageCount())}</strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ExpandedRowDetail({
  party,
  dispatchRecord,
  onSaveDispatch,
  onDeleteDispatch,
  onOpenModal,
}: {
  party: PartyRecord;
  dispatchRecord?: DispatchRecord;
  onSaveDispatch: (record: DispatchRecord) => void;
  onDeleteDispatch: (partyId: string) => void;
  onOpenModal: () => void;
}) {
  const { eligibility } = party;
  const sale = party.saleSoFar ?? 0;
  const dmt = party.dmtSoldQty ?? 0;

  const rem = (target: number | null, current: number, isCurrency: boolean) => {
    if (target === null || target <= 0) return '—';
    const diff = Math.max(0, target - current);
    if (diff === 0) return 'Achieved ✓';
    return isCurrency ? `${formatINR(diff)} left` : `${formatQty(diff)} left`;
  };

  const giftText = (val: number | null, label?: string | null) =>
    val !== null ? formatINR(val) : label || '—';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs">
          <span className="font-bold text-slate-900 dark:text-white">Next Unlock Gap: </span>
          <span className="text-slate-700 dark:text-slate-300">
            {eligibility.nextUnlock.text}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenModal}
          className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
        >
          Open Full Tier Ladder
          <ExternalLink className="h-3 w-3" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[10px] font-bold uppercase text-slate-400">Standard (E / G)</div>
          <div className="mt-1 font-mono-num text-xs font-semibold text-slate-900 dark:text-white">
            Target: {formatINR(party.standardTarget)}
          </div>
          <div className="text-[11px] text-slate-500">Gift: {giftText(party.giftStandard, party.giftStandardLabel)}</div>
          <div className="mt-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
            {rem(party.standardTarget, sale, true)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[10px] font-bold uppercase text-slate-400">Std DMT-102 (H / I)</div>
          <div className="mt-1 font-mono-num text-xs font-semibold text-slate-900 dark:text-white">
            Target: {formatQty(party.dmtTargetQty)}
          </div>
          <div className="text-[11px] text-slate-500">Gift: {giftText(party.giftStandardDmt, party.giftStandardDmtLabel)}</div>
          <div className="mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            {rem(party.dmtTargetQty, dmt, false)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[10px] font-bold uppercase text-slate-400">Alternate (J / K)</div>
          <div className="mt-1 font-mono-num text-xs font-semibold text-slate-900 dark:text-white">
            Target: {formatINR(party.altTarget)}
          </div>
          <div className="text-[11px] text-slate-500">Gift: {giftText(party.giftAlt, party.giftAltLabel)}</div>
          <div className="mt-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            {rem(party.altTarget, sale, true)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-[10px] font-bold uppercase text-slate-400">Alt DMT-102 (L / M)</div>
          <div className="mt-1 font-mono-num text-xs font-semibold text-slate-900 dark:text-white">
            Target: {formatQty(party.altDmtQty)}
          </div>
          <div className="text-[11px] text-slate-500">Gift: {giftText(party.giftAltDmt, party.giftAltDmtLabel)}</div>
          <div className="mt-1 text-[11px] font-semibold text-violet-600 dark:text-violet-400">
            {rem(party.altDmtQty, dmt, false)}
          </div>
        </div>
      </div>

      <Phase2DispatchPanel
        party={party}
        existingRecord={dispatchRecord}
        onSaved={onSaveDispatch}
        onDeleted={onDeleteDispatch}
      />
    </div>
  );
}
