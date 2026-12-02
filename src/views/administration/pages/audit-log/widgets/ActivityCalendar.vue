<template>
  <FlexBox
    :direction="isMobile ? 'column' : 'row'"
    :gap="4"
    class="audit-calendar"
    :class="{ 'is-mobile': isMobile }"
  >
    <BaseCard size="lg" class="audit-calendar__summary">
      <CardBody>
        <FlexBox direction="column" :gap="4">
          <GridBox :gap="1">
            <BlockText element="h5" weight="semibold">
              {{ $t('administration.overview.activity.heatmap.title') }}
            </BlockText>
            <BlockText element="h3" leading="sm" tone="primary" class="audit-calendar__total">
              {{ $n(metrics.totals.lastYear) }}
            </BlockText>
            <BlockText size="sm">
              {{ $t('administration.overview.activity.heatmap.summary', metrics.totals.lastYear) }}
            </BlockText>
          </GridBox>

          <CompactDataList class="audit-calendar__metrics">
            <DataListItem
              v-for="{ days, total } in recentPeriods"
              :key="days"
              :label="$t('administration.overview.activity.heatmap.lastDays', { days: $n(days) })"
              :value="
                isMobile
                  ? $t(
                      'administration.overview.activity.heatmap.eventCount',
                      { count: $n(total) },
                      total,
                    )
                  : $n(total)
              "
              class="audit-calendar__metric"
              small
            />
          </CompactDataList>
        </FlexBox>
      </CardBody>
    </BaseCard>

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
  </FlexBox>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardBody from '@/library/components/card/CardBody.vue'
import Heatmap from '@/library/components/charts/heatmap.vue'
import CompactDataList from '@/library/components/datalist/CompactDataList.vue'
import DataListItem from '@/library/components/datalist/DataListItem.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import GridBox from '@/library/components/grid/GridBox.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import type { AuditAdministrationMetrics } from '@/library/models/audit'
import { useViewport } from '@/shared/hooks/useViewport'

const { metrics } = defineProps<{ metrics: AuditAdministrationMetrics }>()

const { isMobile } = useViewport()
const recentPeriods = computed(() => [
  { days: 7, total: metrics.totals.last7Days },
  { days: 30, total: metrics.totals.last30Days },
])
</script>

<style scoped lang="scss">
.audit-calendar:not(.is-mobile) {
  .audit-calendar__summary {
    flex: 1 0 25rem;
    min-inline-size: 25rem;
  }

  .audit-calendar__metric {
    grid-template-columns: minmax(0, 1fr) max-content;
    gap: space(2);
  }
}

.audit-calendar.is-mobile {
  .audit-calendar__total {
    grid-column: 2;
    grid-row: 1 / span 2;
    align-self: center;
  }
}
</style>
