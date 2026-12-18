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
  stackingPreview: GiftStackingMode;
  onStackingPreviewChange: (mode: GiftStackingMode) => void;
  sourcePreview: DataSourceType;
  onSourcePreviewChange: (source: DataSourceType) => void;
}

export function SettingsView({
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
    const snippet = `// Update in src/config.ts for a new quarter:\nSPREADSHEET_ID: '${config.SPREADSHEET_ID}',\nTAB_NAME: '${config.TAB_NAME}',\nDATA_SOURCE: '${sourcePreview}',\nPERIOD_LABEL: '${config.PERIOD_LABEL}',\nGIFT_STACKING: '${stackingPreview}',`;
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
        <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-white p-8 text-center dark:border-amber-900/60 dark:bg-slate-900">
          <ShieldAlert className="mx-auto h-8 w-8 text-amber-500" />
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            Super Admin Access Required
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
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
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-sky-500" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Config-Driven Setup (src/config.ts)
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCopyConfigSnippet}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Snippet'}
              </button>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <dt className="text-[11px] font-semibold uppercase text-slate-400">Period Label</dt>
                <dd className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {config.PERIOD_LABEL}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <dt className="text-[11px] font-semibold uppercase text-slate-400">Tab Name</dt>
                <dd className="mt-1 font-mono-num font-semibold text-slate-900 dark:text-white">
                  {config.TAB_NAME}
                </dd>
              </div>
              <div className="sm:col-span-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <dt className="text-[11px] font-semibold uppercase text-slate-400">
                  Spreadsheet ID
                </dt>
                <dd className="mt-1 break-all font-mono-num text-slate-900 dark:text-white">
                  {config.SPREADSHEET_ID}
                </dd>
              </div>
            </dl>

            {/* Runtime preview toggles */}
            <div className="mt-5 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Preview Data Adapter
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['appsScript', 'xlsx'] as const).map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => onSourcePreviewChange(src)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        sourcePreview === src
                          ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {src === 'appsScript' ? 'appsScript (Live / Sample)' : 'xlsx (Bundled Export)'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  <Layers className="h-3.5 w-3.5 text-violet-500" />
                  Preview GIFT_STACKING Rule
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['supersede', 'additive'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onStackingPreviewChange(mode)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        stackingPreview === mode
                          ? 'border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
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
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
              Active COLUMN_MAP
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              All sheet-shape assumptions live in one config object so column shifts require one edit.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(config.COLUMN_MAP).map(([field, col]) => (
                <div
                  key={field}
                  className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <span className="font-medium text-slate-600 dark:text-slate-300">{field}</span>
                  <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono-num font-bold text-slate-900 dark:bg-slate-700 dark:text-white">
                    Col {col}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* User & Role Management (SUPER_ADMIN only) */}
        <PermissionGuard permission="users:manage">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="h-4 w-4 text-violet-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                User & Role Management
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Manage local session users. Update <code className="font-mono-num">src/config.ts</code>{' '}
              for permanent build-time defaults.
            </p>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-2">
                {credentialsList.map((entry) => {
                  const isSelf =
                    user?.username.toLowerCase() === entry.username.toLowerCase();
                  return (
                    <div
                      key={entry.username}
                      className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {entry.displayName}
                          </span>
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                            {entry.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          @{entry.username}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => removeManagedUser(entry.username)}
                        title={isSelf ? 'Cannot delete active session user' : 'Remove user'}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddUser} className="lg:col-span-5 space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <UserPlus className="h-4 w-4 text-sky-500" />
                  Add User (Browser Session)
                </div>
                <input
                  type="text"
                  placeholder="Username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  required
                />
                <input
                  type="text"
                  placeholder="Display Name"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  required
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as Role)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="ADMIN">ADMIN (Operations)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN (Full Access)</option>
                </select>
                {userError && <p className="text-xs text-rose-500">{userError}</p>}
                <button
                  type="submit"
                  className="w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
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
