import type { AxiosResponse } from 'axios'

import { AxiosService, type IdempotencyOptions } from '@/shared/helpers/request'
import { JwtResponseDto, type iJwtResponse } from '@/library/models/token'
import { UserDto, type User } from '@/library/models/user'
import type { ChangeEmailPayload } from '@/views/settings/types/change-email'
import type { ChangePasswordPayload } from '@/views/settings/types/change-password'
import type { FormValues as VerifyPasswordPayload } from '@/shared/types/password-verification'
import type { TimezonePayload } from '@/views/settings/types/update-timezone'
import type { CountryPayload } from '@/views/settings/types/update-country'
import type { ProfilePayload } from '@/views/settings/types/update-profile'
import type { AddressChangeDto } from '@/views/settings/types/address-change'
import type { PhonePayload } from '@/views/settings/types/phone-details'
import type {
  ConfirmMfaRequest,
  MfaChallengeResponse,
  UpdateMfaRequest,
} from '@/library/models/mfa'
import type { EmailOtpChallenge, VerifyEmailOtpInput } from '@/library/models/email-otp'
import {
  AccountActivityDetailDto,
  AccountActivitySummaryPageDto,
  AccountActivityQueryDto,
  type AccountActivitySummaryRecord,
  type AccountActivityDetailRecord,
  type AccountActivityQuery,
} from '@/library/models/audit'
import type { Paginated } from '@/library/models/pagination'

import { useSessionRoutes, type SessionRoutes } from './useSessionRoutes'
import { instance } from '../useLocalhostAPI'

const { requestConfig, idempotentRequestConfig, parseResponse } = AxiosService

export interface AccountRoutes {
  profile: AccountProfileRoutes
  sessions: SessionRoutes
  changeEmail: (
    accessToken: string,
    csrfToken: string,
    payload: ChangeEmailPayload,
  ) => Promise<EmailOtpChallenge>
  confirmEmail: (
    accessToken: string,
    csrfToken: string,
    payload: VerifyEmailOtpInput,
  ) => Promise<JwtResponseDto>
  activity: (
    accessToken: string,
    csrfToken: string,
    query?: AccountActivityQuery,
  ) => Promise<AccountActivitySummaryPageDto>
  activityDetail: (
    accessToken: string,
    csrfToken: string,
    id: string,
  ) => Promise<AccountActivityDetailDto>
  changePassword: (
    accessToken: string,
    csrfToken: string,
    payload: ChangePasswordPayload,
  ) => Promise<JwtResponseDto>
  deleteAccount: (
    accessToken: string,
    csrfToken: string,
    payload: VerifyPasswordPayload,
  ) => Promise<void>
  updateMfa: (
    accessToken: string,
    csrfToken: string,
    payload: UpdateMfaRequest,
  ) => Promise<void | MfaChallengeResponse>
  confirmMfa: (accessToken: string, csrfToken: string, payload: ConfirmMfaRequest) => Promise<void>
}

export type { AccountActivityQuery, AuditSort } from '@/library/models/audit'

