<template>
  <BaseCard size="lg">
    <CardBody>
      <Heatmap
        :start-date="metrics.startDate"
        :end-date="metrics.endDate"
        :counts="metrics.counts"
        :thresholds="[1, 5, 10, 15]"
      />
    </CardBody>
  </BaseCard>
</template>

<script setup lang="ts">
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardBody from '@/library/components/card/CardBody.vue'
import Heatmap from '@/library/components/charts/heatmap.vue'
import type { AuditAdministrationMetrics } from '@/library/models/audit'

const { metrics } = defineProps<{ metrics: AuditAdministrationMetrics }>()
</script>
