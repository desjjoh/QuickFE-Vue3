<template>
  <BaseModal
    :open="modalStore.isOpen"
    :size="options.size"
    :persistent="options.persistent"
    @close="modalStore.close()"
    @after-leave="modalStore.completeClose()"
  >
    <template #default="{ titleId }">
      <Suspense v-if="options.view" :timeout="0">
        <component
          :is="options.view"
          :key="options.renderKey ?? options.key"
          v-bind="options.props"
        />
        <template #fallback>
          <div :id="titleId" class="modal__loading" role="status">
            <LoadingDots />
          </div>
        </template>
      </Suspense>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BaseModal from '@/library/components/modal/BaseModal.vue'
import LoadingDots from '@/library/components/progress/LoadingDots.vue'
import { useModalStore } from '@/shared/stores/modal'

const modalStore = useModalStore()
const options = computed(() => modalStore.getOptions)
</script>

<style scoped lang="scss">
.modal__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: space(25);
}
</style>
