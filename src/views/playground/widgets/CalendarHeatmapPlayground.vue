<template>
  <TabLayout>
    <template #tabs>
      <Tab id="examples">{{ $t('playground.header.tabs.examples') }}</Tab>
    </template>

    <template #examples>
      <BaseCard class="heatmap-playground__preview">
        <CardBody>
          <Heatmap
            :start-date="startDate"
            :end-date="endDate"
            :counts="counts"
            :thresholds="[1, 5, 10, 15]"
          />
        </CardBody>
      </BaseCard>
    </template>
  </TabLayout>
</template>

<script setup lang="ts">
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardBody from '@/library/components/card/CardBody.vue'
import Heatmap from '@/library/components/charts/heatmap.vue'
import Tab from '@/library/components/tabs/TabButton.vue'
import TabLayout from '@/library/components/tabs/TabLayout.vue'
import { startDate, endDate, counts } from '../data/heatmap'
</script>

<style scoped lang="scss">
.heatmap-playground__preview {
  inline-size: fit-content;
  max-inline-size: 100%;
}
</style>
