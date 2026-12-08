import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { defineComponent, reactive } from 'vue'
import { createTestRouter, mountLibrary } from '@test/support/mount'
import { deferred } from '@test/support/async'
import { userFixture } from '@test/support/api-fixtures'
import { RoleKey, UserAdministrationPermissions, type PermissionKey } from '@/config/permissions'
import { UserAdministrationSummaryDto } from '@/library/models/user'
import { useModalStore } from '@/shared/stores/modal'
import { useUserManagement } from '@/views/administration/hooks/useUserManagement'
import UserDetailModal from '@/views/administration/pages/users/components/UserDetailModal.vue'
import UserManagement from '@/views/administration/pages/users/pages/UserManagement.vue'

const mocks = vi.hoisted(() => ({
  getUsers: vi.fn(),
  deleteUser: vi.fn(),
  auth: {
    $sessionKey: 'session-one',
    isAuthenticated: true,
    user: { id: 'administrator' },
    canDelete: true,
    canActivate: vi.fn(),
    getValidAccessToken: vi.fn(),
    purgeStore: vi.fn(),
  },
}))
vi.mock('@/shared/stores/auth', () => ({ useAuthStore: () => reactive(mocks.auth) }))
vi.mock('@/shared/api/useLocalhostAPI', () => ({
  useLocalHostAPI: () => ({
    administration: { users: { getUsers: mocks.getUsers, deleteUser: mocks.deleteUser } },
  }),
}))

const target = new UserAdministrationSummaryDto({ ...userFixture, version: 9 })
const emptyPage = {
  data: [],
  meta: {
    page: 2,
    take: 10,
    itemCount: 0,
    pageCount: 0,
    hasPreviousPage: false,
    hasNextPage: false,
  },
}
const wrappers = new Set<VueWrapper>()

beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth.$sessionKey = 'session-one'
  mocks.auth.isAuthenticated = true
  mocks.auth.user.id = 'administrator'
  mocks.auth.canDelete = true
  mocks.auth.canActivate.mockImplementation(
    (permissions: PermissionKey[]) =>
      !permissions.includes(UserAdministrationPermissions.DELETE_USERS) ||
      reactive(mocks.auth).canDelete,
  )
  mocks.auth.getValidAccessToken.mockResolvedValue('access')
  mocks.getUsers.mockResolvedValue(emptyPage)
  mocks.deleteUser.mockResolvedValue(undefined)
})

afterEach(() => {
  for (const wrapper of wrappers) wrapper.unmount()
  wrappers.clear()
  useModalStore().completeClose()
})

async function setup() {
  const empty = { render: () => null }
  const router = await createTestRouter(
    [
      { path: '/users', name: 'administration-user-management', component: empty },
      { path: '/elsewhere', component: empty },
    ],
    '/users?page=2',
  )
  let management!: ReturnType<typeof useUserManagement>
  const wrapper = mountLibrary(
    defineComponent({
      setup() {
        management = useUserManagement()
        return () => null
      },
    }),
    { global: { plugins: [router] } },
  )
  wrappers.add(wrapper)
  const modal = useModalStore()

  function confirmDeletion(user = target) {
    management.deleteUser(user)
    const props = modal.getOptions.props as {
      callbackSubmit: () => Promise<void>
      callbackCancel: () => void
    }

    return { submit: props.callbackSubmit, cancel: props.callbackCancel }
  }

  return {
    router,
    management,
    modal,
    confirmDeletion,
    unmount: () => {
      wrappers.delete(wrapper)
      wrapper.unmount()
    },
  }
}

