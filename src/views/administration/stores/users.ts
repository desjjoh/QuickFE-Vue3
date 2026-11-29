import { defineStore } from 'pinia'

import type { PaginationMeta } from '@/library/models/pagination'
import type {
  UserAdministrationDto,
  UserAdministrationMetricsDto,
  UserAdministrationSummaryDto,
  AdministrationUsersQuery,
} from '@/library/models/user'
import { useLocalHostAPI } from '@/shared/api/useLocalhostAPI'
import { clearDetailRead, loadDetailRead, type DetailReadError } from '@/shared/helpers/detail-read'
import { loadAuthorizedRead } from '@/shared/helpers/load-authorized-read'
import { UserAdministrationPermissions } from '@/config/permissions'

export const ADMINISTRATION_USERS_DEFAULT_TAKE = 10

const defaultPagination = (): PaginationMeta => ({
  page: 1,
  take: ADMINISTRATION_USERS_DEFAULT_TAKE,
  itemCount: 0,
  pageCount: 1,
  hasPreviousPage: false,
  hasNextPage: false,
})

export const useAdministrationUsersStore = defineStore('administration-users', {
  state: () => ({
    metrics: null as UserAdministrationMetricsDto | null,
    metricsRead: {
      requestId: crypto.randomUUID(),
      loading: false,
      error: null as string | null,
    },
    users: [] as UserAdministrationSummaryDto[],
    pagination: defaultPagination(),
    loading: false,
    error: null as string | null,
    requestId: crypto.randomUUID(),
    userDetail: {
      detail: null as UserAdministrationDto | null,
      detailError: null as DetailReadError | null,
      detailOwner: null as string | null,
      detailRequestId: crypto.randomUUID(),
    },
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
        permissions: [UserAdministrationPermissions.READ_USERS],
        load: (token) => useLocalHostAPI().administration.metrics.users(token),
        clear: () => this.clearMetrics(),
        onSuccess: (metrics) => {
          this.metrics = metrics
        },
        onError: (cause) => {
          this.clearMetrics()
          this.metricsRead.error =
            cause instanceof Error ? cause.message : 'Unable to load the user summary.'
        },
      })
    },
    clearDetail(owner?: string): void {
      clearDetailRead(this.userDetail, owner)
    },
    loadDetail(userId: string, owner: string): Promise<void> {
      return loadDetailRead(this.userDetail, owner, {
        permissions: [UserAdministrationPermissions.READ_USERS],
        getCredentials: (auth) => auth.getValidAccessToken(),
        load: (token) => useLocalHostAPI().administration.users.getUser(token, userId),
      })
    },
    clear(): void {
      this.requestId = crypto.randomUUID()
      this.users = []
      this.pagination = defaultPagination()
      this.loading = false
      this.error = null
    },
    loadUsers(query: AdministrationUsersQuery = {}): Promise<void> {
      return loadAuthorizedRead(this, {
        permissions: [UserAdministrationPermissions.READ_USERS],
        load: (token) => useLocalHostAPI().administration.users.getUsers(token, query),
        clear: () => this.clear(),
        onSuccess: (result) => {
          this.users = result.data
          this.pagination = result.meta
        },
        onError: (cause) => {
          this.clear()
          this.error = cause instanceof Error ? cause.message : 'Unable to load users.'
        },
      })
    },
  },
})