export function useAccountRoutes(): AccountRoutes {
  const profile = useAccountProfileRoutes()
  const protectedConfig = (accessToken: string, csrfToken: string) =>
    requestConfig({ token: accessToken, withCredentials: true, csrfToken })

  async function deleteAccount(
    accessToken: string,
    csrfToken: string,
    payload: VerifyPasswordPayload,
  ): Promise<void> {
    await instance.post<void>('account/delete', payload, protectedConfig(accessToken, csrfToken))
  }

  async function changeEmail(
    accessToken: string,
    csrfToken: string,
    payload: ChangeEmailPayload,
  ): Promise<EmailOtpChallenge> {
    const response = await instance.post<EmailOtpChallenge>(
      'account/email',
      payload,
      protectedConfig(accessToken, csrfToken),
    )

    return response.data
  }

  async function changePassword(
    accessToken: string,
    csrfToken: string,
    payload: ChangePasswordPayload,
  ): Promise<JwtResponseDto> {
    return instance
      .patch<iJwtResponse>('account/password', payload, protectedConfig(accessToken, csrfToken))
      .then(parseResponse(JwtResponseDto))
  }

  async function confirmEmail(
    accessToken: string,
    csrfToken: string,
    payload: VerifyEmailOtpInput,
  ): Promise<JwtResponseDto> {
    return instance
      .patch<iJwtResponse>(
        'account/email/confirm',
        payload,
        protectedConfig(accessToken, csrfToken),
      )
      .then(parseResponse(JwtResponseDto))
  }

  async function activity(
    accessToken: string,
    csrfToken: string,
    query: AccountActivityQuery = {},
  ): Promise<AccountActivitySummaryPageDto> {
    return instance
      .get<Paginated<AccountActivitySummaryRecord>>('account/activity', {
        ...protectedConfig(accessToken, csrfToken),
        params: { ...new AccountActivityQueryDto(query) },
      })
      .then(({ data }) => new AccountActivitySummaryPageDto(data))
  }

  async function activityDetail(
    accessToken: string,
    csrfToken: string,
    id: string,
  ): Promise<AccountActivityDetailDto> {
    return instance
      .get<AccountActivityDetailRecord>(
        `account/activity/${encodeURIComponent(id)}`,
        protectedConfig(accessToken, csrfToken),
      )
      .then(parseResponse(AccountActivityDetailDto))
  }

  async function updateMfa(
    accessToken: string,
    csrfToken: string,
    payload: UpdateMfaRequest,
  ): Promise<void | MfaChallengeResponse> {
    const response = await instance.patch<MfaChallengeResponse>(
      'account/mfa',
      payload,
      protectedConfig(accessToken, csrfToken),
    )

    return response.data?.mfa_required ? response.data : undefined
  }

  async function confirmMfa(
    accessToken: string,
    csrfToken: string,
    payload: ConfirmMfaRequest,
  ): Promise<void> {
    await instance.post<void>(
      'account/mfa/confirm',
      payload,
      protectedConfig(accessToken, csrfToken),
    )
  }

  return {
    changeEmail,
    confirmEmail,
    activity,
    activityDetail,
    changePassword,
    deleteAccount,
    updateMfa,
    confirmMfa,
    profile,
    sessions: useSessionRoutes(),
  }
}

export interface AccountProfileRoutes {
  updateProfile: (
    accessToken: string,
    csrfToken: string,
    payload: ProfilePayload,
    options?: IdempotencyOptions,
  ) => Promise<UserDto>
  uploadAvatar: (
    accessToken: string,
    csrfToken: string,
    avatar: File,
    options?: IdempotencyOptions,
  ) => Promise<UserDto>
  deleteAvatar: (
    accessToken: string,
    csrfToken: string,
    options?: IdempotencyOptions,
  ) => Promise<UserDto>
  updateCountry: (
    accessToken: string,
    csrfToken: string,
    payload: CountryPayload,
    options?: IdempotencyOptions,
  ) => Promise<UserDto>
  updateTimeZone: (
    accessToken: string,
    csrfToken: string,
    payload: TimezonePayload,
    options?: IdempotencyOptions,
  ) => Promise<UserDto>
  updatePhone: (
    accessToken: string,
    csrfToken: string,
    payload: PhonePayload,
    options?: IdempotencyOptions,
  ) => Promise<UserDto>
  deletePhone: (
    accessToken: string,
    csrfToken: string,
    options?: IdempotencyOptions,
  ) => Promise<UserDto>
  updateAddress: (
    accessToken: string,
    csrfToken: string,
    payload: AddressChangeDto,
    options?: IdempotencyOptions,
  ) => Promise<UserDto>
  deleteAddress: (
    accessToken: string,
    csrfToken: string,
    options?: IdempotencyOptions,
  ) => Promise<UserDto>
}