describe('user management actions', () => {
  it('shows the applied search and clears it through either filter bar action', async () => {
    const router = await createTestRouter(
      [{ path: '/users', name: 'administration-user-management', component: UserManagement }],
      '/users?page=2&take=25&sort=fullname&order=DESC&search=John',
    )
    const wrapper = mountLibrary(UserManagement, {
      global: { plugins: [router], stubs: { DataTable: true } },
    })
    wrappers.add(wrapper)
    const filters = wrapper.get('[role="group"][aria-label="User directory filters"]')
    const search = wrapper.get<HTMLInputElement>('input[role="searchbox"]')

    expect(search.element.value).toBe('John')
    expect(filters.get('button[aria-label="Add filter"]').attributes('disabled')).toBeDefined()
    await filters.get('button[aria-label="Remove filter Search · John"]').trigger('click')
    await flushPromises()

    const preferences = { take: '25', sort: 'fullname', order: 'DESC' }

    expect(router.currentRoute.value.query).toEqual(preferences)
    expect(mocks.getUsers).toHaveBeenLastCalledWith('access', { ...preferences, take: 25, page: 1 })
    expect(search.element.value).toBe('')
    expect(filters.text()).toContain('No filters applied')

    await router.replace({ query: { ...preferences, search: 'Jane' } })
    await flushPromises()
    await filters
      .findAll('button')
      .find((button) => button.text() === 'Clear filters')!
      .trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual(preferences)
    expect(search.element.value).toBe('')
  })

  it('blocks detail and deletion without their permissions or an authenticated session', async () => {
    const { management, modal } = await setup()
    mocks.auth.canActivate.mockReturnValue(false)
    expect(management.canRemoveUser(target)).toBe(false)
    management.openUserDetail(target.id)
    management.deleteUser(target)
    expect(modal.isOpen).toBe(false)

    reactive(mocks.auth).isAuthenticated = false
    mocks.auth.canActivate.mockReturnValue(true)
    management.openUserDetail(target.id)
    management.deleteUser(target)
    expect(modal.isOpen).toBe(false)
    expect(mocks.deleteUser).not.toHaveBeenCalled()
  })

  it('opens detail by ID and closes its own modal when the page unmounts', async () => {
    const { management, modal, unmount } = await setup()
    management.openUserDetail(target.id)
    expect(modal.getOptions.view).toBe(UserDetailModal)
    expect(modal.getOptions.props).toEqual({ userId: target.id })
    unmount()
    expect(modal.isOpen).toBe(false)
  })

  it('cancels only its own confirmation and leaves replacement modals open on unmount', async () => {
    const { modal, confirmDeletion, unmount } = await setup()
    confirmDeletion().cancel()
    expect(modal.isOpen).toBe(false)
    const { cancel } = confirmDeletion()
    modal.open({ key: 'replacement' })
    cancel()
    unmount()
    expect(modal.isOpen).toBe(true)
    expect(modal.getOptions.key).toBe('replacement')
  })

  it.each([
    { itemCount: 0, pageCount: 0, expectedPage: undefined },
    { itemCount: 1, pageCount: 1, expectedPage: undefined },
    { itemCount: 11, pageCount: 2, expectedPage: '2' },
  ])(
    'refreshes the directory and corrects the page after deletion ($itemCount remaining)',
    async ({ itemCount, pageCount, expectedPage }) => {
      const { router, modal, confirmDeletion } = await setup()
      mocks.getUsers.mockResolvedValue({
        ...emptyPage,
        meta: { ...emptyPage.meta, itemCount, pageCount },
      })
      await confirmDeletion().submit()
      expect(mocks.deleteUser).toHaveBeenCalledWith(
        'access',
        target.id,
        {
          expected_version: 9,
          reason_code: 'policy_enforcement',
        },
        expect.objectContaining({ idempotencyKey: expect.any(String) }),
      )
      expect(mocks.getUsers).toHaveBeenCalledWith('access', expect.objectContaining({ page: 2 }))
      expect(router.currentRoute.value.query.page).toBe(expectedPage)
      expect(modal.isOpen).toBe(false)
    },
  )

  it('blocks removal of System Administrator accounts, including self-removal', async () => {
    const { management, modal } = await setup()
    const protectedUser = new UserAdministrationSummaryDto({
      ...userFixture,
      version: 9,
      roles: [
        ...userFixture.roles,
        { key: RoleKey.SYSTEM_ADMINISTRATOR, label: 'System Administrator' },
      ],
    })

    expect(management.canRemoveUser(target)).toBe(true)
    expect(management.canRemoveUser(protectedUser)).toBe(false)
    management.deleteUser(protectedUser)

    reactive(mocks.auth).user.id = protectedUser.id
    expect(management.canRemoveUser(protectedUser)).toBe(false)
    management.deleteUser(protectedUser)
    expect(modal.isOpen).toBe(false)
    expect(mocks.deleteUser).not.toHaveBeenCalled()
  })

  it('purges the current session after a permitted self-deletion', async () => {
    const { confirmDeletion } = await setup()
    mocks.auth.user.id = target.id
    await confirmDeletion().submit()
    expect(mocks.auth.purgeStore).toHaveBeenCalledOnce()
    expect(mocks.getUsers).not.toHaveBeenCalled()
  })

  it('deduplicates a pending deletion and reuses the idempotency key after a failure', async () => {
    const { confirmDeletion } = await setup()
    const response = deferred<void>()
    mocks.deleteUser.mockReturnValueOnce(response.promise)
    const { submit } = confirmDeletion()
    const first = submit()
    const failed = expect(first).rejects.toThrow('offline')
    await flushPromises()
    await submit()
    expect(mocks.deleteUser).toHaveBeenCalledOnce()
    response.reject(new Error('offline'))
    await failed
    await submit()
    expect(mocks.deleteUser).toHaveBeenCalledTimes(2)
    expect(mocks.deleteUser.mock.calls[0]?.[3]).toEqual(mocks.deleteUser.mock.calls[1]?.[3])
  })

  it.each(['cancelled', 'permission revoked', 'session replaced'])(
    'abandons deletion when credentials resolve after the action is %s',
    async (scenario) => {
      const { confirmDeletion } = await setup()
      const credentials = deferred<string>()
      mocks.auth.getValidAccessToken.mockReturnValueOnce(credentials.promise)
      const { submit, cancel } = confirmDeletion()
      const pending = submit()
      if (scenario === 'cancelled') cancel()
      if (scenario === 'permission revoked') reactive(mocks.auth).canDelete = false
      if (scenario === 'session replaced') reactive(mocks.auth).$sessionKey = 'new-session'
      credentials.resolve('access')
      await pending
      await submit()
      expect(mocks.deleteUser).not.toHaveBeenCalled()
    },
  )

  it.each(['session replaced', 'read access revoked', 'navigated away'])(
    'skips the directory reload after deletion if the administrator has %s',
    async (scenario) => {
      const { router, modal, confirmDeletion } = await setup()
      const response = deferred<void>()
      mocks.deleteUser.mockReturnValueOnce(response.promise)
      const pending = confirmDeletion().submit()
      await flushPromises()
      if (scenario === 'session replaced') reactive(mocks.auth).$sessionKey = 'new-session'
      if (scenario === 'read access revoked') {
        mocks.auth.canActivate.mockImplementation(
          (permissions: PermissionKey[]) =>
            !permissions.includes(UserAdministrationPermissions.READ_USERS),
        )
      }
      if (scenario === 'navigated away') {
        await router.push('/elsewhere?page=2')
        modal.open({ key: 'replacement' })
      }
      response.resolve()
      await pending
      expect(mocks.getUsers).not.toHaveBeenCalled()
      if (scenario === 'navigated away') expect(modal.getOptions.key).toBe('replacement')
    },
  )

  it.each(['session replaced', 'left the page', 'changed the query', 'superseded', 'failed'])(
    'leaves pagination alone when the directory refresh is %s',
    async (scenario) => {
      const { router, management, confirmDeletion } = await setup()
      const response = deferred<typeof emptyPage>()
      mocks.getUsers.mockReturnValueOnce(response.promise)
      const pending = confirmDeletion().submit()
      await flushPromises()
      expect(mocks.getUsers).toHaveBeenCalledOnce()
      if (scenario === 'session replaced') reactive(mocks.auth).$sessionKey = 'new-session'
      if (scenario === 'left the page') await router.push('/elsewhere?page=2')
      if (scenario === 'changed the query') await router.replace({ query: { page: '3' } })
      if (scenario === 'superseded') await management.usersStore.loadUsers()
      if (scenario === 'failed') response.reject(new Error('offline'))
      else response.resolve(emptyPage)
      await pending
      expect(router.currentRoute.value.query.page).toBe(
        scenario === 'changed the query' ? '3' : '2',
      )
    },
  )
})
