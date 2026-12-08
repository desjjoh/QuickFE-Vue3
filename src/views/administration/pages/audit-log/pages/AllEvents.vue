<template>
  <GridBox :gap="4">
    <FlexBox direction="column" :gap="1">
      <BlockText element="h3">
        {{ $t('administration.overview.activity.sectionTitle') }}
      </BlockText>
      <BlockText>
        {{ $t('administration.overview.activity.description') }}
      </BlockText>
    </FlexBox>

    <BaseCard>
      <CardListBody>
        <DataTableCardHeader
          :title="$t('administration.overview.activity.table.title')"
          :description="$t('administration.overview.activity.table.description')"
          search-disabled
        />

        <DataTableFilterBar
          :label="$t('administration.overview.activity.filters.label')"
          :filters="appliedFilters"
          :updating="updatingFilters"
          @add="openActivityFilters"
          @remove="removeActivityFilter"
          @clear="clearActivityFilters"
        />

        <CardListSection no-padding>
          <DataTable
            :headers="headers"
            :rows="store.activity"
            :active-sort="query.sort"
            :sort-order="query.order"
            :empty-label="$t('administration.overview.activity.empty')"
            @sort="toggleSort"
          >
            <template #event="{ row }">
              <FlexBox direction="column" class="activity__icon" :class="activityTone(row.event)">
                <BlockText element="h6" no-wrap>
                  {{ eventLabel(row.event) }}
                </BlockText>
                <BlockText size="sm" no-wrap>
                  {{ row.id }}
                </BlockText>
              </FlexBox>
            </template>

            <template #origin="{ row }">
              <FlexBox direction="column">
                <InlineText size="sm" tone="primary">{{ row.ipAddress }}</InlineText>
                <InlineText size="sm">{{ activityDescription(row) }}</InlineText>
              </FlexBox>
            </template>

            <template #occurredAt="{ row }">
              <InlineText size="sm" tone="primary">
                {{ formatDateTime(row.occurredAt) }}
              </InlineText>
            </template>

            <template #actions="{ row }">
              <IconButton
                :disabled="!canReadDetail"
                :icon="Eye"
                tone="info"
                variant="surface"
                :label="$t('administration.overview.activity.detail.open')"
                @click="openAuditDetail(row.id)"
              />
            </template>
          </DataTable>
        </CardListSection>

        <CardListSection>
          <DataTablePagination
            v-bind="store.pagination"
            :loading="store.loading"
            @page="(page) => updateQuery({ page })"
            @take="(take) => updateQuery({ take, page: 1 })"
          />
        </CardListSection>
      </CardListBody>
    </BaseCard>
  </GridBox>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Eye } from '@lucide/vue'

import BaseCard from '@/library/components/card/BaseCard.vue'
import CardListBody from '@/library/components/card/CardListBody.vue'
import CardListSection from '@/library/components/card/CardListSection.vue'
import DataTable, { type DataTableHeaders } from '@/library/components/table/DataTable.vue'
import DataTableCardHeader from '@/library/components/table/DataTableCardHeader.vue'
import DataTableFilterBar from '@/library/components/table/DataTableFilterBar.vue'
import DataTablePagination from '@/library/components/table/DataTablePagination.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import { useAuditPresentation } from '@/shared/hooks/useAuditPresentation'
import { usePaginatedQuery } from '@/shared/hooks/usePaginatedQuery'
import {
  useAdministrationActivityStore,
  ADMINISTRATION_ACTIVITY_DEFAULT_TAKE,
  normalizeAdministrationActivityQuery,
  toAdministrationAuditQuery,
} from '@/views/administration/stores/activity'
import { useRoute } from 'vue-router'
import { useAuditDetailActions } from '@/views/administration/hooks/useAuditDetailActions'
import { useActivityFilters } from '@/views/administration/hooks/useActivityFilters'

import IconButton from '@/library/components/buttons/IconButton.vue'
import GridBox from '@/library/components/grid/GridBox.vue'

const { t } = useI18n()
const { canReadDetail, openAuditDetail } = useAuditDetailActions()
const {
  appliedFilters,
  updatingFilters,
  openActivityFilters,
  removeActivityFilter,
  clearActivityFilters,
} = useActivityFilters()

const store = useAdministrationActivityStore()
const route = useRoute()
const { updateQuery, query, toggleSort } = usePaginatedQuery(
  { page: 1, take: ADMINISTRATION_ACTIVITY_DEFAULT_TAKE },
  () => {
    if (route.name !== 'administration-activity') return

    return store.loadActivity(
      toAdministrationAuditQuery(
        normalizeAdministrationActivityQuery(route.query, {
          page: 1,
          take: ADMINISTRATION_ACTIVITY_DEFAULT_TAKE,
        }),
      ),
    )
  },
  false,
)

const { activityDescription, eventLabel, formatDateTime, activityTone } = useAuditPresentation()

const headers = computed<DataTableHeaders>(() => ({
  event: { label: t('administration.overview.activity.table.event'), sort: 'event' },
  origin: { label: t('administration.overview.activity.table.origin') },
  occurredAt: { label: t('administration.overview.activity.table.occurredAt'), sort: 'occurredAt' },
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
  --activity-timeline-color: #{color(theme, primary, theme, 9)};

  border-left: 2px solid var(--activity-timeline-color);
  padding-inline-start: space(3);
}

@each $tone, $palette in $activity-timeline-tones {
  .activity__icon.#{$tone} {
    --activity-timeline-color: #{color(theme, #{$palette}, theme, 9)};
  }
}
</style>
