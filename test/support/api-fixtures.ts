import type { User } from '@/library/models/user'

const base = {
  id: 'abcdefghijklmnop',
  createdAt: '2026-10-12T12:00:00.000Z',
  updatedAt: '2026-10-12T12:00:00.000Z',
}

export const userFixture: User = {
  ...base,
  identity: { email: 'user@example.test' },
  metadata: {
    lastSignIn: null,
    lastChangedEmail: null,
    lastChangedPassword: null,
    lastUpdatedAt: null,
    lastChangedMfa: null,
    deletedAt: null,
    mfaEnabled: false,
  },
  profile: {
    name: { first: 'Test', last: 'User', preferred: null },
    personal: { bio: null, dob: '2000-01-01', gender: { ...base, key: 'other', label: 'Other' } },
    contact: { phone: null, address: null },
    media: { avatar: null },
    region: {
      country: {
        ...base,
        key: 'canada',
        label: 'Canada',
        iso2: 'CA',
        iso3: 'CAN',
        calling_code: '+1',
        flag_url: '',
        regions: [],
        phone_national_placeholder: '',
        phone_national_pattern: '',
        phone_format_groups: [],
        postal_code_placeholder: '',
        postal_code_pattern: '',
        postal_code_format_groups: [],
        postal_code_format_separator: '',
      },
      timezone: {
        ...base,
        key: 'America/Toronto',
        label: 'Toronto',
        long_name: 'Eastern',
        region: 'America',
        exemplar_city: 'Toronto',
      },
    },
  },
  roles: [],
  session: null,
  status: { ...base, key: 'active', label: 'Active', description: null },
}

import type { AuditAdministrationMetrics, AuditRecord } from '@/library/models/audit'

export const libraryStartupFixture = {
  countries: [userFixture.profile.region.country],
  genders: [userFixture.profile.personal.gender],
  timezones: [userFixture.profile.region.timezone],
}

export const userManagementSummaryFixture = {
  users: {
    total: 1284,
    population: Array.from({ length: 12 }, (_, index) => ({
      month: `2026-${String(index + 1).padStart(2, '0')}`,
      total: index < 2 ? 0 : 1284 - (11 - index) * 68,
    })),
  },
  mfa: { enabledUsers: 1007, eligibleUsers: 1284 },
}

export const auditMetricsFixture: AuditAdministrationMetrics = {
  startDate: '2025-10-12',
  endDate: '2026-10-12',
  counts: { '2026-10-12': 1 },
  totals: { lastYear: 1, last7Days: 1, last30Days: 1 },
}

export const auditFixture: AuditRecord = {
  id: 'audit-example',
  domain: 'identity',
  event: 'identity.sign_in.succeeded',
  actorType: 'user',
  actorId: null,
  actorUser: null,
  subjectType: null,
  subjectId: null,
  resourceType: null,
  resourceId: null,
  occurredAt: base.createdAt,
  operationId: 'operation-example',
  requestId: 'request-example',
  sessionId: null,
  ipAddress: null,
  ipLocation: {
    ip: null,
    countryCode: null,
    countryName: null,
    regionCode: null,
    regionName: null,
    city: null,
    source: 'unknown',
    resolvedAt: base.createdAt,
  },
  userAgent: null,
  browser: null,
  browserVersion: null,
  device: null,
  os: null,
  osVersion: null,
  httpMethod: null,
  route: null,
  source: 'http',
  before: { name: 'Before' },
  after: { name: 'After' },
  changes: { name: { before: 'Before', after: 'After' } },
  metadata: null,
  reasonCode: null,
  createdAt: base.createdAt,
  updatedAt: base.createdAt,
}
