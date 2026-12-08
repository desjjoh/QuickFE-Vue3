<template>
  <BaseCard size="lg" class="activity-summary">
    <CardBody>
      <FlexBox direction="column" justify-content="space-between" :gap="3" grow>
        <FlexBox align-items="center" justify-content="space-between" :gap="2">
          <FlexBox direction="column" :gap="1">
            <BlockText element="h5" weight="semibold">
              {{ $t('administration.overview.activity.heatmap.title') }}
            </BlockText>
            <BlockText size="sm" tone="secondary">
              {{ $t('administration.overview.activity.heatmap.summary', totals.lastYear) }}
            </BlockText>
          </FlexBox>

          <BlockText element="h2" leading="sm" text-align="right">
            {{ $n(totals.lastYear) }}
          </BlockText>
        </FlexBox>

        <FlexBox direction="column" :gap="3">
          <FlexBox direction="column" :gap="2">
            <BlockText element="h6" size="sm" weight="semibold">
              {{ $t('administration.overview.activity.heatmap.recentSummary') }}
            </BlockText>

            <ProgressBar
              size="sm"
              :tone="totals.last30Days > 0 ? 'primary' : 'neutral'"
              :value="totals.last7Days"
              :max="totals.last30Days"
              :aria-label="$t('administration.overview.activity.heatmap.lastDays', { days: $n(7) })"
              :class="{ 'activity-summary__distribution': totals.last30Days > 0 }"
            />
          </FlexBox>

          <FlexBox direction="column" :gap="1">
            <FlexBox align-items="center" justify-content="space-between" :gap="2">
              <FlexBox align-items="center" :gap="2">
                <span class="activity-summary__swatch" aria-hidden="true"></span>
                <InlineText size="sm">
                  {{ $t('administration.overview.activity.heatmap.lastDays', { days: $n(7) }) }}
                </InlineText>
              </FlexBox>
              <InlineText size="sm" tone="secondary">{{ $n(totals.last7Days) }}</InlineText>
            </FlexBox>

            <FlexBox align-items="center" justify-content="space-between" :gap="2">
              <FlexBox align-items="center" :gap="2">
                <span
                  class="activity-summary__swatch activity-summary__swatch--previous"
                  aria-hidden="true"
                ></span>
                <InlineText size="sm">
                  {{ $t('administration.overview.activity.heatmap.lastDays', { days: $n(30) }) }}
                </InlineText>
              </FlexBox>
              <InlineText size="sm" tone="secondary">
                {{ $n(totals.last30Days) }}
              </InlineText>
            </FlexBox>
          </FlexBox>
        </FlexBox>
      </FlexBox>
    </CardBody>
  </BaseCard>
</template>

<script setup lang="ts">
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardBody from '@/library/components/card/CardBody.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import ProgressBar from '@/library/components/progress/ProgressBar.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import type { AuditAdministrationMetrics } from '@/library/models/audit'

const { totals } = defineProps<{ totals: AuditAdministrationMetrics['totals'] }>()
</script>

<style scoped lang="scss">
.activity-summary {
  --activity-summary-recent: #{color(theme, primary, theme, 9)};
  --activity-summary-previous: #{color(theme, primary, theme, 5)};

  .activity-summary__distribution {
    --progress-fill: var(--activity-summary-recent);
    --progress-track: var(--activity-summary-previous);
  }
}

.activity-summary__swatch {
  flex: 0 0 auto;
  width: space(2);
  height: space(2);
  border-radius: border-radius(xs);
  background-color: var(--activity-summary-recent);
}

.activity-summary__swatch--previous {
  background-color: var(--activity-summary-previous);
}
</style>
