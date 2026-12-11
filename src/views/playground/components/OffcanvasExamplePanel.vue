<template>
  <FormLayout :title="$t('playground.copy.offcanvasTitle')" block-actions>
    <template #content>
      <BlockText>{{ $t('playground.copy.offcanvasDescription') }}</BlockText>
      <BlockText>{{ $t('playground.copy.offcanvasHelper') }}</BlockText>

      <TextField name="example" :placeholder="$t('playground.copy.typeHere')" data-autofocus />
    </template>

    <template #actions>
      <BaseButton variant="soft" tone="neutral">{{ $t('playground.action.cancel') }}</BaseButton>
      <BaseButton>{{ $t('playground.action.save') }}</BaseButton>
    </template>
  </FormLayout>
</template>

<script setup lang="ts">
import BaseButton from '@/library/components/buttons/BaseButton.vue'
import TextField from '@/library/components/inputs/TextField.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import FormLayout from '@/shared/forms/layouts/FormLayout.vue'
</script>
