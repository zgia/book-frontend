<template>
  <div class="app-page">
    <section class="book-hero" :aria-busy="bookLoading">
      <BookCover
        :key="currentBook.id"
        :title="currentBook.title"
        :author="currentBook.author"
        :category="category"
        :cover="currentBook.cover"
        :alias="currentBook.alias"
      />

      <div class="book-hero__body">
        <p class="book-hero__eyebrow">
          {{ category || $t('ui.uncategorized') }}
          <template v-if="currentBook.alias">
            <span class="dot-sep" aria-hidden="true" />
            {{ currentBook.alias }}
          </template>
        </p>

        <h1 class="book-hero__title">{{ currentBook.title }}</h1>

        <p class="book-hero__author">
          <template v-if="splitAuthors(currentBook.author).length">
            <template v-for="(name, i) in splitAuthors(currentBook.author)" :key="`${name}-${i}`">
              <span v-if="i" class="author-sep" aria-hidden="true">×</span>
              <router-link :to="authorUrl(name)" class="book-hero__author-link">{{
                name
              }}</router-link>
            </template>
          </template>
          <span v-else>{{ $t('book.unkown_author') }}</span>
          <span v-if="currentBook.author_former_name" class="book-hero__former"
            >曾用名 {{ currentBook.author_former_name }}</span
          >
        </p>

        <div class="book-hero__stats">
          <span class="book-hero__rate">
            <RateStars :value="currentBook.rate || 0" size="lg" tone="accent" />
            <span v-if="!currentBook.rate" class="book-hero__unrated">未评分</span>
          </span>
          <span v-if="currentBook.word_count" class="book-hero__stat u-num">{{
            $t('ui.words_count', { words: wc2Wan(currentBook.word_count) })
          }}</span>
          <span class="book-hero__stat u-num">{{
            $t('ui.chapters_count', { total: chapterTotal })
          }}</span>
          <span class="book-hero__stat">
            {{ currentBook.is_finished ? $t('ui.finished') : $t('ui.ongoing') }}
          </span>
        </div>

        <p v-if="!currentBook.is_finished && latestParts.chapter" class="book-hero__latest">
          <span class="book-hero__latest-label">{{ $t('chapter.beupto') }}</span>
          <span class="book-hero__latest-chapter u-num">{{ latestParts.chapter }}</span>
          <template v-if="latestParts.title">
            <span class="book-hero__latest-sep" aria-hidden="true">·</span>
            <span class="book-hero__latest-title">{{ latestParts.title }}</span>
          </template>
        </p>

        <div v-if="currentBook.summary" class="book-hero__summary">
          <MarkdownContent
            v-if="currentBook.summary_format === 'markdown'"
            class="book-hero__summary-text"
            :source="currentBook.summary"
          />
          <p v-else class="book-hero__summary-text">{{ currentBook.summary }}</p>
          <p v-if="currentBook.source" class="book-hero__source">
            {{ $t('book.book_source', { source: currentBook.source }) }}
          </p>
        </div>

        <div class="book-hero__actions">
          <el-button
            v-if="continueRoute || firstChapter"
            class="book-hero__read"
            type="primary"
            @click="continueReading"
          >
            <span>{{
              $t(continueRoute ? 'chapter.continue_reading' : 'chapter.start_reading')
            }}</span>
            <span
              v-if="continueRoute?.label"
              class="book-hero__position"
              :title="continueRoute.label"
              >{{ ` · ${continueRoute.label}` }}</span
            >
          </el-button>
          <el-button
            v-if="showBookmarkAction && !compactActions"
            :icon="bookmarkIcon"
            @click="showBookmarks"
          >
            {{ bookmarkLabel }}
          </el-button>
          <el-dropdown
            v-if="ustore.canDownload || ustore.canEdit || (compactActions && showBookmarkAction)"
            trigger="click"
            placement="bottom-end"
          >
            <el-button
              class="book-hero__icon-btn"
              :class="{ 'is-on': editMode }"
              :title="$t('ui.more_actions')"
              :aria-label="$t('ui.more_actions')"
            >
              <el-icon><IconoirMore /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-if="compactActions && showBookmarkAction"
                  :icon="bookmarkIcon"
                  @click="showBookmarks"
                >
                  {{ bookmarkLabel }}
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="ustore.canDownload"
                  :icon="IconoirDownloadCircle"
                  @click="handleDownload"
                  :disabled="downloading"
                >
                  {{ downloading ? $t('ui.downloading') : $t('ui.download_book') }}
                </el-dropdown-item>
                <el-dropdown-item v-if="ustore.canEdit" :icon="IconoirStar" @click="handleRate">
                  {{ $t('book.op_rate') }}
                </el-dropdown-item>
                <template v-if="ustore.canEdit">
                  <el-dropdown-item icon="IconoirEdit" divided @click="handleEditBook">
                    {{ $t('book.btn_edit_book') }}
                  </el-dropdown-item>
                  <el-dropdown-item :icon="IconListCheck" @click="editMode = !editMode">
                    {{ editMode ? $t('ui.finish_managing') : $t('ui.manage_chapters') }}
                  </el-dropdown-item>
                  <el-dropdown-item icon="IconoirMultiplePages" @click="handleVolume">
                    {{ $t('volume.volume_management') }}
                  </el-dropdown-item>
                  <el-dropdown-item
                    v-if="!bookLoading && currentBook.id === bookid && !currentBook.is_finished"
                    icon="IconoirCheckCircled"
                    @click="openFinishDialog(currentBook)"
                  >
                    {{ $t('book.op_finish') }}
                  </el-dropdown-item>
                </template>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <div v-if="bookLoading" class="book-hero__loading" aria-hidden="true">
        <div class="book-hero__loading-cover" />
        <div class="book-hero__loading-body">
          <span class="book-hero__sk book-hero__sk--eyebrow" />
          <span class="book-hero__sk book-hero__sk--title" />
          <span class="book-hero__sk book-hero__sk--author" />
          <span class="book-hero__sk book-hero__sk--stats" />
          <span class="book-hero__sk book-hero__sk--summary" />
          <span class="book-hero__sk book-hero__sk--summary is-short" />
        </div>
      </div>
    </section>

    <section class="toc" :class="{ 'is-loading': bookLoading }">
      <header class="section-head">
        <h2 class="section-title">{{ $t('common.bookindex') }}</h2>
        <p class="section-meta">
          {{ $t('chapter.total', { total: chapterTotal }) }}
          <span class="dot-sep" aria-hidden="true" />
          {{
            currentBook.is_finished
              ? $t('ui.finished')
              : $t('chapter.beupto') + ' ' + (latestParts.chapter || '—')
          }}
        </p>
      </header>

      <div v-if="editMode && ustore.canEdit" class="toc__actions">
        <el-button icon="IconoirAddPage" :disabled="!volumeData.length" @click="handleEdit()">{{
          $t('common.btn_new_chapter')
        }}</el-button>
        <el-button @click="editMode = false">{{ $t('ui.finish_managing') }}</el-button>
      </div>

      <article v-for="(volume, vidx) in volumeData" :key="volume.id || vidx" class="volume">
        <div class="volume__main">
          <!-- 卷标题 + 简介；封面与插画排在简介右侧，没有素材时这一列不存在 -->
          <header class="volume__head" :class="{ 'volume__head--media': hasMedia(volume) }">
            <div class="volume__head-text">
              <div class="volume__title-row">
                <button
                  type="button"
                  class="volume__read"
                  :title="$t('chapter.read_volume_chapters')"
                  @click="handleReadVol(volume)"
                >
                  <IconoirMultiplePages />
                  <span>{{ volumeTitle(volume) }}</span>
                </button>
                <span class="volume__count u-num">
                  {{ chapterData[volume.id]?.length || 0 }} 章
                </span>
              </div>
              <p v-if="volume.summary" class="volume__summary">
                {{ volume.summary }}
              </p>
            </div>

            <VolumeMedia
              v-if="hasMedia(volume)"
              class="volume__media"
              :book-id="currentBook.id"
              :volume-id="volume.id"
              :cover="volume.cover"
              :illustrations="volume.illustrations"
              :cover-title="volumeTitle(volume)"
            />
          </header>

          <div v-if="chapterData[volume.id]?.length" class="chapter-grid">
            <div
              v-for="(chapter, index) in chapterData[volume.id] || []"
              :key="chapter.id || index"
              class="chapter-item"
            >
              <button
                class="chapter-link"
                type="button"
                :title="chapter.title"
                @click="handleRead(chapter.id)"
              >
                {{ subTitle(chapter.title) }}
              </button>
              <span v-if="editMode && ustore.canEdit" class="chapter-tools">
                <button
                  v-if="ustore.canEdit"
                  type="button"
                  class="icon-btn"
                  aria-label="编辑章节"
                  @click="handleEdit(chapter.id)"
                >
                  <IconoirPageEdit />
                </button>
                <button
                  v-if="ustore.canDelete"
                  type="button"
                  class="icon-btn"
                  aria-label="删除章节"
                  @click="handleDelete(index, chapter, volume.id)"
                >
                  <IconoirTrash />
                </button>
              </span>
            </div>
          </div>
          <p v-else class="chapter-empty">{{ $t('ui.volume_empty') }}</p>
        </div>
      </article>

      <EmptyState
        v-if="!volumeData.length"
        :title="$t('ui.toc_empty_title')"
        :desc="$t('ui.toc_empty_desc')"
      >
        <el-button v-if="ustore.canEdit" @click="handleVolume">{{ $t('ui.go_volume') }}</el-button>
      </EmptyState>
    </section>

    <el-backtop />

    <editBookDialog
      v-if="editBookVisible"
      :book="currentBook"
      :dgwidth="dgWidth"
      @hide="editBookVisible = false"
      @update="afterBookUpdated"
      @close-loading="closeLoading"
    />

    <el-drawer
      v-model="bookmarkListOpen"
      header-class="bookmark-drawer-header"
      append-to-body
      :title="$t('bookmark.list')"
      :size="bookmarkDrawerSize"
    >
      <template #header="{ titleId }">
        <h2 :id="titleId" class="bookmark-heading">
          {{ $t('bookmark.list') }}
          <span v-if="bookmarks.length" class="u-num">{{ bookmarks.length }}</span>
        </h2>
      </template>
      <p v-if="bookmarkListLoading" role="status">{{ $t('bookmark.loading') }}</p>
      <p v-else-if="readingUnavailable" role="status">{{ $t('bookmark.load_error') }}</p>
      <ul v-else-if="bookmarks.length" class="bookmark-list">
        <li v-for="bookmark in bookmarks" :key="bookmark.id" class="bookmark-list__item">
          <button
            class="bookmark-list__entry"
            type="button"
            :disabled="!chapterById.has(bookmark.chapterId)"
            @click="openBookmark(bookmark)"
          >
            <strong>{{
              chapterById.get(bookmark.chapterId)?.title ?? bookmark.chapterTitle
            }}</strong>
            <span>{{ bookmark.excerpt }}</span>
            <span v-if="!chapterById.has(bookmark.chapterId)" class="bookmark-list__missing">
              {{ $t('bookmark.chapter_missing') }}
            </span>
          </button>
          <button
            class="icon-btn"
            type="button"
            :aria-label="$t('bookmark.remove')"
            :title="$t('bookmark.remove')"
            @click="removeBookmark(bookmark.id)"
          >
            <IconoirTrash />
          </button>
        </li>
      </ul>
      <div v-else class="bookmark-empty">
        <IconBookmark aria-hidden="true" />
        <p>{{ $t('bookmark.empty') }}</p>
      </div>
    </el-drawer>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onActivated, onDeactivated, reactive, ref, watch } from 'vue';
  import { useEventListener, useMediaQuery } from '@vueuse/core';
  import { ElMessage, ElMessageBox } from 'element-plus';
  import { BookService } from '~/http';
  import { Book, Chapter, Volume, displayVolumeTitle, setBookInfo, wc2Wan } from '~/models';
  import { dialogWidth, intval, openFinishDialog, openRateDialog, splitAuthors } from '~/utils';
  import { useOptionsStore, useUserStore } from '~/stores';
  import { _t } from '~/locales';
  import MarkdownContent from './MarkdownContent.vue';
  import BookCover from '~/components/ui/BookCover.vue';
  import RateStars from '~/components/ui/RateStars.vue';
  import EmptyState from '~/components/ui/EmptyState.vue';
  import VolumeMedia from '~/components/ui/VolumeMedia.vue';
  import type { Bookmark } from '~/composables/bookmarks';
  import { useBookReading } from '~/composables/bookReading';
  import IconoirDownloadCircle from '~icons/tabler/download';
  import IconBookmark from '~icons/tabler/bookmark';
  import IconBookmarkFilled from '~icons/tabler/bookmark-filled';
  import IconListCheck from '~icons/tabler/list-check';
  import IconoirStar from '~icons/tabler/star';

  const gostore = useOptionsStore();
  const ustore = useUserStore();
  gostore.headerIndex = 'book';

  const router = useRouter();
  const route = useRoute();
  const bookid = ref(0);

  // 加载动画
  const fsLoading = ref(false);
  const openLoading = () => {
    fsLoading.value = true;
  };
  const closeLoading = () => {
    fsLoading.value = false;
  };

  const editMode = ref(false);
  // 调整页面宽度
  const screenWidth = computed(() => gostore.clientWidth);

  // 当前操作的
  const currentBook: Book = reactive({
    id: 0,
    category_id: '',
    title: '',
    author: '',
    author_former_name: '',
    summary: '',
    source: '',
    cover: '',
  });

  const category = computed(() =>
    currentBook.category_id ? gostore.categoryMap[currentBook.category_id] : '',
  );

  // 多作者（“紫狂×弄玉”）点单个名字时，用作者名去图书列表筛选
  const authorUrl = (name: string) => {
    return '/?sm=author&q=' + encodeURIComponent(name);
  };

  // 缩短字数过长的标题
  const subTitle = (title: string, len = 24) => {
    if (screenWidth.value <= 992) {
      len = 18;
    }

    return title.length > len ? title.substring(0, len) + '…' : title;
  };

  const volumeTitle = (volume: Volume) => displayVolumeTitle(volume.title, currentBook.title);

  // 该卷是否有封面或插画：没有就完全不渲染右侧素材列，不留空白
  const hasMedia = (volume: Volume) => !!volume.cover || !!volume.illustrations?.length;

  // ***************** 编辑图书 ***************** //
  const editBookDialog = defineAsyncComponent(() => import('./EditBookDialog.vue'));
  const editBookVisible = ref(false);
  const dgWidth = computed(() => dialogWidth(gostore.clientWidth));

  // 更新图书信息
  const afterBookUpdated = (book: Book) => {
    setBookInfo(currentBook, book);
  };

  // 编辑图书
  const handleEditBook = () => {
    openLoading();
    editBookVisible.value = true;
  };

  // ***************** 评分 ***************** //
  // 与列表页共用同一个评分弹窗；确定后评分已写回 currentBook，页面无需重新加载
  const handleRate = () => {
    openRateDialog(currentBook);
  };

  // ***************** 下载图书 ***************** //
  const downloading = ref(false);
  const handleDownload = () => {
    ElMessageBox.confirm(
      _t('chapter.confirm_download_chapter', { title: currentBook.title }),
      currentBook.title,
      {
        buttonSize: 'small',
        showClose: false,
        confirmButtonText: _t('common.btn_download'),
        cancelButtonText: _t('common.btn_cancel'),
        type: 'info',
      },
    )
      .then(async () => {
        downloading.value = true;

        ElMessage.info(_t('book.start_downloading'));

        const filename = currentBook.title + '.zip';

        try {
          await BookService.download({ id: bookid.value }, filename);

          ElMessage.success(_t('book.book_downloaded_ok', { title: filename }));
        } catch (err: any) {
          ElMessage.error(_t('book.book_downloaded_error', { err: err.msg || err }));
        } finally {
          downloading.value = false;
        }
      })
      .catch(() => {
        // 放弃下载
      });
  };

  // ***************** 删除章节 ***************** //
  const handleDelete = (index: number, row: Chapter, volumeid: number) => {
    ElMessageBox.confirm(
      _t('chapter.confirm_delete_chapter', { title: row.title }),
      currentBook.title,
      {
        buttonSize: 'small',
        showClose: false,
        confirmButtonText: _t('common.btn_delete'),
        confirmButtonClass: 'ep-button--danger',
        cancelButtonText: _t('common.btn_cancel'),
        type: 'warning',
      },
    )
      .then(() => {
        BookService.deleteChapter({ book_id: bookid.value, id: row.id })
          .then(() => {
            chapterData[volumeid].splice(index, 1);
            ElMessage.success(_t('chapter.chapter_deleted_ok'));
          })
          .catch((err) => {
            ElMessage.error('CHAPERR: ' + _t('common.deleted_error', { err: err.msg }));
          });
      })
      .catch(() => {
        // 不删除
      });
  };

  // 编辑章节
  const handleEdit = (chapterid = 0) => {
    router.push({
      name: 'editchapter',
      params: { book_id: bookid.value, chapter_id: chapterid },
    });
  };

  // 阅读某章节
  const handleRead = (chapterid: number) => {
    router.push({
      name: 'bookchapters',
      params: { book_id: bookid.value, chapter_id: chapterid },
    });
  };

  // 读当前卷
  const handleReadVol = (vol: Volume) => {
    router.push({
      name: 'volumechapters',
      params: { book_id: currentBook.id, volume_id: vol.id },
    });
  };

  // 卷管理
  const handleVolume = () => {
    router.push({ name: 'bookvolumes', params: { book_id: bookid.value } });
  };

  // ***************** 章节 ***************** //
  const chapterData = reactive<Record<string, Chapter[]>>({});
  const volumeData: Volume[] = reactive([]);
  const chapterById = computed(
    () =>
      new Map(
        Object.values(chapterData)
          .flat()
          .map((chapter) => [chapter.id, chapter]),
      ),
  );
  const {
    bookmarks,
    position: lastPosition,
    refresh: refreshReading,
    reset: resetReading,
    unavailable: readingUnavailable,
    remove,
  } = useBookReading(bookid);
  const compactActions = useMediaQuery('(max-width: 640px)');
  const showBookmarkAction = computed(() => !bookLoading.value && !!ustore.user?.id);
  const bookmarkIcon = computed(() => (bookmarks.value.length ? IconBookmarkFilled : IconBookmark));
  const bookmarkLabel = computed(() =>
    bookmarks.value.length
      ? `${_t('bookmark.list')} ${bookmarks.value.length}`
      : _t('bookmark.list'),
  );
  const bookmarkListOpen = ref(false);
  const bookmarkListLoading = ref(false);
  const narrowBookmarkDrawer = useMediaQuery('(max-width: 600px)');
  const bookmarkDrawerSize = computed(() => (narrowBookmarkDrawer.value ? '100%' : '480px'));

  async function showBookmarks() {
    bookmarkListOpen.value = true;
    bookmarkListLoading.value = true;
    await refreshReading();
    bookmarkListLoading.value = false;
  }

  async function continueReading() {
    await refreshReading();
    if (route.name !== 'bookindex') return;
    if (continueRoute.value) router.push(continueRoute.value.route);
    else if (firstChapter.value) handleRead(firstChapter.value.id);
  }

  function openBookmark(bookmark: Bookmark) {
    bookmarkListOpen.value = false;
    router.push({
      name: 'bookchapters',
      params: { book_id: bookid.value, chapter_id: bookmark.chapterId },
      query: { bookmark: String(bookmark.id) },
    });
  }

  async function removeBookmark(id: number) {
    try {
      await remove(id);
    } catch {
      ElMessage.error(_t('bookmark.storage_error'));
    }
  }

  const chapterTotal = computed(() =>
    Object.values(chapterData).reduce((sum, list) => sum + (list?.length || 0), 0),
  );

  // 不同卷可能都有“后记”，同名时取最近添加的章节。
  const latestVolumeTitle = computed(() => {
    if (volumeData.length < 2 || !currentBook.latest) return '';

    let latestId = 0;
    let title = '';
    for (const volume of volumeData) {
      const match = chapterData[volume.id]?.findLast((item) => item.title === currentBook.latest);
      if (match && match.id > latestId) {
        latestId = match.id;
        title = volumeTitle(volume);
      }
    }
    return title;
  });

  // 把 “第50章 乱战（3）” 拆成章节号与标题，避免整串挤在一起
  const latestParts = computed(() => {
    const raw = (currentBook.latest || '').replace(/\u3000/g, ' ').trim();

    if (!raw) {
      return { chapter: '', title: '' };
    }

    const idx = raw.search(/[章回]/);
    const chapter = idx === -1 ? raw : raw.slice(0, idx + 1);
    return {
      chapter: [latestVolumeTitle.value, chapter].filter(Boolean).join(' · '),
      title: raw
        .slice(chapter.length)
        .replace(/^[\s:：·、,，.。]+/, '')
        .trim(),
    };
  });

  // 切换图书时先用骨架盖住旧封面，避免上一本的封面闪一下
  const bookLoading = ref(true);

  const firstChapter = computed(() => {
    if (bookLoading.value || currentBook.id !== bookid.value) return;
    for (const volume of volumeData) {
      const first = chapterData[volume.id]?.[0];
      if (first) return first;
    }
    return undefined;
  });

  const continueRoute = computed(() => {
    const position = lastPosition.value;
    if (!position || bookLoading.value || currentBook.id !== bookid.value) return;

    const book_id = bookid.value;
    const query = { resume: '1' };
    if (position.kind === 'volume') {
      const volume = volumeData.find((item) => item.id === position.id);
      if (!volume) return;
      return {
        label: volumeTitle(volume),
        route: { name: 'volumechapters', params: { book_id, volume_id: volume.id }, query },
      };
    }
    const chapter = chapterById.value.get(position.id);
    if (!chapter) return;
    return {
      label:
        chapter.title.match(/^第[^章回折節节話话\s]{1,12}[章回折節节話话]/)?.[0] || chapter.title,
      route: { name: 'bookchapters', params: { book_id, chapter_id: chapter.id }, query },
    };
  });
  watch(
    [bookid, () => ustore.user?.id],
    () => {
      editMode.value = false;
      resetReading();
      if (route.name === 'bookindex') void refreshReading();
    },
    { flush: 'sync' },
  );
  useEventListener(document, 'visibilitychange', () => {
    if (!document.hidden && route.name === 'bookindex') void refreshReading();
  });

  // 同一本书的重复请求（onMounted + onActivated）只发一次；
  // 切换图书时用递增序号丢弃过期响应。
  const requestingBookId = ref(0);
  let chaptersSeq = 0;

  const getChapters = (id: number) => {
    if (requestingBookId.value === id) {
      return;
    }

    const seq = ++chaptersSeq;
    requestingBookId.value = id;
    bookid.value = id;
    bookLoading.value = true;

    // 先撤掉上一本的封面；骨架会盖住整个 hero，避免旧图残留一帧
    if (currentBook.id && currentBook.id !== id) {
      currentBook.cover = '';
    }

    BookService.getChapters({ book_id: id })
      .then((resp) => {
        if (seq !== chaptersSeq) {
          return;
        }

        setBookInfo(currentBook, resp.data.book);

        // 先清空旧数据，避免切到无卷的书时残留上一本的目录
        volumeData.length = 0;
        Object.keys(chapterData).forEach((key) => delete chapterData[key]);

        if (resp.data.volumes.length === 1 && resp.data.volumes[0].id === 0) {
          ElMessage.error('CHAPERR：' + _t('chapter.add_volume_first'));

          return;
        }

        volumeData.push(...resp.data.volumes);

        for (const i in resp.data.items) {
          if (resp.data.items[i]) {
            chapterData[i] = resp.data.items[i];
          }
        }
      })
      .catch((err) => {
        if (seq !== chaptersSeq) {
          return;
        }

        ElMessage.error('CHAPERR: ' + (err.msg || err));
      })
      .finally(() => {
        if (seq === chaptersSeq) {
          requestingBookId.value = 0;
          bookLoading.value = false;
        }
      });
  };

  // 记录滚动位置
  const scrollTop = ref(0);
  const recordScroll = () => {
    scrollTop.value = window.scrollY || document.documentElement.scrollTop;
  };

  // 恢复滚动
  const restoreScroll = () => {
    if (route.meta.keepScroll) {
      window.scrollTo({ top: scrollTop.value });
    } else {
      window.scrollTo({ top: 0 });
    }
  };

  onActivated(() => {
    // keep-alive 组件首次挂载时也会触发 activated，
    // 因此这里不再重复 onMounted 中的请求。
    const previousBookId = bookid.value;
    const activeBookId = intval(route.params.book_id);
    if (!route.meta.keepAlive || currentBook.id !== activeBookId) {
      getChapters(activeBookId);
    } else if (gostore.book && gostore.book.id === bookid.value) {
      // 从卷管理等页面返回：只同步可能改过的封面/简介，目录数据沿用缓存
      setBookInfo(currentBook, gostore.book);
    }
    if (bookid.value === previousBookId) void refreshReading();
    restoreScroll();
  });

  onDeactivated(() => {
    bookmarkListOpen.value = false;
    recordScroll();
  });

  watch(
    () => route.params.book_id,
    (newBookId, oldBookId) => {
      if (newBookId && newBookId !== oldBookId && !route.meta.keepAlive) {
        getChapters(intval(newBookId as string));
      }
    },
  );
