<template>
  <CenteredLayout>
    <FlexBox direction="column" :gap="6" grow>
      <FlexBox direction="column" :gap="4">
        <BlockText element="h2">{{ $t('administration.identity.layout.title') }}</BlockText>
        <MediaGrid>
          <StatCard
            :title="$t('administration.identity.users.stats.totalUsers')"
            :value="$n(metrics.totalUsers)"
            :change="$n(metrics.newUsersThisMonth, { signDisplay: 'exceptZero' })"
            :trend="trendFor(metrics.newUsersThisMonth)"
            :footer-text="$t('administration.identity.users.stats.thisMonth')"
          />
          <StatCard
            :title="$t('administration.identity.users.stats.activeSessions')"
            :value="$n(metrics.activeSessions)"
            :footer-text="
              $t('administration.identity.users.stats.acrossUsers', {
                count: $n(metrics.usersWithActiveSessions),
              })
            "
          />
          <StatCard
            :title="$t('administration.identity.users.stats.accountActivity')"
            :value="$n(metrics.accountActivity)"
            :change="
              $n(metrics.activityChange, {
                style: 'percent',
                maximumFractionDigits: 1,
                signDisplay: 'exceptZero',
              })
            "
            :trend="trendFor(metrics.activityChange)"
            :footer-text="$t('administration.identity.users.stats.vsLastMonth')"
          />
          <StatCard
            :title="$t('administration.identity.users.stats.mfaAdoption')"
            :value="$n(metrics.mfaAdoption, { style: 'percent', maximumFractionDigits: 1 })"
            :footer-text="
              $t('administration.identity.users.stats.protectedAccounts', {
                count: $n(metrics.mfaProtectedUsers),
              })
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
import StatCard from '@/library/components/card/StatCard.vue'
import MediaGrid from '@/library/components/grid/MediaGrid.vue'
import Tab from '@/library/components/tabs/TabRouter.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import RouterComponent from '@/library/components/routers/RouterComponent.vue'
import TabLayout from '@/library/components/tabs/TabLayout.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import CenteredLayout from '@/shared/layouts/pages/CenteredLayout.vue'

interface UserManagementMetrics {
  totalUsers: number
  newUsersThisMonth: number
  activeSessions: number
  usersWithActiveSessions: number
  accountActivity: number
  activityChange: number
  mfaAdoption: number
  mfaProtectedUsers: number
}

const metrics: UserManagementMetrics = {
  totalUsers: 1284,
  newUsersThisMonth: 42,
  activeSessions: 214,
  usersWithActiveSessions: 187,
  accountActivity: 4291,
  activityChange: 0.124,
  mfaAdoption: 0.784,
  mfaProtectedUsers: 1007,
}

function trendFor(change: number): 'up' | 'down' | 'neutral' {
  if (change > 0) return 'up'
  if (change < 0) return 'down'

  return 'neutral'
}
</script>
