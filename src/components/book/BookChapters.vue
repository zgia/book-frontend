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
              v-if="canAsk"
              class="reader__edit reader__ask"
              type="button"
              :aria-label="$t('assistant.entry')"
              :title="$t('assistant.entry')"
              @click="assistantVisible = true"
            >
              <i-tabler-sparkles />
              <span>{{ $t('assistant.entry') }}</span>
            </button>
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
        <p v-if="canAddBookmark" class="reader__paragraph-comment-hint">
          {{ $t('bookmark.reveal_paragraph_actions') }}
        </p>
      </header>

      <div class="reader__rule" aria-hidden="true" />

      <div
        ref="readerBody"
        class="reader__body"
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
        @dblclick="onDoubleClick"
        @click="revealMarkdownActions"
      >
        <template v-if="isMarkdown">
          <MarkdownContent :source="currentChapter.content" />
          <template v-if="canAddBookmark">
            <Teleport v-for="item in markdownBookmarks" :key="item.paragraph" :to="item.element">
              <span
                class="reader-paragraph__actions"
                :class="{ 'show-paragraph-actions': activeMarkdownParagraph === item.paragraph }"
              >
                <ParagraphBookmarkButton
                  :saved="savedParagraphs.has(item.paragraph)"
                  :saving="savingParagraphs.has(item.paragraph)"
                  @save="addBookmark(item.paragraph)"
                />
              </span>
            </Teleport>
          </template>
        </template>
        <template v-else>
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
            <span
              v-if="line.trim() && currentChapter.id"
              class="reader-paragraph__actions"
              :class="{ 'show-paragraph-actions': activeCommentParagraph === index + 1 }"
            >
              <button
                class="reader-paragraph__mark reader-paragraph__mark--comment"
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
              <ParagraphBookmarkButton
                v-if="canAddBookmark"
                :saved="savedParagraphs.has(paragraphByLine[index])"
                :saving="savingParagraphs.has(paragraphByLine[index])"
                @save="addBookmark(paragraphByLine[index])"
              />
            </span>
          </p>
        </template>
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
          v-if="canAsk"
          class="reader-tools__btn"
          type="button"
          :aria-label="$t('assistant.entry')"
          :title="$t('assistant.entry')"
          @click="assistantVisible = true"
        >
          <i-tabler-sparkles />
        </button>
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

    <ChapterAssistantDrawer
      v-if="canAsk"
      v-model="assistantVisible"
      :book-id="bookid"
      :chapter-id="currentChapter.id"
      :title="currentChapter.title"
    />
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
  import { ElMessage } from 'element-plus';
  import BrandMark from '~/components/ui/BrandMark.vue';
  import ParagraphBookmarkButton from './ParagraphBookmarkButton.vue';
  import MarkdownContent from './MarkdownContent.vue';
  import { bookmarkParagraphs, findBookmarkedParagraph } from '~/composables/bookmarks';
  import { useBookReading } from '~/composables/bookReading';
  import { readerParagraphs, useReadingPosition } from '~/composables/readingPosition';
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
  const readerBody = ref<HTMLElement | null>(null);
  const readingPosition = useReadingPosition(readerBody);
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
  const currentChapter = reactive<Chapter & { content: string; volumeTitle: string }>({
    id: 0,
    title: '',
    content: '',
    volume_id: '',
    volumeTitle: '',
    created_at: '',
  });
  const isMarkdown = computed(() => currentChapter.content_format === 'markdown');
  const { bookmarks, refresh: refreshReading, reset: resetReading, add } = useBookReading(bookid);
  const bookmarkChoices = shallowRef<ReturnType<typeof bookmarkParagraphs>>([]);
  const bookmarkByParagraph = computed(
    () => new Map(bookmarkChoices.value.map((item) => [item.paragraph, item])),
  );
  const markdownBookmarks = computed(() =>
    bookmarkChoices.value.filter((item) => item.element.tagName !== 'PRE'),
  );
  const activeMarkdownParagraph = ref<number>();
  const chapterReady = ref(false);
  const assistantVisible = ref(false);
  const canAsk = computed(
    () =>
      chapterReady.value &&
      gostore.ollamaModel &&
      currentChapter.id &&
      currentChapter.content.trim().length > 0,
  );
  const savingParagraphs = reactive(new Set<number>());
  const canAddBookmark = computed(
    () => chapterReady.value && Boolean(ustore.user?.id && currentChapter.content.trim()),
  );
  const savedParagraphs = computed(() => {
    const saved = new Set<number>();
    for (const bookmark of bookmarks.value) {
      if (bookmark.chapterId !== currentChapter.id) continue;
      const paragraph = findBookmarkedParagraph(bookmarkChoices.value, bookmark);
      if (paragraph !== undefined) saved.add(paragraph);
    }
    return saved;
  });

  const revealsOnTap = () => window.matchMedia('(hover: none), (max-width: 1024px)').matches;

  function revealMarkdownActions(event: MouseEvent) {
    if (
      !isMarkdown.value ||
      !canAddBookmark.value ||
      !revealsOnTap() ||
      event.detail > 1 ||
      window.getSelection()?.isCollapsed === false ||
      !(event.target instanceof Element) ||
      event.target.closest('a, button, pre')
    )
      return;

    const target = event.target;
    const item = markdownBookmarks.value.find((item) => item.element.contains(target));
    activeMarkdownParagraph.value =
      activeMarkdownParagraph.value === item?.paragraph ? undefined : item?.paragraph;
  }

  async function addBookmark(index: number) {
    const item = bookmarkByParagraph.value.get(index);
    if (!item || savingParagraphs.has(index) || savedParagraphs.value.has(index)) return;
    const request = chapterRequest;
    savingParagraphs.add(index);
    try {
      await add(currentChapter.id, { paragraph: item.paragraph, excerpt: item.excerpt });
      ElMessage.success(_t('bookmark.saved'));
    } catch {
      ElMessage.error(_t('bookmark.storage_error'));
    } finally {
      if (request === chapterRequest) savingParagraphs.delete(index);
    }
  }

  // ***************** 评论 ***************** //
  // 正文按回车换行切分，段号从 1 开始；空行也占一个段号，但与后端保持一致。
  const paragraphs = computed(() =>
    (currentChapter.content || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n'),
  );

  const paragraphByLine = computed(() => {
    let paragraph = 0;
    return paragraphs.value.map((line) => (line.trim() ? paragraph++ : -1));
  });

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
      !revealsOnTap() ||
      event.detail > 1 ||
      window.getSelection()?.isCollapsed === false
    ) {
      return;
    }

    const hasHiddenMark = paragraphs.value[paragraph - 1]?.trim();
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

  const isMarkdownControl = (target: EventTarget | null) =>
    isMarkdown.value && target instanceof Element && Boolean(target.closest('a, pre'));

  const onTouchStart = (e: TouchEvent) => {
    if (!isMarkdownControl(e.target)) handleTouchStart(e);
  };

  const onTouchMove = (e: TouchEvent) => {
    if (!isMarkdownControl(e.target)) handleTouchMove(e);
  };

  const onTouchEnd = (e: TouchEvent) => {
    if (!isMarkdownControl(e.target)) handleTouchEnd(handleFlip);
  };

  const onDoubleClick = (e: MouseEvent) => {
    if (!isMarkdownControl(e.target)) handleDoubleClick(e, handleFlip);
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
  let chapterRequest = 0;
  const getChapter = (bookid: number, chapterid: number, resume: boolean, bookmarkId: unknown) => {
    readingPosition.stop();
    const request = ++chapterRequest;
    chapterReady.value = false;
    assistantVisible.value = false;
    bookmarkChoices.value = [];
    activeMarkdownParagraph.value = undefined;
    savingParagraphs.clear();
    comments.value = [];
    commentDrawer.visible = false;
    activeCommentParagraph.value = 0;

    const reading = refreshReading();
    BookService.getChapter({ book_id: bookid, id: chapterid, next: 1 })
      .then(async (resp) => {
        if (request !== chapterRequest) return;

        setChapInfo(prevChap, resp.data.prev);
        setChapInfo(nextChap, resp.data.next);
        setChapInfo(currentChapter, resp.data.current);
        currentChapter.content = resp.data.current?.content ?? '';
        currentChapter.content_format = resp.data.current?.content_format ?? 'text';
        gostore.chapterTitle = currentChapter.title || '';

        setBookInfo(currentBook, resp.data.book);

        await nextTick();
        if (request !== chapterRequest) return;

        bookmarkChoices.value = bookmarkParagraphs(readerParagraphs(readerBody.value));
        const savedReading = resume || typeof bookmarkId === 'string' ? await reading : undefined;
        if (request !== chapterRequest) return;

        let bookmarkParagraph: number | undefined;
        if (typeof bookmarkId === 'string') {
          const bookmark = savedReading?.bookmarks.find(
            (item) => String(item.id) === bookmarkId && item.chapterId === currentChapter.id,
          );
          if (bookmark) {
            bookmarkParagraph = findBookmarkedParagraph(bookmarkChoices.value, bookmark);
          }
          if (bookmarkParagraph === undefined) ElMessage.warning(_t('bookmark.paragraph_missing'));
        }

        // Markdown 的段落按钮挂载后，窄屏下正文高度可能变化。
        chapterReady.value = true;
        await nextTick();
        if (request !== chapterRequest) return;

        readingPosition.start(
          bookid,
          { kind: 'chapter', id: currentChapter.id },
          resume ? savedReading?.position : undefined,
          bookmarkParagraph,
        );
        loadComments(bookid, chapterid);
      })
      .catch((err) => {
        if (request !== chapterRequest) return;

        if (err.status === 404) {
          getBook(bookid);
        }
        comments.value = [];
        const msg = err.msg || err;
        currentChapter.content = msg;
        currentChapter.content_format = 'text';
        gostore.chapterTitle = '';
        ElMessage.error('CHAPERR: ' + msg);
      });
  };

  getChapter(bookid.value, chapterid.value, route.query.resume === '1', route.query.bookmark);

  watch(
    [
      () => route.params.book_id,
      () => route.params.chapter_id,
      () => route.query.resume,
      () => route.query.bookmark,
    ],
    ([bookId, chapterId, resume, bookmarkId]) => {
      if (route.name !== 'bookchapters') return;

      if (bookid.value !== intval(bookId)) resetReading();
      bookid.value = intval(bookId);
      chapterid.value = intval(chapterId);
      getChapter(bookid.value, chapterid.value, resume === '1', bookmarkId);
    },
  );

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
    chapterRequest++;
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
      !assistantVisible.value &&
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
      !assistantVisible.value &&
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
      !assistantVisible.value &&
      !isInteractiveTarget(document.activeElement)
    ) {
      goIndex();
    }
  });
</script>
