export type UserRole = 'user' | 'admin';

export type AccountStatus = 'active' | 'suspended';

export type RecordType = 'CNAME' | 'A' | 'AAAA' | 'URL_REDIRECT' | 'TXT';

export type SubdomainStatus =
  | 'draft'
  | 'pending_auth'
  | 'ready_for_export'
  | 'flagged';

export type ProviderAuthType =
  | 'github_pr'
  | 'provider_portal'
  | 'dns_api_key'
  | 'local_demo';

export type AppView =
  | 'home'
  | 'search'
  | 'guide'
  | 'auth'
  | 'dashboard';

export type DashboardTab =
  | 'overview'
  | 'subdomains'
  | 'search'
  | 'admin'
  | 'profile'
  | 'guide';

export interface User {
  id: string;
  name: string;
  email: string;
  handle: string;
  passwordHash: string;
  role: UserRole;
  status: AccountStatus;
  githubUsername: string;
  bio: string;
  defaultProviderId: string;
  enableLiveDoh: boolean;
  createdAt: string;
  lastLoginAt: string;
}

export interface PublicUser extends Omit<User, 'passwordHash'> {}

export interface ProviderZone {
  id: string;
  suffix: string;
  name: string;
  maintainer: string;
  authType: ProviderAuthType;
  requiresCard: false;
  enabled: boolean;
  officialUrl: string;
  description: string;
  limitations: string[];
  eligibility: string;
  supportedRecords: RecordType[];
  setupSummary: string;
  isPubliclyVerifiable: boolean;
  isDemoZone?: boolean;
}

export interface SubdomainEntry {
  id: string;
  userId: string;
  label: string;
  providerId: string;
  fqdn: string;
  recordType: RecordType;
  targetValue: string;
  ttl: number;
  status: SubdomainStatus;
  description: string;
  createdAt: string;
  updatedAt: string;
  externalConfirmed: false;
  lastDohCheck?: {
    checkedAt: string;
    outcome: AvailabilityOutcome;
    detail: string;
  };
  adminNote?: string;
}

export type AvailabilityOutcome =
  | 'no_record_found'
  | 'record_exists'
  | 'reserved_locally'
  | 'reserved_keyword'
  | 'invalid_syntax'
  | 'lookup_unavailable';

export interface AvailabilityResult {
  provider: ProviderZone;
  fqdn: string;
  label: string;
  outcome: AvailabilityOutcome;
  source: 'local_validation' | 'local_storage' | 'google_doh';
  detail: string;
  dnsRecords?: string[];
  checkedAt: string;
  canDraft: boolean;
}

export interface ActivityEvent {
  id: string;
  userId: string;
  actorName: string;
  action: string;
  target: string;
  category: 'subdomain' | 'auth' | 'profile' | 'admin' | 'system';
  createdAt: string;
}

export interface WorkspaceSettings {
  maxSubdomainsPerUser: number;
  reservedKeywords: string[];
  allowNewSignups: boolean;
  liveDohEnabledByDefault: boolean;
}

export interface WorkspaceState {
  version: number;
  users: User[];
  providers: ProviderZone[];
  subdomains: SubdomainEntry[];
  activities: ActivityEvent[];
  settings: WorkspaceSettings;
  currentUserId: string | null;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  normalized?: string;
}
