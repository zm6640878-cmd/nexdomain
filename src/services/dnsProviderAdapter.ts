import type {
  AvailabilityOutcome,
  AvailabilityResult,
  ProviderZone,
  RecordType,
  SubdomainEntry,
  ValidationResult,
} from '../types';

/**
 * NEXDOMAIN Provider Adapter Interface
 *
 * Keep this contract clean so any genuinely free DNS provider can be connected
 * later (e.g., deSEC.io REST API, Cloudflare Free DNS API for a domain you own,
 * or a GitHub Pull Request bot for community registries like is-a.dev / js.org).
 *
 * IMPORTANT: Never report `confirmed: true` unless the upstream provider API
 * returns an authoritative confirmation response.
 */
export interface ProviderSyncResult {
  confirmed: boolean;
  mode: 'local_draft_only' | 'external_api';
  message: string;
  externalRef?: string;
}

export interface DnsProviderAdapter {
  id: string;
  displayName: string;
  requiresExternalAuth: boolean;
  checkAvailability(
    label: string,
    provider: ProviderZone,
    localSubdomains: SubdomainEntry[],
    reservedKeywords: string[],
    useLiveDoh: boolean
  ): Promise<AvailabilityResult>;
  requestCreate(entry: SubdomainEntry, provider: ProviderZone): Promise<ProviderSyncResult>;
  requestUpdate(entry: SubdomainEntry, provider: ProviderZone): Promise<ProviderSyncResult>;
  requestDelete(entry: SubdomainEntry, provider: ProviderZone): Promise<ProviderSyncResult>;
}

export function validateSubdomainLabel(
  rawLabel: string,
  reservedKeywords: string[]
): ValidationResult {
  const normalized = rawLabel.trim().toLowerCase();

  if (!normalized) {
    return { valid: false, error: 'Enter a subdomain label to check availability.' };
  }
  if (normalized.length < 3) {
    return { valid: false, error: 'Subdomain label must be at least 3 characters long.' };
  }
  if (normalized.length > 63) {
    return { valid: false, error: 'Subdomain label must be 63 characters or fewer (RFC 1123).' };
  }
  if (!/^[a-z0-9-]+$/.test(normalized)) {
    return {
      valid: false,
      error: 'Use only lowercase letters (a-z), numbers (0-9), and hyphens (-).',
    };
  }
  if (normalized.startsWith('-') || normalized.endsWith('-')) {
    return { valid: false, error: 'Subdomain label cannot start or end with a hyphen.' };
  }
  if (normalized.includes('--')) {
    return { valid: false, error: 'Avoid consecutive hyphens (--) in standard hostnames.' };
  }
  if (reservedKeywords.includes(normalized)) {
    return {
      valid: false,
      error: `"${normalized}" is reserved by platform policy to prevent system conflicts.`,
    };
  }

  return { valid: true, normalized };
}

export function validateRecordTarget(recordType: RecordType, rawValue: string): ValidationResult {
  const val = rawValue.trim();
  if (!val) {
    return { valid: false, error: 'Target value is required.' };
  }

  if (recordType === 'A') {
    const ipv4 =
      /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
    if (!ipv4.test(val)) {
      return { valid: false, error: 'Enter a valid IPv4 address (for example: 185.199.108.153).' };
    }
    return { valid: true, normalized: val };
  }

  if (recordType === 'AAAA') {
    const ipv6 = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;
    if (!ipv6.test(val)) {
      return { valid: false, error: 'Enter a valid IPv6 address (for example: 2606:50c0:8000::153).' };
    }
    return { valid: true, normalized: val };
  }

  if (recordType === 'CNAME') {
    const cleaned = val.replace(/\.$/, '').toLowerCase();
    const hostRegex = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
    if (!hostRegex.test(cleaned)) {
      return {
        valid: false,
        error: 'Enter a valid destination hostname (for example: username.github.io).',
      };
    }
    return { valid: true, normalized: cleaned };
  }

  if (recordType === 'URL_REDIRECT') {
    try {
      const parsed = new URL(val);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { valid: false, error: 'Redirect URL must begin with https:// or http://.' };
      }
      return { valid: true, normalized: parsed.toString() };
    } catch {
      return {
        valid: false,
        error: 'Enter a complete URL including https:// (for example: https://example.com).',
      };
    }
  }

  if (recordType === 'TXT') {
    if (val.length > 255) {
      return { valid: false, error: 'TXT record string must be 255 characters or fewer.' };
    }
    return { valid: true, normalized: val };
  }

  return { valid: true, normalized: val };
}

