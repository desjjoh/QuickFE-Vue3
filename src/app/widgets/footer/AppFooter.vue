<template>
  <nav :aria-label="$t('app.navigation.footer')">
    <FlexBox
      :direction="isMobile ? 'column-reverse' : 'row'"
      :gap="3"
      wrap="wrap"
      justify-content="center"
      align-items="center"
    >
      <FlexBox :gap="2" wrap="wrap" justify-content="center" align-items="center">
        <img :src="logoUrl" alt="" width="20" height="20" />
        <BlockText size="sm">{{ $t('app.footer.copyright', { year }) }}</BlockText>
      </FlexBox>

      <FlexBox
        :style="isMobile ? undefined : { display: 'contents' }"
        :gap-x="3"
        :gap-y="2"
        wrap="wrap"
        justify-content="center"
        align-items="center"
      >
        <AppLink :href="{ name: 'settings' }" size="sm">{{ $t('app.routes.about') }}</AppLink>
        <AppLink :href="{ name: 'settings' }" size="sm">{{ $t('app.routes.contactUs') }}</AppLink>
        <AppLink :href="{ name: 'settings' }" size="sm">{{ $t('app.routes.partners') }}</AppLink>
        <AppLink :href="{ name: 'settings' }" size="sm">{{ $t('app.routes.privacy') }}</AppLink>
        <AppLink :href="{ name: 'settings' }" size="sm">{{ $t('app.routes.terms') }}</AppLink>
      </FlexBox>
    </FlexBox>
  </nav>
</template>

<script setup lang="ts">
import { useViewport } from '@/library/hooks/useViewport'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import AppLink from '@/library/components/links/AppLink.vue'
import BlockText from '@/library/components/text/BlockText.vue'

const { isMobile } = useViewport()
const logoUrl = '/assets/logo.svg'
const year = new Date().getFullYear()
</script>
