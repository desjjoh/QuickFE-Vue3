<template>
  <Teleport to="body">
    <Transition name="modal" :duration="{ enter: 300, leave: 300 }" @after-leave="handleAfterLeave">
      <div v-if="open" class="modal" role="dialog" aria-modal="true" :aria-labelledby="titleId">
        <div class="modal__viewport">
          <div class="modal__backdrop" @click="requestClose"></div>

          <div ref="panelRef" class="modal__panel" :class="`modal__panel--${size}`" tabindex="-1">
            <BaseCard class="modal__card">
              <IconButton
                v-if="!persistent"
                :icon="X"
                variant="ghost"
                tone="neutral"
                class="modal__close"
                :label="$t('accessibility.close')"
                @click="requestClose"
              />

              <CardBody>
                <div class="modal__content">
                  <slot :title-id="titleId"></slot>
                </div>
              </CardBody>
            </BaseCard>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { X } from '@lucide/vue'
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardBody from '@/library/components/card/CardBody.vue'
import IconButton from '@/library/components/buttons/IconButton.vue'
import type { ModalSize } from '@/library/components/dialog'
import { useDialog } from '@/library/hooks/useDialog'

const props = withDefaults(
  defineProps<{ open: boolean; size?: ModalSize; persistent?: boolean }>(),
  { size: 'md' },
)
const emit = defineEmits<{ close: []; afterLeave: [] }>()
const { titleId, requestClose, releaseFocus } = useDialog(props, () => emit('close'))

function handleAfterLeave(): void {
  if (props.open) return
  releaseFocus()
  emit('afterLeave')
}
</script>

<style lang="scss" scoped>
.modal {
  --modal-z-index: #{z-index(modal)};
  --modal-padding: #{space(5)};
  --modal-backdrop-bg: #{color(control, backdrop)};
  --modal-panel-max-width: 100%;
  --modal-card-shadow: #{box-shadow(3)};
  --modal-close-offset: #{space(2)};
  --modal-floating-control-space: calc(var(--modal-close-offset) + #{space(6)});

  position: fixed;
  inset: 0;
  z-index: var(--modal-z-index);
  overflow: auto;

  & .modal__viewport {
    position: relative;
    display: grid;
    place-items: center;

    min-height: 100%;
    padding: var(--modal-padding);
  }

  & .modal__backdrop {
    position: absolute;
    inset: 0;
    background-color: var(--modal-backdrop-bg);

    backdrop-filter: blur($backdrop-blur);
  }

  & .modal__panel {
    position: relative;

    width: 100%;
    max-width: var(--modal-panel-max-width);
    min-width: 0;

    outline: none;
    will-change: transform;
    backface-visibility: hidden;
  }

  & .modal__content {
    --form-layout-header-end-offset: var(--modal-floating-control-space);
  }

  & .modal__card,
  & .modal__body,
  & .modal__content {
    width: 100%;
    min-width: 0;
  }

  & .modal__card {
    background-color: color(bg, surface);
    box-shadow: var(--modal-card-shadow);
  }

  & .modal__close {
    position: absolute;
    top: var(--modal-close-offset);
    right: var(--modal-close-offset);
  }

  @each $size, $value in $modal-sizes {
    & .modal__panel--#{$size} {
      --modal-panel-max-width: #{$value};
    }
  }
}
</style>
