import { useMemo, useState } from 'react';
import {
  BookOpen,
  Code2,
  Edit3,
  Globe,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { AdminPanel } from './AdminPanel';
import { ConfirmModal } from './ConfirmModal';
import { DeploymentGuide } from './DeploymentGuide';
import { ExportConfigModal } from './ExportConfigModal';
import { ProfileSettings } from './ProfileSettings';
import { SearchTool } from './SearchTool';
import { SubdomainModal } from './SubdomainModal';
import { formatRelativeDate } from '../services/storage';
import type {
  AvailabilityResult,
  DashboardTab,
  ProviderZone,
  PublicUser,
  RecordType,
  SubdomainEntry,
  SubdomainStatus,
  WorkspaceSettings,
  WorkspaceState,
} from '../types';

interface DashboardLayoutProps {
  workspace: WorkspaceState;
  currentUser: PublicUser;
  activeTab: DashboardTab;
  prefillDraft?: { label: string; providerId: string } | null;
  onClearPrefill: () => void;
  onTabChange: (tab: DashboardTab) => void;
  onGoHome: () => void;
  onLogout: () => void;
  onSaveSubdomain: (payload: {
    id?: string;
    label: string;
    providerId: string;
    recordType: RecordType;
    targetValue: string;
    ttl: number;
    status: SubdomainStatus;
    description: string;
  }) => { ok: boolean; error?: string };
  onDeleteSubdomain: (subdomainId: string) => void;
  onToggleUserStatus: (userId: string) => void;
  onToggleUserRole: (userId: string) => void;
  onModerateSubdomain: (subdomainId: string, status: SubdomainStatus) => void;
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
  onUpdateProfile: (patch: {
    name: string;
    handle: string;
    githubUsername: string;
    bio: string;
    defaultProviderId: string;
    enableLiveDoh: boolean;
  }) => { ok: boolean; error?: string };
  onChangePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteAccount: () => void;
  onToast: (msg: string) => void;
}

const STATUS_META: Record<SubdomainStatus, { label: string; className: string }> = {
  draft: { label: 'Local Draft', className: 'text-[#CBD5E1]' },
  ready_for_export: { label: 'Ready for Export', className: 'text-[#60A5FA]' },
  pending_auth: { label: 'Pending Provider Auth', className: 'text-[#FBBF24]' },
  flagged: { label: 'Flagged by Admin', className: 'text-[#F87171]' },
};

const TAB_LABELS: Record<DashboardTab, string> = {
  overview: 'Overview',
  subdomains: 'Subdomains',
  search: 'Availability Search',
  admin: 'Admin Console',
  profile: 'Profile Settings',
  guide: 'Deployment Guide',
};

export function DashboardLayout({
  workspace,
  currentUser,
  activeTab,
  prefillDraft,
  onClearPrefill,
  onTabChange,
  onGoHome,
  onLogout,
  onSaveSubdomain,
  onDeleteSubdomain,
  onToggleUserStatus,
  onToggleUserRole,
  onModerateSubdomain,
  onToggleProvider,
  onAddProvider,
  onUpdateSettings,
  onResetWorkspace,
  onUpdateProfile,
  onChangePassword,
  onDeleteAccount,
  onToast,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<SubdomainEntry | null>(null);
  const [draftSeed, setDraftSeed] = useState<{ label: string; providerId?: string }>({
    label: '',
  });
  const [exportEntry, setExportEntry] = useState<SubdomainEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SubdomainEntry | null>(null);

  // Filters on Subdomains tab
  const [subQuery, setSubQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SubdomainStatus>('all');
  const [providerFilter, setProviderFilter] = useState<string>('all');
  const [overviewSearch, setOverviewSearch] = useState('');
  const [searchSeed, setSearchSeed] = useState('');

  // Handle prefill passed from homepage/search before login
  const showModal = modalOpen || Boolean(prefillDraft);
  const effectiveSeedLabel = prefillDraft ? prefillDraft.label : draftSeed.label;
  const effectiveSeedProviderId = prefillDraft ? prefillDraft.providerId : draftSeed.providerId;

  const providerMap = useMemo(
    () => new Map<string, ProviderZone>(workspace.providers.map((p) => [p.id, p])),
    [workspace.providers]
  );

  const mySubdomains = useMemo(
    () =>
      workspace.subdomains
        .filter((s) => s.userId === currentUser.id)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [workspace.subdomains, currentUser.id]
  );

  const filteredSubdomains = useMemo(() => {
    const q = subQuery.trim().toLowerCase();
    return mySubdomains.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (providerFilter !== 'all' && item.providerId !== providerFilter) return false;
      if (
        q &&
        !item.fqdn.toLowerCase().includes(q) &&
        !item.targetValue.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [mySubdomains, subQuery, statusFilter, providerFilter]);

  const myActivities = useMemo(
    () =>
      workspace.activities
        .filter((a) => currentUser.role === 'admin' || a.userId === currentUser.id)
        .slice(0, 6),
    [workspace.activities, currentUser]
  );

  const quotaUsed = mySubdomains.length;
  const quotaMax = workspace.settings.maxSubdomainsPerUser;
  const readyCount = mySubdomains.filter((s) => s.status === 'ready_for_export').length;
  const pendingAuthCount = mySubdomains.filter((s) => s.status === 'pending_auth').length;

  const openNewDraftModal = (label = '', providerId?: string) => {
    if (quotaUsed >= quotaMax) {
      onToast(`Quota reached (${quotaUsed}/${quotaMax} drafts). Delete an unused draft first.`);
      return;
    }
    setEditingEntry(null);
    setDraftSeed({ label, providerId: providerId ?? currentUser.defaultProviderId });
    setModalOpen(true);
  };

  const openEditModal = (entry: SubdomainEntry) => {
    setEditingEntry(entry);
    setDraftSeed({ label: entry.label, providerId: entry.providerId });
    setModalOpen(true);
  };

  const closeSubdomainModal = () => {
    setModalOpen(false);
    setEditingEntry(null);
    setDraftSeed({ label: '' });
    if (prefillDraft) onClearPrefill();
  };

  const handleStartDraftFromSearch = (
    label: string,
    providerId: string,
    _lastCheck?: AvailabilityResult
  ) => {
    openNewDraftModal(label, providerId);
  };

  const navItems: Array<{
    id: DashboardTab;
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'subdomains', label: 'Subdomains', icon: Globe },
    { id: 'search', label: 'Availability Search', icon: Search },
    ...(currentUser.role === 'admin'
      ? [{ id: 'admin' as DashboardTab, label: 'Admin Console', icon: Shield, adminOnly: true }]
      : []),
    { id: 'profile', label: 'Profile Settings', icon: Settings },
    { id: 'guide', label: 'Deployment Guide', icon: BookOpen },
  ];

  const selectTab = (tab: DashboardTab) => {
    setSidebarOpen(false);
    onTabChange(tab);
  };

  const exportProvider = exportEntry ? (providerMap.get(exportEntry.providerId) ?? null) : null;

  return (
    <div className="flex min-h-screen bg-[#060B18] text-[#F1F5F9]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#1E2D4F] bg-[#0A1122] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#1E2D4F] px-5">
          <button
            type="button"
            onClick={onGoHome}
            className="font-display text-lg font-bold tracking-tight text-white hover:text-[#60A5FA]"
          >
            NEXDOMAIN
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1.5 text-[#94A3B8] hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#131E3A] text-white'
                    : 'text-[#94A3B8] hover:bg-[#0E172E] hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#60A5FA]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#1E2D4F] p-4">
          <div className="mb-3">
            <p className="truncate text-sm font-medium text-[#F1F5F9]">{currentUser.name}</p>
            <p className="truncate text-xs text-[#94A3B8]">
              {currentUser.email} · {currentUser.role === 'admin' ? 'Admin' : 'Member'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="flex-1 rounded-lg border border-[#1E2D4F] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#131E3A] hover:text-white"
            >
              Homepage
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E2D4F] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-[#131E3A] hover:text-white"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Contextual Workspace Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#1E2D4F] bg-[#060B18]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1E2D4F] text-[#CBD5E1] hover:bg-[#0E172E] lg:hidden"
              aria-label="Open navigation sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-[#64748B] sm:inline">Console</span>
              <span className="hidden text-[#475569] sm:inline">/</span>
              <h1 className="truncate font-display text-base font-semibold text-white">
                {TAB_LABELS[activeTab]}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openNewDraftModal()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            New Draft
          </button>
        </header>

        {/* Scrollable Workspace Viewport */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {/* Honest Local Mode Banner */}
          {activeTab !== 'guide' && (
            <div className="mb-6 flex items-start gap-3 rounded-lg border border-[#1E2D4F] bg-[#0A1122] px-4 py-3 text-xs leading-relaxed text-[#94A3B8]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
              <p>
                Local workspace mode: Drafts, profiles, and moderation rules are saved in browser{' '}
                <span className="font-mono text-[#CBD5E1]">localStorage</span>. No real domain is
                registered until you submit your exported config to the target free provider or
                authorize an external DNS API adapter.
              </p>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 divide-x divide-y divide-[#1E2D4F] rounded-xl border border-[#1E2D4F] bg-[#0A1122] sm:grid-cols-4 sm:divide-y-0">
                <div className="p-5">
                  <p className="font-mono text-2xl font-medium tabular-nums text-white">
                    {quotaUsed} / {quotaMax}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">Free draft quota used</p>
                </div>
                <div className="p-5">
                  <p className="font-mono text-2xl font-medium tabular-nums text-[#60A5FA]">
                    {readyCount}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">Ready for PR / export</p>
                </div>
                <div className="p-5">
                  <p className="font-mono text-2xl font-medium tabular-nums text-[#FBBF24]">
                    {pendingAuthCount}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">Pending external auth</p>
                </div>
                <div className="p-5">
                  <p className="font-mono text-2xl font-medium tabular-nums text-white">
                    {workspace.providers.filter((p) => p.enabled).length}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">Enabled free providers</p>
                </div>
              </div>

              {/* Quick Check Launcher */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchSeed(overviewSearch.trim());
                  onTabChange('search');
                }}
                className="flex flex-col gap-3 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-4 sm:flex-row sm:items-center"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={overviewSearch}
                    onChange={(e) => setOverviewSearch(e.target.value)}
                    placeholder="Quick check a subdomain name across free providers..."
                    className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] py-2.5 pr-4 pl-10 font-mono text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-[42px] rounded-lg bg-[#2563EB] px-5 text-sm font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                >
                  Check Availability
                </button>
              </form>

              <div className="grid gap-6 lg:grid-cols-3">
                {/* Recent Drafts */}
                <div className="rounded-xl border border-[#1E2D4F] bg-[#0E172E] lg:col-span-2">
                  <div className="flex items-center justify-between border-b border-[#1E2D4F] px-5 py-4">
                    <h2 className="text-base font-semibold text-[#F1F5F9]">Your recent drafts</h2>
                    <button
                      type="button"
                      onClick={() => onTabChange('subdomains')}
                      className="text-xs font-medium text-[#60A5FA] hover:text-white"
                    >
                      Manage all
                    </button>
                  </div>
                  {mySubdomains.length === 0 ? (
                    <div className="p-8 text-center">
                      <p className="text-sm text-[#94A3B8]">
                        You have not created any subdomain drafts yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => openNewDraftModal()}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Create First Draft
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#1E2D4F]/70">
                      {mySubdomains.slice(0, 5).map((sub) => {
                        const statusInfo = STATUS_META[sub.status];
                        return (
                          <div
                            key={sub.id}
                            className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-mono text-sm text-[#F1F5F9]">
                                {sub.fqdn}
                              </p>
                              <p className="mt-0.5 text-xs text-[#94A3B8]">
                                <span className={statusInfo.className}>{statusInfo.label}</span>
                                <span className="mx-1.5 text-[#475569]">·</span>
                                <span className="font-mono">{sub.recordType}</span>
                                <span className="mx-1.5 text-[#475569]">·</span>
                                <span>{formatRelativeDate(sub.updatedAt)}</span>
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setExportEntry(sub)}
                                className="rounded-md border border-[#1E2D4F] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:bg-[#131E3A] hover:text-white"
                              >
                                Export
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(sub)}
                                className="rounded-md border border-[#1E2D4F] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:bg-[#131E3A] hover:text-white"
                              >
                                Edit
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Activity Log */}
                <div className="rounded-xl border border-[#1E2D4F] bg-[#0E172E]">
                  <div className="border-b border-[#1E2D4F] px-5 py-4">
                    <h2 className="text-base font-semibold text-[#F1F5F9]">Recent activity</h2>
                  </div>
                  <div className="divide-y divide-[#1E2D4F]/70">
                    {myActivities.length === 0 ? (
                      <p className="p-5 text-xs text-[#94A3B8]">No recorded events yet.</p>
                    ) : (
                      myActivities.map((act) => (
                        <div key={act.id} className="px-5 py-3.5 text-xs">
                          <p className="text-[#E2E8F0]">
                            <span className="font-medium">{act.action}</span>{' '}
                            <span className="font-mono text-[#60A5FA]">{act.target}</span>
                          </p>
                          <p className="mt-1 text-[#64748B]">
                            {act.actorName} · {formatRelativeDate(act.createdAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUBDOMAINS MANAGEMENT TAB */}
          {activeTab === 'subdomains' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-4 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={subQuery}
                    onChange={(e) => setSubQuery(e.target.value)}
                    placeholder="Filter by hostname, target, or note..."
                    className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] py-2 pr-3 pl-9 text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filter by provider"
                  value={providerFilter}
                  onChange={(e) => setProviderFilter(e.target.value)}
                  className="rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 text-xs text-[#E2E8F0] focus:border-[#3B82F6] focus:outline-none"
                >
                  <option value="all">All Providers</option>
                  {workspace.providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | SubdomainStatus)}
                  className="rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 text-xs text-[#E2E8F0] focus:border-[#3B82F6] focus:outline-none"
                >
                  <option value="all">All Stages</option>
                  <option value="draft">Local Draft</option>
                  <option value="ready_for_export">Ready for Export</option>
                  <option value="pending_auth">Pending External Auth</option>
                  <option value="flagged">Flagged</option>
                </select>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#1E2D4F] bg-[#0E172E]">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="border-b border-[#1E2D4F] bg-[#0A1122] text-xs font-medium text-[#94A3B8]">
                    <tr>
                      <th className="px-4 py-3">Hostname</th>
                      <th className="px-4 py-3">DNS Record</th>
                      <th className="px-4 py-3">TTL</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2D4F]/70">
                    {filteredSubdomains.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-12 text-center">
                          <p className="text-sm text-[#94A3B8]">
                            {mySubdomains.length === 0
                              ? 'No drafts saved yet. Start by creating your first free subdomain draft.'
                              : 'No drafts match your active filters.'}
                          </p>
                          {mySubdomains.length === 0 && (
                            <button
                              type="button"
                              onClick={() => openNewDraftModal()}
                              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Create Subdomain Draft
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredSubdomains.map((sub) => {
                        const statusInfo = STATUS_META[sub.status];
                        const prov = providerMap.get(sub.providerId);
                        return (
                          <tr key={sub.id} className="transition-colors hover:bg-[#131E3A]/40">
                            <td className="px-4 py-3.5">
                              <p className="font-mono text-sm font-medium text-[#F1F5F9]">
                                {sub.fqdn}
                              </p>
                              <p className="mt-0.5 text-xs text-[#64748B]">
                                {prov?.name ?? sub.providerId} · Updated{' '}
                                {formatRelativeDate(sub.updatedAt)}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs text-[#CBD5E1]">
                              <span className="text-[#60A5FA]">{sub.recordType}</span> &rarr;{' '}
                              {sub.targetValue}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#94A3B8]">
                              {sub.ttl}s
                            </td>
                            <td className="px-4 py-3.5 text-xs">
                              <span className={statusInfo.className}>{statusInfo.label}</span>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setExportEntry(sub)}
                                  className="rounded-md border border-[#1E2D4F] p-1.5 text-[#CBD5E1] hover:bg-[#131E3A] hover:text-[#60A5FA]"
                                  title="Export provider config"
                                  aria-label={`Export config for ${sub.fqdn}`}
                                >
                                  <Code2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(sub)}
                                  className="rounded-md border border-[#1E2D4F] p-1.5 text-[#CBD5E1] hover:bg-[#131E3A] hover:text-white"
                                  title="Edit draft"
                                  aria-label={`Edit ${sub.fqdn}`}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(sub)}
                                  className="rounded-md border border-[#1E2D4F] p-1.5 text-[#CBD5E1] hover:border-[#DC2626]/50 hover:bg-[#DC2626]/10 hover:text-[#F87171]"
                                  title="Delete draft"
                                  aria-label={`Delete ${sub.fqdn}`}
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
            </div>
          )}

          {/* SEARCH TAB */}
          {activeTab === 'search' && (
            <SearchTool
              embedded
              providers={workspace.providers}
              subdomains={workspace.subdomains}
              reservedKeywords={workspace.settings.reservedKeywords}
              initialQuery={searchSeed}
              defaultLiveDoh={currentUser.enableLiveDoh}
              onStartDraft={handleStartDraftFromSearch}
            />
          )}

          {/* ADMIN TAB */}
          {activeTab === 'admin' && currentUser.role === 'admin' && (
            <AdminPanel
              workspace={workspace}
              currentUserId={currentUser.id}
              onToggleUserStatus={onToggleUserStatus}
              onToggleUserRole={onToggleUserRole}
              onModerateSubdomain={onModerateSubdomain}
              onDeleteSubdomain={onDeleteSubdomain}
              onToggleProvider={onToggleProvider}
              onAddProvider={onAddProvider}
              onUpdateSettings={onUpdateSettings}
              onResetWorkspace={onResetWorkspace}
            />
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <ProfileSettings
              user={currentUser}
              userSubdomains={mySubdomains}
              providers={workspace.providers}
              onUpdateProfile={onUpdateProfile}
              onChangePassword={onChangePassword}
              onDeleteAccount={onDeleteAccount}
            />
          )}

          {/* GUIDE TAB */}
          {activeTab === 'guide' && <DeploymentGuide embedded />}
        </main>
      </div>

      {/* Create / Edit Subdomain Modal */}
      <SubdomainModal
        open={showModal}
        providers={workspace.providers}
        existingSubdomains={workspace.subdomains}
        reservedKeywords={workspace.settings.reservedKeywords}
        editingEntry={editingEntry}
        initialLabel={effectiveSeedLabel}
        initialProviderId={effectiveSeedProviderId}
        onSave={onSaveSubdomain}
        onClose={closeSubdomainModal}
      />

      {/* Export Config Modal */}
      <ExportConfigModal
        open={Boolean(exportEntry && exportProvider)}
        entry={exportEntry}
        provider={exportProvider}
        user={currentUser}
        onClose={() => setExportEntry(null)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete local subdomain draft?"
        description={
          deleteTarget
            ? `This removes ${deleteTarget.fqdn} from your browser workspace. If you already submitted it to an external provider, remove it inside that provider's dashboard as well.`
            : ''
        }
        confirmLabel="Delete Draft"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteSubdomain(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
