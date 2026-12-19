import { useState } from 'react';
import { ArrowRight, ExternalLink, Search } from 'lucide-react';
import type { AppView, ProviderZone, PublicUser } from '../types';

const HERO_IMAGE = '/src/assets/images/hero_nexdomain_grid_1797612127321.jpg';
const ARCH_IMAGE = '/src/assets/images/guide_dns_architecture_1797612126336.jpg';

interface HomepageProps {
  providers: ProviderZone[];
  currentUser: PublicUser | null;
  totalDrafts: number;
  onQuickSearch: (label: string) => void;
  onNavigate: (view: AppView, anchorId?: string) => void;
}

export function Homepage({
  providers,
  currentUser,
  totalDrafts,
  onQuickSearch,
  onNavigate,
}: HomepageProps) {
  const [heroInput, setHeroInput] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [archImgFailed, setArchImgFailed] = useState(false);

  const publicProviders = providers.filter((p) => p.enabled && !p.isDemoZone);

  const handleHeroSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onQuickSearch(heroInput.trim());
  };

  return (
    <div className="bg-[#060B18]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#1E2D4F]/80">
        {!heroImgFailed && (
          <img
            src={HERO_IMAGE}
            alt="Dark navy anodized architectural network panel with fine electric blue light paths"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-70"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060B18] via-[#060B18]/88 to-[#060B18]/30" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B18] via-transparent to-[#060B18]/50" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-sm font-medium tracking-wide text-[#60A5FA]">
              Your Domain. Your Identity.
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight text-[#F1F5F9] sm:text-5xl lg:text-[3.75rem]">
              Claim free subdomains with zero budget
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
              Search real public DNS records, organize subdomain drafts, and export ready-to-submit
              provider configurations. No credit card, no paid APIs, and no fabricated
              registrations.
            </p>

            {/* Instant Search Bar */}
            <form
              onSubmit={handleHeroSubmit}
              className="mt-8 flex flex-col gap-2.5 rounded-xl border border-[#1E2D4F] bg-[#0A1122]/90 p-2 backdrop-blur-sm sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={heroInput}
                  onChange={(e) => setHeroInput(e.target.value)}
                  placeholder="your-project"
                  aria-label="Search subdomain name"
                  className="w-full rounded-lg bg-transparent py-3 pr-28 pl-10 font-mono text-sm text-white placeholder-[#64748B] focus:outline-none"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs text-[#64748B]">
                  .is-a.dev
                </span>
              </div>
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                Check Name
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#94A3B8]">
              <span>No credit or debit card</span>
              <span aria-hidden="true" className="text-[#2A3D68]">·</span>
              <span>No JazzCash or EasyPaisa</span>
              <span aria-hidden="true" className="text-[#2A3D68]">·</span>
              <button
                type="button"
                onClick={() => onNavigate(currentUser ? 'dashboard' : 'auth')}
                className="text-[#CBD5E1] underline underline-offset-4 transition-colors hover:text-white"
              >
                {currentUser ? 'Open your workspace console' : 'Try local demo console'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Quantitative Facts Strip */}
      <section className="border-b border-[#1E2D4F]/80 bg-[#0A1122]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[#1E2D4F]/70 sm:grid-cols-4 sm:divide-y-0">
          <div className="px-6 py-6 lg:px-8">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#F1F5F9]">$0</p>
            <p className="mt-1 text-xs text-[#94A3B8]">Total cost · no cards accepted</p>
          </div>
          <div className="px-6 py-6 lg:px-8">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#F1F5F9]">
              {publicProviders.length}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">Free public providers listed</p>
          </div>
          <div className="px-6 py-6 lg:px-8">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#F1F5F9]">
              {totalDrafts}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">Drafts in this browser workspace</p>
          </div>
          <div className="px-6 py-6 lg:px-8">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#F1F5F9]">DoH</p>
            <p className="mt-1 text-xs text-[#94A3B8]">Free public DNS-over-HTTPS checks</p>
          </div>
        </div>
      </section>

      {/* Provider Directory (Asymmetric Bento Grid) */}
      <section id="providers" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#60A5FA]">
              01. Supported free registries
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
              Honest rules for every free provider
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#94A3B8]">
              NEXDOMAIN never invents ownership or pretends a domain is live. Each listing links
              directly to a genuinely free provider and documents its real requirements.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('search')}
            className="inline-flex h-10 items-center gap-2 self-start rounded-lg border border-[#1E2D4F] px-4 text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#0E172E] hover:text-white whitespace-nowrap shrink-0 md:self-auto"
          >
            Compare Availability
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-6">
          {publicProviders.map((provider, index) => {
            const isFeatured = index === 0 || index === 3;
            return (
              <article
                key={provider.id}
                className={`flex flex-col justify-between rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-6 transition-colors hover:border-[#2A3D68] ${
                  isFeatured ? 'md:col-span-4' : 'md:col-span-2'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                    <span>{provider.maintainer}</span>
                    <span>
                      {provider.authType === 'github_pr'
                        ? 'GitHub PR'
                        : 'Provider Dashboard'}
                    </span>
                  </div>
                  <h3 className="mt-3 font-mono text-xl font-medium text-[#F1F5F9]">
                    username.{provider.suffix}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
                    {provider.description}
                  </p>

                  <div className="mt-4 border-t border-[#1E2D4F]/70 pt-4">
                    <p className="text-xs font-medium text-[#CBD5E1]">Key limitations</p>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#94A3B8]">
                      {provider.limitations.slice(0, isFeatured ? 3 : 2).map((limitation) => (
                        <li key={limitation}>— {limitation}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2D4F]/70 pt-4 text-xs">
                  <span className="font-mono text-[#64748B]">
                    Records: {provider.supportedRecords.join(' / ')}
                  </span>
                  <a
                    href={provider.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#60A5FA] transition-colors hover:text-white"
                  >
                    Official site
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Architecture & Honesty Split Section */}
      <section className="border-y border-[#1E2D4F]/80 bg-[#0A1122]">
        <div className="mx-auto grid max-w-7xl items-stretch gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-[#60A5FA]">
              02. Provider-ready architecture
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
              Local workspace today. Real DNS API whenever you are ready.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#94A3B8]">
              NEXDOMAIN separates draft management from authoritative DNS writes. Out of the box,
              user accounts, drafts, and admin moderation run cleanly in browser storage with live
              public DNS lookups.
            </p>

            <div className="mt-8 divide-y divide-[#1E2D4F] border-y border-[#1E2D4F]">
              <div className="py-4">
                <h3 className="text-sm font-semibold text-[#F1F5F9]">Works right now (no auth)</h3>
                <p className="mt-1 text-sm text-[#94A3B8]">
                  RFC 1123 validation, live Google DoH DNS checks, user &amp; admin dashboards,
                  draft editing/deletion, and real JSON / BIND config exports.
                </p>
              </div>
              <div className="py-4">
                <h3 className="text-sm font-semibold text-[#F1F5F9]">
                  Requires external provider authorization
                </h3>
                <p className="mt-1 text-sm text-[#94A3B8]">
                  Writing live A/CNAME records, issuing TLS certificates, confirming final domain
                  ownership, and removing active DNS zones from public resolvers.
                </p>
              </div>
              <div className="py-4">
                <h3 className="text-sm font-semibold text-[#F1F5F9]">
                  Zero payment collection
                </h3>
                <p className="mt-1 text-sm text-[#94A3B8]">
                  No billing forms, no card prompts, no local payment wallets, and no hidden
                  subscription lock-ins anywhere in the platform.
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#2563EB] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                Read Free Setup Guide
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(currentUser ? 'dashboard' : 'auth')}
                className="inline-flex h-11 items-center rounded-lg border border-[#1E2D4F] px-5 text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#131E3A] hover:text-white whitespace-nowrap shrink-0"
              >
                {currentUser ? 'Go to Dashboard' : 'Create Local Account'}
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-[#1E2D4F] bg-[#060B18]">
            {archImgFailed ? (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center p-8 text-center">
                <p className="font-mono text-sm text-[#60A5FA]">DNS Delegation Layers</p>
                <p className="mt-2 max-w-xs text-xs text-[#94A3B8]">
                  Search UI &rarr; Provider Adapter &rarr; External Free DNS API or GitHub PR
                </p>
              </div>
            ) : (
              <img
                src={ARCH_IMAGE}
                alt="Isometric translucent dark slate glass layers connected by electric blue DNS routing paths"
                referrerPolicy="no-referrer"
                onError={() => setArchImgFailed(true)}
                className="h-full min-h-[320px] w-full object-cover"
              />
            )}
          </div>
        </div>
      </section>

      {/* Conversion Band */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-8 md:flex-row md:items-center lg:p-12">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#F1F5F9] sm:text-3xl">
              Start organizing your free subdomain drafts
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
              Open the local console to create an account, inspect the admin moderation panel, and
              export valid configuration files for real free providers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(currentUser ? 'dashboard' : 'auth')}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#2563EB] px-6 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
          >
            {currentUser ? 'Open Console' : 'Sign In or Sign Up'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#1E2D4F]/80 bg-[#060B18]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-base font-bold text-[#F1F5F9]">NEXDOMAIN</p>
            <p className="mt-1">Your Domain. Your Identity. · Zero-budget local demonstration mode.</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button type="button" onClick={() => onNavigate('search')} className="hover:text-white">
              Search
            </button>
            <button type="button" onClick={() => onNavigate('guide')} className="hover:text-white">
              Deployment Guide
            </button>
            <button
              type="button"
              onClick={() => onNavigate(currentUser ? 'dashboard' : 'auth')}
              className="hover:text-white"
            >
              Console
            </button>
            <span className="text-[#64748B]">© {new Date().getFullYear()} NEXDOMAIN</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
