import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  Database,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { config } from '../config';
import { useAuth } from '../auth/AuthContext';
import { PermissionGuard } from '../auth/PermissionGuard';
import type { DataSourceType, GiftStackingMode, Role } from '../types';

interface SettingsViewProps {
  periodLabel: string;
  stackingPreview: GiftStackingMode;
  onStackingPreviewChange: (mode: GiftStackingMode) => void;
  sourcePreview: DataSourceType;
  onSourcePreviewChange: (source: DataSourceType) => void;
}

export function SettingsView({
  periodLabel,
  stackingPreview,
  onStackingPreviewChange,
  sourcePreview,
  onSourcePreviewChange,
}: SettingsViewProps) {
  const { user, credentialsList, addManagedUser, removeManagedUser } = useAuth();
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<Role>('ADMIN');
  const [userError, setUserError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserError(null);
    const res = addManagedUser({
      username: newUsername,
      displayName: newDisplayName.trim() || newUsername.trim(),
      password: newPassword,
      role: newRole,
    });
    if (!res.ok) {
      setUserError(res.error ?? 'Could not add user.');
    } else {
      setNewUsername('');
      setNewDisplayName('');
      setNewPassword('');
    }
  };

  const handleCopyConfigSnippet = async () => {
    const snippet = `// Update in src/config.ts for a new quarter:\nSPREADSHEET_ID: '${config.SPREADSHEET_ID}',\nTAB_NAME: '${config.TAB_NAME}',\nDATA_SOURCE: '${sourcePreview}',\nPERIOD_LABEL: '${periodLabel}',\nGIFT_STACKING: '${stackingPreview}',`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <PermissionGuard
      permission="config:edit"
      fallback={
        <div className="mx-auto max-w-lg rounded-2xl border border-[#B4CBE8] bg-white p-8 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-[#0B1F3A]" />
          <h2 className="mt-3 text-base font-extrabold text-[#0B1F3A]">
            Super Admin Access Required
          </h2>
          <p className="mt-1 text-xs text-[#4A6385]">
            Only SUPER_ADMIN users can view configuration and manage access roles.
          </p>
        </div>
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="space-y-6"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Active Config & Live Preview */}
          <div className="rounded-2xl border border-[#D0DDF0] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[#0B1F3A]" />
                <h2 className="text-sm font-extrabold text-[#0B1F3A]">
                  Config-Driven Setup (src/config.ts)
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCopyConfigSnippet}
                className="inline-flex items-center gap-1 rounded-lg border border-[#B4CBE8] px-2.5 py-1 text-xs font-bold text-[#0B1F3A] hover:bg-[#F4F7FB]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Snippet'}
              </button>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[#E6EEF8] bg-[#F8FAFD] p-3">
                <dt className="text-[11px] font-bold uppercase text-[#4A6385]">Active Period</dt>
                <dd className="mt-1 font-bold text-[#0B1F3A]">{periodLabel}</dd>
              </div>
              <div className="rounded-xl border border-[#E6EEF8] bg-[#F8FAFD] p-3">
                <dt className="text-[11px] font-bold uppercase text-[#4A6385]">Tab Name</dt>
                <dd className="mt-1 font-mono-num font-bold text-[#0B1F3A]">{config.TAB_NAME}</dd>
              </div>
              <div className="sm:col-span-2 rounded-xl border border-[#E6EEF8] bg-[#F8FAFD] p-3">
                <dt className="text-[11px] font-bold uppercase text-[#4A6385]">Spreadsheet ID</dt>
                <dd className="mt-1 break-all font-mono-num font-semibold text-[#0B1F3A]">
                  {config.SPREADSHEET_ID}
                </dd>
              </div>
            </dl>

            <div className="mt-5 space-y-4 border-t border-[#E6EEF8] pt-4">
              <div>
                <label className="block text-xs font-bold text-[#0B1F3A] mb-1.5">
                  Preview Data Adapter
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['appsScript', 'xlsx'] as const).map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => onSourcePreviewChange(src)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        sourcePreview === src
                          ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                          : 'border-[#C6D6EC] bg-white text-[#0B1F3A] hover:bg-[#F4F7FB]'
                      }`}
                    >
                      {src === 'appsScript' ? 'appsScript (Live / Sample)' : 'xlsx (Bundled Export)'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F3A] mb-1.5">
                  <Layers className="h-3.5 w-3.5 text-[#1D4680]" />
                  Preview GIFT_STACKING Rule
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['supersede', 'additive'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onStackingPreviewChange(mode)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        stackingPreview === mode
                          ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                          : 'border-[#C6D6EC] bg-white text-[#0B1F3A] hover:bg-[#F4F7FB]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* COLUMN_MAP Reference */}
          <div className="rounded-2xl border border-[#D0DDF0] bg-white p-6 shadow-xs">
            <h2 className="text-sm font-extrabold text-[#0B1F3A] mb-1">Active COLUMN_MAP</h2>
            <p className="text-xs text-[#4A6385] mb-4">
              All sheet-shape assumptions live in one config object so column shifts require one
              edit.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(config.COLUMN_MAP).map(([field, col]) => (
                <div
                  key={field}
                  className="flex items-center justify-between rounded-lg border border-[#E6EEF8] bg-[#F8FAFD] px-3 py-2"
                >
                  <span className="font-semibold text-[#1D4680]">{field}</span>
                  <span className="rounded bg-[#0B1F3A] px-2 py-0.5 font-mono-num font-bold text-white">
                    Col {col}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* User & Role Management (SUPER_ADMIN only) */}
        <PermissionGuard permission="users:manage">
          <div className="rounded-2xl border border-[#D0DDF0] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="h-4 w-4 text-[#0B1F3A]" />
              <h2 className="text-sm font-extrabold text-[#0B1F3A]">
                User & Role Management
              </h2>
            </div>
            <p className="text-xs text-[#4A6385] mb-4">
              Manage local session users. Update{' '}
              <code className="font-mono-num font-semibold text-[#0B1F3A]">src/config.ts</code> for
              permanent build-time defaults.
            </p>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-2">
                {credentialsList.map((entry) => {
                  const isSelf = user?.username.toLowerCase() === entry.username.toLowerCase();
                  return (
                    <div
                      key={entry.username}
                      className="flex items-center justify-between rounded-xl border border-[#D0DDF0] bg-[#F8FAFD] px-4 py-2.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#0B1F3A]">
                            {entry.displayName}
                          </span>
                          <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            {entry.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#4A6385]">@{entry.username}</div>
                      </div>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => removeManagedUser(entry.username)}
                        title={isSelf ? 'Cannot delete active session user' : 'Remove user'}
                        className="rounded-lg p-1.5 text-[#4A6385] transition hover:bg-[#EDF3FC] hover:text-[#0B1F3A] disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleAddUser}
                className="lg:col-span-5 space-y-3 rounded-xl border border-[#D0DDF0] bg-[#F8FAFD] p-4"
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B1F3A]">
                  <UserPlus className="h-4 w-4 text-[#0B1F3A]" />
                  Add User (Browser Session)
                </div>
                <input
                  type="text"
                  placeholder="Username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full rounded-lg border border-[#C6D6EC] bg-white px-3 py-1.5 text-xs text-[#0B1F3A]"
                  required
                />
                <input
                  type="text"
                  placeholder="Display Name"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-[#C6D6EC] bg-white px-3 py-1.5 text-xs text-[#0B1F3A]"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#C6D6EC] bg-white px-3 py-1.5 text-xs text-[#0B1F3A]"
                  required
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as Role)}
                  className="w-full rounded-lg border border-[#C6D6EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A]"
                >
                  <option value="ADMIN">ADMIN (Operations)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN (Full Access)</option>
                </select>
                {userError && <p className="text-xs font-semibold text-[#0B1F3A]">{userError}</p>}
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#0B1F3A] px-3 py-2 text-xs font-bold text-white hover:bg-[#133566]"
                >
                  Add User
                </button>
              </form>
            </div>
          </div>
        </PermissionGuard>
      </motion.div>
    </PermissionGuard>
  );
}
