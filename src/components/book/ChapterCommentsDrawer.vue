<template>
  <el-drawer
    v-model="visible"
    class="comment-drawer"
    direction="rtl"
    append-to-body
    :with-header="false"
    :size="drawerSize"
  >
    <header class="comment-drawer__head">
      <div class="comment-drawer__heading">
        <span class="comment-drawer__eyebrow">{{ $t('comment.title') }}</span>
        <h2 class="comment-drawer__title">{{ title }}</h2>
      </div>
      <button
        class="comment-drawer__close"
        type="button"
        :aria-label="$t('comment.close')"
        :title="$t('comment.close')"
        @click="visible = false"
      >
        <IconoirXmark />
      </button>
    </header>

    <div class="comment-drawer__body">
      <ChapterCommentThread
        v-if="chapterId > 0"
        :book-id="bookId"
        :chapter-id="chapterId"
        :paragraph="paragraph"
        :quote="quote"
        :comments="comments"
        :loading="loading"
        @changed="$emit('changed')"
      />
    </div>
  </el-drawer>
</template>
<script lang="ts" setup>
  import { computed } from 'vue';
  import { useWindowSize } from '@vueuse/core';
  import { ChapterComment } from '~/models';
  import { _t } from '~/locales';

  const props = defineProps<{
    modelValue: boolean;
    bookId: number;
    chapterId: number;
    paragraph: number;
    quote?: string;
    comments: ChapterComment[];
    loading?: boolean;
  }>();

  const emit = defineEmits(['update:modelValue', 'changed']);

  const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => {
      emit('update:modelValue', value);
    },
  });

  const { width } = useWindowSize();
  const drawerSize = computed(() => (width.value < 640 ? '100%' : '440px'));

  const title = computed(() =>
    props.paragraph > 0
      ? _t('comment.paragraph_title', { index: props.paragraph })
      : _t('comment.chapter_title'),
  );
</script>
