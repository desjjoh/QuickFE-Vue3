<template>
  <BaseOffcanvas
    :open="offcanvasStore.$isOpen"
    :side="options.side"
    :size="options.size"
    :persistent="options.persistent"
    @close="offcanvasStore.close()"
    @before-leave="handleBeforeLeave"
    @after-leave="handleAfterLeave"
  >
    <template #default="{ titleId }">
      <Suspense v-if="options.view" :timeout="0">
        <component :is="options.view" :key="offcanvasStore.$instanceKey" v-bind="options.props" />

        <template #fallback>
          <div :id="titleId" class="offcanvas__loading" role="status">
            <LoadingDots />
          </div>
        </template>
      </Suspense>
    </template>
  </BaseOffcanvas>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BaseOffcanvas from '@/library/components/offcanvas/BaseOffcanvas.vue'
import LoadingDots from '@/library/components/progress/LoadingDots.vue'
import { useOffcanvas } from '@/shared/stores/offcanvas'

const offcanvasStore = useOffcanvas()
const options = computed(() => offcanvasStore.$options)
let closingInstance: string | null = null

function handleBeforeLeave(): void {
  closingInstance = offcanvasStore.$instanceKey
}

function handleAfterLeave(): void {
  if (offcanvasStore.$instanceKey !== closingInstance || offcanvasStore.$isOpen) return
  offcanvasStore.completeClose()
}
</script>

<style scoped lang="scss">
.offcanvas__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: space(25);
}
</style>
