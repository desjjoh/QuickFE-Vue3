<template>
  <span class="loading-dots">
    <span v-for="dot in 3" :key="dot" class="loading-dots__dot" aria-hidden="true"></span>
    <span class="loading-dots__label">{{ $t('common.loading') }}</span>
  </span>
</template>

<style scoped lang="scss">
.loading-dots {
  display: inline-flex;
  gap: space(1);
  color: color(text, secondary);
}

.loading-dots__dot {
  inline-size: space(2);
  block-size: space(2);
  border-radius: 50%;
  background-color: currentColor;
  animation: loading-dot-fade 1.2s ease-in-out infinite;

  &:nth-child(2) {
    animation-delay: 0.15s;
  }

  &:nth-child(3) {
    animation-delay: 0.3s;
  }
}

.loading-dots__label {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@keyframes loading-dot-fade {
  0%,
  60%,
  100% {
    opacity: 0.4;
  }

  30% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .loading-dots__dot {
    animation: none;
  }
}
</style>
