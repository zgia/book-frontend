<template>
  <div class="empty">
    <BrandMark class="empty__seal" :size="34" />
    <p class="empty__title">{{ title }}</p>
    <p v-if="desc" class="empty__desc">{{ desc }}</p>
    <div v-if="$slots.default" class="empty__actions">
      <slot />
    </div>
  </div>
</template>
<script lang="ts" setup>
  import BrandMark from '~/components/ui/BrandMark.vue';

  defineProps<{
    title: string;
    desc?: string;
  }>();
</script>
