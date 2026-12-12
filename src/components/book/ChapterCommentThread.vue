<template>
  <div class="comment-thread">
    <div v-if="paragraph > 0 && quote" class="comment-thread__quote">
      <span class="comment-thread__quote-label">{{ $t('comment.quote_label') }}</span>
      <p class="comment-thread__quote-text">{{ quotePreview }}</p>
    </div>

    <p v-if="loading && !comments.length" class="comment-thread__loading">
      <span class="comment-thread__spinner" aria-hidden="true" />
      {{ $t('comment.loading') }}
    </p>

    <ol v-else-if="comments.length" class="comment-list">
      <li v-for="item in comments" :key="item.id" class="comment-item">
        <span class="comment-item__avatar" aria-hidden="true">{{ initialOf(item) }}</span>
        <div class="comment-item__main">
          <div class="comment-item__head">
            <span class="comment-item__name">{{ displayName(item) }}</span>
            <span v-if="item.mine" class="comment-item__me">{{ $t('comment.you') }}</span>
            <time v-if="item.created_at" class="comment-item__time" :datetime="item.created_at">{{
              formatTime(item.created_at)
            }}</time>
            <button
              v-if="item.can_delete"
              class="comment-item__delete"
              type="button"
              :aria-label="$t('comment.delete')"
              :title="$t('comment.delete')"
              @click="remove(item)"
            >
              <IconoirTrash />
            </button>
          </div>
          <p class="comment-item__body">{{ item.content }}</p>
        </div>
      </li>
    </ol>

    <div v-else class="comment-thread__empty">
      <p class="comment-thread__empty-title">
        {{ paragraph > 0 ? $t('comment.paragraph_empty') : $t('comment.empty') }}
      </p>
      <p v-if="ustore.canComment" class="comment-thread__empty-desc">
        {{ paragraph > 0 ? $t('comment.paragraph_empty_desc') : $t('comment.empty_desc') }}
      </p>
    </div>

    <form v-if="ustore.canComment" class="comment-form" @submit.prevent="submit">
      <el-input
        v-model="draft"
        type="textarea"
        class="comment-form__input"
        :rows="3"
        resize="none"
        maxlength="2000"
        show-word-limit
        :placeholder="
          paragraph > 0 ? $t('comment.paragraph_placeholder') : $t('comment.placeholder')
        "
        @keydown.enter="onKeydown"
      />
      <div class="comment-form__foot">
        <span class="comment-form__hint">{{ $t('comment.press_submit', { key: metaKey() }) }}</span>
        <el-button
          type="primary"
          native-type="submit"
          :loading="submitting"
          :disabled="submitting || !draft.trim()"
          >{{ submitting ? $t('comment.submitting') : $t('comment.submit') }}</el-button
        >
      </div>
    </form>
  </div>
</template>
<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { ElMessage, ElMessageBox } from 'element-plus';
  import { BookService } from '~/http';
  import { ChapterComment } from '~/models';
  import { metaKey } from '~/utils';
  import { useLocaleStore, useUserStore } from '~/stores';
  import { _t } from '~/locales';

  const props = defineProps<{
    bookId: number;
    chapterId: number;
    // 0 表示整章评论，> 0 表示按回车换行切分后的第 N 段
    paragraph: number;
    quote?: string;
    comments: ChapterComment[];
    loading?: boolean;
  }>();

  const emit = defineEmits(['changed']);

  const localeStore = useLocaleStore();
  const ustore = useUserStore();

  const draft = ref('');
  const submitting = ref(false);

  const QUOTE_PREVIEW_LIMIT = 80;
  const quoteSegmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : undefined;

  const quotePreview = computed(() => {
    const quote = props.quote ?? '';
    if (quote.length <= QUOTE_PREVIEW_LIMIT) {
      return quote;
    }

    let count = 0;
    let end = 0;
    for (const part of quoteSegmenter?.segment(quote) ?? quote) {
      if (count === QUOTE_PREVIEW_LIMIT) {
        return `${quote.slice(0, end)}…`;
      }
      end += typeof part === 'string' ? part.length : part.segment.length;
      count++;
    }
    return quote;
  });

  const dateLocales: Record<string, string> = {
    'zh-cn': 'zh-CN',
    'zh-tw': 'zh-TW',
    'en-us': 'en-US',
  };

  const formatTime = (raw?: string) => {
    if (!raw) {
      return '';
    }
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return date.toLocaleString(dateLocales[localeStore.locale] || 'zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  };

  const displayName = (item: ChapterComment) => {
    return item.realname || item.username || _t('comment.reader');
  };

  const initialOf = (item: ChapterComment) => {
    const name = displayName(item);
    return Array.from(name)[0] || '·';
  };

  const onKeydown = (e: Event | KeyboardEvent) => {
    if (!(e instanceof KeyboardEvent)) {
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      submit();
    }
  };

  const submit = async () => {
    const content = draft.value.trim();
    if (!content || submitting.value) {
      return;
    }

    submitting.value = true;
    try {
      await BookService.createChapterComment({
        book_id: props.bookId,
        id: props.chapterId,
        paragraph: props.paragraph,
        content,
      });
      draft.value = '';
      ElMessage.success(_t('comment.submitted'));
      emit('changed');
    } catch (err) {
      ElMessage.error(_t('comment.submit_error', { err: (err as { msg?: string }).msg || err }));
    } finally {
      submitting.value = false;
    }
  };

  const remove = async (item: ChapterComment) => {
    try {
      await ElMessageBox.confirm(_t('comment.delete_confirm'), _t('comment.delete'), {
        confirmButtonText: _t('common.btn_ok'),
        cancelButtonText: _t('common.btn_cancel'),
        type: 'warning',
      });
    } catch {
      return;
    }

    try {
      await BookService.deleteChapterComment({
        book_id: props.bookId,
        id: props.chapterId,
        comment_id: item.id,
      });
      ElMessage.success(_t('comment.deleted'));
      emit('changed');
    } catch (err) {
      ElMessage.error(_t('comment.delete_error', { err: (err as { msg?: string }).msg || err }));
    }
  };
</script>
