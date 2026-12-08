import { computed, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { RoleKey, UserAdministrationPermissions } from '@/config/permissions'
import type { UserAdministrationAction, UserAdministrationSummaryDto } from '@/library/models/user'
import { useLocalHostAPI } from '@/shared/api/useLocalhostAPI'
import PermanentlyDelete from '@/shared/forms/PermanentlyDelete.vue'
import { toAdministrationUsersQuery } from '@/shared/helpers/api-queries'
import { createIdempotentActionOptions } from '@/shared/helpers/idempotency'
import { createSessionScope, type SessionScope } from '@/shared/helpers/session-scope'
import { usePaginatedQuery, type PaginatedQuery } from '@/shared/hooks/usePaginatedQuery'
import { useAuthStore } from '@/shared/stores/auth'
import { useModalStore } from '@/shared/stores/modal'
import UserDetailModal from '../pages/users/components/UserDetailModal.vue'
import { ADMINISTRATION_USERS_DEFAULT_TAKE, useAdministrationUsersStore } from '../stores/users'

export function useUserManagement() {
  const route = useRoute()
  const usersStore = useAdministrationUsersStore()
  const auth = useAuthStore()
  const modal = useModalStore()
  const isUserManagement = () => route.name === 'administration-user-management'
  const canReadUsers = computed(
    () => auth.isAuthenticated && auth.canActivate([UserAdministrationPermissions.READ_USERS]),
  )
  const canDeleteUsers = computed(
    () => auth.isAuthenticated && auth.canActivate([UserAdministrationPermissions.DELETE_USERS]),
  )
  let ownedKey: string | undefined

  function loadUsers(value: PaginatedQuery): Promise<void> | undefined {
    if (isUserManagement()) return usersStore.loadUsers(toAdministrationUsersQuery(value))
  }

  const { query, updateQuery, toggleSort } = usePaginatedQuery(
    { page: 1, take: ADMINISTRATION_USERS_DEFAULT_TAKE },
    loadUsers,
    false,
  )

  function openUserDetail(userId: string): void {
    if (!canReadUsers.value) return

    ownedKey = crypto.randomUUID()
    modal.open({ view: UserDetailModal, size: 'lg', key: ownedKey, props: { userId } })
  }

  async function completeUserMutation(
    userId: string,
    session: SessionScope,
    modalKey: string,
  ): Promise<void> {
    if (!session.isCurrent()) return
    if (userId === auth.user?.id) {
      auth.purgeStore()

      return
    }

    if (modal.isOpen && modal.getOptions.key === modalKey) modal.close()
    if (!canReadUsers.value) return

    const activeQuery = query.value
    const refresh = loadUsers(activeQuery)

    if (!refresh) return
    const requestId = usersStore.requestId

    await refresh
    if (
      !session.isCurrent() ||
      !isUserManagement() ||
      query.value !== activeQuery ||
      usersStore.requestId !== requestId ||
      usersStore.error
    )
      return

    const { itemCount, pageCount } = usersStore.pagination
    const lastPage = itemCount === 0 ? 1 : Math.max(pageCount, 1)

    if (activeQuery.page > lastPage) await updateQuery({ page: lastPage })
  }

  function canRemoveUser(user: UserAdministrationSummaryDto): boolean {
    return (
      canDeleteUsers.value && !user.roles.some(({ key }) => key === RoleKey.SYSTEM_ADMINISTRATOR)
    )
  }

  function deleteUser(user: UserAdministrationSummaryDto): void {
    if (!canRemoveUser(user)) return

    const session = createSessionScope(auth)
    const key = crypto.randomUUID()
    const isOpen = () => modal.isOpen && modal.getOptions.key === key
    const canSubmit = () => isOpen() && canRemoveUser(user) && session.isCurrent()
    const { id, version } = user
    const payload: UserAdministrationAction = {
      expected_version: version,
      reason_code: 'policy_enforcement',
    }
    const requestOptions = createIdempotentActionOptions()(payload)
    let pending = false

    ownedKey = key
    modal.open({
      view: PermanentlyDelete,
      size: 'md',
      key,
      props: {
        callbackCancel: () => {
          if (isOpen()) modal.close()
        },
        callbackSubmit: async () => {
          if (pending || !canSubmit()) return
          pending = true

          try {
            const token = await auth.getValidAccessToken()

            if (!canSubmit()) return

            await useLocalHostAPI().administration.users.deleteUser(
              token,
              id,
              payload,
              requestOptions,
            )
            await completeUserMutation(id, session, key)
          } finally {
            pending = false
          }
        },
      },
    })
  }

  onBeforeUnmount(() => {
    if (ownedKey && modal.getOptions.key === ownedKey) modal.close()
  })

  return {
    usersStore,
    query,
    updateQuery,
    toggleSort,
    canReadUsers,
    canRemoveUser,
    openUserDetail,
    deleteUser,
  }
}
