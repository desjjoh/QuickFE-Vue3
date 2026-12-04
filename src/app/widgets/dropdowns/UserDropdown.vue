<template>
  <DropdownMenu :content-align="contentAlign">
    <template #trigger="{ toggle, triggerAttrs }">
      <ImageButton
        :src="user.profile.media.avatar?.url"
        :fallback="user.getInitials()"
        :alt="user.profile.media.avatar?.alt_text ?? $t('accessibility.userAvatar')"
        :size="size"
        radius="full"
        variant="soft"
        v-bind="triggerAttrs"
        @click="toggle"
      />
    </template>

    <template #default>
      <MenuViewport>
        <MenuRouter :to="{ name: 'profile' }">
          <InlineText>{{ $t('app.routes.profile') }}</InlineText>
          <UserStar :stroke-width="2.5" />
        </MenuRouter>

        <MenuSeperator />

        <MenuRouter :to="{ name: 'settings' }">
          <InlineText>{{ $t('app.routes.settings') }}</InlineText>
          <Settings :stroke-width="2.5" />
        </MenuRouter>

        <MenuRouter v-if="canAccessAdministration" :to="{ name: 'administration' }">
          <InlineText>{{ $t('app.routes.administration') }}</InlineText>
          <Shield :stroke-width="2.5" />
        </MenuRouter>

        <MenuSeperator />

        <MenuButton tone="warning" @click="handleSignOut">
          <InlineText>{{ $t('auth.signOut.actions.submit') }}</InlineText>
          <LogOut :stroke-width="2.5" />
        </MenuButton>
      </MenuViewport>
    </template>
  </DropdownMenu>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { LogOut, Settings, Shield, UserStar } from '@lucide/vue'

import { useAppActions } from '@/app/hooks/useAppActions'
import { ADMINISTRATION_PERMISSIONS, ADMINISTRATION_ROLES } from '@/config/permissions'
import { useAuthStore } from '@/shared/stores/auth'

import DropdownMenu from '@/library/components/dropdowns/BaseDropdown.vue'
import MenuViewport from '@/library/components/dropdowns/MenuViewport.vue'
import MenuButton from '@/library/components/dropdowns/MenuButton.vue'
import type { Align } from '@/library/components/dropdowns/dropdowns'
import type { Size } from '@/library/components/buttons/buttons'
import MenuSeperator from '@/library/components/dropdowns/MenuSeperator.vue'
import MenuRouter from '@/library/components/dropdowns/MenuRouter.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import ImageButton from '@/library/components/buttons/ImageButton.vue'
import type { UserDto } from '@/library/models/user'

const { t } = useI18n()
const { signOut } = useAppActions(t)
const authStore = useAuthStore()
const canAccessAdministration = computed(
  () =>
    authStore.hasRequiredRole(ADMINISTRATION_ROLES) &&
    authStore.canActivate(ADMINISTRATION_PERMISSIONS),
)

type MaybePromise<T> = T | Promise<T>
type props = {
  contentAlign?: Align
  size?: Size
  user: UserDto
  onSignOut?: () => MaybePromise<void>
}

const props = withDefaults(defineProps<props>(), { contentAlign: 'start', size: 'sm' })

async function handleSignOut(): Promise<void> {
  const signOutHandler = props.onSignOut ?? signOut

  await Promise.resolve(signOutHandler())
}
</script>
