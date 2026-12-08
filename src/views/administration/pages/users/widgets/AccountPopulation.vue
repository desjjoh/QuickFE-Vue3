<template>
  <BaseCard size="lg">
    <CardBody>
      <LineChart
        :label="$t('administration.identity.users.stats.accountPopulation')"
        :points="points"
        :y-intervals="2"
        :show-y-labels="false"
      />
    </CardBody>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardBody from '@/library/components/card/CardBody.vue'
import LineChart from '@/library/components/charts/LineChart.vue'
import type { AccountPopulationMonth } from '@/library/models/user'

const { population } = defineProps<{ population: readonly AccountPopulationMonth[] }>()

const points = computed(() =>
  population.map(({ month, total }) => ({ date: `${month}-01`, value: total })),
)
</script>
