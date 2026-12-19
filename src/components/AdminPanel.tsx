import { useState } from 'react';
import {
  Download,
  Flag,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { downloadTextFile, formatRelativeDate } from '../services/storage';
import type {
  ProviderZone,
  SubdomainEntry,
  SubdomainStatus,
  User,
  WorkspaceSettings,
  WorkspaceState,
} from '../types';

interface AdminPanelProps {
  workspace: WorkspaceState;
  currentUserId: string;
  onToggleUserStatus: (userId: string) => void;
  onToggleUserRole: (userId: string) => void;
  onModerateSubdomain: (subdomainId: string, status: SubdomainStatus, adminNote?: string) => void;
  onDeleteSubdomain: (subdomainId: string) => void;
  onToggleProvider: (providerId: string) => void;
  onAddProvider: (payload: {
    name: string;
    suffix: string;
    maintainer: string;
    officialUrl: string;
    description: string;
    isDemoZone: boolean;
  }) => { ok: boolean; error?: string };
  onUpdateSettings: (next: Partial<WorkspaceSettings>) => void;
  onResetWorkspace: () => void;
}

type AdminSection = 'subdomains' | 'users' | 'providers' | 'settings';

export function AdminPanel({
  workspace,
  currentUserId,
  onToggleUserStatus,
  onToggleUserRole,
  onModerateSubdomain,
  onDeleteSubdomain,
  onToggleProvider,
  onAddProvider,
  onUpdateSettings,
  onResetWorkspace,
}: AdminPanelProps) {
  const [section, setSection] = useState<AdminSection>('subdomains');
  const [confirmDeleteSub, setConfirmDeleteSub] = useState<SubdomainEntry | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Add provider form
  const [provName, setProvName] = useState('');
  const [provSuffix, setProvSuffix] = useState('');
  const [provMaintainer, setProvMaintainer] = useState('');
  const [provUrl, setProvUrl] = useState('');
  const [provDesc, setProvDesc] = useState('');
  const [provIsDemo, setProvIsDemo] = useState(true);
  const [provError, setProvError] = useState<string | null>(null);

  // Reserved keyword input
  const [newKeyword, setNewKeyword] = useState('');

  const userMap = new Map<string, User>(workspace.users.map((u) => [u.id, u]));
  const providerMap = new Map<string, ProviderZone>(workspace.providers.map((p) => [p.id, p]));

  const handleAddProvider = (event: React.FormEvent) => {
    event.preventDefault();
    setProvError(null);
    const res = onAddProvider({
      name: provName.trim(),
      suffix: provSuffix.trim().toLowerCase().replace(/^\.+/, ''),
      maintainer: provMaintainer.trim() || 'Custom Operator',
      officialUrl: provUrl.trim() || 'https://desec.io',
      description: provDesc.trim() || 'Custom free subdomain provider zone.',
      isDemoZone: provIsDemo,
    });
    if (!res.ok) {
      setProvError(res.error ?? 'Could not add provider.');
      return;
    }
    setProvName('');
    setProvSuffix('');
    setProvMaintainer('');
    setProvUrl('');
    setProvDesc('');
  };

  const handleAddKeyword = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = newKeyword.trim().toLowerCase();
    if (!cleaned || !/^[a-z0-9-]+$/.test(cleaned)) return;
    if (workspace.settings.reservedKeywords.includes(cleaned)) {
      setNewKeyword('');
      return;
    }
    onUpdateSettings({
      reservedKeywords: [...workspace.settings.reservedKeywords, cleaned].sort(),
    });
    setNewKeyword('');
  };

  const handleRemoveKeyword = (word: string) => {
    onUpdateSettings({
      reservedKeywords: workspace.settings.reservedKeywords.filter((w) => w !== word),
    });
  };

  const handleExportFullWorkspace = () => {
    const safeClone = {
      ...workspace,
      users: workspace.users.map(({ passwordHash: _omitted, ...rest }) => rest),
    };
    downloadTextFile(
      `nexdomain-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(safeClone, null, 2)
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Summary Strip */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[#1E2D4F] rounded-xl border border-[#1E2D4F] bg-[#0A1122] sm:grid-cols-4 sm:divide-y-0">
        <div className="p-4">
          <p className="font-mono text-2xl font-medium tabular-nums text-white">
            {workspace.users.length}
          </p>
          <p className="mt-0.5 text-xs text-[#94A3B8]">Local Accounts</p>
        </div>
        <div className="p-4">
          <p className="font-mono text-2xl font-medium tabular-nums text-white">
            {workspace.subdomains.length}
          </p>
          <p className="mt-0.5 text-xs text-[#94A3B8]">Total Drafts</p>
        </div>
        <div className="p-4">
          <p className="font-mono text-2xl font-medium tabular-nums text-white">
            {workspace.providers.filter((p) => p.enabled).length}
          </p>
          <p className="mt-0.5 text-xs text-[#94A3B8]">Enabled Providers</p>
        </div>
        <div className="p-4">
          <p className="font-mono text-2xl font-medium tabular-nums text-[#FBBF24]">
            {workspace.subdomains.filter((s) => s.status === 'flagged').length}
          </p>
          <p className="mt-0.5 text-xs text-[#94A3B8]">Flagged Drafts</p>
        </div>
      </div>

      {/* Section tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2D4F] pb-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#1E2D4F] bg-[#0A1122] p-1">
          {(
            [
              { id: 'subdomains', label: 'Draft Moderation' },
              { id: 'users', label: 'Users' },
              { id: 'providers', label: 'Provider Registry' },
              { id: 'settings', label: 'Policy & Data' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                section === tab.id ? 'bg-[#131E3A] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#94A3B8]">
          External DNS API: <span className="text-[#FBBF24]">Not Authorized (Local Mode)</span>
        </p>
      </div>

      {/* Draft Moderation Table */}
      {section === 'subdomains' && (
        <div className="overflow-x-auto rounded-xl border border-[#1E2D4F] bg-[#0E172E]">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[#1E2D4F] bg-[#0A1122] text-xs font-medium text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3">Hostname</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Record</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2D4F]/70">
              {workspace.subdomains.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#94A3B8]">
                    No subdomain drafts exist in this workspace.
                  </td>
                </tr>
              ) : (
                workspace.subdomains.map((sub) => {
                  const owner = userMap.get(sub.userId);
                  const prov = providerMap.get(sub.providerId);
                  return (
                    <tr key={sub.id} className="transition-colors hover:bg-[#131E3A]/40">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-medium text-[#F1F5F9]">{sub.fqdn}</p>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {prov?.name ?? sub.providerId} · Updated {formatRelativeDate(sub.updatedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#CBD5E1]">
                        {owner?.name ?? 'Unknown User'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#94A3B8]">
                        {sub.recordType} &rarr; {sub.targetValue}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Moderation status for ${sub.fqdn}`}
                          value={sub.status}
                          onChange={(e) =>
                            onModerateSubdomain(sub.id, e.target.value as SubdomainStatus)
                          }
                          className="rounded-md border border-[#1E2D4F] bg-[#060B18] px-2.5 py-1.5 text-xs text-[#E2E8F0] focus:border-[#3B82F6] focus:outline-none"
                        >
                          <option value="draft">Local Draft</option>
                          <option value="ready_for_export">Ready for Export</option>
                          <option value="pending_auth">Pending External Auth</option>
                          <option value="flagged">Flagged</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onModerateSubdomain(
                                sub.id,
                                sub.status === 'flagged' ? 'draft' : 'flagged'
                              )
                            }
                            className="rounded-md border border-[#1E2D4F] p-1.5 text-[#CBD5E1] hover:bg-[#131E3A] hover:text-[#FBBF24]"
                            title={sub.status === 'flagged' ? 'Clear flag' : 'Flag draft'}
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSub(sub)}
                            className="rounded-md border border-[#1E2D4F] p-1.5 text-[#CBD5E1] hover:border-[#DC2626]/50 hover:bg-[#DC2626]/10 hover:text-[#F87171]"
                            title="Delete draft"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Users Table */}
      {section === 'users' && (
        <div className="overflow-x-auto rounded-xl border border-[#1E2D4F] bg-[#0E172E]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[#1E2D4F] bg-[#0A1122] text-xs font-medium text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Drafts</th>
                <th className="px-4 py-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2D4F]/70">
              {workspace.users.map((user) => {
                const count = workspace.subdomains.filter((s) => s.userId === user.id).length;
                const isSelf = user.id === currentUserId;
                return (
                  <tr key={user.id} className="hover:bg-[#131E3A]/40">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-[#F1F5F9]">
                        {user.name}{' '}
                        {isSelf && <span className="text-xs font-normal text-[#60A5FA]">(You)</span>}
                      </p>
                      <p className="text-xs text-[#94A3B8]">{user.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs capitalize text-[#CBD5E1]">{user.role}</td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={
                          user.status === 'active' ? 'text-[#4ADE80]' : 'text-[#F87171]'
                        }
                      >
                        {user.status === 'active' ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#E2E8F0]">
                      {count}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => onToggleUserRole(user.id)}
                          className="rounded-md border border-[#1E2D4F] px-2.5 py-1 text-xs text-[#CBD5E1] hover:bg-[#131E3A] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                        >
                          {user.role === 'admin' ? 'Make User' : 'Make Admin'}
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => onToggleUserStatus(user.id)}
                          className="rounded-md border border-[#1E2D4F] px-2.5 py-1 text-xs text-[#CBD5E1] hover:bg-[#131E3A] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                        >
                          {user.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Provider Registry */}
      {section === 'providers' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="divide-y divide-[#1E2D4F] rounded-xl border border-[#1E2D4F] bg-[#0E172E] lg:col-span-2">
            {workspace.providers.map((provider) => (
              <div
                key={provider.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs">
                    <span className="font-mono text-sm font-medium text-[#F1F5F9]">
                      *.{provider.suffix}
                    </span>
                    <span className="text-[#475569]">·</span>
                    <span className="text-[#94A3B8]">{provider.name}</span>
                    {provider.isDemoZone && (
                      <>
                        <span className="text-[#475569]">·</span>
                        <span className="text-[#FBBF24]">Template</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">{provider.maintainer}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleProvider(provider.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    provider.enabled
                      ? 'border-[#2563EB]/50 bg-[#2563EB]/15 text-[#93C5FD] hover:bg-[#2563EB]/25'
                      : 'border-[#1E2D4F] bg-[#060B18] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {provider.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddProvider}
            className="space-y-3 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-5"
          >
            <h3 className="text-base font-semibold text-[#F1F5F9]">Add free provider zone</h3>
            <p className="text-xs text-[#94A3B8]">
              Register a custom free domain suffix you control or plan to integrate.
            </p>
            <input
              type="text"
              value={provName}
              onChange={(e) => setProvName(e.target.value)}
              placeholder="Provider Name (e.g. My EU.org Zone)"
              className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
            <input
              type="text"
              value={provSuffix}
              onChange={(e) => setProvSuffix(e.target.value)}
              placeholder="Zone suffix (e.g. myzone.eu.org)"
              className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 font-mono text-xs text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
            <input
              type="text"
              value={provMaintainer}
              onChange={(e) => setProvMaintainer(e.target.value)}
              placeholder="Maintainer"
              className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
            <input
              type="url"
              value={provUrl}
              onChange={(e) => setProvUrl(e.target.value)}
              placeholder="Official URL (https://...)"
              className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
            <textarea
              rows={2}
              value={provDesc}
              onChange={(e) => setProvDesc(e.target.value)}
              placeholder="Short description and limitations"
              className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
            <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={provIsDemo}
                onChange={(e) => setProvIsDemo(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB]"
              />
              Mark as template (skip live public DNS lookup)
            </label>
            {provError && <p className="text-xs text-[#FCA5A5]">{provError}</p>}
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Zone
            </button>
          </form>
        </div>
      )}

      {/* Policy & Workspace Data */}
      {section === 'settings' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-5 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6">
            <h3 className="text-base font-semibold text-[#F1F5F9]">Workspace rules</h3>

            <div>
              <label htmlFor="admin-cap" className="block text-xs font-medium text-[#CBD5E1]">
                Max drafts per member account
              </label>
              <input
                id="admin-cap"
                type="number"
                min={1}
                max={100}
                value={workspace.settings.maxSubdomainsPerUser}
                onChange={(e) =>
                  onUpdateSettings({
                    maxSubdomainsPerUser: Math.max(1, Math.min(100, Number(e.target.value) || 10)),
                  })
                }
                className="mt-1.5 w-32 rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 font-mono text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <label className="flex items-center justify-between gap-4 border-t border-[#1E2D4F] pt-4 text-sm text-[#CBD5E1]">
              <span>Allow new local account registrations</span>
              <input
                type="checkbox"
                checked={workspace.settings.allowNewSignups}
                onChange={(e) => onUpdateSettings({ allowNewSignups: e.target.checked })}
                className="h-4 w-4 accent-[#2563EB]"
              />
            </label>

            <div className="border-t border-[#1E2D4F] pt-4">
              <p className="text-xs font-medium text-[#CBD5E1]">Reserved subdomain keywords</p>
              <form onSubmit={handleAddKeyword} className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value.toLowerCase())}
                  placeholder="Add blocked label"
                  className="flex-1 rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 font-mono text-xs text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-[#1E2D4F] bg-[#131E3A] px-3 py-2 text-xs font-medium text-white hover:bg-[#1E2D4F]"
                >
                  Block
                </button>
              </form>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-xs text-[#94A3B8]">
                {workspace.settings.reservedKeywords.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => handleRemoveKeyword(word)}
                    className="transition-colors hover:text-[#F87171]"
                    title={`Click to unblock "${word}"`}
                  >
                    {word} ×
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6">
            <h3 className="text-base font-semibold text-[#F1F5F9]">Workspace backups &amp; reset</h3>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              Download all local provider rules, drafts, and sanitized user records as JSON (password
              hashes are excluded). Resetting restores the default demo dataset.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={handleExportFullWorkspace}
                className="inline-flex items-center gap-2 rounded-lg border border-[#1E2D4F] bg-[#0A1122] px-4 py-2.5 text-xs font-medium text-[#F1F5F9] hover:bg-[#131E3A]"
              >
                <Download className="h-4 w-4" />
                Export Workspace JSON
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#DC2626]/40 bg-[#DC2626]/10 px-4 py-2.5 text-xs font-medium text-[#FCA5A5] hover:bg-[#DC2626]/20"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDeleteSub)}
        title="Delete subdomain draft?"
        description={
          confirmDeleteSub
            ? `This removes the local draft ${confirmDeleteSub.fqdn} from the workspace. External DNS records already submitted to a provider must be deleted there separately.`
            : ''
        }
        confirmLabel="Delete Draft"
        destructive
        onCancel={() => setConfirmDeleteSub(null)}
        onConfirm={() => {
          if (confirmDeleteSub) onDeleteSubdomain(confirmDeleteSub.id);
          setConfirmDeleteSub(null);
        }}
      />

      <ConfirmModal
        open={confirmReset}
        title="Reset local demo workspace?"
        description="All custom accounts, subdomain drafts, and policy changes stored in this browser will be replaced with the default NEXDOMAIN demo records."
        confirmLabel="Reset Workspace"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetWorkspace();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
