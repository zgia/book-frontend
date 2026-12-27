<template>
  <!-- markdown-it escapes source HTML and validates link and image URLs. -->
  <div class="reader-markdown" v-html="html" />
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import { renderMarkdown } from '~/utils/markdown';

  const props = defineProps<{ source?: string }>();
  const html = computed(() => renderMarkdown(props.source ?? ''));
</script>

<style scoped lang="scss">
  .reader-markdown {
    display: flow-root;

    :deep(a) {
      text-decoration: underline;
    }

    :deep(img) {
      max-width: 100%;
      height: auto;
    }

    :deep(blockquote) {
      padding-inline-start: 1em;
      margin-inline: 0;
      border-inline-start: 3px solid var(--app-line-2);
    }

    :deep(pre),
    :deep(table) {
      max-width: 100%;
      overflow-x: auto;
    }

    :deep(pre) {
      padding: 0.75em 1em;
      background: var(--app-raised);
    }

    :deep(table) {
      display: block;
      border-collapse: collapse;
    }

    :deep(th),
    :deep(td) {
      padding: 0.25em 0.6em;
      border: 1px solid var(--app-line-2);
    }
  }
</style>
