import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-[#D6E1F0] bg-white p-5"
          >
            <div className="h-3 w-24 rounded bg-[#E6EEF8]" />
            <div className="mt-4 h-7 w-32 rounded bg-[#E6EEF8]" />
            <div className="mt-3 h-2 w-full rounded bg-[#F4F7FB]" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-xl border border-[#D6E1F0] bg-white p-4"
          >
            <div className="h-3 w-20 rounded bg-[#E6EEF8]" />
            <div className="mt-3 h-6 w-14 rounded bg-[#E6EEF8]" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-80 rounded-2xl border border-[#D6E1F0] bg-white p-5" />
        <div className="h-80 rounded-2xl border border-[#D6E1F0] bg-white p-5" />
      </div>
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  error: Error | unknown;
  onRetry: () => void;
}) {
  const message =
    error instanceof Error ? error.message : 'Unable to load party eligibility data.';

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-[#B4CBE8] bg-white p-8 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#EDF3FC] text-[#0B1F3A]">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="text-base font-bold text-[#0B1F3A]">
        Failed to Load Data
      </h2>
      <p className="mt-2 text-sm text-[#4A6385]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#133566]"
      >
        <RefreshCw className="h-4 w-4" />
        Retry Fetch
      </button>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#B4CBE8] bg-white p-10 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#EDF3FC] text-[#1D4680]">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#0B1F3A]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-xs text-[#4A6385]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center rounded-lg border border-[#B4CBE8] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] transition hover:bg-[#F4F7FB]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