</script>

<script lang="ts">
  export default {
    name: 'BookDirectory',
  };
</script>

<style scoped>
  .book-hero {
    position: relative;
    display: grid;
    grid-template-columns: 232px minmax(0, 1fr);
    gap: 44px;
    align-items: start;
    padding: 12px 0 40px;
  }

  .book-hero__body {
    min-width: 0;
  }

  .book-hero__loading {
    position: absolute;
    inset: 0;
    z-index: 3;
    display: grid;
    grid-template-columns: 232px minmax(0, 1fr);
    gap: 44px;
    padding: 12px 0 40px;
    background: var(--app-page);
  }

  .book-hero__loading-cover {
    width: 100%;
    max-width: 232px;
    aspect-ratio: 3 / 4;
    background: var(--app-raised);
    border-radius: 4px 10px 10px 4px;
  }

  .book-hero__loading-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 10px;
  }

  .book-hero__sk {
    display: block;
    width: 100%;
    height: 12px;
    background: var(--app-raised);
    border-radius: 4px;
  }

  .book-hero__sk--eyebrow {
    width: 88px;
    height: 11px;
  }

  .book-hero__sk--title {
    width: 58%;
    height: 34px;
    margin-top: 8px;
  }

  .book-hero__sk--author {
    width: 120px;
    height: 14px;
  }

  .book-hero__sk--stats {
    width: 66%;
    height: 14px;
    margin-top: 4px;
  }

  .book-hero__sk--summary {
    max-width: 560px;
    margin-top: 10px;
  }

  .book-hero__sk--summary.is-short {
    width: 72%;
    margin-top: 0;
  }

  .book-hero__eyebrow {
    margin: 0 0 10px;
    font-size: 12px;
    color: var(--app-ink-3);
    letter-spacing: 0.04em;
  }

  .book-hero__title {
    margin: 0;
    font-family: var(--app-font-serif);
    font-size: 36px;
    font-weight: 500;
    line-height: 1.2;
    color: var(--app-ink);
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }

  .book-hero__author {
    margin: 10px 0 0;
    font-size: 14px;
    color: var(--app-ink-2);
  }

  .book-hero__author-link {
    color: inherit;
    transition: color 0.15s var(--app-ease);
  }

  .book-hero__author-link:hover {
    color: var(--app-accent-ink);
  }

  .book-hero__former {
    margin-left: 10px;
    font-size: 12px;
    color: var(--app-ink-3);
  }

  .book-hero__stats {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 18px;
    align-items: center;
    margin-top: 18px;
    font-size: 12.5px;
    color: var(--app-ink-3);
  }

  .book-hero__rate {
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }

  .book-hero__unrated {
    font-size: 11.5px;
    color: var(--app-ink-3);
  }

  .book-hero__latest {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: baseline;
    margin: 10px 0 0;
    font-size: 12.5px;
    line-height: 1.6;
    color: var(--app-ink-2);
  }

  .book-hero__latest-label {
    color: var(--app-ink-3);
  }

  .book-hero__latest-chapter {
    color: var(--app-ink-2);
  }

  .book-hero__latest-sep {
    color: var(--app-ink-3);
  }

  .book-hero__latest-title {
    max-width: 62ch;
    color: var(--app-ink-3);
  }

  .book-hero__summary {
    max-width: 62ch;
    margin-top: 20px;
  }

  .book-hero__summary-text {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.85;
    color: var(--app-ink-2);
    overflow-wrap: anywhere;
  }

  p.book-hero__summary-text {
    white-space: pre-wrap;
  }

  .book-hero__summary-text :deep(> :first-child) {
    margin-top: 0;
  }

  .book-hero__summary-text :deep(> :last-child) {
    margin-bottom: 0;
  }

  .book-hero__source {
    margin: 10px 0 0;
    font-size: 12px;
    color: var(--app-ink-3);
    word-break: break-all;
  }

  .book-hero__actions {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 24px;
  }

  :global(.ep-drawer__header.bookmark-drawer-header) {
    padding: 18px 20px;
    margin: 0;
    border-bottom: 1px solid var(--app-line);
  }

  .bookmark-heading {
    display: flex;
    gap: 10px;
    align-items: center;
    margin: 0;
    font-family: var(--app-font-serif);
    font-size: 20px;
    color: var(--app-ink);
  }

  .bookmark-heading span {
    padding: 2px 8px;
    font: 500 12px/1.5 var(--app-font-ui);
    color: var(--app-accent-ink);
    background: var(--app-accent-soft);
    border-radius: 12px;
  }

  .bookmark-empty {
    display: grid;
    gap: 16px;
    justify-items: center;
    padding: clamp(48px, 20vh, 180px) 20px 32px;
    color: var(--app-ink-2);
    text-align: center;
  }

  .bookmark-empty svg {
    box-sizing: content-box;
    width: 28px;
    height: 28px;
    padding: 16px;
    color: var(--app-accent-ink);
    background: var(--app-accent-soft);
    border-radius: 50%;
    stroke-width: 1.5;
  }

  .bookmark-empty p {
    margin: 0;
  }

  .bookmark-list {
    display: grid;
    gap: 12px;
    padding: 20px;
    margin: 0;
    list-style: none;
  }

  .bookmark-list__item {
    display: flex;
    gap: 8px;
    align-items: center;
    padding-inline-end: 8px;
    border: 1px solid var(--app-line);
    border-radius: 6px;
  }

  .bookmark-list__entry {
    display: grid;
    flex: 1;
    gap: 4px;
    min-width: 0;
    padding: 14px;
    font: inherit;
    line-height: 1.65;
    color: var(--app-ink);
    text-align: start;
    overflow-wrap: anywhere;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: 6px;
  }

  .bookmark-list__entry:enabled:hover strong {
    color: var(--app-accent-ink);
  }

  .bookmark-list__entry:disabled {
    cursor: default;
  }

  .bookmark-list__entry span {
    color: var(--app-ink-2);
  }

  .bookmark-list__entry .bookmark-list__missing {
    font-size: 0.85em;
    color: var(--app-ink-3);
  }

  .book-hero__read,
  .book-hero__read :deep(> span) {
    min-width: 0;
  }

  .book-hero__position {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: pre;
  }

  .toc__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 16px;
  }

  .book-hero__actions > .ep-button + .ep-button {
    margin-left: 0;
  }

  .book-hero__icon-btn {
    aspect-ratio: 1;
    padding: 0;
  }

  .book-hero__icon-btn.is-on {
    color: var(--app-accent-ink);
    background: var(--app-accent-soft);
    border-color: var(--app-accent-line);
  }

  .toc.is-loading {
    visibility: hidden;
  }

  .volume {
    padding: 18px 0 26px;
    border-top: 1px solid var(--app-line);
  }

  /* 标题+简介在左，封面与插画在右；没有素材时只有一列 */
  .volume__head {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px 20px;
    margin-bottom: 8px;
  }

  .volume__head--media {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .volume__head-text {
    min-width: 0;
  }

  .volume__media {
    align-self: start;
  }

  .volume__main {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .volume__title-row {
    display: flex;
    gap: 10px;
    align-items: center;
    min-height: 30px;
  }

  .volume__read {
    display: inline-flex;
    gap: 7px;
    align-items: center;
    padding: 4px 0;
    font-family: var(--app-font-serif);
    font-size: 17px;
    font-weight: 500;
    color: var(--app-ink);
    letter-spacing: 0.01em;
    cursor: pointer;
    background: transparent;
    border: 0;
    transition: color 0.15s var(--app-ease);
  }

  .volume__read svg {
    width: 16px;
    height: 16px;
    color: var(--app-ink-3);
  }

  .volume__read:hover {
    color: var(--app-accent-ink);
  }

  .volume__count {
    font-size: 11.5px;
    color: var(--app-ink-3);
  }

  .volume__summary {
    /* 不限行宽：卷简介一般很短，铺满正文列后与下方章节网格的右边缘对齐 */
    margin: 4px 0 0;
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--app-ink-3);
    white-space: pre-wrap;
  }

  .chapter-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(212px, 1fr));
    gap: 2px 12px;
    margin-top: 6px;
  }

  .chapter-item {
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    border-radius: 7px;
    transition: background-color 0.12s var(--app-ease);
  }

  .chapter-item:hover {
    background: var(--app-raised);
  }

  .chapter-link {
    flex: 1 1 auto;
    min-width: 0;
    height: 34px;
    padding: 0 8px;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: var(--app-font-ui);
    font-size: 13px;
    color: var(--app-ink-2);
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
    background: transparent;
    border: 0;
    transition: color 0.12s var(--app-ease);
  }

  .chapter-item:hover .chapter-link {
    color: var(--app-ink);
  }

  .chapter-tools {
    display: inline-flex;
    gap: 0;
    padding-right: 4px;
  }

  .chapter-tools .icon-btn {
    width: 26px;
    height: 26px;
  }

  .chapter-tools .icon-btn svg {
    width: 14px;
    height: 14px;
  }

  .chapter-empty {
    margin: 8px 0 0;
    font-size: 12.5px;
    color: var(--app-ink-3);
  }

  @media (width <= 900px) {
    .book-hero {
      grid-template-columns: 156px minmax(0, 1fr);
      gap: 24px;
      padding-top: 4px;
    }

    .book-hero__title {
      font-size: 27px;
    }

    .book-hero__loading {
      grid-template-columns: 156px minmax(0, 1fr);
      gap: 24px;
      padding-top: 4px;
    }

    .book-hero__loading-cover {
      max-width: 156px;
    }

    .book-hero__actions {
      margin-top: 18px;
    }

    /* 窄屏时素材列放到简介下方，避免把文字挤得太窄 */
    .volume__head--media {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (width <= 640px) {
    .book-hero__read {
      flex: 1;
    }

    .book-hero {
      grid-template-columns: minmax(0, 1fr);
      gap: 18px;
      padding-bottom: 28px;
    }

    .book-cover {
      max-width: 132px;
    }

    .book-hero__loading {
      grid-template-columns: minmax(0, 1fr);
      gap: 18px;
      padding-bottom: 28px;
    }

    .book-hero__loading-cover {
      max-width: 132px;
    }

    .book-hero__title {
      font-size: 25px;
    }

    .chapter-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
