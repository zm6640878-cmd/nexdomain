import type {
  ActivityEvent,
  ProviderZone,
  PublicUser,
  SubdomainEntry,
  User,
  WorkspaceState,
} from '../types';

export const STORAGE_KEY = 'nexdomain_workspace_v1';
const STORAGE_VERSION = 1;

export async function hashPassword(password: string, salt = 'nexdomain-local-v1'): Promise<string> {
  const input = `${salt}:${password}`;
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fall through to deterministic non-crypto hash for restricted contexts
  }
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return `fb-${(hash >>> 0).toString(16)}`;
}

// Pre-computed SHA-256 hashes for demo accounts (zero secrets; strictly local demo data)
const DEMO_USER_PASSWORD_SEED = 'UserDemo!2026';
const DEMO_ADMIN_PASSWORD_SEED = 'AdminDemo!2026';

export const DEFAULT_PROVIDERS: ProviderZone[] = [
  {
    id: 'is-a-dev',
    suffix: 'is-a.dev',
    name: 'is-a.dev',
    maintainer: 'Open-Source Community (GitHub)',
    authType: 'github_pr',
    requiresCard: false,
    enabled: true,
    officialUrl: 'https://is-a.dev',
    description:
      'Free developer subdomains managed publicly through a GitHub pull request with JSON record files.',
    eligibility: 'Personal developer portfolios, open-source docs, and non-commercial projects.',
    limitations: [
      'Requires a free GitHub account and manual pull request review.',
      'No commercial stores, link shorteners, or spam redirects.',
      'Does not include paid email hosting or wildcard SSL outside your target host.',
    ],
    supportedRecords: ['CNAME', 'A', 'AAAA', 'TXT', 'URL_REDIRECT'],
    setupSummary:
      'Export the generated JSON file from NEXDOMAIN, fork is-a-dev/register on GitHub, place it in domains/<label>.json, and open a pull request.',
    isPubliclyVerifiable: true,
  },
  {
    id: 'js-org',
    suffix: 'js.org',
    name: 'JS.ORG',
    maintainer: 'JS.ORG Volunteer Maintainers',
    authType: 'github_pr',
    requiresCard: false,
    enabled: true,
    officialUrl: 'https://js.org',
    description:
      'Free subdomains specifically for JavaScript open-source libraries, tools, and documentation.',
    eligibility: 'Active JavaScript project with a public GitHub Pages site containing real content.',
    limitations: [
      'Strictly for JavaScript-related projects; general portfolios are declined.',
      'Requires an existing live website on GitHub Pages before PR submission.',
      'Only CNAME delegation is normally accepted.',
    ],
    supportedRecords: ['CNAME'],
    setupSummary:
      'Add a CNAME file to your GitHub Pages repo, then submit the exported entry to cnames_active.js in js-org/js.org.',
    isPubliclyVerifiable: true,
  },
  {
    id: 'github-io',
    suffix: 'github.io',
    name: 'GitHub Pages',
    maintainer: 'GitHub, Inc.',
    authType: 'provider_portal',
    requiresCard: false,
    enabled: true,
    officialUrl: 'https://pages.github.com',
    description:
      'Free static website hosting with an automatic username.github.io address and HTTPS.',
    eligibility: 'Any free GitHub account with a public repository.',
    limitations: [
      'Subdomain name must match your exact GitHub username or organization name.',
      'Static files only (HTML, CSS, JS, React builds) — no PHP or always-on backend servers.',
      'Soft bandwidth limit of 100 GB per month and 1 GB repository size.',
    ],
    supportedRecords: ['CNAME'],
    setupSummary:
      'Create a repository named <username>.github.io and deploy via GitHub Actions. NEXDOMAIN helps track the target.',
    isPubliclyVerifiable: true,
  },
  {
    id: 'pages-dev',
    suffix: 'pages.dev',
    name: 'Cloudflare Pages',
    maintainer: 'Cloudflare, Inc.',
    authType: 'provider_portal',
    requiresCard: false,
    enabled: true,
    officialUrl: 'https://pages.cloudflare.com',
    description:
      'Free global static hosting with unlimited bandwidth and instant *.pages.dev subdomains.',
    eligibility: 'Free Cloudflare account — no credit card required for Pages.',
    limitations: [
      'Up to 500 builds per month on the free plan.',
      'Subdomain availability is enforced inside the Cloudflare dashboard upon project creation.',
      'External API control requires an authorized Cloudflare account token.',
    ],
    supportedRecords: ['CNAME'],
    setupSummary:
      'Connect your GitHub repository in Cloudflare Pages to claim your real *.pages.dev subdomain directly from Cloudflare.',
    isPubliclyVerifiable: true,
  },
  {
    id: 'netlify-app',
    suffix: 'netlify.app',
    name: 'Netlify Free',
    maintainer: 'Netlify, Inc.',
    authType: 'provider_portal',
    requiresCard: false,
    enabled: true,
    officialUrl: 'https://www.netlify.com',
    description:
      'Free static deployment with custom site names under *.netlify.app and automatic TLS certificates.',
    eligibility: 'Free Netlify account.',
    limitations: [
      '300 build minutes and 100 GB bandwidth monthly on the free tier.',
      'Site ownership must be claimed inside Netlify; external scripts cannot reserve it without OAuth/PAT.',
      'Commercial high-traffic apps may exceed free limits.',
    ],
    supportedRecords: ['CNAME'],
    setupSummary:
      'Deploy your dist/ folder on Netlify, then change the Site Name under Domain Management to your verified label.',
    isPubliclyVerifiable: true,
  },
  {
    id: 'eu-org',
    suffix: 'eu.org',
    name: 'EU.org Free Domains',
    maintainer: 'EU.org (Since 1996)',
    authType: 'provider_portal',
    requiresCard: false,
    enabled: true,
    officialUrl: 'https://nic.eu.org',
    description:
      'Long-running free subdomain delegation service where you bring your own free DNS nameservers (e.g. deSEC or Cloudflare).',
    eligibility: 'Individual or organization willing to configure authoritative DNS nameservers first.',
    limitations: [
      'Manual approval queue can take weeks or months depending on volunteer availability.',
      'Requires configuring nameservers on a free DNS host (such as deSEC.io) before submitting.',
      'Cannot be instantly provisioned from a browser-only app.',
    ],
    supportedRecords: ['A', 'AAAA', 'CNAME', 'TXT'],
    setupSummary:
      'Create the zone in deSEC.io or Cloudflare DNS first, then submit the request on nic.eu.org with your assigned nameservers.',
    isPubliclyVerifiable: true,
  },
  {
    id: 'custom-example',
    suffix: 'provider-domain.example',
    name: 'Custom Operator Zone (Template)',
    maintainer: 'Your Own Free DNS Zone',
    authType: 'local_demo',
    requiresCard: false,
    enabled: true,
    officialUrl: 'https://desec.io',
    description:
      'RFC 2606 example zone for testing NEXDOMAIN drafts before you connect your own real DNS zone via deSEC.io or Cloudflare API.',
    eligibility: 'Template only — not a publicly resolvable domain.',
    limitations: [
      'Will not resolve on the public internet.',
      'Exists strictly so you can test drafts, exports, and admin moderation locally.',
      'Replace this suffix in Admin > Provider Registry when you own or delegate a real zone.',
    ],
    supportedRecords: ['CNAME', 'A', 'AAAA', 'URL_REDIRECT', 'TXT'],
    setupSummary:
      'When you obtain a real zone (for example via EU.org + deSEC.io), update this adapter with a server-side proxy endpoint.',
    isPubliclyVerifiable: false,
    isDemoZone: true,
  },
];

