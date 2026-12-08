<template>
  <CenteredLayout>
    <FlexBox direction="column" :gap="6" grow>
      <FlexBox direction="column" :gap="4">
        <BlockText element="h2">{{ $t('administration.overview.activity.title') }}</BlockText>

        <AuditMetricsLayout v-if="metrics">
          <template #summary>
            <ActivitySummary :totals="metrics.totals" />
          </template>

          <template #calendar>
            <ActivityCalendar :metrics="metrics" />
          </template>
        </AuditMetricsLayout>

        <TabLayout>
          <template #tabs>
            <Tab to="administration-activity">
              {{ $t('administration.overview.activity.tabs.allEvents') }}
            </Tab>
          </template>
        </TabLayout>
      </FlexBox>
      <RouterComponent />
    </FlexBox>
  </CenteredLayout>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import RouterComponent from '@/library/components/routers/RouterComponent.vue'
import Tab from '@/library/components/tabs/TabRouter.vue'
import TabLayout from '@/library/components/tabs/TabLayout.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import CenteredLayout from '@/shared/layouts/pages/CenteredLayout.vue'
import { useAdministrationActivityStore } from '../../stores/activity'
import AuditMetricsLayout from './layouts/AuditMetricsLayout.vue'
import ActivityCalendar from './widgets/ActivityCalendar.vue'
import ActivitySummary from './widgets/ActivitySummary.vue'

const { metrics } = storeToRefs(useAdministrationActivityStore())
</script>
