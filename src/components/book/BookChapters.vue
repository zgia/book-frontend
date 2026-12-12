<template>
  <div class="app-page app-page--reader">
    <article ref="readerArticle" class="reader">
      <div
        class="reader__progress"
        :class="{ 'is-idle': progress < 0 || y === 0 }"
        aria-hidden="true"
      >
        <span :style="{ width: `${progressWidth}%` }" />
      </div>

      <header class="reader__head">
        <h1 class="reader__title" @dblclick="ustore.canEdit && handleEdit(currentChapter.id)">
          {{ currentChapter.title }}
        </h1>
        <p class="reader__meta">
          <span class="reader__meta-info">
            <span>{{ currentBook.title }}</span>
            <template v-if="volumeTitle">
              <span class="dot-sep" aria-hidden="true" />
              <span>{{ volumeTitle }}</span>
            </template>
            <span class="dot-sep" aria-hidden="true" />
            <template v-if="splitAuthors(currentBook.author).length">
              <template v-for="(name, i) in splitAuthors(currentBook.author)" :key="`${name}-${i}`">
                <span v-if="i" class="author-sep" aria-hidden="true">×</span>
                <span>{{ name }}</span>
              </template>
            </template>
            <span v-else>{{ $t('book.unkown_author') }}</span>
            <template v-if="wordCount">
              <span class="dot-sep" aria-hidden="true" />
              <span>{{ $t('ui.word_count', { count: wordCountText }) }}</span>
            </template>
            <template v-if="publishedAt">
              <span class="dot-sep" aria-hidden="true" />
              <span>{{ publishedAt }}</span>
            </template>
          </span>
          <span class="reader__meta-actions">
            <button
              v-if="currentChapter.id"
              class="reader__edit reader__comment-entry"
              type="button"
              :aria-label="$t('comment.chapter_entry')"
              :title="$t('comment.chapter_entry')"
              @click="openComments(0)"
            >
              <IconoirChatBubble />
              <span v-if="totalCommentCount" class="reader__comment-count">{{
                totalCommentCount
              }}</span>
            </button>
            <button
              v-if="currentChapter.id && ustore.canEdit"
              class="reader__edit"
              type="button"
              :aria-label="$t('ui.edit_this_chapter')"
              :title="$t('ui.edit_this_chapter')"
              @click="handleEdit(currentChapter.id)"
            >
              <IconoirPageEdit />
            </button>
          </span>
        </p>
        <p
          v-if="currentChapter.id && ustore.canComment && currentChapter.content?.trim()"
          class="reader__paragraph-comment-hint"
        >
          {{ $t('comment.reveal_paragraph_hint') }}
        </p>
      </header>

      <div class="reader__rule" aria-hidden="true" />

      <div
        class="reader__body"
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
        @dblclick="onDoubleClick"
      >
        <p
          v-for="(line, index) in paragraphs"
          :key="index"
          class="reader-paragraph"
          :class="{
            'is-blank': !line.trim(),
            'has-comments': paragraphCount(index + 1) > 0,
            'show-comment-mark': activeCommentParagraph === index + 1,
          }"
          @click="revealParagraphComment(index + 1, $event)"
        >
          <span class="reader-paragraph__text">{{ line }}</span>
          <button
            v-if="line.trim() && currentChapter.id"
            class="reader-paragraph__mark"
            type="button"
            :aria-label="$t('comment.add_paragraph', { index: index + 1 })"
            :title="$t('comment.add_paragraph', { index: index + 1 })"
            @click.stop="openComments(index + 1)"
            @dblclick.stop
            @touchstart.stop
            @touchend.stop
          >
            <IconoirChatBubble />
            <span v-if="paragraphCount(index + 1)" class="reader-paragraph__mark-count">{{
              paragraphCount(index + 1)
            }}</span>
          </button>
        </p>
      </div>

      <div class="reader__end" aria-hidden="true">
        <BrandMark class="reader__end__seal" :size="22" />
      </div>

      <nav class="reader__pager" aria-label="章节导航">
        <button v-if="prevChap.id" class="pager-card" type="button" @click="handleFlip('right')">
          <span class="pager-card__label">
            <IconoirNavArrowLeft />
            {{ $t('chapter.previous') }}
          </span>
          <span class="pager-card__title">{{ prevChap.title }}</span>
        </button>
        <span v-else />

        <button
          class="pager-card pager-card--toc"
          type="button"
          :aria-label="$t('common.bookindex')"
          @click="goIndex"
        >
          <IconoirList />
          {{ $t('common.bookindex') }}
          <span class="keycap pager-card__key" aria-hidden="true">↵</span>
        </button>

        <button
          v-if="nextChap.id"
          class="pager-card pager-card--end"
          type="button"
          @click="handleFlip('left')"
        >
          <span class="pager-card__label">
            {{ $t('chapter.next') }}
            <IconoirNavArrowRight />
          </span>
          <span class="pager-card__title">{{ nextChap.title }}</span>
        </button>
        <span v-else />
      </nav>

      <div class="reader-tools" :class="{ 'is-hidden': !showReaderTools }">
        <button
          class="reader-tools__btn"
          type="button"
          :aria-label="$t('comment.chapter_entry')"
          :title="$t('comment.chapter_entry')"
          @click="openComments(0)"
        >
          <IconoirChatBubble />
          <span v-if="totalCommentCount" class="reader-tools__badge">{{ totalCommentCount }}</span>
        </button>
        <button
          v-if="ustore.canEdit"
          class="reader-tools__btn"
          type="button"
          :aria-label="$t('ui.edit_this_chapter')"
          :title="$t('ui.edit_this_chapter')"
          @click="handleEdit(currentChapter.id)"
        >
          <IconoirPageEdit />
        </button>
        <button
          class="reader-tools__btn reader-tools__btn--up"
          type="button"
          :aria-label="$t('ui.back_to_top')"
          :title="$t('ui.back_to_top')"
          @click="scrollToTop"
        >
          <IconoirNavArrowDown />
        </button>
      </div>

      <section
        v-if="currentChapter.id"
        class="chapter-comments"
        aria-labelledby="chapter-comments-title"
      >
        <header class="chapter-comments__head">
          <h2 id="chapter-comments-title" class="chapter-comments__title">
            {{ $t('comment.chapter_title') }}
          </h2>
          <span class="chapter-comments__count">{{
            $t('comment.total_count', { count: chapterComments.length })
          }}</span>
        </header>
        <ChapterCommentThread
          :book-id="bookid"
          :chapter-id="chapterid"
          :paragraph="0"
          :comments="chapterComments"
          :loading="commentsLoading"
          @changed="refreshComments"
        />
      </section>

      <span v-if="showFlipping" class="flip-hint" aria-hidden="true">
        <component :is="flippingIcon" />
      </span>
    </article>

    <ChapterCommentsDrawer
      v-model="commentDrawer.visible"
      :book-id="bookid"
      :chapter-id="chapterid"
      :paragraph="commentDrawer.paragraph"
      :quote="commentDrawer.quote"
      :comments="commentsFor(commentDrawer.paragraph)"
      :loading="commentsLoading"
      @changed="refreshComments"
    />
  </div>
