import { useI18n } from 'vue-i18n'

import { AUDIT_EVENT_TONES } from '@/config/audit-events'
import type { ActivityTimelineTone } from '@/library/components/timeline/ActivityTimeline.vue'
import type { AccountActivitySummaryDto } from '@/library/models/audit'
import type { Tone } from '@/library/components/badges/badges'
import {
  formatLocalizedDateTime,
  type DateTimeInput,
  type LocalizedDateTimeFormat,
} from '@/shared/helpers/date'

type AuditPresentationOptions = {
  eventKeyNamespace?: string
  dateFallbackKey?: string
  unavailableKey?: string
  deviceValueKey?: string
}

export function useAuditPresentation(options: AuditPresentationOptions = {}) {
  const { locale, t, te } = useI18n()
  const eventKeyNamespace = options.eventKeyNamespace ?? 'profile.cards.activity.events'
  const dateFallbackKey = options.dateFallbackKey ?? 'profile.data.security.notAvailable'
  const unavailableKey = options.unavailableKey ?? 'profile.data.security.notAvailable'
  const deviceValueKey = options.deviceValueKey ?? 'profile.data.session.deviceValue'

  function eventLabel(event: string): string {
    const key = `${eventKeyNamespace}.${event.replace(/\./g, '_')}`

    return te(key) ? t(key) : event
  }

  function activityTone(event: string): ActivityTimelineTone {
    return Object.prototype.hasOwnProperty.call(AUDIT_EVENT_TONES, event)
      ? AUDIT_EVENT_TONES[event as keyof typeof AUDIT_EVENT_TONES]
      : 'neutral'
  }

  function domainTone(domain: string): Tone {
    return domain === 'identity' ? 'primary' : 'neutral'
  }

  function deviceDescription(browser: string | null, os: string | null): string | null {
    if (browser && os) return t(deviceValueKey, { browser, os })

    return browser ?? os
  }

  function locationDescription(
    city: string | null,
    regionCode: string | null,
    country: string | null = null,
  ): string {
    return [city, regionCode, country].filter(Boolean).join(', ') || t(unavailableKey)
  }

  function activityDescription(activity: AccountActivitySummaryDto): string {
    return (
      [
        deviceDescription(activity.browser, activity.os),
        locationDescription(
          activity.ipLocation?.city ?? null,
          activity.ipLocation?.regionCode ?? null,
        ),
      ]
        .filter(Boolean)
        .join(' · ') || activity.domain
    )
  }

  function formatDateTime(value: DateTimeInput, format: LocalizedDateTimeFormat = 'short'): string {
    return formatLocalizedDateTime(value, locale.value, format) || t(dateFallbackKey)
  }

  return {
    activityDescription,
    activityTone,
    domainTone,
    deviceDescription,
    eventLabel,
    formatDateTime,
    locationDescription,
  }
}
