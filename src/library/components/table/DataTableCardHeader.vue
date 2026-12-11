<template>
  <CardListSection>
    <FlexBox
      :direction="isDesktop ? 'row' : 'column'"
      :align-items="isDesktop ? 'flex-start' : 'stretch'"
      justify-content="space-between"
      :gap="4"
    >
      <FlexBox direction="column" class="block__title">
        <BlockText element="h5">{{ title }}</BlockText>
        <BlockText v-if="description" size="sm">{{ description }}</BlockText>
      </FlexBox>

      <FlexBox
        :direction="isMobile ? 'column' : 'row'"
        :align-items="isMobile ? 'stretch' : 'center'"
        justify-content="flex-end"
        :gap="3"
        class="table-card-header__controls"
      >
        <div class="table-card-header__search" :class="{ 'is-desktop': isDesktop }">
          <SearchField
            ref="searchField"
            name="search"
            :value="searchValue"
            :disabled="searchDisabled"
            @search="emit('search', $event)"
          />
        </div>

        <FlexBox
          :direction="isMobile ? 'column' : 'row'"
          :align-items="isMobile ? 'stretch' : 'center'"
          :gap="2"
          :shrink="false"
        >
          <slot name="actions">
            <IconButton
              :icon="EllipsisVertical"
              :label="$t('library.table.moreActions')"
              variant="ghost"
              tone="neutral"
              disabled
            />
          </slot>
        </FlexBox>
      </FlexBox>
    </FlexBox>
  </CardListSection>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { EllipsisVertical } from '@lucide/vue'
import IconButton from '@/library/components/buttons/IconButton.vue'
import CardListSection from '@/library/components/card/CardListSection.vue'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import SearchField from '@/library/components/inputs/SearchField.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import { useViewport } from '@/library/hooks/useViewport'

defineProps<{
  title: string
  description?: string
  searchValue?: string
  searchDisabled?: boolean
}>()

const emit = defineEmits<{ search: [value: string | undefined] }>()

const { isDesktop, isMobile } = useViewport()
const searchField = useTemplateRef('searchField')

function clearSearch(): void {
  searchField.value?.clearSearch()
}

defineExpose({ clearSearch })
</script>

<style scoped lang="scss">
.table-card-header__controls,
.table-card-header__search {
  min-width: 0;
}

.table-card-header__search {
  flex: 1 1 auto;

  &.is-desktop {
    flex-grow: 0;
    width: space(90);
  }
}

.block__title {
  padding-inline-start: space(3);
  border-left: 0.2rem solid color(theme, primary, theme, 10);
}
</style>
