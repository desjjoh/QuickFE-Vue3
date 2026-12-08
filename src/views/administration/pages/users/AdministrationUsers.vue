<template>
  <CenteredLayout>
    <FlexBox direction="column" :gap="6" grow>
      <FlexBox direction="column" :gap="4">
        <BlockText element="h2">{{ $t('administration.identity.layout.title') }}</BlockText>

        <AccountMetricsLayout v-if="metrics">
          <template #summary>
            <AccountSummary :metrics="metrics" />
          </template>

          <template #chart>
            <AccountPopulation :population="metrics.users.population" />
          </template>
        </AccountMetricsLayout>

        <TabLayout>
          <template #tabs>
            <Tab to="administration-user-management">
              {{ $t('administration.identity.layout.tabs.users') }}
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
import Tab from '@/library/components/tabs/TabRouter.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import RouterComponent from '@/library/components/routers/RouterComponent.vue'
import TabLayout from '@/library/components/tabs/TabLayout.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import CenteredLayout from '@/shared/layouts/pages/CenteredLayout.vue'

import { useAdministrationUsersStore } from '@/views/administration/stores/users'
import AccountMetricsLayout from './layouts/AccountMetricsLayout.vue'
import AccountPopulation from './widgets/AccountPopulation.vue'
import AccountSummary from './widgets/AccountSummary.vue'

const { metrics } = storeToRefs(useAdministrationUsersStore())
</script>
