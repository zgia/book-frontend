<template>
  <div class="empty">
    <span class="seal empty__seal" aria-hidden="true">藏</span>
    <p class="empty__title">{{ title }}</p>
    <p v-if="desc" class="empty__desc">{{ desc }}</p>
    <div v-if="$slots.default" class="empty__actions">
      <slot />
    </div>
  </div>
</template>
<script lang="ts" setup>
  defineProps<{
    title: string
    desc?: string
  }>()
</script>