export const DEFAULT_RESERVED_KEYWORDS = [
  'www',
  'admin',
  'administrator',
  'root',
  'mail',
  'smtp',
  'imap',
  'pop',
  'ftp',
  'api',
  'ns1',
  'ns2',
  'dns',
  'support',
  'billing',
  'security',
  'login',
  'auth',
  'nexdomain',
  'system',
];

function createSeedId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function buildInitialWorkspace(): Promise<WorkspaceState> {
  const now = new Date();
  const daysAgo = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

  const [adminHash, userHash] = await Promise.all([
    hashPassword(DEMO_ADMIN_PASSWORD_SEED),
    hashPassword(DEMO_USER_PASSWORD_SEED),
  ]);

  const adminUser: User = {
    id: 'usr_admin_demo',
    name: 'Nadia Rahman',
    email: 'admin@nexdomain.local',
    handle: 'nadia-admin',
    passwordHash: adminHash,
    role: 'admin',
    status: 'active',
    githubUsername: 'nadia-rahman',
    bio: 'Workspace administrator maintaining zero-budget provider templates and reservation rules.',
    defaultProviderId: 'is-a-dev',
    enableLiveDoh: true,
    createdAt: daysAgo(28),
    lastLoginAt: daysAgo(1),
  };

  const memberUser: User = {
    id: 'usr_member_demo',
    name: 'Tariq Mahmood',
    email: 'demo@nexdomain.local',
    handle: 'tariq-dev',
    passwordHash: userHash,
    role: 'user',
    status: 'active',
    githubUsername: 'tariq-mahmood',
    bio: 'Frontend student hosting zero-cost portfolios and JavaScript documentation.',
    defaultProviderId: 'is-a-dev',
    enableLiveDoh: true,
    createdAt: daysAgo(14),
    lastLoginAt: daysAgo(0),
  };

  const subdomains: SubdomainEntry[] = [
    {
      id: 'sub_seed_1',
      userId: memberUser.id,
      label: 'tariq-portfolio',
      providerId: 'is-a-dev',
      fqdn: 'tariq-portfolio.is-a.dev',
      recordType: 'CNAME',
      targetValue: 'tariq-mahmood.github.io',
      ttl: 3600,
      status: 'ready_for_export',
      description: 'Personal developer portfolio draft ready for is-a.dev GitHub PR.',
      createdAt: daysAgo(10),
      updatedAt: daysAgo(2),
      externalConfirmed: false,
      lastDohCheck: {
        checkedAt: daysAgo(2),
        outcome: 'no_record_found',
        detail: 'Drafted before external PR submission. Verify live DNS before opening PR.',
      },
    },
    {
      id: 'sub_seed_2',
      userId: memberUser.id,
      label: 'gridcalc',
      providerId: 'js-org',
      fqdn: 'gridcalc.js.org',
      recordType: 'CNAME',
      targetValue: 'tariq-mahmood.github.io',
      ttl: 3600,
      status: 'pending_auth',
      description: 'Open-source CSS grid calculator docs site awaiting JS.ORG PR review.',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(1),
      externalConfirmed: false,
    },
    {
      id: 'sub_seed_3',
      userId: memberUser.id,
      label: 'campus-notes',
      providerId: 'pages-dev',
      fqdn: 'campus-notes.pages.dev',
      recordType: 'CNAME',
      targetValue: 'campus-notes.pages.dev',
      ttl: 300,
      status: 'draft',
      description: 'Static study notes hub planned for Cloudflare Pages free tier.',
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
      externalConfirmed: false,
    },
    {
      id: 'sub_seed_4',
      userId: adminUser.id,
      label: 'sample-app',
      providerId: 'custom-example',
      fqdn: 'sample-app.provider-domain.example',
      recordType: 'CNAME',
      targetValue: 'example.github.io',
      ttl: 3600,
      status: 'draft',
      description: 'Template draft demonstrating local RFC 2606 record validation.',
      createdAt: daysAgo(20),
      updatedAt: daysAgo(5),
      externalConfirmed: false,
    },
  ];

  const activities: ActivityEvent[] = [
    {
      id: 'act_seed_1',
      userId: memberUser.id,
      actorName: memberUser.name,
      action: 'Prepared export payload',
      target: 'tariq-portfolio.is-a.dev',
      category: 'subdomain',
      createdAt: daysAgo(2),
    },
    {
      id: 'act_seed_2',
      userId: memberUser.id,
      actorName: memberUser.name,
      action: 'Created local draft',
      target: 'gridcalc.js.org',
      category: 'subdomain',
      createdAt: daysAgo(6),
    },
    {
      id: 'act_seed_3',
      userId: adminUser.id,
      actorName: adminUser.name,
      action: 'Initialized zero-budget provider registry',
      target: '7 free provider entries',
      category: 'system',
      createdAt: daysAgo(28),
    },
  ];

  return {
    version: STORAGE_VERSION,
    users: [adminUser, memberUser],
    providers: DEFAULT_PROVIDERS,
    subdomains,
    activities,
    settings: {
      maxSubdomainsPerUser: 10,
      reservedKeywords: DEFAULT_RESERVED_KEYWORDS,
      allowNewSignups: true,
      liveDohEnabledByDefault: true,
    },
    currentUserId: null,
  };
}

export function loadWorkspace(): WorkspaceState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.users)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveWorkspace(state: WorkspaceState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function sanitizeUser(user: User): PublicUser {
  const { passwordHash: _omitted, ...safe } = user;
  return safe;
}

export function createActivity(
  userId: string,
  actorName: string,
  action: string,
  target: string,
  category: ActivityEvent['category']
): ActivityEvent {
  return {
    id: createSeedId('act'),
    userId,
    actorName,
    action,
    target,
    category,
    createdAt: new Date().toISOString(),
  };
}

export function createId(prefix: string): string {
  return createSeedId(prefix);
}

export function downloadTextFile(filename: string, content: string, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const DEMO_CREDENTIALS = {
  userEmail: 'demo@nexdomain.local',
  userPassword: DEMO_USER_PASSWORD_SEED,
  adminEmail: 'admin@nexdomain.local',
  adminPassword: DEMO_ADMIN_PASSWORD_SEED,
};
