import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import { downloadTextFile } from '../services/storage';
import type { ProviderZone, PublicUser, SubdomainEntry } from '../types';

interface ProfileSettingsProps {
  user: PublicUser;
  userSubdomains: SubdomainEntry[];
  providers: ProviderZone[];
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
}

export function ProfileSettings({
  user,
  userSubdomains,
  providers,
  onUpdateProfile,
  onChangePassword,
  onDeleteAccount,
}: ProfileSettingsProps) {
  const [name, setName] = useState(user.name);
  const [handle, setHandle] = useState(user.handle);
  const [githubUsername, setGithubUsername] = useState(user.githubUsername);
  const [bio, setBio] = useState(user.bio);
  const [defaultProviderId, setDefaultProviderId] = useState(user.defaultProviderId);
  const [enableLiveDoh, setEnableLiveDoh] = useState(user.enableLiveDoh);
  const [profileMessage, setProfileMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMessage, setPwMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleProfileSave = (event: React.FormEvent) => {
    event.preventDefault();
    setProfileMessage(null);
    const res = onUpdateProfile({
      name: name.trim(),
      handle: handle.trim().toLowerCase(),
      githubUsername: githubUsername.trim().replace(/^@/, ''),
      bio: bio.trim(),
      defaultProviderId,
      enableLiveDoh,
    });
    setProfileMessage(
      res.ok
        ? { ok: true, text: 'Profile settings saved to local storage.' }
        : { ok: false, text: res.error ?? 'Could not save profile.' }
    );
  };

  const handlePasswordSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setPwMessage(null);
    if (newPassword.length < 8) {
      setPwMessage({ ok: false, text: 'New password must be at least 8 characters.' });
      return;
    }
    setPwSaving(true);
    const res = await onChangePassword(currentPassword, newPassword);
    setPwSaving(false);
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setPwMessage({ ok: true, text: 'Local password digest updated.' });
    } else {
      setPwMessage({ ok: false, text: res.error ?? 'Password update failed.' });
    }
  };

  const handleExportMine = () => {
    downloadTextFile(
      `nexdomain-profile-${user.handle || 'user'}.json`,
      JSON.stringify({ profile: user, drafts: userSubdomains }, null, 2)
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Main Profile Form */}
      <form
        onSubmit={handleProfileSave}
        className="space-y-4 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6 lg:col-span-2"
      >
        <div className="border-b border-[#1E2D4F] pb-4">
          <h2 className="text-lg font-semibold text-[#F1F5F9]">Profile &amp; preferences</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Your GitHub username and email automatically populate exported{' '}
            <span className="font-mono">is-a.dev</span> pull request files.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-[#CBD5E1]">
              Display Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-xs font-medium text-[#CBD5E1]">
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              value={user.email}
              disabled
              className="mt-1.5 w-full cursor-not-allowed rounded-lg border border-[#1E2D4F]/60 bg-[#0A1122] px-3.5 py-2.5 text-sm text-[#64748B]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-handle" className="block text-xs font-medium text-[#CBD5E1]">
              Workspace Handle
            </label>
            <input
              id="prof-handle"
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-gh" className="block text-xs font-medium text-[#CBD5E1]">
              GitHub Username
            </label>
            <input
              id="prof-gh"
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="your-github-username"
              className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-bio" className="block text-xs font-medium text-[#CBD5E1]">
            Short Bio
          </label>
          <textarea
            id="prof-bio"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        <div className="grid gap-4 border-t border-[#1E2D4F] pt-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-provider" className="block text-xs font-medium text-[#CBD5E1]">
              Default Free Provider
            </label>
            <select
              id="prof-provider"
              value={defaultProviderId}
              onChange={(e) => setDefaultProviderId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
            >
              {providers
                .filter((p) => p.enabled)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (*.{p.suffix})
                  </option>
                ))}
            </select>
          </div>
          <label className="flex items-center gap-3 self-end rounded-lg border border-[#1E2D4F] bg-[#0A1122] px-3.5 py-2.5 text-xs text-[#CBD5E1]">
            <input
              type="checkbox"
              checked={enableLiveDoh}
              onChange={(e) => setEnableLiveDoh(e.target.checked)}
              className="h-4 w-4 accent-[#2563EB]"
            />
            Run live public DNS checks by default
          </label>
        </div>

        {profileMessage && (
          <p className={`text-xs ${profileMessage.ok ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'}`}>
            {profileMessage.text}
          </p>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8]"
          >
            Save Profile
          </button>
        </div>
      </form>

      {/* Security & Data Column */}
      <div className="space-y-6">
        <form
          onSubmit={handlePasswordSave}
          className="space-y-3 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6"
        >
          <h3 className="text-base font-semibold text-[#F1F5F9]">Change password</h3>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (8+ chars)"
            className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
          />
          {pwMessage && (
            <p className={`text-xs ${pwMessage.ok ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'}`}>
              {pwMessage.text}
            </p>
          )}
          <button
            type="submit"
            disabled={pwSaving}
            className="w-full rounded-lg border border-[#1E2D4F] bg-[#131E3A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E2D4F] disabled:opacity-60"
          >
            {pwSaving ? 'Updating...' : 'Update Password'}
          </button>
        </form>

        <div className="space-y-3 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6">
          <h3 className="text-base font-semibold text-[#F1F5F9]">Your data</h3>
          <p className="text-xs leading-relaxed text-[#94A3B8]">
            Export a copy of your profile and {userSubdomains.length} saved drafts, or remove your
            local account permanently.
          </p>
          <button
            type="button"
            onClick={handleExportMine}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#1E2D4F] bg-[#0A1122] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:bg-[#131E3A]"
          >
            <Download className="h-3.5 w-3.5" />
            Download My JSON
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#DC2626]/40 bg-[#DC2626]/10 px-4 py-2 text-xs font-medium text-[#FCA5A5] hover:bg-[#DC2626]/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Local Account
          </button>
        </div>
      </div>

      <ConfirmModal
        open={confirmDelete}
        title="Delete local account?"
        description="Your account profile and all subdomain drafts created under it in this browser will be deleted. External domains registered on third-party providers are unaffected."
        confirmLabel="Delete Account"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          onDeleteAccount();
        }}
      />
    </div>
  );
}
