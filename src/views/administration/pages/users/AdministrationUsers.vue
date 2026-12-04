<template>
  <CenteredLayout>
    <FlexBox direction="column" :gap="6" grow>
      <FlexBox direction="column" :gap="4">
        <BlockText element="h2">{{ $t('administration.identity.layout.title') }}</BlockText>
        <MediaGrid v-if="metrics">
          <StatCard
            :title="$t('administration.identity.users.stats.totalUsers')"
            :value="$n(metrics.users.total)"
            :change="$n(userChange, { signDisplay: 'exceptZero' })"
            :trend="trendFor(userChange)"
            :trend-tone="userChange === 0 ? 'warning' : undefined"
            :footer-text="$t('administration.identity.users.stats.vsLast30Days')"
          />
          <StatCard
            :title="$t('administration.identity.users.stats.activeSessions')"
            :value="$n(metrics.sessions.active)"
            :footer-text="
              $t(
                'administration.identity.users.stats.acrossUsers',
                { count: $n(metrics.sessions.usersWithActiveSessions) },
                metrics.sessions.usersWithActiveSessions,
              )
            "
          />
          <StatCard
            :title="$t('administration.identity.users.stats.accountActivity')"
            :value="$n(metrics.activity.last30Days)"
            :change="$n(activityChange, { signDisplay: 'exceptZero' })"
            :trend="trendFor(activityChange)"
            :trend-tone="activityChange === 0 ? 'warning' : undefined"
            :footer-text="$t('administration.identity.users.stats.vsLast30Days')"
          />
          <StatCard
            :title="$t('administration.identity.users.stats.mfaAdoption')"
            :value="
              mfaAdoption === null
                ? '—'
                : $n(mfaAdoption, { style: 'percent', maximumFractionDigits: 1 })
            "
            :footer-text="
              $t(
                'administration.identity.users.stats.protectedAccounts',
                { count: $n(metrics.mfa.enabledUsers) },
                metrics.mfa.enabledUsers,
              )
            "
          />
        </MediaGrid>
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
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import StatCard from '@/library/components/card/StatCard.vue'
import MediaGrid from '@/library/components/grid/MediaGrid.vue'
import Tab from '@/library/components/tabs/TabRouter.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import RouterComponent from '@/library/components/routers/RouterComponent.vue'
import TabLayout from '@/library/components/tabs/TabLayout.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import CenteredLayout from '@/shared/layouts/pages/CenteredLayout.vue'

import { useAdministrationUsersStore } from '@/views/administration/stores/users'

const { metrics } = storeToRefs(useAdministrationUsersStore())
const userChange = computed(() => metrics.value?.getUserChange() ?? 0)
const activityChange = computed(() => metrics.value?.getActivityChange() ?? 0)
const mfaAdoption = computed(() => metrics.value?.getMfaAdoption() ?? null)

function trendFor(change: number): 'up' | 'down' | 'neutral' {
  if (change > 0) return 'up'
  if (change < 0) return 'down'

  return 'neutral'
}
</script>
