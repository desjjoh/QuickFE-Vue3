<template>
  <CardListSection>
    <FlexBox
      :direction="isMobile ? 'column' : 'row'"
      :align-items="isMobile ? 'stretch' : 'center'"
      :gap="4"
      role="group"
      :aria-label="label"
    >
      <IconButton
        variant="surface"
        :label="$t('library.table.filters.add')"
        :icon="ListFilter"
        :disabled="addDisabled"
        @click="emit('add')"
      />

      <FlexBox v-if="filters.length" :gap="2" wrap="wrap" grow class="activity-filter-bar__filters">
        <BaseButton
          v-for="filter in filters"
          :key="filter.key"
          tone="neutral"
          variant="soft"
          :icon="X"
          :disabled="updating"
          :aria-label="
            $t('library.table.filters.remove', {
              filter: `${filter.field} · ${filter.value}`,
            })
          "
          class="activity-filter-bar__filter"
          @click="emit('remove', filter.key)"
        >
          <InlineText tone="secondary" weight="normal">{{ `${filter.field} · ` }}</InlineText>
          <InlineText weight="semibold">{{ filter.value }}</InlineText>
        </BaseButton>
      </FlexBox>

      <InlineText v-else tone="tertiary" size="sm">
        {{ $t('library.table.filters.empty') }}
      </InlineText>

      <BaseButton
        tone="neutral"
        variant="ghost"
        :disabled="!filters.length || updating"
        :class="{ 'activity-filter-bar__clear': !isMobile }"
        @click="emit('clear')"
      >
        {{ $t('library.table.filters.clear') }}
      </BaseButton>
    </FlexBox>
  </CardListSection>
</template>

<script setup lang="ts" generic="Key extends string">
import { ListFilter, X } from '@lucide/vue'
import BaseButton from '@/library/components/buttons/BaseButton.vue'
import IconButton from '@/library/components/buttons/IconButton.vue'
import CardListSection from '@/library/components/card/CardListSection.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import { useViewport } from '@/library/hooks/useViewport'

export type DataTableFilter<Key extends string> = {
  key: Key
  field: string
  value: string
}

defineProps<{
  label: string
  filters: readonly DataTableFilter<Key>[]
  updating: boolean
  addDisabled?: boolean
}>()
const emit = defineEmits<{
  add: []
  clear: []
  remove: [key: Key]
}>()

const { isMobile } = useViewport()
</script>

<style scoped lang="scss">
.activity-filter-bar__filters {
  min-inline-size: 0;
}

.activity-filter-bar__clear {
  flex-shrink: 0;
  margin-inline-start: auto;
}

.activity-filter-bar__filter {
  :deep(.button__content) {
    display: flex;
    align-items: center;
  }

  :deep(.button__label) {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  :deep(.button__icon) {
    flex: none;
  }
}
</style>
