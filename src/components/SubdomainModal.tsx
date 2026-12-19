import { useEffect, useState } from 'react';
import { Info, X } from 'lucide-react';
import { validateRecordTarget, validateSubdomainLabel } from '../services/dnsProviderAdapter';
import type {
  ProviderZone,
  RecordType,
  SubdomainEntry,
  SubdomainStatus,
} from '../types';

interface SubdomainModalProps {
  open: boolean;
  providers: ProviderZone[];
  existingSubdomains: SubdomainEntry[];
  reservedKeywords: string[];
  editingEntry: SubdomainEntry | null;
  initialLabel?: string;
  initialProviderId?: string;
  onSave: (payload: {
    id?: string;
    label: string;
    providerId: string;
    recordType: RecordType;
    targetValue: string;
    ttl: number;
    status: SubdomainStatus;
    description: string;
  }) => { ok: boolean; error?: string };
  onClose: () => void;
}

const RECORD_PLACEHOLDERS: Record<RecordType, string> = {
  CNAME: 'username.github.io',
  A: '185.199.108.153',
  AAAA: '2606:50c0:8000::153',
  URL_REDIRECT: 'https://your-project.pages.dev',
  TXT: 'v=spf1 -all',
};

export function SubdomainModal({
  open,
  providers,
  existingSubdomains,
  reservedKeywords,
  editingEntry,
  initialLabel = '',
  initialProviderId,
  onSave,
  onClose,
}: SubdomainModalProps) {
  const enabledProviders = providers.filter((p) => p.enabled || p.id === editingEntry?.providerId);

  const [label, setLabel] = useState('');
  const [providerId, setProviderId] = useState('');
  const [recordType, setRecordType] = useState<RecordType>('CNAME');
  const [targetValue, setTargetValue] = useState('');
  const [ttl, setTtl] = useState(3600);
  const [status, setStatus] = useState<SubdomainStatus>('draft');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingEntry) {
      setLabel(editingEntry.label);
      setProviderId(editingEntry.providerId);
      setRecordType(editingEntry.recordType);
      setTargetValue(editingEntry.targetValue);
      setTtl(editingEntry.ttl);
      setStatus(editingEntry.status === 'flagged' ? 'draft' : editingEntry.status);
      setDescription(editingEntry.description);
    } else {
      const defaultProv =
        enabledProviders.find((p) => p.id === initialProviderId) ?? enabledProviders[0];
      setLabel(initialLabel);
      setProviderId(defaultProv?.id ?? '');
      setRecordType(defaultProv?.supportedRecords[0] ?? 'CNAME');
      setTargetValue('');
      setTtl(3600);
      setStatus('draft');
      setDescription('');
    }
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingEntry, initialLabel, initialProviderId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedProvider =
    providers.find((p) => p.id === providerId) ?? enabledProviders[0];

  const handleProviderChange = (newProviderId: string) => {
    setProviderId(newProviderId);
    const nextProv = providers.find((p) => p.id === newProviderId);
    if (nextProv && !nextProv.supportedRecords.includes(recordType)) {
      setRecordType(nextProv.supportedRecords[0]);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!selectedProvider) {
      setError('Select a free provider zone.');
      return;
    }

    const labelValidation = validateSubdomainLabel(label, reservedKeywords);
    if (!labelValidation.valid || !labelValidation.normalized) {
      setError(labelValidation.error ?? 'Invalid subdomain label.');
      return;
    }

    const duplicate = existingSubdomains.find(
      (s) =>
        s.providerId === selectedProvider.id &&
        s.label === labelValidation.normalized &&
        s.id !== editingEntry?.id
    );
    if (duplicate) {
      setError(
        `${labelValidation.normalized}.${selectedProvider.suffix} is already saved in this local workspace.`
      );
      return;
    }

    const targetValidation = validateRecordTarget(recordType, targetValue);
    if (!targetValidation.valid || !targetValidation.normalized) {
      setError(targetValidation.error ?? 'Invalid target value.');
      return;
    }

    const result = onSave({
      id: editingEntry?.id,
      label: labelValidation.normalized,
      providerId: selectedProvider.id,
      recordType,
      targetValue: targetValidation.normalized,
      ttl,
      status,
      description: description.trim(),
    });

    if (!result.ok) {
      setError(result.error ?? 'Could not save draft.');
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subdomain-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2D4F] pb-4">
          <div>
            <h2 id="subdomain-modal-title" className="text-xl font-semibold text-[#F1F5F9]">
              {editingEntry ? 'Edit subdomain draft' : 'Create subdomain draft'}
            </h2>
            <p className="mt-1 font-mono text-xs text-[#60A5FA]">
              {(label.trim().toLowerCase() || 'name')}.{selectedProvider?.suffix ?? 'provider.example'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#131E3A] hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-label" className="block text-xs font-medium text-[#CBD5E1]">
                Subdomain Label
              </label>
              <input
                id="sub-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value.toLowerCase())}
                placeholder="my-project"
                className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sub-provider" className="block text-xs font-medium text-[#CBD5E1]">
                Free Provider Zone
              </label>
              <select
                id="sub-provider"
                value={providerId}
                onChange={(e) => handleProviderChange(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {enabledProviders.map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {prov.name} (*.{prov.suffix})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="sub-type" className="block text-xs font-medium text-[#CBD5E1]">
                Record Type
              </label>
              <select
                id="sub-type"
                value={recordType}
                onChange={(e) => setRecordType(e.target.value as RecordType)}
                className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2.5 font-mono text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {(selectedProvider?.supportedRecords ?? ['CNAME']).map((type) => (
                  <option key={type} value={type}>
                    {type === 'URL_REDIRECT' ? 'URL Redirect' : type}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sub-target" className="block text-xs font-medium text-[#CBD5E1]">
                Destination / Target Value
              </label>
              <input
                id="sub-target"
                type="text"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder={RECORD_PLACEHOLDERS[recordType]}
                className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-ttl" className="block text-xs font-medium text-[#CBD5E1]">
                TTL Preference (seconds)
              </label>
              <select
                id="sub-ttl"
                value={ttl}
                onChange={(e) => setTtl(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2.5 font-mono text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                <option value={300}>300 (5 min)</option>
                <option value={600}>600 (10 min)</option>
                <option value={3600}>3600 (1 hour)</option>
                <option value={14400}>14400 (4 hours)</option>
                <option value={86400}>86400 (24 hours)</option>
              </select>
            </div>

            <div>
              <label htmlFor="sub-status" className="block text-xs font-medium text-[#CBD5E1]">
                Draft Workflow Stage
              </label>
              <select
                id="sub-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as SubdomainStatus)}
                className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="draft">Local Draft</option>
                <option value="ready_for_export">Ready for Provider Export</option>
                <option value="pending_auth">Awaiting External Provider Auth</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="sub-desc" className="block text-xs font-medium text-[#CBD5E1]">
              Notes / Project Description <span className="text-[#64748B]">(optional)</span>
            </label>
            <textarea
              id="sub-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary included in exported provider pull request files"
              className="mt-1.5 w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-[#1E2D4F] bg-[#0A1122] px-3.5 py-3 text-xs leading-relaxed text-[#94A3B8]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
            <p>
              Saving here records a local draft only. Live DNS records will not be published until
              you authorize or submit the exported config on{' '}
              <span className="text-[#CBD5E1]">{selectedProvider?.name ?? 'the provider'}</span>.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-[#DC2626]/40 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#1E2D4F] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1E2D4F] px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:bg-[#131E3A] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8]"
            >
              {editingEntry ? 'Save Changes' : 'Save Local Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
