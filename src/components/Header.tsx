import {
  BarChart3,
  Database,
  Gift,
  LogOut,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  Table2,
  UserCheck,
} from 'lucide-react';
import { config } from '../config';
import { useAuth } from '../auth/AuthContext';
import { PermissionGuard } from '../auth/PermissionGuard';
import type { DataSourceMeta } from '../types';

export type ActiveTab = 'overview' | 'parties' | 'settings';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  meta?: DataSourceMeta;
  periodLabel: string;
  isFetching: boolean;
  onRefresh: () => void;
}

export function Header({
  activeTab,
  onTabChange,
  meta,
  periodLabel,
  isFetching,
  onRefresh,
}: HeaderProps) {
  const { user, logout } = useAuth();

  const sourceBadgeText = meta
    ? meta.source === 'xlsx'
      ? 'Bundled XLSX'
      : meta.isSampleFallback
        ? 'Sample JSON'
        : 'Live Google Sheet'
    : config.DATA_SOURCE === 'xlsx'
      ? 'Bundled XLSX'
      : 'Apps Script';

  return (
    <header className="no-print sticky top-0 z-30 bg-[#0B1F3A] text-white shadow-md shadow-[#0B1F3A]/15">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Brand + Live Period */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0B1F3A] shadow-xs">
              <Gift className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm sm:text-base font-extrabold tracking-tight text-white">
                  Party Gift Eligibility
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-white ring-1 ring-inset ring-white/25">
                  {periodLabel}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-white/75">
                <span className="inline-flex items-center gap-1">
                  <Database className="h-3 w-3" />
                  {sourceBadgeText}
                </span>
                {meta && (
                  <span className="hidden md:inline">
                    • {meta.rowCount} parties ({meta.tabName})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center Nav Tabs (White Pill Active on Navy) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center rounded-xl bg-white/10 p-1 ring-1 ring-white/15"
          >
            <button
              type="button"
              onClick={() => onTabChange('overview')}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                activeTab === 'overview'
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Overview
            </button>
            <button
              type="button"
              onClick={() => onTabChange('parties')}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                activeTab === 'parties'
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Parties Grid
            </button>
            <PermissionGuard permission="config:edit">
              <button
                type="button"
                onClick={() => onTabChange('settings')}
                className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                  activeTab === 'settings'
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                Config & Access
              </button>
            </PermissionGuard>
          </nav>

          {/* Right Actions (NO Theme Toggle) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isFetching}
              title="Refresh data"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              <span className="hidden xl:inline">Sync</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              title="Print current view"
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white ring-1 ring-white/20 transition hover:bg-white/20"
            >
              <Printer className="h-3.5 w-3.5" />
            </button>

            {user && (
              <div className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[#0B1F3A] shadow-xs">
                {user.role === 'SUPER_ADMIN' ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0B1F3A] shrink-0" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-[#1D4680] shrink-0" />
                )}
                <span className="hidden lg:inline text-xs font-bold text-[#0B1F3A]">
                  {user.displayName}
                </span>
                <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  {user.role === 'SUPER_ADMIN' ? 'Super' : 'Admin'}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="ml-1 rounded p-0.5 text-[#4A6385] transition hover:bg-[#EDF3FC] hover:text-[#0B1F3A]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex md:hidden items-center gap-1.5 pb-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-white text-[#0B1F3A]'
                : 'bg-white/10 text-white/85'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Overview
          </button>
          <button
            type="button"
            onClick={() => onTabChange('parties')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
              activeTab === 'parties'
                ? 'bg-white text-[#0B1F3A]'
                : 'bg-white/10 text-white/85'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Parties Grid
          </button>
          <PermissionGuard permission="config:edit">
            <button
              type="button"
              onClick={() => onTabChange('settings')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-white text-[#0B1F3A]'
                  : 'bg-white/10 text-white/85'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              Config & Access
            </button>
          </PermissionGuard>
        </div>
      </div>
    </header>
  );
}
