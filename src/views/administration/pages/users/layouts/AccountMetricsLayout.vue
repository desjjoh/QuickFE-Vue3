<template>
  <GridBox :gap="2">
    <FlexBox
      :direction="isMobile ? 'column' : 'row'"
      :gap="4"
      class="account-metrics"
      :class="{ 'is-mobile': isMobile }"
    >
      <GridCell class="account-metrics__summary">
        <slot name="summary" />
      </GridCell>
      <GridCell class="account-metrics__chart">
        <slot name="chart" />
      </GridCell>
    </FlexBox>
  </GridBox>
</template>

<script setup lang="ts">
import FlexBox from '@/library/components/flex/FlexBox.vue'
import GridBox from '@/library/components/grid/GridBox.vue'
import GridCell from '@/library/components/grid/GridCell.vue'
import { useViewport } from '@/library/hooks/useViewport'

const { isMobile } = useViewport()
</script>

<style scoped lang="scss">
.account-metrics:not(.is-mobile) {
  .account-metrics__summary {
    flex: 1 0 25rem;
    min-inline-size: 25rem;
  }

  .account-metrics__chart {
    flex: 1 1 45rem;
    min-inline-size: 0;
  }
}
</style>
