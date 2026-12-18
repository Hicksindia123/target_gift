import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Gift,
  Lock,
  ShieldCheck,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { config } from '../config';
import { fetchSheetPeriodMeta } from '../data/adapters';

export function LoginGate() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Automatically resolves the live Sheet's period whenever config.SPREADSHEET_ID changes
  const { data: sheetMeta, isLoading: metaLoading } = useQuery({
    queryKey: ['sheetPeriodMeta', config.SPREADSHEET_ID, config.DATA_SOURCE],
    queryFn: () => fetchSheetPeriodMeta(),
    staleTime: 5 * 60 * 1000,
  });

  const activePeriod = sheetMeta?.periodLabel || config.PERIOD_LABEL;
  const activeSheetIdShort =
    config.SPREADSHEET_ID && !config.SPREADSHEET_ID.includes('REPLACE_WITH')
      ? `${config.SPREADSHEET_ID.slice(0, 6)}…${config.SPREADSHEET_ID.slice(-6)}`
      : 'Local Sample';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = login(username, password);
    if (!result.ok) {
      setError(result.error ?? 'Authentication failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] px-4 py-8 sm:px-6 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="w-full max-w-4xl overflow-hidden rounded-3xl border border-[#D0DDF0] bg-white shadow-2xl shadow-[#0B1F3A]/10 grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left Navy Hero Panel */}
        <div className="lg:col-span-5 bg-[#0B1F3A] text-white p-8 flex flex-col justify-between relative overflow-hidden">
          {/* Crisp architectural grid pattern in white */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#0B1F3A] shadow-sm">
                <Gift className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">
                  Executive Portal
                </div>
                <h1 className="text-lg font-extrabold tracking-tight text-white">
                  Party Gift Eligibility
                </h1>
              </div>
            </div>

            {/* Live Sheet-Synced Period Card */}
            <div className="mt-7 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/75">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Active Period
                </span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
                  {sheetMeta?.isLive ? 'Live Sheet' : 'Configured'}
                </span>
              </div>

              <div className="mt-2">
                {metaLoading ? (
                  <div className="h-7 w-40 animate-pulse rounded-md bg-white/20" />
                ) : (
                  <div className="text-2xl font-extrabold tracking-tight text-white">
                    {activePeriod}
                  </div>
                )}
              </div>

              <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-white/75">
                <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-mono-num">
                  {sheetMeta?.spreadsheetName
                    ? `${sheetMeta.spreadsheetName} (${activeSheetIdShort})`
                    : `Sheet: ${activeSheetIdShort}`}
                </span>
              </div>
            </div>

            {/* Capability Highlights */}
            <ul className="mt-7 space-y-3 text-xs text-white/85">
              <li className="flex items-start gap-2.5">
                <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                <span>Automated Standard, DMT-102 & Alternate gift tier eligibility</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                <span>State & city payout drilldowns with next-unlock gap analysis</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                <span>Real-time gift dispatch & delivery confirmation sync</span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 mt-8 pt-4 border-t border-white/15 flex items-center gap-2 text-[11px] text-white/70">
            <ShieldCheck className="h-4 w-4 shrink-0 text-white" />
            <span>Authorized Operations & Management Access</span>
          </div>
        </div>

        {/* Right Crisp White Sign-In Form */}
        <div className="lg:col-span-7 bg-white p-8 sm:p-10 flex flex-col justify-center">
          <div className="max-w-sm w-full mx-auto">
            <div className="mb-7">
              <span className="inline-flex items-center rounded-full bg-[#EDF3FC] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B1F3A]">
                Secure Sign In
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                Welcome back
              </h2>
              <p className="mt-1 text-xs text-[#4A6385]">
                Enter your assigned credentials to access the{' '}
                <span className="font-semibold text-[#0B1F3A]">{activePeriod}</span> dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#1D4680] mb-1.5"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full rounded-xl border border-[#C6D6EC] bg-[#F8FAFD] px-3.5 py-2.5 text-sm text-[#0B1F3A] placeholder:text-[#7D94B5] outline-none transition focus:border-[#0B1F3A] focus:bg-white focus:ring-2 focus:ring-[#0B1F3A]/15"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#1D4680] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#C6D6EC] bg-[#F8FAFD] px-3.5 py-2.5 pr-10 text-sm text-[#0B1F3A] placeholder:text-[#7D94B5] outline-none transition focus:border-[#0B1F3A] focus:bg-white focus:ring-2 focus:ring-[#0B1F3A]/15"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#647D9F] hover:text-[#0B1F3A]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-[#0B1F3A] bg-[#F4F7FB] px-3.5 py-2.5 text-xs font-semibold text-[#0B1F3A]">
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#0B1F3A]" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="mt-2 w-full flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-3 text-sm font-bold text-white shadow-md shadow-[#0B1F3A]/20 transition hover:bg-[#133566] active:scale-[0.99]"
              >
                <Lock className="h-4 w-4" />
                Sign In to Portal
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
