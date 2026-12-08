<template>
  <BaseCard size="lg" class="account-summary">
    <CardBody>
      <FlexBox direction="column" justify-content="space-between" :gap="3" grow>
        <FlexBox align-items="center" justify-content="space-between" :gap="2">
          <FlexBox direction="column" :gap="1">
            <BlockText element="h5" weight="semibold">
              {{ $t('administration.identity.users.stats.summary') }}
            </BlockText>
            <BlockText size="sm" tone="secondary">
              {{ $t('administration.identity.users.stats.totalAccounts') }}
            </BlockText>
          </FlexBox>

          <BlockText element="h2" leading="sm" text-align="right">
            {{ $n(metrics.users.total) }}
          </BlockText>
        </FlexBox>

        <FlexBox direction="column" :gap="3">
          <FlexBox direction="column" :gap="2">
            <BlockText element="h6" size="sm" weight="semibold">
              {{ $t('administration.identity.users.stats.mfaAdoption') }}
            </BlockText>

            <ProgressBar
              v-if="mfaAdoption !== null"
              size="sm"
              :value="metrics.mfa.enabledUsers"
              :max="metrics.mfa.eligibleUsers"
              :aria-label="$t('administration.identity.users.stats.mfaAdoption')"
              class="account-summary__distribution"
            />
          </FlexBox>

          <FlexBox direction="column" :gap="1">
            <FlexBox align-items="center" justify-content="space-between" :gap="2">
              <FlexBox align-items="center" :gap="2">
                <span class="account-summary__swatch" aria-hidden="true"></span>
                <InlineText size="sm">
                  {{ $t('administration.identity.users.stats.protectedAccounts') }}
                </InlineText>
              </FlexBox>
              <InlineText size="sm" tone="secondary">
                {{
                  mfaAdoption === null
                    ? '—'
                    : $n(mfaAdoption, { style: 'percent', maximumFractionDigits: 1 })
                }}
              </InlineText>
            </FlexBox>
          </FlexBox>
        </FlexBox>
      </FlexBox>
    </CardBody>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardBody from '@/library/components/card/CardBody.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import ProgressBar from '@/library/components/progress/ProgressBar.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import type { UserAdministrationMetricsDto } from '@/library/models/user'

const { metrics } = defineProps<{ metrics: UserAdministrationMetricsDto }>()
const mfaAdoption = computed(() => metrics.getMfaAdoption())
</script>

<style scoped lang="scss">
.account-summary {
  --account-summary-protected: #{color(theme, primary, theme, 9)};
  --account-summary-unprotected: #{color(theme, neutral, theme, 5)};
}

.account-summary__swatch {
  flex: 0 0 auto;
  width: space(2);
  height: space(2);
  border-radius: border-radius(xs);
  background-color: var(--account-summary-protected);
}

.account-summary__swatch--unprotected {
  background-color: var(--account-summary-unprotected);
}

.account-summary__distribution {
  --progress-fill: var(--account-summary-protected);
  --progress-track: var(--account-summary-unprotected);
}
</style>
