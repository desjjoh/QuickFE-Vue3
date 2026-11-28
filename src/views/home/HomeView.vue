<template>
  <CenteredLayout>
    <FlexBox
      class="home-hero"
      direction="column"
      justify-content="center"
      align-items="center"
      grow
    >
      <FlexBox class="home-hero__content" direction="column" align-items="center" :gap="5">
        <BaseBadge size="lg" pill tone="neutral" variant="soft">
          <InlineText spaced size="sm" weight="semibold">
            {{ $t('app.brand.identity') }}
          </InlineText>
        </BaseBadge>

        <BlockText
          class="home-hero__title"
          element="h1"
          :size="isMobile ? 'h2' : 'h1'"
          leading="sm"
          text-align="center"
        >
          {{ $t('home.title') }}
        </BlockText>

        <BlockText size="h5" tone="inherit" text-align="center">
          {{ $t('home.description') }}
        </BlockText>

        <FlexBox :gap="3" justify-content="center" align-items="center" wrap="wrap">
          <ButtonLink :href="`${repositoryUrl}`" :icon="BookOpen" icon-position="start" external>
            {{ $t('home.actions.documentation') }}
          </ButtonLink>
          <ButtonLink :href="repositoryUrl" variant="outline" tone="neutral" external>
            {{ $t('home.actions.source') }}
          </ButtonLink>
        </FlexBox>

        <BlockText size="sm" tone="secondary" text-align="center">
          {{ $t('home.version', { version: versionLabel }) }}
          <span aria-hidden="true">&nbsp;- </span>
          <template v-for="(technology, index) in technologies" :key="technology.label">
            <span v-if="index > 0" aria-hidden="true">&nbsp;· </span>
            <BaseLink :href="technology.href" size="sm" external>
              {{ $t(technology.label) }}
            </BaseLink>
          </template>
        </BlockText>
      </FlexBox>
    </FlexBox>
  </CenteredLayout>
</template>

<script setup lang="ts">
import { BookOpen } from '@lucide/vue'
import { version } from '../../../package.json'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import BaseLink from '@/library/components/links/BaseLink.vue'
import ButtonLink from '@/library/components/links/ButtonLink.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import { useViewport } from '@/shared/hooks/useViewport'
import CenteredLayout from '@/shared/layouts/pages/CenteredLayout.vue'
import BaseBadge from '@/library/components/badges/BaseBadge.vue'
import InlineText from '@/library/components/text/InlineText.vue'

const { isMobile } = useViewport()
const repositoryUrl = 'https://github.com/desjjoh/QuickFE-Vue3'
const environment = import.meta.env.MODE === 'test' ? 'test' : import.meta.env.PROD ? 'prod' : 'dev'
const versionLabel = `v${version}-${environment}`
const technologies = [
  { label: 'home.technology.vue', href: 'https://vuejs.org' },
  { label: 'home.technology.typescript', href: 'https://www.typescriptlang.org' },
  { label: 'home.technology.vite', href: 'https://vite.dev' },
]
</script>

<style scoped lang="scss">
.home-hero__content {
  max-inline-size: min(100%, 100ch);
}

.home-hero__title {
  max-inline-size: 19ch;
  line-height: ui-line-height(normal);
}
</style>
