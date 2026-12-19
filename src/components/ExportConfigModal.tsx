import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import { generateProviderExports } from '../services/dnsProviderAdapter';
import { downloadTextFile } from '../services/storage';
import type { ProviderZone, PublicUser, SubdomainEntry } from '../types';

interface ExportConfigModalProps {
  open: boolean;
  entry: SubdomainEntry | null;
  provider: ProviderZone | null;
  user: PublicUser;
  onClose: () => void;
}

type ExportTab = 'is-a-dev' | 'js-org' | 'bind' | 'cloudflare';

export function ExportConfigModal({
  open,
  entry,
  provider,
  user,
  onClose,
}: ExportConfigModalProps) {
  const [activeTab, setActiveTab] = useState<ExportTab>('is-a-dev');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !provider) return;
    if (provider.id === 'js-org') setActiveTab('js-org');
    else if (provider.id === 'is-a-dev') setActiveTab('is-a-dev');
    else if (provider.id === 'pages-dev' || provider.id === 'custom-example')
      setActiveTab('cloudflare');
    else setActiveTab('bind');
    setCopied(false);
  }, [open, provider]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !entry || !provider) return null;

  const exports = generateProviderExports(entry, provider, user.email, user.githubUsername);

  const tabMeta: Record<
    ExportTab,
    { label: string; filename: string; content: string; instructions: string }
  > = {
    'is-a-dev': {
      label: 'is-a.dev JSON',
      filename: `${entry.label}.json`,
      content: exports.isADevJson,
      instructions:
        'Fork github.com/is-a-dev/register, add this file under domains/' +
        `${entry.label}.json` +
        ', and open a pull request for maintainer review.',
    },
    'js-org': {
      label: 'JS.ORG Entry',
      filename: `${entry.label}-js-org.txt`,
      content: exports.jsOrgLine,
      instructions:
        'Add this single line alphabetically inside cnames_active.js in github.com/js-org/js.org after adding a CNAME file to your GitHub Pages repo.',
    },
    bind: {
      label: 'BIND Zone',
      filename: `${entry.label}.zone`,
      content: exports.bindZoneLine,
      instructions:
        'Import or paste this standard RFC 1035 record line inside deSEC.io, Cloudflare DNS, or any authoritative DNS host managing your zone.',
    },
    cloudflare: {
      label: 'API Payload',
      filename: `${entry.label}-dns-api.json`,
      content: exports.cloudflareApiJson,
      instructions:
        'Ready-to-send payload for a future server-side Cloudflare Free DNS proxy route. Never paste API tokens directly in frontend code.',
    },
  };

  const current = tabMeta[activeTab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up w-full max-w-2xl rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2D4F] pb-4">
          <div>
            <h2 id="export-modal-title" className="text-xl font-semibold text-[#F1F5F9]">
              Export provider configuration
            </h2>
            <p className="mt-1 font-mono text-xs text-[#60A5FA]">{entry.fqdn}</p>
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

        <div className="mt-4 flex flex-wrap gap-1 rounded-lg border border-[#1E2D4F] bg-[#0A1122] p-1">
          {(Object.keys(tabMeta) as ExportTab[]).map((tabKey) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => {
                setActiveTab(tabKey);
                setCopied(false);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tabKey
                  ? 'bg-[#131E3A] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {tabMeta[tabKey].label}
            </button>
          ))}
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-[#1E2D4F] bg-[#060B18]">
          <div className="flex items-center justify-between border-b border-[#1E2D4F] px-4 py-2.5 text-xs text-[#94A3B8]">
            <span className="font-mono">{current.filename}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 text-[#CBD5E1] hover:text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#4ADE80]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(current.filename, current.content, 'text/plain')}
                className="inline-flex items-center gap-1.5 text-[#CBD5E1] hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>
          <pre className="max-h-72 overflow-auto p-4 font-mono text-xs leading-6 text-[#E2E8F0]">
            {current.content}
          </pre>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#94A3B8]">{current.instructions}</p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2D4F] pt-4">
          <a
            href={provider.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#60A5FA] hover:text-white"
          >
            Open {provider.name} to complete submission
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
