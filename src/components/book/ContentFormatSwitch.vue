<template>
  <el-segmented
    v-model="format"
    class="mode-switch"
    size="default"
    :options="[
      { label: $t('common.plain_text'), value: 'text' },
      { label: 'Markdown', value: 'markdown' },
    ]"
  />
</template>

<script lang="ts" setup>
  import type { ContentFormat } from '~/models';

  const format = defineModel<ContentFormat>();
</script>
