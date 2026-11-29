import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { instance } from '@/shared/api/useLocalhostAPI'
import { userFixture, userManagementSummaryFixture } from '@test/support/api-fixtures'
import { mountHook, mountLibrary } from '@test/support/mount'
import { UserAdministrationSummaryDto } from '@/library/models/user'
import ModalHost from '@/library/components/modal/ModalHost.vue'
import { useModalStore } from '@/shared/stores/modal'
import UserDetailModal from '@/views/administration/pages/users/components/UserDetailModal.vue'
import { useUserDetail } from '@/views/administration/hooks/useUserDetail'
import { useAdministrationUsersStore } from '@/views/administration/stores/users'
import { deferred } from '@test/support/async'
import { flushPromises } from '@vue/test-utils'

const auth = vi.hoisted(() => ({
  $sessionKey: 'session-one',
  isAuthenticated: true,
  user: { id: 'user' },
  canActivate: vi.fn(),
  getValidAccessToken: vi.fn(),
}))
vi.mock('@/shared/stores/auth', () => ({ useAuthStore: () => auth }))
vi.mock('focus-trap', () => ({
  createFocusTrap: () => ({ activate: vi.fn(), deactivate: vi.fn() }),
}))
const original = instance.defaults.adapter
const request = vi.fn()
beforeEach(() => {
  setActivePinia(createPinia())
  request.mockClear()
  auth.$sessionKey = 'session-one'
  auth.isAuthenticated = true
  auth.user.id = 'user'
  auth.canActivate.mockReturnValue(true)
  auth.getValidAccessToken.mockResolvedValue('access')
  instance.defaults.adapter = async (config) => {
    request(config)
    return {
      data: {
        data: [{ ...userFixture, version: 9 }],
        meta: {
          page: 1,
          take: 10,
          itemCount: 1,
          pageCount: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }
  }
})
afterEach(() => {
  instance.defaults.adapter = original
})

describe('administration store contract integration', () => {
  it('clears the previous user while a replacement modal loads', async () => {
    const response = deferred<void>()
    const previous = { ...userFixture, id: 'previous-user', version: 1 }
    const next = {
      ...userFixture,
      id: 'next-user',
      identity: { email: 'next@example.test' },
      profile: { ...userFixture.profile, name: { ...userFixture.profile.name, preferred: 'Sam' } },
      metadata: {
        ...userFixture.metadata,
        lastChangedEmail: '2024-10-12T12:00:00.000Z',
        lastChangedPassword: '2025-10-12T12:00:00.000Z',
      },
      version: 1,
    }
    instance.defaults.adapter = async (config) => {
      const isNext = config.url === 'administration/users/next-user'

      if (isNext) await response.promise
      return { data: isNext ? next : previous, status: 200, statusText: 'OK', headers: {}, config }
    }
    const wrapper = mountLibrary(ModalHost, { attachTo: document.body })
    const modal = useModalStore()
    const store = useAdministrationUsersStore()
    const content = () => document.querySelector('[role=dialog] .modal__content')!

    try {
      modal.open({ view: UserDetailModal, key: 'previous', props: { userId: previous.id } })
      await vi.waitFor(() => expect(content().textContent).toContain(previous.identity.email), {
        timeout: 4000,
      })
      expect(content().textContent).toContain('Never')
      expect(content().textContent).toContain('Disabled')
      expect(content().textContent).toContain('No preferred name added yet')

      modal.open({ view: UserDetailModal, key: 'next', props: { userId: next.id } })
      await flushPromises()
      expect(store.userDetail.detail).toBeNull()
      expect(content().children).toHaveLength(1)
      expect(content().querySelector('[role=status]')?.textContent).toContain('Loading')
      expect(content().textContent).not.toContain(previous.identity.email)

      response.resolve()
      await vi.waitFor(() => expect(content().textContent).toContain(next.identity.email), {
        timeout: 4000,
      })
      expect(content().querySelector('[role=status]')).toBeNull()
      expect(store.userDetail.detail?.id).toBe(next.id)
      const security = content().querySelectorAll('dl')[1]!
      const labels = Array.from(security.querySelectorAll('dt'), (item) => item.textContent?.trim())
      const values = Array.from(security.querySelectorAll('dd'), (item) => item.textContent?.trim())

      expect(
        Object.fromEntries(labels.map((label, index) => [label, values[index]])),
      ).toMatchObject({
        'Last email change': expect.stringContaining('2024'),
        'Last password change': expect.stringContaining('2025'),
        'Last 2FA change': 'Never',
      })
      const headings = Array.from(content().querySelectorAll('h4'), (item) =>
        item.textContent?.trim(),
      )
      const profile = content().querySelectorAll('dl')[2]!
      const profileLabels = Array.from(profile.querySelectorAll('dt'), (item) =>
        item.textContent?.trim(),
      )
      const profileValues = Array.from(profile.querySelectorAll('dd'), (item) =>
        item.textContent?.trim(),
      )

      expect(headings).toEqual(['Account overview', 'Security summary', 'Personal details'])
      expect(profileLabels).toEqual([
        'Preferred name',
        'Date of birth',
        'Gender',
        'Country',
        'Time zone',
        'Phone number',
        'Primary address',
      ])
      expect(profileValues).toEqual([
        'Sam',
        expect.stringContaining('2000'),
        'Other',
        'Canada',
        expect.stringContaining('Toronto'),
        'No phone number added yet',
        'No primary address added yet',
      ])
      modal.close()
      expect(store.userDetail.detail).toBeNull()
    } finally {
      response.resolve()
      wrapper.unmount()
    }
  })

  it('exposes an error only to the owning detail modal and clears it on close', async () => {
    const { result, wrapper } = mountHook(() => {
      useModalStore().open({ view: UserDetailModal })
      return useUserDetail()
    })
    const modal = useModalStore()
    const store = useAdministrationUsersStore()

    try {
      expect(result.record.value).toBeUndefined()
      expect(result.error.value).toBeUndefined()
      auth.getValidAccessToken.mockRejectedValueOnce(new Error('offline'))
      await result.load(userFixture.id)
      expect(result.error.value).toBe('failed')
      expect(result.record.value).toBeNull()
      result.close()
      expect(modal.isOpen).toBe(false)
      expect(result.error.value).toBeUndefined()
      expect(store.userDetail.detailOwner).toBeNull()
    } finally {
      wrapper.unmount()
      modal.completeClose()
    }
  })

  it('loads grouped metrics, records failures, and clears them on successful recovery', async () => {
    const store = useAdministrationUsersStore()
    instance.defaults.adapter = async (config) => {
      request(config)
      return {
        data: userManagementSummaryFixture,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }

    await store.loadMetrics()
    expect(request.mock.calls[0]?.[0].url).toBe('administration/metrics/users')
    expect(store.metrics?.users).toEqual(userManagementSummaryFixture.users)

    auth.getValidAccessToken.mockRejectedValueOnce(new Error('offline'))
    await store.loadMetrics()
    expect(store.metrics).toBeNull()
    expect(store.metricsRead.error).toBe('offline')
    auth.getValidAccessToken.mockRejectedValueOnce('offline')
    await store.loadMetrics()
    expect(store.metricsRead.error).toBe('Unable to load the user summary.')

    await store.loadMetrics()
    expect(store.metrics?.activity).toEqual(userManagementSummaryFixture.activity)
    expect(store.metricsRead.error).toBeNull()
    auth.canActivate.mockReturnValue(false)
    request.mockClear()
    await store.loadMetrics()
    expect(store.metrics).toBeNull()
    expect(request).not.toHaveBeenCalled()
  })

  it('exposes load failures for route preparation and clears them on recovery', async () => {
    const store = useAdministrationUsersStore()
    auth.getValidAccessToken.mockRejectedValueOnce('offline')
    await store.loadUsers()
    expect(store.error).toBe('Unable to load users.')
    await store.loadUsers()
    expect(store.error).toBeNull()
  })
  it.each(['logout', 'permission', 'account'] as const)(
    'discards responses after %s',
    async (mode) => {
      const store = useAdministrationUsersStore()
      const response = deferred<void>()
      const adapter = instance.defaults.adapter as import('axios').AxiosAdapter
      instance.defaults.adapter = async (config) => {
        await response.promise
        return adapter(config)
      }
      const pending = store.loadUsers()
      await flushPromises()
      if (mode === 'logout') auth.isAuthenticated = false
      else if (mode === 'permission') auth.canActivate.mockReturnValue(false)
      else auth.user.id = 'different'
      response.resolve()
      await pending
      expect(store.users).toEqual([])
      expect(store.loading).toBe(false)
    },
  )
  it('blocks late credentials on cleanup or permission loss and recovers after credential rejection', async () => {
    const store = useAdministrationUsersStore()
    const token = deferred<string>()
    auth.getValidAccessToken.mockReturnValueOnce(token.promise)
    const pending = store.loadUsers()
    store.clear()
    token.resolve('access')
    await pending
    expect(request).not.toHaveBeenCalled()
    auth.getValidAccessToken.mockImplementationOnce(async () => {
      auth.canActivate.mockReturnValue(false)
      return 'access'
    })
    await store.loadUsers()
    expect(request).not.toHaveBeenCalled()
    auth.canActivate.mockReturnValue(true)
    auth.getValidAccessToken.mockRejectedValueOnce(new Error('expired'))
    await store.loadUsers()
    expect(store.users).toEqual([])
    await store.loadUsers()
    expect(store.users).toHaveLength(1)
  })
  it('ignores overlapping stale success/error and late responses after unload', async () => {
    const store = useAdministrationUsersStore()
    const adapter = instance.defaults.adapter as import('axios').AxiosAdapter
    const old = deferred<void>()
    const newer = deferred<void>()
    let call = 0
    instance.defaults.adapter = async (config) => {
      await (++call === 1 ? old.promise : newer.promise)
      return adapter(config)
    }
    const first = store.loadUsers()
    await flushPromises()
    const second = store.loadUsers()
    await flushPromises()
    old.resolve()
    await first
    expect(store.loading).toBe(true)
    newer.reject(new Error('offline'))
    await second
    expect(store.users).toEqual([])
    expect(store.loading).toBe(false)
    const stale = deferred<void>()
    instance.defaults.adapter = async (config) => {
      await stale.promise
      return adapter(config)
    }
    const third = store.loadUsers()
    await flushPromises()
    store.clear()
    stale.reject(new Error('stale'))
    await third
    expect(store.users).toEqual([])
    expect(store.loading).toBe(false)
    auth.isAuthenticated = false
    await store.loadUsers()
  })
  it('keeps server revisions and hydrated models in the table store', async () => {
    const store = useAdministrationUsersStore()
    await store.loadUsers({ page: 1, take: 10, sort: 'user.metadata.last_sign_in' })
    const user = store.users[0]!

    expect(user).toBeInstanceOf(UserAdministrationSummaryDto)
    expect(user).toEqual({
      id: userFixture.id,
      createdAt: new Date(userFixture.createdAt),
      version: 9,
      identity: { email: userFixture.identity.email },
      profile: { name: { first: 'Test', last: 'User' }, media: { avatar: null } },
      roles: [],
      status: { key: userFixture.status.key, label: userFixture.status.label },
    })
    expect(user.getFullName()).toBe('Test User')
    expect(user.getInitials()).toBe('TU')
    expect(store.pagination.take).toBe(10)
    expect(store.loading).toBe(false)
    expect(request.mock.calls[0]![0].params.sort).toBe('user.metadata.last_sign_in')
  })

  it('clears prior rows and avoids protected requests when access is lost', async () => {
    const store = useAdministrationUsersStore()
    await store.loadUsers()
    request.mockClear()
    auth.canActivate.mockReturnValue(false)
    await store.loadUsers()
    expect(store.users).toEqual([])
    expect(request).not.toHaveBeenCalled()
    expect(store.loading).toBe(false)
  })
})
