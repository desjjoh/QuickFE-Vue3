import { describe, expect, it } from 'vitest'
import { defineComponent, ref } from 'vue'
import { mountLibrary } from '@test/support/mount'
import { buildUser, buildAudit } from '@test/support/fixtures'
import { UserDto, PhoneDto, AddressDto } from '@/library/models/user'
import { CountryDto } from '@/library/models/reference'
import { AccountActivityDetailDto, AccountActivitySummaryDto } from '@/library/models/audit'
import { useLibraryStore } from '@/shared/stores/library'
import { useProfileStore } from '@/views/profile/stores/profile'
import { useFormatter } from '@/shared/hooks/useFormatter'
import { usePersonalDetails } from '@/shared/hooks/usePersonalDetails'
import { useProfileData } from '@/views/profile/hooks/useProfileData'
import {
  useProfileActivity,
  useProfileActivityDetails,
} from '@/views/profile/hooks/useProfileActivity'

describe('profile formatting and reactive projections', () => {
  it('clears personal details when no profile is available', () => {
    const profile = ref(new UserDto(buildUser()).profile)
    const source = ref<typeof profile.value | null>(null)
    let details!: ReturnType<typeof usePersonalDetails>
    const wrapper = mountLibrary(
      defineComponent({
        setup() {
          details = usePersonalDetails(source)
          return () => null
        },
      }),
    )

    expect(details.value).toEqual([])
    source.value = profile.value
    expect(details.value.map(({ key }) => key)).toContain('preferred_name')
    source.value = null
    expect(details.value).toEqual([])
    wrapper.unmount()
  })

  it('handles absent contact details and refreshes formatting when country references arrive', () => {
    let formatter!: ReturnType<typeof useFormatter>
    let library!: ReturnType<typeof useLibraryStore>
    mountLibrary(
      defineComponent({
        setup() {
          formatter = useFormatter()
          library = useLibraryStore()
          return () => null
        },
      }),
    )
    expect(formatter.formatPhoneNumber(null)).toBe('')
    expect(formatter.formatPhoneNumber(undefined)).toBe('')
    expect(formatter.formatAddressLineOne(null)).toBe('')
    expect(formatter.formatAddressLineTwo(null)).toBe('')
    const base = buildUser().profile.region.country
    const phone = new PhoneDto({
      id: 'phone',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
      phone_country_id: base.id,
      phone_calling_code: '+1',
      phone_national_number: '4165551234',
      phone_e164: '+14165551234',
    })
    expect(formatter.formatPhoneNumber(phone)).toBe('+1 4165551234')
    library.$countries = [
      new CountryDto({
        ...base,
        phone_format_groups: [3, 3, 4],
        postal_code_format_groups: [3, 3],
        postal_code_format_separator: ' ',
      }),
    ]
    expect(formatter.formatPhoneNumber(phone)).toBe('+1 416 555 1234')
    const address = new AddressDto({
      address_line_1: '1 Main',
      address_line_2: null,
      city: 'Toronto',
      country: 'CA',
      postal_code: 'k1a0b1',
      region: { ...base, key: 'ontario', country: 'CA', code: 'ON', label: 'Ontario' },
    })
    expect(formatter.formatAddressLineOne(address)).toBe('1 Main')
    expect(formatter.formatAddressLineTwo(address)).toBe('Toronto ON K1A 0B1')
  })
  it('updates profile/contact/security projections and clears activity when its source empties', () => {
    const user = ref(new UserDto(buildUser()))
    let data!: ReturnType<typeof useProfileData>
    let activity!: ReturnType<typeof useProfileActivity>
    let store!: ReturnType<typeof useProfileStore>
    mountLibrary(
      defineComponent({
        setup() {
          data = useProfileData(user)
          activity = useProfileActivity()
          store = useProfileStore()
          return () => null
        },
      }),
    )
    expect(data.sessionData.value.find((item) => item.key === 'device')?.value).toBeNull()
    const nextUser = buildUser()
    nextUser.profile.name.preferred = 'Preferred'
    nextUser.session = {
      id: 'profile-session',
      createdAt: nextUser.createdAt,
      updatedAt: nextUser.updatedAt,
      active: true,
      browser: 'Firefox',
      browserVersion: null,
      device: 'Desktop',
      os: 'Windows',
      osVersion: null,
      ipAddress: '192.0.2.10',
      countryCode: 'CA',
      countryName: 'Canada',
      regionCode: 'ON',
      regionName: 'Ontario',
      city: 'Toronto',
      locationSource: null,
      locationResolvedAt: null,
      userAgent: null,
      origin: null,
    }
    user.value = new UserDto(nextUser)
    expect(data.timelineData.value.find((item) => item.key === 'member_since')?.value).toBeTruthy()
    expect(data.sessionData.value.find((item) => item.key === 'device')?.value).toBe(
      'Firefox on Windows',
    )
    expect(data.sessionData.value.find((item) => item.key === 'last_location')?.value).toBe(
      'Toronto, Ontario',
    )
    expect(data.overviewData.value.find((item) => item.key === 'preferred_name')?.value).toBe(
      'Preferred',
    )
    store.feedActivity = [new AccountActivitySummaryDto(buildAudit())]
    expect(activity.activityItems.value).toHaveLength(1)
    store.feedActivity = []
    expect(activity.activityItems.value).toEqual([])
    expect(data.securityData.value.find((item) => item.key === '2fa')?.value).toBe('')
  })
  it('formats details for the current activity record and handles missing values', () => {
    const record = ref<AccountActivityDetailDto | null>(new AccountActivityDetailDto(buildAudit()))
    let details!: ReturnType<typeof useProfileActivityDetails>
    mountLibrary(
      defineComponent({
        setup() {
          details = useProfileActivityDetails(() => record.value)
          return () => null
        },
      }),
    )

    expect(details.unavailable.value).toBe('Not available')
    expect(details.originFields.value.every(({ value }) => !value)).toBe(true)

    record.value = new AccountActivityDetailDto(
      buildAudit({
        ipAddress: '192.0.2.10',
        browser: 'Firefox',
        browserVersion: '132.0',
        device: 'Desktop',
        os: 'Windows',
        osVersion: '10.0',
        ipLocation: {
          ...buildAudit().ipLocation,
          city: 'Toronto',
          regionCode: 'ON',
          regionName: 'Ontario',
          countryName: 'Canada',
        },
      }),
    )
    expect(details.originFields.value).toEqual([
      { key: 'table.ipAddress', value: '192.0.2.10' },
      { key: 'detail.location', value: 'Toronto, Ontario, Canada' },
      { key: 'detail.browser', value: 'Firefox 132.0' },
      { key: 'detail.device', value: 'Desktop' },
      { key: 'detail.os', value: 'Windows 10.0' },
    ])

    record.value = null
    expect(details.originFields.value).toEqual([])
  })
})
