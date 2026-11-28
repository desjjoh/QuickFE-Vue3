import { AxiosService, type IdempotencyOptions } from '@/shared/helpers/request'
import type { Paginated } from '@/library/models/pagination'
import {
  UserAdministrationDto,
  AdministrationUsersQueryDto,
  UpdateUserAdministrationDto,
  UserAdministrationActionDto,
  UserAdministrationSummaryPageDto,
  type UserAdministration,
  type UserAdministrationSummary,
  type UserAdministrationAction,
} from '@/library/models/administration'
import {
  AuditDto,
  AuditPageDto,
  AuditSummaryPageDto,
  AdministrationAuditQueryDto,
  AdministrationUserActivityQueryDto,
  type AuditPage,
  type AuditRecord,
  type AuditSummaryRecord,
} from '@/library/models/audit'

import { instance } from '../useLocalhostAPI'

import type {
  AdministrationUsersQuery,
  AdministrationUserUpdate,
} from '@/library/models/administration'
export { administrationReasonCodes } from '@/library/models/administration'
export type {
  AdministrationUsersQuery,
  AdministrationUserUpdate,
  AdministrationReasonCode,
  AdministrationUserSort,
  AdministrationSortOrder,
} from '@/library/models/administration'
import type {
  AdministrationAuditQuery,
  AdministrationUserActivityQuery,
} from '@/library/models/audit'
export type {
  AdministrationAuditQuery,
  AdministrationUserActivityQuery,
} from '@/library/models/audit'

const { parseResponse, requestConfig, idempotentRequestConfig } = AxiosService

export interface AdministrationUserRoutes {
  getUsers: (
    token: string,
    query?: AdministrationUsersQuery,
  ) => Promise<UserAdministrationSummaryPageDto>
  getUser: (token: string, id: string) => Promise<UserAdministrationDto>
  deleteUser: (
    token: string,
    id: string,
    payload: UserAdministrationAction,
    options?: IdempotencyOptions,
  ) => Promise<void>
  updateUser: (
    token: string,
    id: string,
    payload: AdministrationUserUpdate,
    options?: IdempotencyOptions,
  ) => Promise<UserAdministrationDto>
  activity: (
    token: string,
    id: string,
    query?: AdministrationUserActivityQuery,
  ) => Promise<AuditPage>
}

export interface AdministrationAuditRoutes {
  search: (token: string, query?: AdministrationAuditQuery) => Promise<AuditSummaryPageDto>
  detail: (token: string, id: string) => Promise<AuditDto>
}

export interface AdministrationRoutes {
  users: AdministrationUserRoutes
  audits: AdministrationAuditRoutes
}

export function useAdministrationRoutes(): AdministrationRoutes {
  const users: AdministrationUserRoutes = useAdministrationUserRoutes()
  const audits: AdministrationAuditRoutes = useAdministrationAuditRoutes()

  return {
    users,
    audits,
  }
}

export function useAdministrationUserRoutes(): AdministrationUserRoutes {
  async function getUsers(
    token: string,
    query: AdministrationUsersQuery = {},
  ): Promise<UserAdministrationSummaryPageDto> {
    return instance
      .get<
        Paginated<UserAdministrationSummary>
      >('administration/users', requestConfig({ token, params: { ...new AdministrationUsersQueryDto(query) } }))
      .then(({ data }) => new UserAdministrationSummaryPageDto(data))
  }

  async function getUser(token: string, id: string): Promise<UserAdministrationDto> {
    return instance
      .get<UserAdministration>(
        `administration/users/${encodeURIComponent(id)}`,
        requestConfig({ token }),
      )
      .then(parseResponse(UserAdministrationDto))
  }

  async function deleteUser(
    token: string,
    id: string,
    payload: UserAdministrationAction,
    options: IdempotencyOptions = {},
  ): Promise<void> {
    await instance.post<void>(
      `administration/users/${encodeURIComponent(id)}/delete`,
      new UserAdministrationActionDto(payload),
      idempotentRequestConfig({ token, ...options }),
    )
  }

  async function updateUser(
    token: string,
    id: string,
    payload: AdministrationUserUpdate,
    options: IdempotencyOptions = {},
  ): Promise<UserAdministrationDto> {
    return instance
      .patch<UserAdministration>(
        `administration/users/${encodeURIComponent(id)}`,
        new UpdateUserAdministrationDto(payload),
        idempotentRequestConfig({ token, ...options }),
      )
      .then(parseResponse(UserAdministrationDto))
  }

  async function activity(
    token: string,
    id: string,
    query: AdministrationUserActivityQuery = {},
  ): Promise<AuditPage> {
    return instance
      .get<
        Paginated<AuditRecord>
      >(`administration/users/${encodeURIComponent(id)}/activity`, requestConfig({ token, params: { ...new AdministrationUserActivityQueryDto(query) } }))
      .then(({ data }) => new AuditPageDto(data))
  }

  return {
    getUsers,
    getUser,
    deleteUser,
    updateUser,
    activity,
  }
}

export function useAdministrationAuditRoutes(): AdministrationAuditRoutes {
  const search = (
    token: string,
    query: AdministrationAuditQuery = {},
  ): Promise<AuditSummaryPageDto> =>
    instance
      .get<
        Paginated<AuditSummaryRecord>
      >('administration/audits', requestConfig({ token, params: { ...new AdministrationAuditQueryDto(query) } }))
      .then(({ data }) => new AuditSummaryPageDto(data))
  const detail = (token: string, id: string): Promise<AuditDto> =>
    instance
      .get<AuditRecord>(`administration/audits/${encodeURIComponent(id)}`, requestConfig({ token }))
      .then(parseResponse(AuditDto))

  return { search, detail }
}
