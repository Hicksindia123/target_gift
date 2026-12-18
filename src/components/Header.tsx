import {
  BarChart3,
  Database,
  Gift,
  LogOut,
  Moon,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  Table2,
  UserCheck,
} from 'lucide-react';
import { config } from '../config';
import { useAuth } from '../auth/AuthContext';
import { PermissionGuard } from '../auth/PermissionGuard';
import { useTheme } from '../context/ThemeContext';
import type { DataSourceMeta } from '../types';

export type ActiveTab = 'overview' | 'parties' | 'settings';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  meta?: DataSourceMeta;
  isFetching: boolean;
  onRefresh: () => void;
}

export function Header({
  activeTab,
  onTabChange,
  meta,
  isFetching,
  onRefresh,
}: HeaderProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const sourceBadgeText = meta
    ? meta.source === 'xlsx'
      ? 'Bundled XLSX'
      : meta.isSampleFallback
        ? 'Sample JSON (Dev)'
        : 'Live Apps Script'
    : config.DATA_SOURCE === 'xlsx'
      ? 'Bundled XLSX'
      : 'Apps Script';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Brand + Period */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-xs">
              <Gift className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  Party Gift Eligibility
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800">
                  {config.PERIOD_LABEL}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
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

          {/* Center Nav Tabs */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center rounded-xl bg-slate-100/90 p-1 dark:bg-slate-900"
          >
            <button
              type="button"
              onClick={() => onTabChange('overview')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'overview'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Overview
            </button>
            <button
              type="button"
              onClick={() => onTabChange('parties')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'parties'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Parties Grid
            </button>
            <PermissionGuard permission="config:edit">
              <button
                type="button"
                onClick={() => onTabChange('settings')}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'settings'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                Config & Access
              </button>
            </PermissionGuard>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isFetching}
              title="Refresh data"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              title="Print current view"
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle color theme"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            {user && (
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-800 dark:bg-slate-900">
                {user.role === 'SUPER_ADMIN' ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                )}
                <span className="hidden lg:inline text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {user.displayName}
                </span>
                <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {user.role === 'SUPER_ADMIN' ? 'Super' : 'Admin'}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="ml-1 text-slate-400 transition hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex md:hidden items-center gap-1 pb-2.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Overview
          </button>
          <button
            type="button"
            onClick={() => onTabChange('parties')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              activeTab === 'parties'
                ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Parties Grid
          </button>
          <PermissionGuard permission="config:edit">
            <button
              type="button"
              onClick={() => onTabChange('settings')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400'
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
