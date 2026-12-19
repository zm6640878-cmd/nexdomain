import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  checkAvailabilityForProvider,
  describeOutcome,
  validateSubdomainLabel,
} from '../services/dnsProviderAdapter';
import type { AvailabilityResult, ProviderZone, SubdomainEntry } from '../types';

interface SearchToolProps {
  providers: ProviderZone[];
  subdomains: SubdomainEntry[];
  reservedKeywords: string[];
  initialQuery?: string;
  defaultLiveDoh?: boolean;
  embedded?: boolean;
  onStartDraft: (label: string, providerId: string, lastCheck?: AvailabilityResult) => void;
}

export function SearchTool({
  providers,
  subdomains,
  reservedKeywords,
  initialQuery = '',
  defaultLiveDoh = true,
  embedded = false,
  onStartDraft,
}: SearchToolProps) {
  const enabledProviders = providers.filter((p) => p.enabled);
  const [query, setQuery] = useState(initialQuery);
  const [useLiveDoh, setUseLiveDoh] = useState(defaultLiveDoh);
  const [filterMode, setFilterMode] = useState<'all' | 'draftable' | 'github_pr'>('all');
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState<AvailabilityResult[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = async (rawInput: string) => {
    const cleaned = rawInput.trim().toLowerCase().replace(/\s+/g, '-');
    setQuery(cleaned);
    const validation = validateSubdomainLabel(cleaned, reservedKeywords);
    setHasSearched(true);

    if (!validation.valid) {
      setValidationError(validation.error ?? 'Invalid subdomain label.');
      setResults([]);
      return;
    }

    setValidationError(null);
    setChecking(true);
    try {
      const checks = await Promise.all(
        enabledProviders.map((provider) =>
          checkAvailabilityForProvider(
            cleaned,
            provider,
            subdomains,
            reservedKeywords,
            useLiveDoh
          )
        )
      );
      setResults(checks);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (initialQuery.trim().length >= 3) {
      void runSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void runSearch(query);
  };

  const visibleResults = results.filter((item) => {
    if (filterMode === 'draftable') return item.canDraft;
    if (filterMode === 'github_pr') return item.provider.authType === 'github_pr';
    return true;
  });

  const sampleSuggestions = ['my-portfolio', 'open-docs', 'study-notes', 'dev-canvas'];

  return (
    <section className={embedded ? '' : 'mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8'}>
      {!embedded && (
        <div className="mb-10 max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-[#60A5FA]">
            Public DNS lookup · Local workspace check · $0 cost
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-5xl">
            Check free subdomain availability
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#94A3B8]">
            Validate hostname syntax and query live public DNS records across genuinely free
            providers. Results never claim ownership until the provider confirms your submission.
          </p>
        </div>
      )}

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#1E2D4F] bg-[#0E172E] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter desired label (for example: my-portfolio)"
              aria-label="Subdomain label"
              className="w-full rounded-lg border border-[#1E2D4F] bg-[#060B18] py-3 pr-4 pl-10 font-mono text-sm text-[#F1F5F9] placeholder-[#64748B] transition-colors focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={checking}
            className="inline-flex h-[46px] items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {checking ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking DNS
              </>
            ) : (
              'Check Availability'
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-[#1E2D4F]/70 pt-3 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-[#64748B]">Try:</span>
            {sampleSuggestions.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => void runSearch(sample)}
                className="font-mono text-[#CBD5E1] underline-offset-4 transition-colors hover:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
              >
                {sample}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 select-none">
            <input
              type="checkbox"
              checked={useLiveDoh}
              onChange={(e) => setUseLiveDoh(e.target.checked)}
              className="h-4 w-4 rounded border-[#2A3D68] bg-[#060B18] accent-[#2563EB]"
            />
            <span className="whitespace-nowrap shrink-0">Live public DNS lookup (dns.google)</span>
          </label>
        </div>
      </form>

      {/* Honest limitation note */}
      <div className="mt-4 flex items-start gap-3 rounded-lg border border-[#1E2D4F] bg-[#0A1122] px-4 py-3 text-xs leading-relaxed text-[#94A3B8]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
        <p>
          Honest check notice: Public DNS queries detect existing A and CNAME records only. A label
          showing &ldquo;No Public DNS Record Found&rdquo; can still be reserved inside a provider&rsquo;s
          private dashboard or pull request queue. NEXDOMAIN saves drafts locally until you authorize
          or submit through the external provider.
        </p>
      </div>

      {/* Validation error */}
      {validationError && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-4 text-sm text-[#FCA5A5]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#F87171]" />
          <div>
            <p className="font-medium text-[#FEE2E2]">Cannot check this subdomain label</p>
            <p className="mt-1 text-[#FCA5A5]">{validationError}</p>
          </div>
        </div>
      )}

      {/* Results toolbar */}
      {hasSearched && !validationError && (
        <div className="mt-8">
          <div className="flex flex-col gap-3 border-b border-[#1E2D4F] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-[#CBD5E1]">
              {checking ? (
                <span>Querying {enabledProviders.length} free providers...</span>
              ) : (
                <span>
                  Showing <span className="font-mono tabular-nums text-white">{visibleResults.length}</span>{' '}
                  provider checks for{' '}
                  <span className="font-mono text-[#60A5FA]">{query}</span>
                </span>
              )}
            </div>

            <div
              className="flex items-center gap-1 rounded-lg bg-[#0A1122] p-1 border border-[#1E2D4F]"
              role="group"
              aria-label="Filter provider results"
            >
              {(
                [
                  { id: 'all', label: 'All Providers' },
                  { id: 'draftable', label: 'Draft Eligible' },
                  { id: 'github_pr', label: 'GitHub PR' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filterMode === tab.id
                      ? 'bg-[#131E3A] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {checking ? (
            <div className="divide-y divide-[#1E2D4F]/70 border-b border-[#1E2D4F]/70">
              {enabledProviders.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-4 py-5">
                  <div className="space-y-2">
                    <div className="h-4 w-52 animate-pulse rounded bg-[#131E3A]" />
                    <div className="h-3 w-72 animate-pulse rounded bg-[#0E172E]" />
                  </div>
                  <div className="h-9 w-28 animate-pulse rounded-lg bg-[#131E3A]" />
                </div>
              ))}
            </div>
          ) : visibleResults.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#94A3B8]">
              No providers matched this filter. Switch to All Providers to inspect every option.
            </div>
          ) : (
            <div className="divide-y divide-[#1E2D4F]/80 border-b border-[#1E2D4F]/80">
              {visibleResults.map((res) => {
                const statusMeta = describeOutcome(res.outcome);
                const statusColorClass =
                  statusMeta.tone === 'positive'
                    ? 'text-[#4ADE80]'
                    : statusMeta.tone === 'danger'
                      ? 'text-[#F87171]'
                      : statusMeta.tone === 'warning'
                        ? 'text-[#FBBF24]'
                        : 'text-[#94A3B8]';

                return (
                  <div
                    key={res.provider.id}
                    className="flex flex-col gap-4 py-5 transition-colors hover:bg-[#0A1122]/60 sm:flex-row sm:items-center sm:justify-between sm:px-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-mono text-base font-medium text-[#F1F5F9] break-all">
                          {res.fqdn}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className={`inline-flex items-center gap-1 font-medium ${statusColorClass}`}>
                          {statusMeta.tone === 'positive' && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {statusMeta.tone === 'danger' && <AlertCircle className="h-3.5 w-3.5" />}
                          {statusMeta.tone === 'warning' && <Info className="h-3.5 w-3.5" />}
                          {statusMeta.label}
                        </span>
                        <span className="text-[#475569]" aria-hidden="true">·</span>
                        <span className="text-[#94A3B8]">{res.provider.name}</span>
                        <span className="text-[#475569]" aria-hidden="true">·</span>
                        <span className="text-[#94A3B8]">
                          {res.provider.authType === 'github_pr'
                            ? 'GitHub PR Required'
                            : res.provider.authType === 'local_demo'
                              ? 'Template Only'
                              : 'Provider Portal Auth'}
                        </span>
                        <span className="text-[#475569]" aria-hidden="true">·</span>
                        <span className="text-[#94A3B8]">$0 Free</span>
                      </div>

                      <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#94A3B8]">
                        {res.detail}
                      </p>

                      {res.dnsRecords && res.dnsRecords.length > 0 && (
                        <div className="mt-2 font-mono text-xs text-[#FCA5A5]">
                          Observed DNS: {res.dnsRecords.join(' · ')}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={res.provider.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1E2D4F] px-3.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-[#131E3A] hover:text-white whitespace-nowrap shrink-0"
                      >
                        Provider Site
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        disabled={!res.canDraft}
                        onClick={() => onStartDraft(res.label, res.provider.id, res)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#131E3A] disabled:text-[#64748B] whitespace-nowrap shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Save Draft
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!hasSearched && (
        <div className="mt-8 rounded-xl border border-dashed border-[#1E2D4F] bg-[#0A1122]/40 p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#F1F5F9]">
            Ready to test a subdomain name
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
            Enter a label between 3 and 63 characters to check RFC 1123 syntax, local draft
            reservations, and live public DNS records across {enabledProviders.length} free
            providers.
          </p>
        </div>
      )}
    </section>
  );
}
