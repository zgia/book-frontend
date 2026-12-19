<template>
  <!-- markdown-it escapes source HTML and validates link and image URLs. -->
  <div class="reader-markdown" v-html="html" />
</template>

<script lang="ts">
  import MarkdownIt from 'markdown-it';

  const markdown = new MarkdownIt({ html: false });

  // 兼容紧接正文的中文粗体字段，如 **性别：**女。
  markdown.inline.ruler.before('emphasis', 'chinese_field_label', (state, silent) => {
    if (!state.src.startsWith('**', state.pos)) return false;

    const match = /^\*\*([\p{L}\p{N}][\p{L}\p{M}\p{N} \t]*：)\*\*(?=[\p{L}\p{N}])/u.exec(
      state.src.slice(state.pos, state.posMax),
    );
    if (!match) return false;

    if (!silent) {
      state.push('strong_open', 'strong', 1);
      state.push('text', '', 0).content = match[1];
      state.push('strong_close', 'strong', -1);
    }
    state.pos += match[0].length;
    return true;
  });
</script>

<script lang="ts" setup>
  import { computed } from 'vue';

  const props = defineProps<{ source?: string }>();
  const html = computed(() => markdown.render(props.source ?? ''));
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
