import { useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { Header, type ActiveTab } from './components/Header';
import { LoginGate } from './components/LoginGate';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PartyDetailModal } from './components/PartyDetailModal';
import { PartyTable } from './components/PartyTable';
import { SettingsView } from './components/SettingsView';
import { DashboardSkeleton, EmptyState, ErrorState } from './components/StateViews';
import { config } from './config';
import { fetchSheetPeriodMeta, getDataAdapter } from './data/adapters';
import { evaluateParties } from './data/rowMapper';
import type {
  DataSourceType,
  DispatchRecord,
  GiftStackingMode,
  PartyRecord,
  Tier,
} from './types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function DashboardShell() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [tierFilter, setTierFilter] = useState<Tier | 'ALL'>('ALL');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [stackingPreview, setStackingPreview] = useState<GiftStackingMode>(
    config.GIFT_STACKING
  );
  const [sourcePreview, setSourcePreview] = useState<DataSourceType>(config.DATA_SOURCE);
  const [dispatchOverrides, setDispatchOverrides] = useState<
    Record<string, DispatchRecord | null>
  >({});

  const { data: periodMeta } = useQuery({
    queryKey: ['sheetPeriodMeta', config.SPREADSHEET_ID, sourcePreview],
    queryFn: () => fetchSheetPeriodMeta(sourcePreview),
    staleTime: 5 * 60 * 1000,
  });

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['partyData', config.SPREADSHEET_ID, sourcePreview],
    queryFn: () => getDataAdapter(sourcePreview).load(),
    enabled: Boolean(user),
    staleTime: 5 * 60 * 1000,
  });

  const activePeriodLabel =
    data?.meta.periodLabel || periodMeta?.periodLabel || config.PERIOD_LABEL;

  const dispatchMap = useMemo<Record<string, DispatchRecord>>(() => {
    const merged: Record<string, DispatchRecord> = { ...(data?.dispatches ?? {}) };
    for (const [partyId, override] of Object.entries(dispatchOverrides)) {
      if (override === null) {
        delete merged[partyId];
      } else {
        merged[partyId] = override;
      }
    }
    return merged;
  }, [data?.dispatches, dispatchOverrides]);

  const evaluatedParties = useMemo<PartyRecord[]>(() => {
    if (!data?.parties) return [];
    return evaluateParties(data.parties, { giftStacking: stackingPreview });
  }, [data?.parties, stackingPreview]);

  const selectedParty = useMemo(() => {
    if (!selectedPartyId) return null;
    return evaluatedParties.find((p) => p.id === selectedPartyId) ?? null;
  }, [evaluatedParties, selectedPartyId]);

  if (!user) {
    return <LoginGate />;
  }

  const handleSelectTierFromOverview = (tier: Tier) => {
    setTierFilter(tier);
    setActiveTab('parties');
  };

  const handleSaveDispatch = (record: DispatchRecord) => {
    setDispatchOverrides((prev) => ({ ...prev, [record.partyId]: record }));
  };

  const handleDeleteDispatch = (partyId: string) => {
    setDispatchOverrides((prev) => ({ ...prev, [partyId]: null }));
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#0B1F3A]">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        meta={data?.meta}
        periodLabel={activePeriodLabel}
        isFetching={isFetching}
        onRefresh={() => refetch()}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-5">
        {/* Print Header */}
        <div className="hidden print-only mb-4 border-b border-[#B4CBE8] pb-2">
          <h1 className="text-lg font-extrabold text-[#0B1F3A]">
            Party Gift Eligibility Report — {activePeriodLabel}
          </h1>
          <p className="text-xs text-[#4A6385]">
            Generated: {new Date().toLocaleString('en-IN')} • {evaluatedParties.length} parties
          </p>
        </div>

        {/* Sample Fallback Notice */}
        {data?.meta.isSampleFallback && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B4CBE8] bg-white px-4 py-2.5 text-xs text-[#0B1F3A]">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-[#1D4680]" />
              <span>
                Running on bundled{' '}
                <code className="font-mono-num font-bold">/data/sample.json</code>. Set your Google
                Sheet <code className="font-mono-num font-bold">SPREADSHEET_ID</code> in{' '}
                <code className="font-mono-num font-bold">src/config.ts</code> to connect live.
              </span>
            </div>
            {stackingPreview !== config.GIFT_STACKING && (
              <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[11px] font-bold text-white">
                Previewing stacking: {stackingPreview}
              </span>
            )}
          </div>
        )}

        {isLoading ? (
          <DashboardSkeleton />
        ) : isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : evaluatedParties.length === 0 ? (
          <EmptyState
            title="No party rows found"
            description={`The "${data?.meta.tabName ?? config.TAB_NAME}" tab returned 0 party rows. Verify COLUMN_MAP and TAB_NAME in src/config.ts.`}
            actionLabel="Retry Fetch"
            onAction={() => refetch()}
          />
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewDashboard
                parties={evaluatedParties}
                dispatchMap={dispatchMap}
                periodLabel={activePeriodLabel}
                onSelectTierFilter={handleSelectTierFromOverview}
                onSelectParty={(p) => setSelectedPartyId(p.id)}
              />
            )}

            {activeTab === 'parties' && (
              <PartyTable
                parties={evaluatedParties}
                periodLabel={activePeriodLabel}
                tierFilter={tierFilter}
                onTierFilterChange={setTierFilter}
                onSelectParty={(p) => setSelectedPartyId(p.id)}
                dispatchMap={dispatchMap}
                onSaveDispatch={handleSaveDispatch}
                onDeleteDispatch={handleDeleteDispatch}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                periodLabel={activePeriodLabel}
                stackingPreview={stackingPreview}
                onStackingPreviewChange={setStackingPreview}
                sourcePreview={sourcePreview}
                onSourcePreviewChange={setSourcePreview}
              />
            )}
          </>
        )}
      </main>

      <PartyDetailModal
        party={selectedParty}
        dispatchRecord={selectedParty ? dispatchMap[selectedParty.id] : undefined}
        onSaveDispatch={handleSaveDispatch}
        onDeleteDispatch={handleDeleteDispatch}
        onClose={() => setSelectedPartyId(null)}
      />
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <DashboardShell />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
