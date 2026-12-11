<template>
  <DropdownMenu>
    <template #trigger="{ toggle, triggerAttrs }">
      <IconButton
        v-bind="triggerAttrs"
        :icon="EllipsisVertical"
        :label="$t('common.options')"
        tone="neutral"
        variant="ghost"
        @click="toggle"
      />
    </template>

    <template #default>
      <MenuViewport>
        <MenuRouter v-for="(route, idx) in routes" :to="route.to" :key="idx">
          {{ $t(route.label) }}
        </MenuRouter>
      </MenuViewport>
    </template>
  </DropdownMenu>
</template>

<script setup lang="ts">
import { EllipsisVertical } from '@lucide/vue'

import DropdownMenu from '@/library/components/dropdowns/BaseDropdown.vue'
import MenuViewport from '@/library/components/dropdowns/MenuViewport.vue'
import IconButton from '@/library/components/buttons/IconButton.vue'
import MenuRouter from '@/library/components/dropdowns/MenuRouter.vue'

import { type NavigationItem } from '@/config/navigation'

const { routes } = defineProps<{ routes: NavigationItem[] }>()
</script>
