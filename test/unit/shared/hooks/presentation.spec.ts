import { describe, expect, it, vi } from 'vitest'
import { computed, ref, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { createTestPlugins, mountLibrary } from '@test/support/mount'
import { defineComponent } from 'vue'
import { useReferenceTranslations } from '@/shared/hooks/useReferenceTranslations'
import { useAuditPresentation } from '@/shared/hooks/useAuditPresentation'
import { useJsonViewer } from '@/shared/hooks/useJsonViewer'
import { useErrorMessage, getFallbackMessage, getStack } from '@/shared/hooks/useErrorMessage'
import { RoleDto } from '@/library/models/reference'
import { buildUser, buildAudit } from '@test/support/fixtures'
import { AuditDto } from '@/library/models/audit'

describe('reactive presentation and fallbacks', () => {
  it('uses translated roles/status/domains, preserves unknown labels and reacts to locale changes', async () => {
    let labels!: ReturnType<typeof useReferenceTranslations>
    let locale!: import('vue').Ref<string>
    const wrapper = mountLibrary(
      defineComponent({
        setup() {
          labels = useReferenceTranslations()
          locale = useI18n().locale
          return () => null
        },
      }),
    )
    const role = new RoleDto({
      ...buildUser().status,
      permissions: [],
      key: 'administrator',
      label: 'Backend label',
    })
    expect(labels.roleLabel(role)).toBe('Administrator')
    expect(labels.statusLabel({ key: 'active', label: 'Backend' })).toBe('Active')
    expect(labels.activityDomainLabel('identity')).toBe('Identity')
    expect(labels.activityDomainLabel('future.domain')).toBe('future.domain')
    expect(labels.statusLabel({ key: 'unknown', label: 'Unknown fallback' })).toBe(
      'Unknown fallback',
    )
    locale.value = 'fr'
    await nextTick()
    expect(labels.roleLabel(role)).not.toBe('Administrator')
    wrapper.unmount()
  })
  it('translates audit events and falls back safely for unknown events and missing context', () => {
    let presentation!: ReturnType<typeof useAuditPresentation>
    mountLibrary(
      defineComponent({
        setup() {
          presentation = useAuditPresentation({
            eventKeyNamespace: 'library.activityDomains',
            unavailableKey: 'library.table.empty',
            dateFallbackKey: 'library.table.empty',
          })
          return () => null
        },
      }),
    )
    expect(presentation.eventLabel('identity')).toBe('Identity')
    expect(presentation.eventLabel('future.event')).toBe('future.event')
    expect(presentation.domainTone('identity')).toBe('primary')
    expect(presentation.domainTone('other')).toBe('neutral')
    expect(presentation.locationDescription('Toronto', 'ON')).toBe('Toronto, ON')
    expect(presentation.locationDescription(null, null)).toBeTruthy()
    expect(presentation.deviceDescription('Firefox', 'Windows')).toContain('Firefox')
    expect(presentation.deviceDescription(null, 'Windows')).toBe('Windows')
    expect(presentation.deviceDescription(null, null)).toBeNull()
    expect(presentation.formatDateTime(new Date(NaN))).toBeTruthy()
    expect(
      presentation.activityDescription(new AuditDto(buildAudit({ browser: null, os: null }))),
    ).toBeTruthy()
    const location = buildAudit().ipLocation!
    const located = new AuditDto(
      buildAudit({
        ipLocation: { ...location, city: 'Toronto', regionCode: 'ON', regionName: 'Ontario' },
      }),
    )
    expect(presentation.activityDescription(located)).toBe('Toronto, ON')
    for (const [event, tone] of [
      ['identity.session.revoked', 'danger'],
      ['identity.avatar.assigned', 'neutral'],
      ['identity.profile.avatar_assigned', 'primary'],
      ['identity.profile.phone_created', 'primary'],
      ['identity.profile.address_created', 'primary'],
      ['identity.mfa.enabled', 'success'],
      ['identity.registration.verification_succeeded', 'success'],
      ['identity.profile.personal_information_changed', 'warning'],
      ['identity.sign_in.succeeded', 'primary'],
      ['future.event', 'neutral'],
    ])
      expect(presentation.activityTone(event!)).toBe(tone)
  })
  it('uses the event domain when the device and configured location fallback are empty', () => {
    const activity = new AuditDto(buildAudit({ browser: null, os: null }))
    const wrapper = mountLibrary(
      defineComponent({
        setup() {
          const { mergeLocaleMessage } = useI18n()
          mergeLocaleMessage('en', { emptyLocation: '' })
          const { activityDescription } = useAuditPresentation({ unavailableKey: 'emptyLocation' })

          return () => activityDescription(activity)
        },
      }),
    )

    expect(wrapper.text()).toBe(activity.domain)
    wrapper.unmount()
  })
  it('updates serialized JSON when the item or options change without mutating input', () => {
    const item = ref<unknown>({ value: '<script>long text</script>' })
    const options = ref({ maxStringLength: 4 })
    const { html } = useJsonViewer(
      () => item.value,
      computed(() => options.value),
    )
    expect(html.value).toContain('&lt;scr')
    expect(html.value).not.toContain('<script>')
    options.value.maxStringLength = 2
    expect(html.value).toContain('&lt;s')
    item.value = null
    expect(html.value).toContain('null')
  })
  it.each([
    null,
    undefined,
    42,
    { response: null },
    { response: { data: null } },
    { response: { data: { message: 42 } } },
  ])('handles malformed error %j', (error) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(useErrorMessage().getErrorMessage(error)).toBe('An unexpected error occurred.')
    expect(getStack(error)).toBeUndefined()
    expect(log).toHaveBeenCalledOnce()
  })
  it('prefers backend messages, handles empty validation arrays and retains stack evidence', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(
      useErrorMessage().getErrorMessage({
        message: 'fallback',
        response: { data: { message: ['first', 'second'] } },
      }),
    ).toBe('first')
    expect(
      useErrorMessage().getErrorMessage({
        message: 'fallback',
        response: { data: { message: [] } },
      }),
    ).toBe('fallback')
    expect(getFallbackMessage(new Error('failure'))).toBe('failure')
    expect(getStack({ stack: 'trace' })).toBe('trace')
    expect(createTestPlugins('es')).toHaveLength(2)
    expect(log).toHaveBeenCalledTimes(2)
  })
  it('ignores non-string entries in malformed validation messages', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(
      useErrorMessage().getErrorMessage({
        message: 'fallback',
        response: { data: { message: [null, 42, { error: true }] } },
      }),
    ).toBe('fallback')
    expect(
      useErrorMessage().getErrorMessage({ response: { data: { message: [42, 'valid'] } } }),
    ).toBe('valid')
  })
})
