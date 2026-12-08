<template>
  <GridBox :columns="GridColumns" :gap="4">
    <GridCell :span="GridColumns">
      <FlexBox direction="column" :gap="1">
        <BlockText element="h3">{{ $t('administration.identity.users.title') }}</BlockText>
        <BlockText>{{ $t('administration.identity.users.description') }}</BlockText>
      </FlexBox>
    </GridCell>

    <GridCell :span="GridColumns">
      <BaseCard>
        <CardListBody>
          <CardListSection>
            <FlexBox :direction="rowDirection" :align-items="rowAlignItems" :gap="4">
              <FlexBox grow>
                <SearchField
                  name="search"
                  :value="query.search"
                  @search="(search: string | undefined) => updateQuery({ search }, true)"
                />
              </FlexBox>

              <FlexBox
                :direction="rowSubDirection"
                :justify-content="isTabletUp ? 'flex-end' : 'flex-start'"
                :gap="4"
              >
                <IconButton
                  disabled
                  variant="surface"
                  :icon="ListFilter"
                  :label="t('accessibility.filter')"
                />
              </FlexBox>
            </FlexBox>
          </CardListSection>

          <CardListSection no-padding>
            <DataTable
              :headers="userTableHeaders"
              :rows="usersStore.users"
              :active-sort="query.sort"
              :sort-order="query.order"
              selectable
              @sort="toggleSort"
            >
              <template #selected="{ selected }">
                <BaseButton variant="outline" tone="danger" :disabled="!selected.length">
                  {{ $t('administration.identity.users.actions.bulk') }}
                </BaseButton>
              </template>

              <template #user="{ row }">
                <FlexBox align-items="center" :gap="3">
                  <AvatarItem
                    :src="row.profile.media.avatar?.url"
                    :alt="row.getFullName()"
                    :fallback="row.getInitials()"
                    size="sm"
                    radius="full"
                    variant="soft"
                  />

                  <FlexBox direction="column">
                    <BlockText element="h6" no-wrap>{{ row.getFullName() }}</BlockText>
                    <BlockText size="sm" tone="secondary" no-wrap>
                      {{ row.identity.email }}
                    </BlockText>
                  </FlexBox>
                </FlexBox>
              </template>

              <template #email="{ row }">
                <InlineText size="sm">{{ row.identity.email }}</InlineText>
              </template>

              <template #role="{ row }">
                <template v-if="primaryRole(row.roles)">
                  <BaseBadge :tone="roleTone(primaryRole(row.roles)!.key)" variant="soft">
                    {{ roleLabel(primaryRole(row.roles)!) }}
                  </BaseBadge>
                </template>
                <template v-else>—</template>
              </template>

              <template #status="{ row }">
                <BaseBadge :tone="statusTone(row.status.key)" variant="soft" pill>
                  {{ statusLabel(row.status) }}
                </BaseBadge>
              </template>

              <template #createdAt="{ row }">
                <InlineText size="sm" tone="primary">
                  {{ formatDateTime(row.createdAt) }}
                </InlineText>
              </template>

              <template #actions="{ row }">
                <FlexBox align-items="center" :gap="2">
                  <IconButton
                    :icon="Eye"
                    :label="$t('administration.identity.users.actions.viewDetails')"
                    tone="info"
                    variant="surface"
                    :disabled="!canReadUsers"
                    @click="openUserDetail(row.id)"
                  />

                  <IconButton :icon="Ban" tone="danger" variant="surface" />

                  <DropdownMenu content-align="end">
                    <template #trigger="{ toggle, triggerAttrs }">
                      <IconButton
                        :icon="EllipsisVertical"
                        tone="neutral"
                        variant="ghost"
                        v-bind="triggerAttrs"
                        @click="toggle"
                      />
                    </template>

                    <template #default>
                      <MenuViewport>
                        <MenuButton
                          tone="danger"
                          :disabled="!canRemoveUser(row)"
                          @click="deleteUser(row)"
                        >
                          <InlineText>
                            {{ $t('administration.identity.users.actions.deleteUser') }}
                          </InlineText>
                          <Trash2 :stroke-width="2.5" />
                        </MenuButton>
                      </MenuViewport>
                    </template>
                  </DropdownMenu>
                </FlexBox>
              </template>
            </DataTable>
          </CardListSection>
          <CardListSection>
            <DataTablePagination
              v-bind="usersStore.pagination"
              @page="(page: number) => updateQuery({ page })"
              @take="(take: number) => updateQuery({ take, page: 1 })"
            />
          </CardListSection>
        </CardListBody>
      </BaseCard>
    </GridCell>
  </GridBox>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { EllipsisVertical, Ban, Eye, ListFilter, Trash2 } from '@lucide/vue'

import { useViewport } from '@/shared/hooks/useViewport'

import DropdownMenu from '@/library/components/dropdowns/BaseDropdown.vue'
import MenuViewport from '@/library/components/dropdowns/MenuViewport.vue'
import MenuButton from '@/library/components/dropdowns/MenuButton.vue'
import GridBox from '@/library/components/grid/GridBox.vue'
import GridCell from '@/library/components/grid/GridCell.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import BaseCard from '@/library/components/card/BaseCard.vue'
import CardListBody from '@/library/components/card/CardListBody.vue'
import CardListSection from '@/library/components/card/CardListSection.vue'
import SearchField from '@/library/components/inputs/SearchField.vue'
import BaseButton from '@/library/components/buttons/BaseButton.vue'
import DataTable, { type DataTableHeaders } from '@/library/components/table/DataTable.vue'
import AvatarItem from '@/library/components/avatars/AvatarItem.vue'
import BaseBadge from '@/library/components/badges/BaseBadge.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import DataTablePagination from '@/library/components/table/DataTablePagination.vue'
import IconButton from '@/library/components/buttons/IconButton.vue'
import { useUserPresentation } from '@/shared/hooks/useUserPresentation'
import { useReferenceTranslations } from '@/shared/hooks/useReferenceTranslations'
import { useAuditPresentation } from '@/shared/hooks/useAuditPresentation'
import { useUserManagement } from '@/views/administration/hooks/useUserManagement'

const { primaryRole, roleTone, statusTone } = useUserPresentation()
const { roleLabel, statusLabel } = useReferenceTranslations()
const {
  usersStore,
  query,
  updateQuery,
  toggleSort,
  canReadUsers,
  canRemoveUser,
  openUserDetail,
  deleteUser,
} = useUserManagement()
const { isTabletUp, isDesktop, isTablet } = useViewport()
const { t } = useI18n()
const { formatDateTime } = useAuditPresentation({
  dateFallbackKey: 'administration.identity.users.never',
})

const userTableHeaders = computed<DataTableHeaders>(() => ({
  user: { label: t('administration.identity.users.table.user'), sort: 'fullname' },
  role: { label: t('administration.identity.users.table.role') },
  createdAt: { label: t('administration.identity.users.table.created'), sort: 'user.createdAt' },
  status: { label: t('administration.identity.users.table.status') },
  actions: {},
}))

const GridColumns = computed<number>(() => {
  if (isDesktop.value) return 4
  if (isTablet.value) return 2

  return 1
})

const rowDirection = computed<'row' | 'column'>(() => {
  return isDesktop.value ? 'row' : 'column'
})

const rowAlignItems = computed<'stretch' | 'center'>(() => {
  return isDesktop.value ? 'center' : 'stretch'
})

const rowSubDirection = computed<'row' | 'column'>(() => {
  return isTabletUp.value ? 'row' : 'column'
})
</script>
