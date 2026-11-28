import { computed, type ComputedRef, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { formatLocalizedDateTime } from '@/shared/helpers/date.ts'
import type { UserDto } from '@/library/models/user'
import { usePersonalDetails } from '@/shared/hooks/usePersonalDetails'

export type ProfileDataItem = {
  key: string
  label: string
  value?: string | null
  emptyLabel?: string
}

export type ProfileData = {
  timelineData: ComputedRef<ProfileDataItem[]>
  sessionData: ComputedRef<ProfileDataItem[]>
  securityData: ComputedRef<ProfileDataItem[]>
  overviewData: ComputedRef<ProfileDataItem[]>
}

export function useProfileData(user: Ref<UserDto>): ProfileData {
  const { locale, t } = useI18n()
  const overviewData = usePersonalDetails(() => user.value.profile)

  function getLastChangedLabel(value: Date | null): string {
    return formatLocalizedDateTime(value, String(locale.value))
  }

  function formatSessionDevice(browser: string | null, os: string | null): string | null {
    if (browser && os) return t('profile.data.session.deviceValue', { browser, os })

    return browser ?? os
  }

  function formatSessionLocation(city: string | null, regionCode: string | null): string | null {
    return [city, regionCode].filter(Boolean).join(', ') || null
  }

  const timelineData = computed<ProfileDataItem[]>(() => [
    {
      key: 'member_since',
      label: t('profile.data.timeline.memberSince'),
      value: getLastChangedLabel(user.value.createdAt),
    },
    {
      key: 'last_sign_in',
      label: t('profile.data.timeline.lastSignIn'),
      value: getLastChangedLabel(user.value.metadata.lastSignIn),
    },
    {
      key: 'last_updated',
      label: t('profile.data.timeline.lastUpdated'),
      value: getLastChangedLabel(user.value.metadata.lastUpdatedAt),
    },
  ])

  const sessionData = computed<ProfileDataItem[]>(() => {
    const session = user.value.session

    return [
      {
        key: 'device',
        label: t('profile.data.session.device'),
        value: formatSessionDevice(session?.browser ?? null, session?.os ?? null),
      },
      {
        key: 'last_location',
        label: t('profile.data.session.lastLocation'),
        value: formatSessionLocation(session?.city ?? null, session?.regionName ?? null),
        emptyLabel: t('profile.data.security.notAvailable'),
      },
      {
        key: 'ip_address',
        label: t('profile.data.session.ipAddress'),
        value: session?.ipAddress,
      },
    ]
  })

  const securityData = computed<ProfileDataItem[]>(() => {
    const lastChangedPassword = getLastChangedLabel(user.value.metadata.lastChangedPassword)
    const lastChangedEmail = getLastChangedLabel(user.value.metadata.lastChangedEmail)
    const lastChangedMfa = getLastChangedLabel(user.value.metadata.lastChangedMfa)

    return [
      {
        key: '2fa',
        label: t('profile.data.security.twoFactor'),
        value: lastChangedMfa,
        emptyLabel: t('profile.data.security.notAvailable'),
      },
      {
        key: 'email',
        label: t('profile.data.security.emailChanged'),
        value: lastChangedEmail,
        emptyLabel: t('profile.data.security.notAvailable'),
      },
      {
        key: 'password',
        label: t('profile.data.security.passwordChanged'),
        value: lastChangedPassword,
        emptyLabel: t('profile.data.security.notAvailable'),
      },
    ]
  })

  return {
    timelineData,
    sessionData,
    securityData,
    overviewData,
  }
}
