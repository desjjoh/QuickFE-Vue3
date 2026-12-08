<template>
  <GridBox :gap="4">
    <FlexBox direction="column" :gap="1">
      <BlockText element="h3">{{ $t('profile.activityHistory.title') }}</BlockText>
      <BlockText>{{ $t('profile.activityHistory.description') }}</BlockText>
    </FlexBox>

    <BaseCard>
      <CardListBody>
        <DataTableCardHeader
          :title="$t('profile.activityHistory.table.title')"
          :description="$t('profile.activityHistory.table.description')"
          search-disabled
        />

        <CardListSection v-if="profileStore.errors.tableActivity" role="alert">
          <BlockText>{{ profileStore.errors.tableActivity }}</BlockText>
        </CardListSection>

        <DataTableFilterBar
          :label="$t('profile.activityHistory.filters.title')"
          :filters="appliedFilters"
          :updating="updatingFilters"
          @add="openActivityFilters"
          @remove="removeActivityFilter"
          @clear="clearActivityFilters"
        />

        <CardListSection no-padding>
          <DataTable
            :headers="headers"
            :rows="profileStore.tableActivity"
            :active-sort="query.sort"
            :sort-order="query.order"
            :empty-label="$t('profile.activityHistory.empty')"
            @sort="toggleSort"
          >
            <template #event="{ row }">
              <FlexBox :gap="3" align-items="center">
                <FlexBox direction="column" class="activity__icon" :class="activityTone(row.event)">
                  <BlockText element="h6" no-wrap>{{ eventLabel(row.event) }}</BlockText>
                  <BlockText size="sm" tone="secondary" no-wrap>
                    {{ row.id }}
                  </BlockText>
                </FlexBox>
              </FlexBox>
            </template>

            <template #origin="{ row }">
              <FlexBox direction="column">
                <InlineText size="sm" tone="primary">{{ row.ipAddress }}</InlineText>
                <InlineText size="sm">{{ activityDescription(row) }}</InlineText>
              </FlexBox>
            </template>

            <template #occurredAt="{ row }">
              <InlineText size="sm" tone="primary">{{ formatDateTime(row.occurredAt) }}</InlineText>
            </template>

            <template #actions="{ row }">
              <IconButton
                :icon="Eye"
                tone="info"
                variant="surface"
                :label="$t('profile.activityHistory.actions.viewDetails')"
                @click="openActivityDetail(row.id)"
              />
            </template>
          </DataTable>
        </CardListSection>

        <CardListSection>
          <DataTablePagination
            v-bind="profileStore.pagination"
            :loading="profileStore.loading.tableActivity"
            @page="(page) => updateQuery({ page })"
            @take="(take) => updateQuery({ take, page: 1 })"
          />
        </CardListSection>
      </CardListBody>
    </BaseCard>
  </GridBox>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

import BaseCard from '@/library/components/card/BaseCard.vue'
import CardListBody from '@/library/components/card/CardListBody.vue'
import CardListSection from '@/library/components/card/CardListSection.vue'
import DataTable, { type DataTableHeaders } from '@/library/components/table/DataTable.vue'
import DataTableCardHeader from '@/library/components/table/DataTableCardHeader.vue'
import DataTablePagination from '@/library/components/table/DataTablePagination.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import { useAuditPresentation } from '@/shared/hooks/useAuditPresentation'
import { usePaginatedQuery } from '@/shared/hooks/usePaginatedQuery'
import { useProfileStore, PROFILE_ACTIVITY_DEFAULT_TAKE } from '../stores/profile'
import { Eye } from '@lucide/vue'
import IconButton from '@/library/components/buttons/IconButton.vue'
import GridBox from '@/library/components/grid/GridBox.vue'
import { useModalStore } from '@/shared/stores/modal'
import ActivityDetailModal from '../components/ActivityDetailModal.vue'
import DataTableFilterBar from '@/library/components/table/DataTableFilterBar.vue'
import { profileActivityQuery } from '../helpers/activity-query'
import { useProfileActivityFilters } from '../hooks/useProfileActivityFilters'

const { t } = useI18n()
const profileStore = useProfileStore()
const route = useRoute()
const modal = useModalStore()
const {
  appliedFilters,
  updatingFilters,
  openActivityFilters,
  removeActivityFilter,
  clearActivityFilters,
} = useProfileActivityFilters()
let detailKey: string | undefined

function openActivityDetail(activityId: string): void {
  detailKey = crypto.randomUUID()
  modal.open({ view: ActivityDetailModal, size: 'lg', key: detailKey, props: { activityId } })
}

onBeforeUnmount(() => {
  if (detailKey && modal.getOptions.key === detailKey) modal.close()
})

const { updateQuery, query, toggleSort } = usePaginatedQuery(
  { page: 1, take: PROFILE_ACTIVITY_DEFAULT_TAKE },
  () => {
    if (route.name === 'profile-activity') {
      return profileStore.loadActivity('tableActivity', profileActivityQuery(route.query))
    }
  },
  false,
)

const { activityDescription, activityTone, eventLabel, formatDateTime } = useAuditPresentation()

const headers = computed<DataTableHeaders>(() => ({
  event: { label: t('profile.activityHistory.table.event'), sort: 'event' },
  origin: { label: t('administration.overview.activity.table.origin') },
  occurredAt: { label: t('profile.activityHistory.table.occurredAt'), sort: 'occurredAt' },
  actions: {},
}))
</script>

<style lang="scss" scoped>
$activity-timeline-tones: (
  primary: primary,
  neutral: neutral,
  success: success,
  warning: warning,
  danger: danger,
  info: info,
);

.activity__icon {
  --activity-timeline-color: #{color(theme, primary, theme, 10)};

  border-left: 2px solid var(--activity-timeline-color);
  padding-inline-start: space(3);
}

@each $tone, $palette in $activity-timeline-tones {
  .activity__icon.#{$tone} {
    --activity-timeline-color: #{color(theme, #{$palette}, theme, 10)};
  }
}
</style>
