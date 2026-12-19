import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

interface DeploymentGuideProps {
  embedded?: boolean;
}

const CHECKLIST_KEY = 'nexdomain_deploy_checklist_v1';

const CHECKLIST_ITEMS = [
  {
    id: 'gh-repo',
    label: 'Push the project files to a free public GitHub repository.',
  },
  {
    id: 'build-ok',
    label: 'Run npm install and npm run build locally to confirm zero errors.',
  },
  {
    id: 'host-deploy',
    label: 'Connect the repo to Cloudflare Pages or GitHub Pages ($0, no credit card).',
  },
  {
    id: 'provider-pick',
    label: 'Pick a real free subdomain provider (is-a.dev, js.org, pages.dev, or eu.org).',
  },
  {
    id: 'adapter-auth',
    label: 'When ready for automated DNS, attach a free deSEC.io or Cloudflare DNS proxy route.',
  },
];

const ADAPTER_SNIPPET = `// src/services/dnsProviderAdapter.ts (production hook)
// NEVER expose DNS API tokens in React client code.
// Proxy requests through a free serverless function (Cloudflare Workers / Pages Function).

export async function createViaFreeProxy(entry) {
  const res = await fetch('/api/dns/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  if (!res.ok) {
    return { confirmed: false, mode: 'external_api', message: 'Provider rejected request' };
  }
  return await res.json(); // Only return confirmed: true after real API success
}`;

