<template>
  <button
    class="reader-paragraph__mark reader-paragraph__mark--bookmark"
    type="button"
    :aria-label="$t(saved ? 'bookmark.saved' : 'bookmark.add')"
    :title="$t(saved ? 'bookmark.saved' : 'bookmark.add')"
    :aria-pressed="saved"
    :aria-disabled="saved || saving"
    @click.stop="$emit('save')"
    @dblclick.stop
    @touchstart.stop
    @touchend.stop
  >
    <BookmarkFilled v-if="saved" aria-hidden="true" />
    <BookmarkIcon v-else aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
  import BookmarkIcon from '~icons/tabler/bookmark';
  import BookmarkFilled from '~icons/tabler/bookmark-filled';

  defineProps<{ saved: boolean; saving: boolean }>();
  defineEmits<{ save: [] }>();
</script>
