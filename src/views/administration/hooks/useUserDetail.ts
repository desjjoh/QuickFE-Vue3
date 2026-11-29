import { computed, onScopeDispose, watch } from 'vue'
import { UserAdministrationPermissions } from '@/config/permissions'
import { useAuthStore } from '@/shared/stores/auth'
import { useModalStore } from '@/shared/stores/modal'
import { useAdministrationUsersStore } from '../stores/users'

export function useUserDetail() {
  const auth = useAuthStore()
  const modal = useModalStore()
  const users = useAdministrationUsersStore()
  const owner = modal.$instanceKey
  const state = computed(() => (users.userDetail.detailOwner === owner ? users.userDetail : null))
  const record = computed(() => state.value?.detail)
  const error = computed(() => state.value?.detailError)
  const clear = () => users.clearDetail(owner)

  watch(
    [
      () => modal.isOpen && modal.$instanceKey === owner,
      () => auth.$sessionKey,
      () => auth.isAuthenticated,
      () => auth.user?.id,
      () => auth.canActivate([UserAdministrationPermissions.READ_USERS]),
    ],
    clear,
    { flush: 'sync' },
  )
  onScopeDispose(clear)

  return {
    record,
    error,
    load: (userId: string) => users.loadDetail(userId, owner),
    close: () => modal.close(),
  }
}
