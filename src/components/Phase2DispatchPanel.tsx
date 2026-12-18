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
    if (!checked) setDelivered(false);
  };

  const handleToggleDelivered = (checked: boolean) => {
    setDelivered(checked);
    if (checked) setGiftSent(true);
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
    <div className="rounded-xl border border-[#B4CBE8] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <PackageCheck className="h-4 w-4 text-[#0B1F3A]" />
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
            Gift Dispatch & Delivery Tracking
          </h4>
        </div>
        {!enabled ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#B4CBE8] bg-[#F4F7FB] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4680]">
            <Lock className="h-3 w-3" />
            Dispatch Disabled in config.ts
          </span>
        ) : (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              derivedStatus === 'delivered'
                ? 'bg-[#0B1F3A] text-white'
                : derivedStatus === 'dispatched'
                  ? 'bg-[#DCE7F7] text-[#0B1F3A] ring-1 ring-[#89ACDA]'
                  : 'bg-[#F4F7FB] text-[#4A6385] ring-1 ring-[#D0DDF0]'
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
        <p className="mb-3 text-xs text-[#4A6385]">
          Party is not yet eligible for a gift. Dispatch recording unlocks once Standard or
          Alternate tier is reached.
        </p>
      )}

      <PermissionGuard
        permission="dispatch:write"
        fallback={
          <p className="text-xs text-[#4A6385]">
            Your role does not have dispatch write permissions.
          </p>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                !enabled || !isEligible
                  ? 'cursor-not-allowed opacity-55 border-[#D0DDF0] bg-[#F8FAFD] text-[#4A6385]'
                  : giftSent
                    ? 'cursor-pointer border-[#0B1F3A] bg-[#EDF3FC] text-[#0B1F3A]'
                    : 'cursor-pointer border-[#C6D6EC] bg-white text-[#0B1F3A] hover:bg-[#F4F7FB]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#0B1F3A]" />
                Gift Sent to Party?
              </span>
              <input
                type="checkbox"
                disabled={!enabled || !isEligible}
                checked={giftSent}
                onChange={(e) => handleToggleGiftSent(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0B1F3A]"
              />
            </label>

            <label
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                !enabled || !isEligible
                  ? 'cursor-not-allowed opacity-55 border-[#D0DDF0] bg-[#F8FAFD] text-[#4A6385]'
                  : delivered
                    ? 'cursor-pointer border-[#0B1F3A] bg-[#0B1F3A] text-white'
                    : 'cursor-pointer border-[#C6D6EC] bg-white text-[#0B1F3A] hover:bg-[#F4F7FB]'
              }`}
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Delivered to Party?
              </span>
              <input
                type="checkbox"
                disabled={!enabled || !isEligible}
                checked={delivered}
                onChange={(e) => handleToggleDelivered(e.target.checked)}
                className="h-4 w-4 rounded accent-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-bold text-[#1D4680] mb-1">
                Docket No
              </label>
              <input
                type="text"
                disabled={!enabled || !isEligible}
                value={docketNo}
                onChange={(e) => setDocketNo(e.target.value)}
                placeholder="e.g. DKT-88421"
                className="w-full rounded-lg border border-[#C6D6EC] bg-[#F8FAFD] px-2.5 py-1.5 text-xs text-[#0B1F3A] disabled:cursor-not-allowed disabled:opacity-60 focus:border-[#0B1F3A] focus:bg-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1D4680] mb-1">
                Challan No
              </label>
              <input
                type="text"
                disabled={!enabled || !isEligible}
                value={challanNo}
                onChange={(e) => setChallanNo(e.target.value)}
                placeholder="e.g. CHL-2026-091"
                className="w-full rounded-lg border border-[#C6D6EC] bg-[#F8FAFD] px-2.5 py-1.5 text-xs text-[#0B1F3A] disabled:cursor-not-allowed disabled:opacity-60 focus:border-[#0B1F3A] focus:bg-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1D4680] mb-1">
                Dispatch Date
              </label>
              <input
                type="date"
                disabled={!enabled || !isEligible}
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
                className="w-full rounded-lg border border-[#C6D6EC] bg-[#F8FAFD] px-2.5 py-1.5 text-xs text-[#0B1F3A] disabled:cursor-not-allowed disabled:opacity-60 focus:border-[#0B1F3A] focus:bg-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#1D4680] mb-1">
                Courier / Transport
              </label>
              <input
                type="text"
                disabled={!enabled || !isEligible}
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                placeholder="BlueDart / Delhivery"
                className="w-full rounded-lg border border-[#C6D6EC] bg-[#F8FAFD] px-2.5 py-1.5 text-xs text-[#0B1F3A] disabled:cursor-not-allowed disabled:opacity-60 focus:border-[#0B1F3A] focus:bg-white outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-[#1D4680] mb-1">
                Notes
              </label>
              <input
                type="text"
                disabled={!enabled || !isEligible}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Recipient name, POD reference, or remarks"
                className="w-full rounded-lg border border-[#C6D6EC] bg-[#F8FAFD] px-2.5 py-1.5 text-xs text-[#0B1F3A] disabled:cursor-not-allowed disabled:opacity-60 focus:border-[#0B1F3A] focus:bg-white outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-[#4A6385]">
              Audit stamp: <strong className="text-[#0B1F3A]">{user?.username}</strong> (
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
                    className="inline-flex items-center gap-1 rounded-lg border border-[#0B1F3A] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0B1F3A] hover:bg-[#F4F7FB] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </PermissionGuard>
              <button
                type="submit"
                disabled={!enabled || !isEligible || submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#133566] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Saving...' : 'Save Response'}
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                feedback.ok
                  ? 'border-[#B4CBE8] bg-[#EDF3FC] text-[#0B1F3A]'
                  : 'border-[#0B1F3A] bg-[#F4F7FB] text-[#0B1F3A]'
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
