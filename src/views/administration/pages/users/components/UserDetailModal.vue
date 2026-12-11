<template>
  <FlexBox direction="column" :gap="6">
    <BlockText :id="titleId" element="h3">{{ $t(`${namespace}.title`) }}</BlockText>

    <template v-if="record">
      <FlexBox align-items="center" :gap="4">
        <AvatarItem
          :src="record.profile.media.avatar?.url"
          :alt="record.getFullName()"
          :fallback="record.getInitials()"
          size="lg"
          radius="full"
          variant="soft"
        />
        <FlexBox direction="column" align-items="flex-start" :gap="2">
          <FlexBox direction="column" align-items="flex-start">
            <BlockText element="h5" tone="primary">{{ record.getFullName() }}</BlockText>
            <BlockText size="sm" tone="secondary">{{ record.identity.email }}</BlockText>
          </FlexBox>
        </FlexBox>
      </FlexBox>

      <FlexBox direction="column" :gap="3">
        <BlockText element="h4">{{ $t(`${namespace}.account`) }}</BlockText>
        <DataList>
          <DataListItem :label="$t(`${namespace}.userId`)">
            <BlockText size="sm">
              {{ record.id }}
            </BlockText>
          </DataListItem>

          <DataListItem :label="$t(`${namespace}.roles`)">
            <FlexBox
              v-if="record.roles.length"
              direction="column"
              :align-items="isMobile ? 'flex-start' : 'flex-end'"
              :gap="2"
            >
              <BaseBadge
                v-for="role in sortedRoles(record.roles)"
                :key="role.key"
                :tone="roleTone(role.key)"
                variant="soft"
              >
                {{ roleLabel(role) }}
              </BaseBadge>
            </FlexBox>
            <BlockText v-else size="sm" tone="tertiary">{{ $t(`${namespace}.noRoles`) }}</BlockText>
          </DataListItem>

          <DataListItem :label="$t('administration.identity.users.table.status')">
            <BaseBadge :tone="statusTone(record.status.key)" variant="soft" pill>
              {{ statusLabel(record.status) }}
            </BaseBadge>
          </DataListItem>

          <DataListItem :label="$t(`${namespace}.createdAt`)">
            <BlockText size="sm">{{ formatDateTime(record.createdAt) }}</BlockText>
          </DataListItem>
        </DataList>
      </FlexBox>

      <FlexBox direction="column" :gap="3">
        <BlockText element="h4">{{ $t(`${namespace}.security`) }}</BlockText>
        <DataList>
          <DataListItem :label="$t('administration.identity.users.table.lastSignIn')">
            <BlockText size="sm" :tone="record.metadata.lastSignIn ? undefined : 'tertiary'">
              {{ formatDateTime(record.metadata.lastSignIn) }}
            </BlockText>
          </DataListItem>

          <DataListItem :label="$t(`${namespace}.lastEmailChange`)">
            <BlockText size="sm" :tone="record.metadata.lastChangedEmail ? undefined : 'tertiary'">
              {{ formatDateTime(record.metadata.lastChangedEmail) }}
            </BlockText>
          </DataListItem>

          <DataListItem :label="$t(`${namespace}.lastPasswordChange`)">
            <BlockText
              size="sm"
              :tone="record.metadata.lastChangedPassword ? undefined : 'tertiary'"
            >
              {{ formatDateTime(record.metadata.lastChangedPassword) }}
            </BlockText>
          </DataListItem>

          <DataListItem :label="$t(`${namespace}.twoFactor`)">
            <BlockText size="sm">
              {{ $t(`${namespace}.${record.metadata.mfaEnabled ? 'enabled' : 'disabled'}`) }}
            </BlockText>
          </DataListItem>

          <DataListItem :label="$t(`${namespace}.lastTwoFactorChange`)">
            <BlockText size="sm" :tone="record.metadata.lastChangedMfa ? undefined : 'tertiary'">
              {{ formatDateTime(record.metadata.lastChangedMfa) }}
            </BlockText>
          </DataListItem>
        </DataList>
      </FlexBox>

      <FlexBox direction="column" :gap="3">
        <BlockText element="h4">{{ $t(`${namespace}.personalDetails`) }}</BlockText>
        <DataList>
          <DataListItem
            v-for="item in personalDetails"
            :key="item.key"
            :label="item.label"
            :value="item.value"
            :empty-label="item.emptyLabel"
          />
        </DataList>
      </FlexBox>
    </template>

    <BlockText v-else-if="error" role="alert">{{ $t(`${namespace}.errors.${error}`) }}</BlockText>

    <FlexBox justify-content="flex-end">
      <BaseButton variant="soft" tone="neutral" @click="close">
        {{ $t('accessibility.close') }}
      </BaseButton>
    </FlexBox>
  </FlexBox>
</template>

<script setup lang="ts">
import { inject } from 'vue'
import AvatarItem from '@/library/components/avatars/AvatarItem.vue'
import BaseBadge from '@/library/components/badges/BaseBadge.vue'
import BaseButton from '@/library/components/buttons/BaseButton.vue'
import DataList from '@/library/components/datalist/DataList.vue'
import DataListItem from '@/library/components/datalist/DataListItem.vue'
import { DialogTitleId } from '@/library/components/dialog'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import { useAuditPresentation } from '@/shared/hooks/useAuditPresentation'
import { usePersonalDetails } from '@/shared/hooks/usePersonalDetails'
import { useReferenceTranslations } from '@/shared/hooks/useReferenceTranslations'
import { useUserPresentation } from '@/shared/hooks/useUserPresentation'
import { useViewport } from '@/library/hooks/useViewport'
import { useUserDetail } from '@/views/administration/hooks/useUserDetail'

const props = defineProps<{ userId: string }>()
const titleId = inject(DialogTitleId, undefined)
const namespace = 'administration.identity.users.detail'
const { record, error, load, close } = useUserDetail()
const personalDetails = usePersonalDetails(() => record.value?.profile)
const { roleLabel, statusLabel } = useReferenceTranslations()
const { roleTone, sortedRoles, statusTone } = useUserPresentation()
const { isMobile } = useViewport()
const { formatDateTime } = useAuditPresentation({
  dateFallbackKey: 'administration.identity.users.never',
})

await load(props.userId)
</script>
