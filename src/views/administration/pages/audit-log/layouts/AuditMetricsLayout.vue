<template>
  <GridBox :gap="2">
    <FlexBox
      :direction="isMobile ? 'column' : 'row'"
      :gap="4"
      class="audit-metrics"
      :class="{ 'is-mobile': isMobile }"
    >
      <GridCell class="audit-metrics__summary">
        <slot name="summary" />
      </GridCell>
      <GridCell class="audit-metrics__calendar">
        <slot name="calendar" />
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
.audit-metrics:not(.is-mobile) .audit-metrics__summary {
  flex: 1 0 25rem;
  min-inline-size: 25rem;
}

.audit-metrics__calendar {
  min-inline-size: 0;
}
</style>
