import { defineStore } from 'pinia'

import { AuditPermissions } from '@/config/permissions'
import {
  AuditAdministrationMetricsDto,
  type AuditDto,
  type AuditActorType,
  type AuditSort,
  type AuditSummaryDto,
} from '@/library/models/audit'
import type { PaginationMeta } from '@/library/models/pagination'
import type { AdministrationAuditQuery } from '@/shared/api/routes/useAdministrationRoutes'
import { useLocalHostAPI } from '@/shared/api/useLocalhostAPI'
import { loadAuthorizedRead } from '@/shared/helpers/load-authorized-read'
import type { PaginatedQuery } from '@/shared/hooks/usePaginatedQuery'
import {
  normalizePaginatedQuery,
  type PaginatedQueryDefaults,
} from '@/shared/hooks/usePaginatedQuery'
import type { LocationQuery } from 'vue-router'
import { clearDetailRead, loadDetailRead, type DetailReadError } from '@/shared/helpers/detail-read'
import { mockAuditMetrics } from '../pages/audit-log/data/heatmap'

export type AuditDetailError = DetailReadError

export interface AdministrationActivityQuery extends PaginatedQuery {
  domain?: string
  event?: string
  actorType?: string
  actorId?: string
  occurredFrom?: string
  occurredTo?: string
}

function normalizedValue(query: LocationQuery, key: string): string | undefined {
  const value = query[key]
  const first = Array.isArray(value) ? value[0] : value

  return first?.trim() || undefined
}

export function normalizeAdministrationActivityQuery(
  query: LocationQuery,
  defaults: PaginatedQueryDefaults,
): AdministrationActivityQuery {
  const pagination = normalizePaginatedQuery(query, defaults)
  const filterKeys = [
    'domain',
    'event',
    'actorType',
    'actorId',
    'occurredFrom',
    'occurredTo',
  ] as const

  return filterKeys.reduce<AdministrationActivityQuery>((normalized, key) => {
    const value = normalizedValue(query, key)

    return value ? { ...normalized, [key]: value } : normalized
  }, pagination)
}

/** Restricts UI/URL state to the fields accepted by the audit endpoint. */
export function toAdministrationAuditQuery(
  query: AdministrationActivityQuery,
): AdministrationAuditQuery {
  return {
    page: query.page,
    take: Math.min(query.take, 100),
    ...(['occurredAt', 'createdAt', 'domain', 'event', 'actorType'].includes(query.sort ?? '')
      ? { sort: query.sort as AuditSort }
      : {}),
    ...(query.order ? { order: query.order } : {}),
    ...(query.domain ? { domain: query.domain } : {}),
    ...(query.event ? { event: query.event } : {}),
    ...(['user', 'anonymous', 'service', 'admin', 'system'].includes(query.actorType ?? '')
      ? { actorType: query.actorType as AuditActorType }
      : {}),
    ...(query.actorId || query.search ? { actorId: query.actorId ?? query.search } : {}),
    ...(query.occurredFrom ? { occurredFrom: query.occurredFrom } : {}),
    ...(query.occurredTo ? { occurredTo: query.occurredTo } : {}),
  }
}

export const ADMINISTRATION_ACTIVITY_DEFAULT_TAKE = 10

const defaultPagination = (): PaginationMeta => ({
  page: 1,
  take: ADMINISTRATION_ACTIVITY_DEFAULT_TAKE,
  itemCount: 0,
  pageCount: 1,
  hasPreviousPage: false,
  hasNextPage: false,
})

export const useAdministrationActivityStore = defineStore('administration-activity', {
  state: () => ({
    metrics: null as AuditAdministrationMetricsDto | null,
    metricsRead: {
      requestId: crypto.randomUUID(),
      loading: false,
      error: null as string | null,
    },
    activity: [] as AuditSummaryDto[],
    pagination: defaultPagination(),
    loading: false,
    requestId: crypto.randomUUID(),
    error: null as string | null,
    detail: null as AuditDto | null,
    detailError: null as AuditDetailError | null,
    detailOwner: null as string | null,
    detailRequestId: crypto.randomUUID(),
  }),
  actions: {
    clearMetrics(): void {
      this.metricsRead.requestId = crypto.randomUUID()
      this.metricsRead.loading = false
      this.metricsRead.error = null
      this.metrics = null
    },
    loadMetrics(): Promise<void> {
      return loadAuthorizedRead(this.metricsRead, {
        permissions: [AuditPermissions.SEARCH_AUDIT],
        // Switch to administration.metrics.audits(token) when NestJS exposes the endpoint.
        load: () => Promise.resolve(new AuditAdministrationMetricsDto(mockAuditMetrics)),
        clear: () => this.clearMetrics(),
        onSuccess: (metrics) => {
          this.metrics = metrics
        },
        onError: (cause) => {
          this.clearMetrics()
          this.metricsRead.error =
            cause instanceof Error ? cause.message : 'Unable to load platform activity.'
        },
      })
    },
    clearDetail(owner?: string): void {
      clearDetailRead(this, owner)
    },
    loadDetail(auditId: string, owner: string): Promise<void> {
      return loadDetailRead(this, owner, {
        permissions: [AuditPermissions.READ_AUDIT_DETAIL],
        getCredentials: (auth) => auth.getValidAccessToken(),
        load: (token) => useLocalHostAPI().administration.audits.detail(token, auditId),
      })
    },
    clear(): void {
      this.clearDetail()
      this.requestId = crypto.randomUUID()
      this.activity = []
      this.pagination = defaultPagination()
      this.loading = false
      this.error = null
    },
    loadActivity(query: AdministrationAuditQuery = {}): Promise<void> {
      return loadAuthorizedRead(this, {
        permissions: [AuditPermissions.SEARCH_AUDIT],
        load: (token) => useLocalHostAPI().administration.audits.search(token, query),
        clear: () => this.clear(),
        onSuccess: (result) => {
          this.activity = result.data
          this.pagination = result.meta
        },
        onError: (cause) => {
          this.activity = []
          this.pagination = defaultPagination()
          this.error = cause instanceof Error ? cause.message : 'Unable to load platform activity.'
        },
      })
    },
  },
})
