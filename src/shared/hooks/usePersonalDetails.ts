import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useI18n } from 'vue-i18n'
import type { UserProfileDto } from '@/library/models/user'
import { formatIsoDate } from '@/shared/helpers/date'
import { useFormatter } from './useFormatter'
import { useReferenceTranslations } from './useReferenceTranslations'

export function usePersonalDetails(source: MaybeRefOrGetter<UserProfileDto | null | undefined>) {
  const { locale, t } = useI18n()
  const { genderLabel, countryLabel, timezoneLabel } = useReferenceTranslations()
  const { formatPhoneNumber, formatAddressLineOne } = useFormatter()

  return computed(() => {
    const profile = toValue(source)

    if (!profile) return []

    return [
      {
        key: 'preferred_name',
        label: t('profile.data.overview.preferredName'),
        value: profile.name.preferred,
        emptyLabel: t('profile.cards.overview.empty.preferredName'),
      },
      {
        key: 'dob',
        label: t('profile.data.overview.dateOfBirth'),
        value: formatIsoDate(profile.personal.dob, locale.value),
      },
      {
        key: 'gender',
        label: t('profile.data.overview.gender'),
        value: genderLabel(profile.personal.gender),
      },
      {
        key: 'country',
        label: t('profile.data.overview.country'),
        value: countryLabel(profile.region.country),
      },
      {
        key: 'timezone',
        label: t('profile.data.overview.timezone'),
        value: timezoneLabel(profile.region.timezone),
      },
      {
        key: 'phone',
        label: t('profile.data.overview.phone'),
        value: formatPhoneNumber(profile.contact.phone),
        emptyLabel: t('settings.profile.items.phone.empty'),
      },
      {
        key: 'address',
        label: t('profile.data.overview.address'),
        value: formatAddressLineOne(profile.contact.address),
        emptyLabel: t('settings.profile.items.address.empty'),
      },
    ]
  })
}
