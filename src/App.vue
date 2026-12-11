<template>
  <PageLoadProgress />

  <RouterComponent>
    <template #error="{ error, reset }">
      <ErrorSplashView :error="error" :reset="reset" />
    </template>
    <template #loading>
      <InitializingSplashView />
    </template>
  </RouterComponent>
</template>

<script setup lang="ts">
import { useDynamicPageTitle } from '@/shared/hooks/useDynamicTitle'

import RouterComponent from '@/shared/widgets/RouterComponent.vue'
import PageLoadProgress from '@/shared/widgets/PageLoadProgress.vue'

import InitializingSplashView from '@/shared/pages/InitializingSplashView.vue'
import ErrorSplashView from '@/shared/pages/ErrorSplashView.vue'

useDynamicPageTitle()
</script>