export function useAccountProfileRoutes(): AccountProfileRoutes {
  const idempotentConfig = (
    accessToken: string,
    csrfToken: string,
    options: IdempotencyOptions,
    contentType?: string,
  ) =>
    idempotentRequestConfig({
      token: accessToken,
      withCredentials: true,
      csrfToken,
      contentType,
      ...options,
    })

  const userResponse = (request: Promise<AxiosResponse<User>>): Promise<UserDto> =>
    request.then(parseResponse(UserDto))

  const updateProfile = (
    accessToken: string,
    csrfToken: string,
    payload: ProfilePayload,
    options: IdempotencyOptions = {},
  ): Promise<UserDto> => {
    return userResponse(
      instance.patch<User>(
        'account/profile',
        payload,
        idempotentConfig(accessToken, csrfToken, options),
      ),
    )
  }

  const uploadAvatar = (
    accessToken: string,
    csrfToken: string,
    avatar: File,
    options: IdempotencyOptions = {},
  ): Promise<UserDto> => {
    const formData = new FormData()

    formData.append('avatar', avatar)

    return userResponse(
      instance.post<User>('account/profile/avatar', formData, {
        ...idempotentConfig(accessToken, csrfToken, options, 'multipart/form-data'),
        timeout: 90_000,
      }),
    )
  }

  const deleteAvatar = (
    accessToken: string,
    csrfToken: string,
    options: IdempotencyOptions = {},
  ): Promise<UserDto> => {
    return userResponse(
      instance.delete<User>(
        'account/profile/avatar',
        idempotentConfig(accessToken, csrfToken, options),
      ),
    )
  }

  const updateCountry = (
    accessToken: string,
    csrfToken: string,
    payload: CountryPayload,
    options: IdempotencyOptions = {},
  ): Promise<UserDto> => {
    return userResponse(
      instance.put<User>(
        'account/profile/country',
        payload,
        idempotentConfig(accessToken, csrfToken, options),
      ),
    )
  }

  const updateTimeZone = (
    accessToken: string,
    csrfToken: string,
    payload: TimezonePayload,
    options: IdempotencyOptions = {},
  ): Promise<UserDto> => {
    return userResponse(
      instance.put<User>(
        'account/profile/timezone',
        payload,
        idempotentConfig(accessToken, csrfToken, options),
      ),
    )
  }

  const updatePhone = (
    accessToken: string,
    csrfToken: string,
    payload: PhonePayload,
    options: IdempotencyOptions = {},
  ): Promise<UserDto> => {
    return userResponse(
      instance.post<User>(
        'account/profile/phone',
        payload,
        idempotentConfig(accessToken, csrfToken, options),
      ),
    )
  }

  const deletePhone = (
    accessToken: string,
    csrfToken: string,
    options: IdempotencyOptions = {},
  ): Promise<UserDto> => {
    return userResponse(
      instance.delete<User>(
        'account/profile/phone',
        idempotentConfig(accessToken, csrfToken, options),
      ),
    )
  }

  const updateAddress = (
    accessToken: string,
    csrfToken: string,
    payload: AddressChangeDto,
    options: IdempotencyOptions = {},
  ): Promise<UserDto> => {
    return userResponse(
      instance.post<User>(
        'account/profile/address',
        payload,
        idempotentConfig(accessToken, csrfToken, options),
      ),
    )
  }

  const deleteAddress = (
    accessToken: string,
    csrfToken: string,
    options: IdempotencyOptions = {},
  ): Promise<UserDto> =>
    userResponse(
      instance.delete<User>(
        'account/profile/address',
        idempotentConfig(accessToken, csrfToken, options),
      ),
    )

  return {
    updateProfile,
    uploadAvatar,
    deleteAvatar,
    updateTimeZone,
    updateCountry,
    updatePhone,
    deletePhone,
    updateAddress,
    deleteAddress,
  }
}