</template>
<script lang="ts" setup>
  import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { useEventListener, useMagicKeys, useResizeObserver, useWindowScroll } from '@vueuse/core';
  import { onBeforeRouteUpdate } from 'vue-router';
  import { ElMessage } from 'element-plus';
  import BrandMark from '~/components/ui/BrandMark.vue';
  import { BookService } from '~/http';
  import {
    intval,
    handleDoubleClick,
    handleTouchEnd,
    handleTouchMove,
    handleTouchStart,
    flippingIcon,
    showFlipping,
    isTypingTarget,
    isInteractiveTarget,
    splitAuthors,
  } from '~/utils';
  import { Book, Chapter, ChapterComment, setBookInfo, setChapInfo } from '~/models';
  import { _t } from '~/locales';
  import { useLocaleStore, useOptionsStore, useUserStore } from '~/stores';

  const gostore = useOptionsStore();
  const ustore = useUserStore();
  gostore.headerIndex = 'bookchapters';

  const router = useRouter();
  const route = useRoute();
  const bookid = ref(intval(route.params.book_id));
  const chapterid = ref(intval(route.params.chapter_id));

  const localeStore = useLocaleStore();

  const volumeTitle = computed(() => {
    const title = currentChapter.volumeTitle;
    return title && title !== currentBook.title ? title : '';
  });

  const wordCount = computed(() => (currentChapter.content || '').replace(/\s+/g, '').length);
  const wordCountText = computed(() => wordCount.value.toLocaleString());

  const dateLocales: Record<string, string> = {
    'zh-cn': 'zh-CN',
    'zh-tw': 'zh-TW',
    'en-us': 'en-US',
  };
  const publishedAt = computed(() => {
    const raw = currentChapter.created_at;
    if (!raw) return '';
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString(dateLocales[localeStore.locale] || 'zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  });

  // 阅读进度
  const { y } = useWindowScroll();
  const readerArticle = ref<HTMLElement | null>(null);
  const docHeight = ref(0);
  const updateDocHeight = () => {
    docHeight.value = document.documentElement.scrollHeight;
  };
  useResizeObserver(readerArticle, updateDocHeight);
  // 不可滚动（短章节）时返回 -1，整条进度条不显示
  const progress = computed(() => {
    const total = docHeight.value - window.innerHeight;
    if (total <= 0) return -1;
    return Math.min(100, Math.max(0, Math.round((y.value / total) * 100)));
  });
  const progressWidth = computed(() => Math.max(0, progress.value));

  // 滚动离开标题区后，在右下角给出就地编辑和回顶入口
  const headBottom = ref(0);

  const measure = () => {
    const head = document.querySelector('.reader__head');
    if (head) {
      headBottom.value = head.getBoundingClientRect().bottom + window.scrollY;
    }
  };

  // 标题区滚出视口后出现，滚到底部也保留
  const showReaderTools = computed(() => y.value > headBottom.value);

  const scrollToTop = () => {
    const start = window.scrollY;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (start <= 0) {
      return;
    }

    if (reduce) {
      window.scrollTo(0, 0);
      return;
    }

    // 固定时长，不受章节长度影响：从页尾回顶也控制在 300ms 内
    const duration = 300;
    const startedAt = performance.now();
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      window.scrollTo(0, Math.round(start * (1 - easeOutCubic(progress))));

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  };

  // 翻页时，更新路由；或者加载带页码的URL
  onBeforeRouteUpdate(async (to, from) => {
    if (
      to.params.chapter_id !== from.params.chapter_id ||
      to.params.book_id !== from.params.book_id
    ) {
      bookid.value = intval(to.params.book_id);
      chapterid.value = intval(to.params.chapter_id);

      getChapter(bookid.value, chapterid.value);
    }
  });

  const currentBook: Book = reactive({
    id: 0,
    title: '',
  });

  // 上一章
  const prevChap: Chapter = reactive({
    id: 0,
    title: '',
  });
  // 下一章
  const nextChap: Chapter = reactive({
    id: 0,
    title: '',
  });
  // 当前章
  const currentChapter = reactive({
    id: 0,
    title: '',
    content: '',
    volume_id: '',
    volumeTitle: '',
    created_at: '',
  });

  // ***************** 评论 ***************** //
  // 正文按回车换行切分，段号从 1 开始；空行也占一个段号，但与后端保持一致。
  const paragraphs = computed(() =>
    (currentChapter.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n'),
  );

  // 本章全部评论（整章评论 paragraph=0，段落评论 paragraph>=1）
  const comments = ref<ChapterComment[]>([]);
  const commentsLoading = ref(false);

  const totalCommentCount = computed(() => comments.value.length);
  const chapterComments = computed(() => comments.value.filter((item) => item.paragraph === 0));

  const paragraphCounts = computed(() => {
    const counts = new Map<number, number>();
    for (const item of comments.value) {
      if (item.paragraph > 0) {
        counts.set(item.paragraph, (counts.get(item.paragraph) || 0) + 1);
      }
    }
    return counts;
  });

  const paragraphCount = (paragraph: number) => paragraphCounts.value.get(paragraph) || 0;

  const commentsFor = (paragraph: number) =>
    comments.value.filter((item) => item.paragraph === paragraph);

  const activeCommentParagraph = ref(0);

  const revealParagraphComment = (paragraph: number, event: MouseEvent) => {
    if (
      !currentChapter.id ||
      !ustore.canComment ||
      !window.matchMedia('(max-width: 1024px)').matches ||
      event.detail > 1 ||
      window.getSelection()?.isCollapsed === false
    ) {
      return;
    }

    const hasHiddenMark = paragraphs.value[paragraph - 1]?.trim() && !paragraphCount(paragraph);
    activeCommentParagraph.value =
      hasHiddenMark && activeCommentParagraph.value !== paragraph ? paragraph : 0;
  };

  const commentDrawer = reactive({
    visible: false,
    paragraph: 0,
    quote: '',
  });

  const openComments = (paragraph: number) => {
    commentDrawer.paragraph = paragraph;
    commentDrawer.quote = paragraph > 0 ? (paragraphs.value[paragraph - 1] || '').trim() : '';
    commentDrawer.visible = true;
  };

  const loadComments = (bookId: number, chapterId: number) => {
    if (!bookId || !chapterId) {
      comments.value = [];
      return;
    }

    commentsLoading.value = true;
    BookService.getChapterComments({ book_id: bookId, id: chapterId })
      .then((resp) => {
        comments.value = resp.data.items || [];
      })
      .catch((err) => {
        comments.value = [];
        ElMessage.error(
          _t('comment.load_error', {
            err: (err as { msg?: string }).msg || err,
          }),
        );
      })
      .finally(() => {
        commentsLoading.value = false;
      });
  };

  const refreshComments = () => {
    loadComments(bookid.value, chapterid.value);
  };

  // 翻页
  const flipping = (chapterid: number) => {
    if (chapterid) {
      router.push({
        name: 'bookchapters',
        params: { book_id: bookid.value, chapter_id: chapterid },
      });
    } else {
      router.push({ name: 'bookindex', params: { book_id: bookid.value } }).then(() => {
        setChapInfo(prevChap);
        setChapInfo(nextChap);
      });
    }
  };

  // 监听翻页的动作
  const handleFlip = (direction: string) => {
    if (direction === 'left') {
      flipping(nextChap.id);
    } else if (direction === 'right') {
      flipping(prevChap.id);
    }
  };

  // 目录：清空章节缓存后回到目录页
  const goIndex = () => {
    flipping(0);
  };

  const onTouchStart = (e: TouchEvent) => {
    handleTouchStart(e);
  };

  const onTouchMove = (e: TouchEvent) => {
    handleTouchMove(e);
  };

  const onTouchEnd = () => {
    handleTouchEnd(handleFlip);
  };

  const onDoubleClick = (e: MouseEvent) => {
    handleDoubleClick(e, handleFlip);
  };

  const handleEdit = (chapterid: number) => {
    router.push({
      name: 'editchapter',
      params: { book_id: bookid.value, chapter_id: chapterid },
    });
  };

  const getBook = (bookid: number) => {
    BookService.getBook({ id: bookid })
      .then((resp) => {
        setBookInfo(currentBook, resp.data);
      })
      .catch((err) => {
        ElMessage.error('CHAPBOOKERR: ' + (err.msg || err));
      });
  };

  // ***************** 章节 ***************** //
  const getChapter = (bookid: number, chapterid: number) => {
    comments.value = [];
    commentDrawer.visible = false;
    activeCommentParagraph.value = 0;

    BookService.getChapter({ book_id: bookid, id: chapterid, next: 1 })
      .then((resp) => {
        setChapInfo(prevChap, resp.data.prev);
        setChapInfo(nextChap, resp.data.next);
        setChapInfo(currentChapter, resp.data.current);
        gostore.chapterTitle = currentChapter.title || '';

        setBookInfo(currentBook, resp.data.book);

        window.scrollTo({ top: 0 });

        loadComments(bookid, chapterid);
      })
      .catch((err) => {
        if (err.status === 404) {
          getBook(bookid);
        }
        comments.value = [];
        const msg = err.msg || err;
        currentChapter.content = msg;
        gostore.chapterTitle = '';
        ElMessage.error('CHAPERR: ' + msg);
      });
  };

  getChapter(bookid.value, chapterid.value);

  watch(
    () => currentChapter.content,
    () =>
      nextTick(() => {
        updateDocHeight();
        measure();
      }),
  );
  useEventListener(window, 'resize', () => {
    updateDocHeight();
    measure();
  });
  onMounted(() =>
    nextTick(() => {
      updateDocHeight();
      measure();
    }),
  );

  onBeforeUnmount(() => {
    gostore.chapterTitle = '';
  });

  // 前后翻页快捷键（焦点在输入框时不拦截）
  const keys = useMagicKeys();
  const KeyArrowLeft = keys['ArrowLeft'];
  const KeyArrowRight = keys['ArrowRight'];
  watch(KeyArrowLeft, (v) => {
    if (
      v &&
      !gostore.dialogPopup &&
      !commentDrawer.visible &&
      !isTypingTarget(document.activeElement)
    ) {
      handleFlip('right');
    }
  });
  watch(KeyArrowRight, (v) => {
    if (
      v &&
      !gostore.dialogPopup &&
      !commentDrawer.visible &&
      !isTypingTarget(document.activeElement)
    ) {
      handleFlip('left');
    }
  });

  // 回车回目录：焦点在按钮、链接等可交互元素上时，交给元素自身处理
  const KeyEnter = keys['Enter'];
  watch(KeyEnter, (v) => {
    if (
      v &&
      !gostore.dialogPopup &&
      !commentDrawer.visible &&
      !isInteractiveTarget(document.activeElement)
    ) {
      goIndex();
    }
  });
</script>
