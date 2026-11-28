<template>
  <div class="stacked-layout">
    <div class="stacked__content">
      <slot></slot>
    </div>

    <footer v-if="!hideFooter" class="stacked__footer">
      <slot name="footer">
        <AppFooter />
      </slot>
    </footer>
  </div>
</template>

<script setup lang="ts">
import AppFooter from '@/app/widgets/footer/AppFooter.vue'

defineProps<{ hideFooter?: boolean }>()
</script>

<style scoped lang="scss">
.stacked-layout {
  display: flex;
  flex-direction: column;

  width: 100%;

  flex: 1 0 auto;
}

.stacked__content {
  padding: space(10);
  flex: 1 1 auto;

  display: flex;
  flex-direction: column;
}

.stacked__footer {
  padding: space(10);

  flex-shrink: 0;
}
</style>
