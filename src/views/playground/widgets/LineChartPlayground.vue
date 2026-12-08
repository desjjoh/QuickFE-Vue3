<template>
  <TabLayout>
    <template #tabs>
      <Tab id="examples">{{ $t('playground.header.tabs.examples') }}</Tab>
    </template>

    <template #examples>
      <BaseCard class="line-chart-playground__preview">
        <CardBody>
          <LineChart
            :label="$t('playground.header.sections.lineChart')"
            :points="accountPopulation"
            :x-label-format="{ month: 'short' }"
            :y-intervals="3"
            :y-max="1500"
          />
        </CardBody>
      </BaseCard>
    </template>
  </TabLayout>
</template>

<script setup lang="ts">
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardBody from '@/library/components/card/CardBody.vue'
import LineChart from '@/library/components/charts/LineChart.vue'
import Tab from '@/library/components/tabs/TabButton.vue'
import TabLayout from '@/library/components/tabs/TabLayout.vue'
import { accountPopulation } from '../data/account-population'
</script>

<style scoped lang="scss">
.line-chart-playground__preview {
  max-inline-size: 80rem;
}
</style>