interface GoogleDohAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

interface GoogleDohResponse {
  Status: number; // 0 = NOERROR, 3 = NXDOMAIN
  Answer?: GoogleDohAnswer[];
}

const DNS_TYPE_LABELS: Record<number, string> = {
  1: 'A',
  2: 'NS',
  5: 'CNAME',
  16: 'TXT',
  28: 'AAAA',
};

async function queryPublicDoh(fqdn: string): Promise<{
  ok: boolean;
  hasRecords: boolean;
  records: string[];
  status?: number;
}> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5500);

  try {
    const types = ['A', 'CNAME'];
    const responses = await Promise.all(
      types.map(async (type) => {
        const res = await fetch(
          `https://dns.google/resolve?name=${encodeURIComponent(fqdn)}&type=${type}`,
          { signal: controller.signal, headers: { Accept: 'application/dns-json' } }
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as GoogleDohResponse;
      })
    );

    const recordSet = new Set<string>();
    let sawNoError = false;

    for (const json of responses) {
      if (json.Status === 0) sawNoError = true;
      if (json.Answer && json.Answer.length > 0) {
        for (const ans of json.Answer) {
          const typeLabel = DNS_TYPE_LABELS[ans.type] ?? `TYPE${ans.type}`;
          recordSet.add(`${typeLabel} → ${ans.data}`);
        }
      }
    }

    const records = Array.from(recordSet);
    return {
      ok: true,
      hasRecords: records.length > 0,
      records,
      status: sawNoError ? 0 : responses[0]?.Status,
    };
  } catch {
    return { ok: false, hasRecords: false, records: [] };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function checkAvailabilityForProvider(
  rawLabel: string,
  provider: ProviderZone,
  localSubdomains: SubdomainEntry[],
  reservedKeywords: string[],
  useLiveDoh: boolean
): Promise<AvailabilityResult> {
  const checkedAt = new Date().toISOString();
  const validation = validateSubdomainLabel(rawLabel, reservedKeywords);
  const label = rawLabel.trim().toLowerCase();
  const fqdn = `${label || 'name'}.${provider.suffix}`;

  if (!validation.valid || !validation.normalized) {
    const isReserved = reservedKeywords.includes(label);
    return {
      provider,
      fqdn,
      label,
      outcome: isReserved ? 'reserved_keyword' : 'invalid_syntax',
      source: 'local_validation',
      detail: validation.error ?? 'Invalid subdomain label.',
      checkedAt,
      canDraft: false,
    };
  }

  const normalizedLabel = validation.normalized;
  const fullDomain = `${normalizedLabel}.${provider.suffix}`;

  // Check local browser workspace first
  const localMatch = localSubdomains.find(
    (item) => item.providerId === provider.id && item.label === normalizedLabel
  );
  if (localMatch) {
    return {
      provider,
      fqdn: fullDomain,
      label: normalizedLabel,
      outcome: 'reserved_locally',
      source: 'local_storage',
      detail:
        'A draft for this hostname already exists in this browser workspace. Edit or delete it in Subdomains.',
      checkedAt,
      canDraft: false,
    };
  }

  // Do not run public DNS checks on non-routable demo zones
  if (!provider.isPubliclyVerifiable || !useLiveDoh) {
    return {
      provider,
      fqdn: fullDomain,
      label: normalizedLabel,
      outcome: 'lookup_unavailable',
      source: 'local_storage',
      detail: provider.isDemoZone
        ? 'Placeholder zone for local drafting only. Replace with a domain you control to enable real DNS checks.'
        : 'Live public DNS lookup is paused. Only local draft uniqueness was checked.',
      checkedAt,
      canDraft: true,
    };
  }

  const doh = await queryPublicDoh(fullDomain);
  if (!doh.ok) {
    return {
      provider,
      fqdn: fullDomain,
      label: normalizedLabel,
      outcome: 'lookup_unavailable',
      source: 'google_doh',
      detail:
        'Public DNS-over-HTTPS query could not be reached. Local draft uniqueness passed; verify directly on the provider before submitting.',
      checkedAt,
      canDraft: true,
    };
  }

  if (doh.hasRecords) {
    return {
      provider,
      fqdn: fullDomain,
      label: normalizedLabel,
      outcome: 'record_exists',
      source: 'google_doh',
      detail:
        'Public DNS already returned active records for this hostname. Treat as taken and choose a different label.',
      dnsRecords: doh.records.slice(0, 4),
      checkedAt,
      canDraft: false,
    };
  }

  return {
    provider,
    fqdn: fullDomain,
    label: normalizedLabel,
    outcome: 'no_record_found',
    source: 'google_doh',
    detail:
      'No public A or CNAME record was found right now. This does not guarantee ownership—confirm directly with the provider after authorizing.',
    checkedAt,
    canDraft: true,
  };
}

/**
 * Default adapter running safely with zero credentials and zero budget.
 * Never fabricates external registration confirmations.
 */
export const localDraftAdapter: DnsProviderAdapter = {
  id: 'local_draft_adapter',
  displayName: 'Local Draft Workspace (No External Auth Connected)',
  requiresExternalAuth: true,
  checkAvailability: checkAvailabilityForProvider,
  async requestCreate(entry, provider) {
    return {
      confirmed: false,
      mode: 'local_draft_only',
      message: `Saved ${entry.fqdn} as a local draft. Live DNS creation requires authorization with ${provider.name}.`,
    };
  },
  async requestUpdate(entry, provider) {
    return {
      confirmed: false,
      mode: 'local_draft_only',
      message: `Updated local draft for ${entry.fqdn}. Re-export your configuration to apply changes on ${provider.name}.`,
    };
  },
  async requestDelete(entry, provider) {
    return {
      confirmed: false,
      mode: 'local_draft_only',
      message: `Removed local draft for ${entry.fqdn}. If you already registered it externally, delete it inside ${provider.name}.`,
    };
  },
};

export function describeOutcome(outcome: AvailabilityOutcome): {
  label: string;
  tone: 'neutral' | 'positive' | 'warning' | 'danger';
} {
  switch (outcome) {
    case 'no_record_found':
      return { label: 'No Public DNS Record Found', tone: 'positive' };
    case 'record_exists':
      return { label: 'Existing DNS Record Found', tone: 'danger' };
    case 'reserved_locally':
      return { label: 'Saved in Local Workspace', tone: 'warning' };
    case 'reserved_keyword':
      return { label: 'Reserved Keyword', tone: 'danger' };
    case 'invalid_syntax':
      return { label: 'Invalid Format', tone: 'danger' };
    case 'lookup_unavailable':
      return { label: 'Local Check Only', tone: 'neutral' };
  }
}

export function generateProviderExports(
  entry: SubdomainEntry,
  provider: ProviderZone,
  ownerEmail: string,
  githubUsername: string
): {
  isADevJson: string;
  jsOrgLine: string;
  bindZoneLine: string;
  cloudflareApiJson: string;
} {
  const cleanTarget = entry.targetValue.trim();
  const isADevPayload = {
    description: entry.description || `Project hosted via ${provider.suffix}`,
    repo: githubUsername
      ? `https://github.com/${githubUsername}`
      : 'https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPO',
    owner: {
      username: githubUsername || 'YOUR_GITHUB_USERNAME',
      email: ownerEmail,
    },
    records:
      entry.recordType === 'CNAME'
        ? { CNAME: cleanTarget }
        : entry.recordType === 'A'
          ? { A: [cleanTarget] }
          : entry.recordType === 'AAAA'
            ? { AAAA: [cleanTarget] }
            : entry.recordType === 'URL_REDIRECT'
              ? { URL: cleanTarget }
              : { TXT: cleanTarget },
  };

  const jsOrgLine =
    entry.recordType === 'CNAME'
      ? `  "${entry.label}": "${cleanTarget}",`
      : `  // Note: js.org primarily expects a CNAME target pointing to github.io or a static host\n  "${entry.label}": "${cleanTarget}",`;

  const bindType = entry.recordType === 'URL_REDIRECT' ? 'CNAME' : entry.recordType;
  const bindTarget =
    bindType === 'TXT'
      ? `"${cleanTarget.replace(/"/g, '\\"')}"`
      : bindType === 'CNAME'
        ? `${cleanTarget.replace(/\.$/, '')}.`
        : cleanTarget;

  const bindZoneLine = `${entry.label}.${provider.suffix}.  ${entry.ttl}  IN  ${bindType}  ${bindTarget}`;

  const cloudflareApiJson = JSON.stringify(
    {
      type: bindType,
      name: entry.fqdn,
      content: cleanTarget,
      ttl: entry.ttl,
      proxied: false,
      comment: `Drafted via NEXDOMAIN (${entry.description || 'no description'})`,
    },
    null,
    2
  );

  return {
    isADevJson: JSON.stringify(isADevPayload, null, 2),
    jsOrgLine,
    bindZoneLine,
    cloudflareApiJson,
  };
}
