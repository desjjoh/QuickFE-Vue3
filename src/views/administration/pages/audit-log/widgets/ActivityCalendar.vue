<template>
  <FlexBox
    :direction="isMobile ? 'column' : 'row'"
    :gap="4"
    class="audit-calendar"
    :class="{ 'is-mobile': isMobile }"
  >
    <BaseCard size="lg" class="audit-calendar__summary">
      <CardBody>
        <FlexBox direction="column" justify-content="space-between" :gap="3" grow>
          <FlexBox align-items="center" justify-content="space-between" :gap="2">
            <FlexBox direction="column" :gap="1">
              <BlockText element="h5" weight="semibold">
                {{ $t('administration.overview.activity.heatmap.title') }}
              </BlockText>
              <BlockText size="sm" tone="secondary">
                {{
                  $t('administration.overview.activity.heatmap.summary', metrics.totals.lastYear)
                }}
              </BlockText>
            </FlexBox>

            <BlockText element="h2" leading="sm" text-align="right">
              {{ $n(metrics.totals.lastYear) }}
            </BlockText>
          </FlexBox>

          <FlexBox direction="column" :gap="3">
            <FlexBox direction="column" :gap="2">
              <BlockText element="h6" size="sm" weight="semibold">
                {{ $t('administration.overview.activity.heatmap.recentSummary') }}
              </BlockText>

              <ProgressBar
                size="sm"
                :value="metrics.totals.last7Days"
                :max="metrics.totals.last30Days"
                :aria-label="
                  $t('administration.overview.activity.heatmap.lastDays', { days: $n(7) })
                "
                :class="{ 'audit-calendar__distribution': metrics.totals.last30Days > 0 }"
              />
            </FlexBox>

            <FlexBox direction="column" :gap="1">
              <FlexBox align-items="center" justify-content="space-between" :gap="2">
                <FlexBox align-items="center" :gap="2">
                  <span class="audit-calendar__swatch" aria-hidden="true"></span>
                  <InlineText size="sm">
                    {{ $t('administration.overview.activity.heatmap.lastDays', { days: $n(7) }) }}
                  </InlineText>
                </FlexBox>
                <InlineText size="sm" tone="secondary">{{
                  $n(metrics.totals.last7Days)
                }}</InlineText>
              </FlexBox>

              <FlexBox align-items="center" justify-content="space-between" :gap="2">
                <FlexBox align-items="center" :gap="2">
                  <span
                    class="audit-calendar__swatch audit-calendar__swatch--previous"
                    aria-hidden="true"
                  ></span>
                  <InlineText size="sm">
                    {{ $t('administration.overview.activity.heatmap.lastDays', { days: $n(30) }) }}
                  </InlineText>
                </FlexBox>
                <InlineText size="sm" tone="secondary">
                  {{ $n(metrics.totals.last30Days) }}
                </InlineText>
              </FlexBox>
            </FlexBox>
          </FlexBox>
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
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardBody from '@/library/components/card/CardBody.vue'
import Heatmap from '@/library/components/charts/heatmap.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import ProgressBar from '@/library/components/progress/ProgressBar.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import type { AuditAdministrationMetrics } from '@/library/models/audit'
import { useViewport } from '@/shared/hooks/useViewport'

const { metrics } = defineProps<{ metrics: AuditAdministrationMetrics }>()

const { isMobile } = useViewport()
</script>

<style scoped lang="scss">
.audit-calendar:not(.is-mobile) {
  .audit-calendar__summary {
    flex: 1 0 25rem;
    min-inline-size: 25rem;
  }
}

.audit-calendar__summary {
  --audit-calendar-recent: #{color(theme, primary, theme, 9)};
  --audit-calendar-previous: #{color(theme, primary, theme, 7)};

  .audit-calendar__distribution {
    --progress-fill: var(--audit-calendar-recent);
    --progress-track: var(--audit-calendar-previous);
  }
}

.audit-calendar__swatch {
  flex: 0 0 auto;
  width: space(2);
  height: space(2);
  border-radius: border-radius(xs);
  background-color: var(--audit-calendar-recent);
}

.audit-calendar__swatch--previous {
  background-color: var(--audit-calendar-previous);
}
</style>