export function DeploymentGuide({ embedded = false }: DeploymentGuideProps) {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(CHECKLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage error
    }
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const copyCode = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section className={embedded ? '' : 'mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8'}>
      {!embedded && (
        <div className="mb-10 max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-[#60A5FA]">
            Zero-budget blueprint · No credit card required
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-5xl">
            Deploy NEXDOMAIN for free
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#94A3B8]">
            This application is pure client-side React and TypeScript. You can publish it online in
            under ten minutes using free hosting tiers that do not require a credit card, debit
            card, JazzCash, or EasyPaisa.
          </p>
        </div>
      )}

      {/* Three Free Hosting Options */}
      <div className="grid gap-6 md:grid-cols-3">
        <article className="flex flex-col justify-between rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6">
          <div>
            <p className="text-xs font-medium text-[#60A5FA]">01. Recommended</p>
            <h2 className="mt-2 text-xl font-semibold text-[#F1F5F9]">Cloudflare Pages</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
              Unlimited static bandwidth, free HTTPS, and an instant{' '}
              <span className="font-mono text-[#CBD5E1]">*.pages.dev</span> address with no card
              needed for Pages projects.
            </p>
            <ol className="mt-4 space-y-2 text-xs leading-relaxed text-[#CBD5E1]">
              <li>1. Create a free Cloudflare account and open Workers &amp; Pages.</li>
              <li>2. Select Connect to Git and choose your NEXDOMAIN repo.</li>
              <li>3. Set Build command to <span className="font-mono text-white">npm run build</span>.</li>
              <li>4. Set Build output directory to <span className="font-mono text-white">dist</span>.</li>
            </ol>
          </div>
          <a
            href="https://pages.cloudflare.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:text-white"
          >
            Open Cloudflare Pages
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </article>

        <article className="flex flex-col justify-between rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6">
          <div>
            <p className="text-xs font-medium text-[#60A5FA]">02. Simple Git Flow</p>
            <h2 className="mt-2 text-xl font-semibold text-[#F1F5F9]">GitHub Pages</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
              Host directly from a public repository with automatic HTTPS on{' '}
              <span className="font-mono text-[#CBD5E1]">username.github.io</span>.
            </p>
            <ol className="mt-4 space-y-2 text-xs leading-relaxed text-[#CBD5E1]">
              <li>1. Push your source code to GitHub.</li>
              <li>2. Open Settings &rarr; Pages &rarr; Source: GitHub Actions.</li>
              <li>3. Use the Vite static deploy workflow uploading <span className="font-mono text-white">./dist</span>.</li>
              <li>4. Every push to <span className="font-mono text-white">main</span> updates your site automatically.</li>
            </ol>
          </div>
          <a
            href="https://pages.github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:text-white"
          >
            Open GitHub Pages
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </article>

        <article className="flex flex-col justify-between rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6">
          <div>
            <p className="text-xs font-medium text-[#60A5FA]">03. Drag &amp; Drop</p>
            <h2 className="mt-2 text-xl font-semibold text-[#F1F5F9]">Netlify Free</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
              Ideal for beginners who want to build locally once and drag the output folder to get a{' '}
              <span className="font-mono text-[#CBD5E1]">*.netlify.app</span> URL.
            </p>
            <ol className="mt-4 space-y-2 text-xs leading-relaxed text-[#CBD5E1]">
              <li>1. Run <span className="font-mono text-white">npm run build</span> on your computer.</li>
              <li>2. Create a free Netlify account (skip any paid upgrade prompts).</li>
              <li>3. Drag the generated <span className="font-mono text-white">dist</span> folder into Netlify Drop.</li>
              <li>4. Rename your site under Domain Management for free.</li>
            </ol>
          </div>
          <a
            href="https://www.netlify.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:text-white"
          >
            Open Netlify Free
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </article>
      </div>

      {/* Build Commands & Real DNS Integration */}
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-[#F1F5F9]">Local build commands</h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Run these three commands in your terminal after cloning or downloading the project:
            </p>
            <div className="mt-3 overflow-hidden rounded-xl border border-[#1E2D4F] bg-[#0A1122]">
              <div className="flex items-center justify-between border-b border-[#1E2D4F] px-4 py-2 text-xs text-[#94A3B8]">
                <span>Terminal (Node.js 20+)</span>
                <button
                  type="button"
                  onClick={() => void copyCode('cmd', 'npm install\nnpm run dev\nnpm run build')}
                  className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-white"
                >
                  {copiedId === 'cmd' ? <Check className="h-3.5 w-3.5 text-[#4ADE80]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === 'cmd' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-[#E2E8F0]">
{`npm install
npm run dev      # preview locally
npm run build    # outputs production dist/ folder`}
              </pre>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-[#F1F5F9]">Interactive launch checklist</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Progress is saved automatically in your browser ({checkedIds.length} of{' '}
              {CHECKLIST_ITEMS.length} completed).
            </p>
            <ul className="mt-4 divide-y divide-[#1E2D4F] border-y border-[#1E2D4F]">
              {CHECKLIST_ITEMS.map((item) => {
                const isDone = checkedIds.includes(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className="flex w-full items-start gap-3 py-3.5 text-left transition-colors hover:bg-[#0A1122]/60"
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          isDone
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-[#2A3D68] bg-[#060B18]'
                        }`}
                      >
                        {isDone && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span
                        className={`text-sm leading-relaxed ${
                          isDone ? 'text-[#64748B] line-through' : 'text-[#CBD5E1]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-[#F1F5F9]">
              Connecting a real free DNS provider later
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
              Browser-only apps cannot safely hold secret DNS API keys. When you obtain a real
              domain delegation (for example an <span className="font-mono text-[#CBD5E1]">eu.org</span>{' '}
              zone hosted free on <span className="font-mono text-[#CBD5E1]">deSEC.io</span>), keep
              the API token inside a free serverless proxy route and swap the adapter inside{' '}
              <span className="font-mono text-[#CBD5E1]">src/services/dnsProviderAdapter.ts</span>.
            </p>
            <div className="mt-3 overflow-hidden rounded-xl border border-[#1E2D4F] bg-[#0A1122]">
              <div className="flex items-center justify-between border-b border-[#1E2D4F] px-4 py-2 text-xs text-[#94A3B8]">
                <span>Adapter integration blueprint</span>
                <button
                  type="button"
                  onClick={() => void copyCode('adapter', ADAPTER_SNIPPET)}
                  className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-white"
                >
                  {copiedId === 'adapter' ? (
                    <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === 'adapter' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-5 text-[#CBD5E1]">
                {ADAPTER_SNIPPET}
              </pre>
            </div>
          </div>

          <div className="rounded-xl border border-[#1E2D4F] bg-[#0A1122] p-5">
            <h3 className="text-sm font-semibold text-[#F1F5F9]">Free DNS tools without cards</h3>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#94A3B8]">
              <li>
                <span className="font-medium text-[#CBD5E1]">deSEC.io:</span> Free, open-source,
                DNSSEC-signed authoritative DNS with a clean REST API. No credit card required.
              </li>
              <li>
                <span className="font-medium text-[#CBD5E1]">EU.org:</span> Free subdomain
                delegation that lets you assign deSEC or Cloudflare nameservers once approved.
              </li>
              <li>
                <span className="font-medium text-[#CBD5E1]">is-a.dev &amp; js.org:</span> Free
                community DNS registries operated via GitHub Pull Requests — use NEXDOMAIN&rsquo;s
                built-in export generator to prepare valid payloads.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
