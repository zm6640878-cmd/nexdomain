/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { AuthView } from './components/AuthView';
import { DashboardLayout } from './components/DashboardLayout';
import { DeploymentGuide } from './components/DeploymentGuide';
import { Homepage } from './components/Homepage';
import { Navbar } from './components/Navbar';
import { SearchTool } from './components/SearchTool';
import {
  buildInitialWorkspace,
  createActivity,
  createId,
  hashPassword,
  loadWorkspace,
  sanitizeUser,
  saveWorkspace,
} from './services/storage';
import type {
  AppView,
  DashboardTab,
  RecordType,
  SubdomainStatus,
  User,
  WorkspaceSettings,
  WorkspaceState,
} from './types';

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [view, setView] = useState<AppView>('home');
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('overview');
  const [searchSeed, setSearchSeed] = useState('');
  const [prefillDraft, setPrefillDraft] = useState<{ label: string; providerId: string } | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Hydrate or seed localStorage workspace once on mount
  useEffect(() => {
    let active = true;
    const existing = loadWorkspace();
    if (existing) {
      setWorkspace(existing);
      return;
    }
    void buildInitialWorkspace().then((seeded) => {
      if (!active) return;
      saveWorkspace(seeded);
      setWorkspace(seeded);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist every change cleanly
  const updateWorkspace = (updater: (prev: WorkspaceState) => WorkspaceState) => {
    setWorkspace((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveWorkspace(next);
      return next;
    });
  };

  const currentUserRecord = useMemo(() => {
    if (!workspace || !workspace.currentUserId) return null;
    return workspace.users.find((u) => u.id === workspace.currentUserId) ?? null;
  }, [workspace]);

  const currentUser = currentUserRecord ? sanitizeUser(currentUserRecord) : null;

  const handleNavigate = (targetView: AppView, anchorId?: string) => {
    if (targetView === 'dashboard' && !currentUser) {
      setView('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setView(targetView);
    if (anchorId) {
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleQuickSearch = (label: string) => {
    setSearchSeed(label);
    setView('search');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartDraftFromPublic = (label: string, providerId: string) => {
    setPrefillDraft({ label, providerId });
    if (currentUser) {
      setDashboardTab('subdomains');
      setView('dashboard');
    } else {
      showToast('Sign in or create a local account to save this subdomain draft.');
      setView('auth');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogin = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!workspace) return { ok: false, error: 'Workspace is still loading.' };
    const matched = workspace.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!matched) {
      return { ok: false, error: 'No local account found with that email address.' };
    }
    if (matched.status === 'suspended') {
      return {
        ok: false,
        error: 'This local account is suspended. Contact the workspace administrator.',
      };
    }
    const candidateHash = await hashPassword(password);
    if (candidateHash !== matched.passwordHash) {
      return { ok: false, error: 'Incorrect password for this local account.' };
    }

    const now = new Date().toISOString();
    updateWorkspace((prev) => ({
      ...prev,
      currentUserId: matched.id,
      users: prev.users.map((u) => (u.id === matched.id ? { ...u, lastLoginAt: now } : u)),
      activities: [
        createActivity(matched.id, matched.name, 'Signed into console', matched.email, 'auth'),
        ...prev.activities,
      ].slice(0, 60),
    }));

    setDashboardTab(prefillDraft ? 'subdomains' : matched.role === 'admin' ? 'overview' : 'overview');
    setView('dashboard');
    showToast(`Welcome back, ${matched.name}.`);
    return { ok: true };
  };

  const handleSignup = async (payload: {
    name: string;
    email: string;
    password: string;
    githubUsername: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!workspace) return { ok: false, error: 'Workspace is still loading.' };
    const exists = workspace.users.some(
      (u) => u.email.toLowerCase() === payload.email.toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'An account with this email already exists locally.' };
    }

    const hash = await hashPassword(payload.password);
    const now = new Date().toISOString();
    const baseHandle = payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const newUser: User = {
      id: createId('usr'),
      name: payload.name,
      email: payload.email,
      handle: baseHandle || `user-${Math.floor(Math.random() * 900 + 100)}`,
      passwordHash: hash,
      role: 'user',
      status: 'active',
      githubUsername: payload.githubUsername,
      bio: '',
      defaultProviderId: 'is-a-dev',
      enableLiveDoh: workspace.settings.liveDohEnabledByDefault,
      createdAt: now,
      lastLoginAt: now,
    };

    updateWorkspace((prev) => ({
      ...prev,
      currentUserId: newUser.id,
      users: [...prev.users, newUser],
      activities: [
        createActivity(newUser.id, newUser.name, 'Created local account', newUser.email, 'auth'),
        ...prev.activities,
      ].slice(0, 60),
    }));

    setDashboardTab(prefillDraft ? 'subdomains' : 'overview');
    setView('dashboard');
    showToast('Local account created. Zero payment info collected.');
    return { ok: true };
  };

  const handleLogout = () => {
    updateWorkspace((prev) => ({ ...prev, currentUserId: null }));
    setView('home');
    setPrefillDraft(null);
    showToast('Signed out of local workspace.');
  };

  const handleSaveSubdomain = (payload: {
    id?: string;
    label: string;
    providerId: string;
    recordType: RecordType;
    targetValue: string;
    ttl: number;
    status: SubdomainStatus;
    description: string;
  }): { ok: boolean; error?: string } => {
    if (!workspace || !currentUser) return { ok: false, error: 'Sign in required.' };
    const provider = workspace.providers.find((p) => p.id === payload.providerId);
    if (!provider) return { ok: false, error: 'Selected provider no longer exists.' };

    const fqdn = `${payload.label}.${provider.suffix}`;
    const now = new Date().toISOString();

    if (payload.id) {
      updateWorkspace((prev) => ({
        ...prev,
        subdomains: prev.subdomains.map((s) =>
          s.id === payload.id
            ? {
                ...s,
                label: payload.label,
                providerId: payload.providerId,
                fqdn,
                recordType: payload.recordType,
                targetValue: payload.targetValue,
                ttl: payload.ttl,
                status: payload.status,
                description: payload.description,
                updatedAt: now,
              }
            : s
        ),
        activities: [
          createActivity(currentUser.id, currentUser.name, 'Updated draft', fqdn, 'subdomain'),
          ...prev.activities,
        ].slice(0, 60),
      }));
      showToast(`Updated local draft ${fqdn}. Re-export config to update externally.`);
      return { ok: true };
    }

    const userCount = workspace.subdomains.filter((s) => s.userId === currentUser.id).length;
    if (userCount >= workspace.settings.maxSubdomainsPerUser) {
      return {
        ok: false,
        error: `Draft limit reached (${workspace.settings.maxSubdomainsPerUser} per account).`,
      };
    }

    const entryId = createId('sub');
    updateWorkspace((prev) => ({
      ...prev,
      subdomains: [
        {
          id: entryId,
          userId: currentUser.id,
          label: payload.label,
          providerId: payload.providerId,
          fqdn,
          recordType: payload.recordType,
          targetValue: payload.targetValue,
          ttl: payload.ttl,
          status: payload.status,
          description: payload.description,
          createdAt: now,
          updatedAt: now,
          externalConfirmed: false,
        },
        ...prev.subdomains,
      ],
      activities: [
        createActivity(currentUser.id, currentUser.name, 'Created draft', fqdn, 'subdomain'),
        ...prev.activities,
      ].slice(0, 60),
    }));

    showToast(`Saved ${fqdn} locally (external provider confirmation still required).`);
    return { ok: true };
  };

  const handleDeleteSubdomain = (subdomainId: string) => {
    if (!workspace || !currentUser) return;
    const target = workspace.subdomains.find((s) => s.id === subdomainId);
    if (!target) return;
    updateWorkspace((prev) => ({
      ...prev,
      subdomains: prev.subdomains.filter((s) => s.id !== subdomainId),
      activities: [
        createActivity(
          currentUser.id,
          currentUser.name,
          'Deleted local draft',
          target.fqdn,
          'subdomain'
        ),
        ...prev.activities,
      ].slice(0, 60),
    }));
    showToast(`Removed draft ${target.fqdn}.`);
  };

  const handleToggleUserStatus = (userId: string) => {
    if (!currentUser || currentUser.role !== 'admin') return;
    updateWorkspace((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' } : u
      ),
      activities: [
        createActivity(
          currentUser.id,
          currentUser.name,
          'Toggled account status',
          userId,
          'admin'
        ),
        ...prev.activities,
      ].slice(0, 60),
    }));
    showToast('Updated account status.');
  };

  const handleToggleUserRole = (userId: string) => {
    if (!currentUser || currentUser.role !== 'admin') return;
    updateWorkspace((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, role: u.role === 'admin' ? 'user' : 'admin' } : u
      ),
      activities: [
        createActivity(currentUser.id, currentUser.name, 'Updated user role', userId, 'admin'),
        ...prev.activities,
      ].slice(0, 60),
    }));
    showToast('Updated user role.');
  };

  const handleModerateSubdomain = (subdomainId: string, status: SubdomainStatus) => {
    if (!workspace || !currentUser || currentUser.role !== 'admin') return;
    const target = workspace.subdomains.find((s) => s.id === subdomainId);
    if (!target) return;
    updateWorkspace((prev) => ({
      ...prev,
      subdomains: prev.subdomains.map((s) =>
        s.id === subdomainId ? { ...s, status, updatedAt: new Date().toISOString() } : s
      ),
      activities: [
        createActivity(
          currentUser.id,
          currentUser.name,
          `Set draft stage to ${status}`,
          target.fqdn,
          'admin'
        ),
        ...prev.activities,
      ].slice(0, 60),
    }));
    showToast(`Moderated ${target.fqdn}.`);
  };

  const handleToggleProvider = (providerId: string) => {
    if (!currentUser || currentUser.role !== 'admin') return;
    updateWorkspace((prev) => ({
      ...prev,
      providers: prev.providers.map((p) =>
        p.id === providerId ? { ...p, enabled: !p.enabled } : p
      ),
    }));
    showToast('Updated provider registry visibility.');
  };

  const handleAddProvider = (payload: {
    name: string;
    suffix: string;
    maintainer: string;
    officialUrl: string;
    description: string;
    isDemoZone: boolean;
  }): { ok: boolean; error?: string } => {
    if (!workspace || !currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'Admin access required.' };
    }
    if (!payload.name || !payload.suffix) {
      return { ok: false, error: 'Provider name and domain suffix are required.' };
    }
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(payload.suffix)) {
      return { ok: false, error: 'Enter a valid domain suffix (for example: myzone.eu.org).' };
    }
    if (workspace.providers.some((p) => p.suffix === payload.suffix)) {
      return { ok: false, error: 'That provider suffix is already in the registry.' };
    }

    updateWorkspace((prev) => ({
      ...prev,
      providers: [
        ...prev.providers,
        {
          id: createId('prov'),
          suffix: payload.suffix,
          name: payload.name,
          maintainer: payload.maintainer,
          authType: payload.isDemoZone ? 'local_demo' : 'dns_api_key',
          requiresCard: false,
          enabled: true,
          officialUrl: payload.officialUrl,
          description: payload.description,
          eligibility: 'Managed according to operator policy.',
          limitations: [
            payload.isDemoZone
              ? 'Template zone only — not publicly resolvable.'
              : 'Requires external DNS provider authorization before automated updates.',
          ],
          supportedRecords: ['CNAME', 'A', 'AAAA', 'TXT'],
          setupSummary: 'Configure a free server-side DNS proxy route to enable live writes.',
          isPubliclyVerifiable: !payload.isDemoZone,
          isDemoZone: payload.isDemoZone,
        },
      ],
      activities: [
        createActivity(
          currentUser.id,
          currentUser.name,
          'Added provider zone',
          payload.suffix,
          'admin'
        ),
        ...prev.activities,
      ].slice(0, 60),
    }));
    showToast(`Added *.${payload.suffix} to provider registry.`);
    return { ok: true };
  };

  const handleUpdateSettings = (next: Partial<WorkspaceSettings>) => {
    if (!currentUser || currentUser.role !== 'admin') return;
    updateWorkspace((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...next },
    }));
  };

  const handleResetWorkspace = () => {
    void buildInitialWorkspace().then((fresh) => {
      saveWorkspace(fresh);
      setWorkspace(fresh);
      setView('home');
      setDashboardTab('overview');
      showToast('Demo workspace restored to initial state.');
    });
  };

  const handleUpdateProfile = (patch: {
    name: string;
    handle: string;
    githubUsername: string;
    bio: string;
    defaultProviderId: string;
    enableLiveDoh: boolean;
  }): { ok: boolean; error?: string } => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' };
    if (patch.name.length < 2) return { ok: false, error: 'Name must be at least 2 characters.' };
    updateWorkspace((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, ...patch } : u)),
      activities: [
        createActivity(currentUser.id, patch.name, 'Updated profile settings', patch.handle, 'profile'),
        ...prev.activities,
      ].slice(0, 60),
    }));
    showToast('Profile settings saved.');
    return { ok: true };
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUserRecord) return { ok: false, error: 'Not signed in.' };
    const currentHash = await hashPassword(currentPassword);
    if (currentHash !== currentUserRecord.passwordHash) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    const newHash = await hashPassword(newPassword);
    updateWorkspace((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUserRecord.id ? { ...u, passwordHash: newHash } : u
      ),
      activities: [
        createActivity(
          currentUserRecord.id,
          currentUserRecord.name,
          'Changed local password',
          currentUserRecord.email,
          'profile'
        ),
        ...prev.activities,
      ].slice(0, 60),
    }));
    return { ok: true };
  };

  const handleDeleteAccount = () => {
    if (!currentUser) return;
    updateWorkspace((prev) => ({
      ...prev,
      currentUserId: null,
      users: prev.users.filter((u) => u.id !== currentUser.id),
      subdomains: prev.subdomains.filter((s) => s.userId !== currentUser.id),
    }));
    setView('home');
    showToast('Local account and associated drafts deleted.');
  };

  if (!workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060B18] text-sm text-[#94A3B8]">
        Loading NEXDOMAIN workspace...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060B18] text-[#F1F5F9]">
      {view === 'dashboard' && currentUser ? (
        <DashboardLayout
          workspace={workspace}
          currentUser={currentUser}
          activeTab={dashboardTab}
          prefillDraft={prefillDraft}
          onClearPrefill={() => setPrefillDraft(null)}
          onTabChange={setDashboardTab}
          onGoHome={() => handleNavigate('home')}
          onLogout={handleLogout}
          onSaveSubdomain={handleSaveSubdomain}
          onDeleteSubdomain={handleDeleteSubdomain}
          onToggleUserStatus={handleToggleUserStatus}
          onToggleUserRole={handleToggleUserRole}
          onModerateSubdomain={handleModerateSubdomain}
          onToggleProvider={handleToggleProvider}
          onAddProvider={handleAddProvider}
          onUpdateSettings={handleUpdateSettings}
          onResetWorkspace={handleResetWorkspace}
          onUpdateProfile={handleUpdateProfile}
          onChangePassword={handleChangePassword}
          onDeleteAccount={handleDeleteAccount}
          onToast={showToast}
        />
      ) : (
        <>
          <Navbar
            activeView={view}
            currentUser={currentUser}
            onNavigate={handleNavigate}
          />
          <main>
            {view === 'home' && (
              <Homepage
                providers={workspace.providers}
                currentUser={currentUser}
                totalDrafts={workspace.subdomains.length}
                onQuickSearch={handleQuickSearch}
                onNavigate={handleNavigate}
              />
            )}
            {view === 'search' && (
              <SearchTool
                providers={workspace.providers}
                subdomains={workspace.subdomains}
                reservedKeywords={workspace.settings.reservedKeywords}
                initialQuery={searchSeed}
                defaultLiveDoh={
                  currentUser?.enableLiveDoh ?? workspace.settings.liveDohEnabledByDefault
                }
                onStartDraft={handleStartDraftFromPublic}
              />
            )}
            {view === 'guide' && <DeploymentGuide />}
            {view === 'auth' && (
              <AuthView
                allowNewSignups={workspace.settings.allowNewSignups}
                onLogin={handleLogin}
                onSignup={handleSignup}
              />
            )}
          </main>
        </>
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-in-up fixed right-4 bottom-4 z-[60] max-w-sm rounded-lg border border-[#2A3D68] bg-[#0E172E] px-4 py-3 text-xs leading-relaxed text-[#F1F5F9] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
