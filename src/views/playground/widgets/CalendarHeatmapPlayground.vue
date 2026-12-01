<template>
  <TabLayout>
    <template #tabs>
      <Tab id="examples">{{ $t('playground.header.tabs.examples') }}</Tab>
    </template>

    <template #examples>
      <PlaygroundShowcase>
        <BaseCard class="heatmap-playground__preview">
          <CardBody>
            <Heatmap :start-date="startDate" :end-date="endDate" :counts="counts" />
          </CardBody>
        </BaseCard>
      </PlaygroundShowcase>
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
import PlaygroundShowcase from '../layouts/PlaygroundShowcase.vue'
</script>
