<template>
  <Teleport to="body">
    <Transition
      name="offcanvas"
      @before-leave="emit('beforeLeave')"
      @after-leave="handleAfterLeave"
    >
      <div v-if="open" class="offcanvas" role="dialog" aria-modal="true" :aria-labelledby="titleId">
        <div class="offcanvas__viewport">
          <div class="offcanvas__backdrop" @click="requestClose"></div>

          <div
            ref="panelRef"
            class="offcanvas__panel"
            :class="[`offcanvas__panel--${side}`, `offcanvas__panel--${size}`]"
            tabindex="-1"
            @click.stop
          >
            <IconButton
              v-if="!persistent"
              :icon="X"
              variant="ghost"
              tone="neutral"
              class="offcanvas__close"
              :label="$t('accessibility.close')"
              @click="requestClose"
            />

            <div class="offcanvas__panel-body">
              <slot :title-id="titleId"></slot>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { X } from '@lucide/vue'
import IconButton from '@/library/components/buttons/IconButton.vue'
import type { OffcanvasSide, OffcanvasSize } from '@/library/components/dialog'
import { useDialog } from '@/library/hooks/useDialog'

const props = withDefaults(
  defineProps<{
    open: boolean
    side?: OffcanvasSide
    size?: OffcanvasSize
    persistent?: boolean
  }>(),
  { side: 'right', size: 'md' },
)
const emit = defineEmits<{ close: []; beforeLeave: []; afterLeave: [] }>()
const { titleId, requestClose, releaseFocus } = useDialog(props, () => emit('close'))

function handleAfterLeave(): void {
  if (props.open) return
  releaseFocus()
  emit('afterLeave')
}
</script>

<style scoped lang="scss">
$offcanvas-directions-inline: left, right;
$offcanvas-directions-block: top, bottom;

.offcanvas {
  --offcanvas-z-index: #{z-index(offcanvas)};
  --offcanvas-backdrop-bg: #{color(control, backdrop)};
  --offcanvas-panel-bg: #{color(bg, surface)};
  --offcanvas-panel-shadow: #{box-shadow(3)};
  --offcanvas-panel-padding: #{space(4)};
  --offcanvas-close-offset: #{space(2)};
  --offcanvas-floating-control-space: calc(var(--offcanvas-close-offset) + #{space(6)});

  position: fixed;
  inset: 0;
  z-index: var(--offcanvas-z-index);

  & .offcanvas__close {
    position: absolute;
    top: var(--offcanvas-close-offset);
    right: var(--offcanvas-close-offset);
    z-index: 1;
  }

  & .offcanvas__viewport {
    position: relative;
    width: 100%;
    height: 100%;
  }

  & .offcanvas__backdrop {
    position: absolute;
    inset: 0;
    background-color: var(--offcanvas-backdrop-bg);

    backdrop-filter: blur($backdrop-blur);
  }

  & .offcanvas__panel {
    position: absolute;
    outline: none;
    overflow: auto;

    flex: 1 1 auto;

    max-width: 100%;
    max-height: 100%;
    box-sizing: border-box;

    scrollbar-width: thin;
    scrollbar-color: #{color(theme, neutral, theme-alpha, 8)} transparent;

    background-color: var(--offcanvas-panel-bg);
    box-shadow: var(--offcanvas-panel-shadow);

    will-change: transform;
    backface-visibility: hidden;

    & .offcanvas__panel-body {
      position: relative;
      min-height: 100%;

      display: grid;
      grid-template-columns: 1fr;

      --form-layout-header-end-offset: var(--offcanvas-floating-control-space);

      padding: space(5);
    }
  }

  @each $direction in $offcanvas-directions-inline {
    & .offcanvas__panel--#{$direction} {
      top: 0;
      bottom: 0;
      #{$direction}: 0;
    }
  }

  @each $direction in $offcanvas-directions-block {
    & .offcanvas__panel--#{$direction} {
      left: 0;
      right: 0;
      #{$direction}: 0;
    }
  }

  @each $size, $value in $offcanvas-sizes {
    @each $direction in $offcanvas-directions-inline {
      & .offcanvas__panel--#{$direction}.offcanvas__panel--#{$size} {
        width: #{$value};
      }
    }

    @each $direction in $offcanvas-directions-block {
      & .offcanvas__panel--#{$direction}.offcanvas__panel--#{$size} {
        height: #{$value};
      }
    }
  }
}
</style>
