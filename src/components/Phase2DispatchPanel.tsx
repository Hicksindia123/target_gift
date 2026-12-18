import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, PackageCheck, Send, Trash2, Truck } from 'lucide-react';
import { config } from '../config';
import { useAuth } from '../auth/AuthContext';
import { PermissionGuard } from '../auth/PermissionGuard';
import { deletePhase2Dispatch, submitPhase2Dispatch } from '../data/adapters';
import type { DispatchRecord, DispatchStatus, PartyRecord } from '../types';

interface Phase2DispatchPanelProps {
  party: PartyRecord;
  existingRecord?: DispatchRecord;
  onSaved?: (record: DispatchRecord) => void;
  onDeleted?: (partyId: string) => void;
}

/**
 * Gift Dispatch & Delivery Tracking Form.
 * Records whether a gift has been sent (`giftSent`) and delivered (`delivered`)
 * to both the "Dispatches" sheet and columns X..AC of the "Data" sheet via Apps Script doPost.
 */
export function Phase2DispatchPanel({
  party,
  existingRecord,
  onSaved,
  onDeleted,
}: Phase2DispatchPanelProps) {
  const { user } = useAuth();
  const enabled = config.ENABLE_PHASE_2_DISPATCH;
  const isEligible = party.eligibility.tier !== 'NONE';

  const [giftSent, setGiftSent] = useState<boolean>(
    existingRecord?.giftSent ??
      (existingRecord?.status === 'dispatched' || existingRecord?.status === 'delivered')
  );
  const [delivered, setDelivered] = useState<boolean>(
    existingRecord?.delivered ?? existingRecord?.status === 'delivered'
  );
  const [docketNo, setDocketNo] = useState(existingRecord?.docketNo ?? '');
  const [challanNo, setChallanNo] = useState(existingRecord?.challanNo ?? '');
  const [dispatchDate, setDispatchDate] = useState(
    existingRecord?.dispatchDate ?? new Date().toISOString().slice(0, 10)
  );
  const [courier, setCourier] = useState(existingRecord?.courier ?? '');
  const [notes, setNotes] = useState(existingRecord?.notes ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setGiftSent(
      existingRecord?.giftSent ??
        (existingRecord?.status === 'dispatched' || existingRecord?.status === 'delivered')
    );
    setDelivered(existingRecord?.delivered ?? existingRecord?.status === 'delivered');
    setDocketNo(existingRecord?.docketNo ?? '');
    setChallanNo(existingRecord?.challanNo ?? '');
    setDispatchDate(existingRecord?.dispatchDate ?? new Date().toISOString().slice(0, 10));
    setCourier(existingRecord?.courier ?? '');
    setNotes(existingRecord?.notes ?? '');
  }, [party.id, existingRecord]);

  const derivedStatus: DispatchStatus = delivered
    ? 'delivered'
    : giftSent
      ? 'dispatched'
      : 'pending';

  const handleToggleGiftSent = (checked: boolean) => {
    setGiftSent(checked);
    if (!checked) {
      setDelivered(false);
    }
  };

  const handleToggleDelivered = (checked: boolean) => {
    setDelivered(checked);
    if (checked) {
      setGiftSent(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enabled || !user) return;

    setSubmitting(true);
    setFeedback(null);
    const record: DispatchRecord = {
      partyId: party.id,
      rowNumber: party.rowNumber,
      partyName: party.partyName,
      giftSent,
      delivered,
      docketNo: docketNo.trim(),
      challanNo: challanNo.trim(),
      dispatchDate,
      courier: courier.trim(),
      notes: notes.trim(),
      status: derivedStatus,
      markedBy: user.username,
      role: user.role,
      timestamp: new Date().toISOString(),
    };

    try {
      const res = await submitPhase2Dispatch(record);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok && onSaved) onSaved(record);
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to save dispatch.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!enabled || !onDeleted) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await deletePhase2Dispatch(party.id, party.rowNumber, party.partyName);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) onDeleted(party.id);
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to delete dispatch.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <PackageCheck className="h-4 w-4 text-slate-500 dark:text-slate-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Gift Dispatch & Delivery Tracking
          </h4>
        </div>
        {!enabled ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800">
            <Lock className="h-3 w-3" />
            Dispatch Disabled in config.ts
          </span>
        ) : (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
              derivedStatus === 'delivered'
                ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800'
                : derivedStatus === 'dispatched'
                  ? 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800'
                  : 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
            }`}
          >
            {derivedStatus === 'delivered'
              ? 'Delivered ✓'
              : derivedStatus === 'dispatched'
                ? 'Gift Sent (In Transit)'
                : 'Not Sent Yet'}
          </span>
        )}
      </div>

      {!isEligible && (
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Party is not yet eligible for a gift. Dispatch recording unlocks once Standard or
          Alternate tier is reached.
        </p>
      )}

      <PermissionGuard
        permission="dispatch:write"
        fallback={
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your role does not have dispatch write permissions.
          </p>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Quick Yes/No Toggles for Gift Sent & Delivered */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                !enabled || !isEligible
                  ? 'cursor-not-allowed opacity-60 border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  : giftSent
                    ? 'cursor-pointer border-sky-300 bg-sky-50/70 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200'
                    : 'cursor-pointer border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-sky-500" />
                Gift Sent to Party?
              </span>
              <input
                type="checkbox"
                disabled={!enabled || !isEligible}
                checked={giftSent}
                onChange={(e) => handleToggleGiftSent(e.target.checked)}
                className="h-4 w-4 rounded accent-sky-600"
              />
            </label>

            <label
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                !enabled || !isEligible
                  ? 'cursor-not-allowed opacity-60 border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  : delivered
                    ? 'cursor-pointer border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'cursor-pointer border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Delivered to Party?
              </span>
              <input
                type="checkbox"
                disabled={!enabled || !isEligible}
                checked={delivered}
                onChange={(e) => handleToggleDelivered(e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Docket No
              </label>
              <input
                type="text"
                disabled={!enabled || !isEligible}
                value={docketNo}
                onChange={(e) => setDocketNo(e.target.value)}
                placeholder="e.g. DKT-88421"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Challan No
              </label>
              <input
                type="text"
                disabled={!enabled || !isEligible}
                value={challanNo}
                onChange={(e) => setChallanNo(e.target.value)}
                placeholder="e.g. CHL-2026-091"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Dispatch Date
              </label>
              <input
                type="date"
                disabled={!enabled || !isEligible}
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Courier / Transport
              </label>
              <input
                type="text"
                disabled={!enabled || !isEligible}
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                placeholder="BlueDart / Delhivery"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Notes
              </label>
              <input
                type="text"
                disabled={!enabled || !isEligible}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Recipient name, POD reference, or remarks"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Audit stamp:{' '}
              <strong className="text-slate-700 dark:text-slate-300">{user?.username}</strong> (
              {user?.role})
              {existingRecord?.timestamp && (
                <span>
                  {' '}
                  • Last saved {new Date(existingRecord.timestamp).toLocaleDateString('en-IN')}
                </span>
              )}
            </span>

            <div className="flex items-center gap-2">
              <PermissionGuard permission="dispatch:delete">
                {existingRecord && onDeleted && (
                  <button
                    type="button"
                    disabled={!enabled || submitting}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </PermissionGuard>
              <button
                type="submit"
                disabled={!enabled || !isEligible || submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Saving...' : 'Save Response'}
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                feedback.ok
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </form>
      </PermissionGuard>
    </div>
  );
}
