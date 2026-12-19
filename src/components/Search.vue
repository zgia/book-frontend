<template>
  <div class="app-page search-page">
    <header class="page-head">
      <div>
        <h1 class="page-title">{{ $t('search.search') }}</h1>
        <p v-if="query" class="page-sub">
          {{ $t('ui.results_count', { total: resultData.length }) }}
          <span class="dot-sep" aria-hidden="true" />
          {{ $t('ui.contains', { q: query }) }}
          <template v-if="searchForm.book_id && currentBook.title">
            <span class="dot-sep" aria-hidden="true" />
            {{ $t('ui.in_book', { title: currentBook.title }) }}
          </template>
        </p>
        <p v-else class="page-sub">{{ $t('ui.search_hint') }}</p>
      </div>
    </header>

    <form class="search-form" role="search" @submit.prevent="submitForm()">
      <div class="search-form__row">
        <el-input
          v-model.trim="searchForm.q"
          size="large"
          clearable
          :placeholder="$t('search.content_input_placeholder')"
          @keyup.enter="submitForm()"
        >
          <template #append>
            <el-button
              icon="IconoirSearch"
              :aria-label="$t('common.btn_search')"
              @click="submitForm()"
            />
          </template>
        </el-input>
      </div>
      <el-checkbox
        v-if="showSearchInBook"
        v-model="inbook"
        :label="searchInBookLabel"
        class="search-form__check"
      />
    </form>

    <div v-if="showSkeleton" class="result-list" aria-hidden="true">
      <div v-for="i in 3" :key="i" class="result-skeleton">
        <div class="result-skeleton__title" />
        <div class="result-skeleton__meta" />
        <div class="result-skeleton__line" />
        <div class="result-skeleton__line result-skeleton__line--short" />
      </div>
    </div>

    <EmptyState
      v-else-if="notFound"
      :title="$t('ui.search_empty_title')"
      :desc="$t('ui.search_empty_desc', { q: searchForm.q })"
    >
      <el-button @click="clearQuery">{{ $t('ui.clear_query') }}</el-button>
    </EmptyState>

    <EmptyState
      v-else-if="!query && !resultData.length"
      :title="$t('ui.search_start_title')"
      :desc="$t('ui.search_start_desc')"
    />

    <ul v-else class="result-list">
      <li
        v-for="(result, index) in resultData"
        :key="`${result.chapter_id}-${index}`"
        class="result"
      >
        <div class="result__head">
          <router-link :to="chapterUrl(result)" class="result__title">{{
            result.chapter_title
          }}</router-link>
          <p class="result__meta">
            <template v-if="splitAuthors(result.author).length">
              <template v-for="(name, i) in splitAuthors(result.author)" :key="`${name}-${i}`">
                <span v-if="i" class="author-sep" aria-hidden="true">×</span>
                <router-link :to="authorUrl(name)" class="result__link">{{ name }}</router-link>
              </template>
            </template>
            <span v-else>{{ $t('book.unkown_author') }}</span>
            <span class="dot-sep" aria-hidden="true" />
            <router-link :to="bookUrl(result)" class="result__link">{{
              result.bookTitle
            }}</router-link>
            <template v-if="showVolTitle(result)">
              <span class="dot-sep" aria-hidden="true" />
              <router-link :to="volchaUrl(result)" class="result__link">{{
                result.volume_title
              }}</router-link>
            </template>
          </p>
        </div>
        <p class="result__excerpt" v-html="colorWords(result.content)" />
      </li>
    </ul>

    <el-backtop />
  </div>
</template>
<script lang="ts" setup>
  import { computed, onMounted } from 'vue';
  import { onBeforeRouteUpdate } from 'vue-router';
  import { ElMessage } from 'element-plus';
  import { BookService } from '~/http';
  import { SearchResult, Book } from '~/models';
  import { useOptionsStore } from '~/stores';
  import { escapeHtml, intval, isEmpty, splitAuthors } from '~/utils';
  import { _t } from '~/locales';
  import EmptyState from '~/components/ui/EmptyState.vue';

  const gostore = useOptionsStore();
  gostore.headerIndex = 'searchinbook';

  const currentBook: Book = reactive({
    id: 0,
    title: '',
  });

  const router = useRouter();
  const route = useRoute();

  // 是否显示“在xxx中搜索”
  const showSearchInBook = ref(true);
  const searchInBookLabel = computed(() => {
    return _t('search.search_in_book', { title: currentBook.title });
  });
  // 显示搜索结果前的骨架屏
  const showSkeleton = ref(true);
  // 搜索
  const notFound = ref(false);
  const searchForm = reactive({ q: '', book_id: 0 });
  const inbook = ref(true);

  const query = computed(() => searchForm.q);

  const submitForm = () => {
    if (isEmpty(searchForm.q)) {
      ElMessage.warning(_t('search.query_is_empty'));
      return;
    }

    handleSearch();
  };

  onBeforeRouteUpdate(async (to, from) => {
    if (!from.query.q) {
      from.query.q = '';
    }

    if (to.query.q !== from.query.q || to.query.book_id !== from.query.book_id) {
      searchForm.q = to.query.q?.toString() ?? '';
      searchForm.book_id = intval(to.query.book_id?.toString());

      searchBooks();
    }
  });

  // 从页头搜索框跳转到搜索页；或者浏览器直接输入URL
  const bookid = intval(route.query.book_id);
  // 用于导航栏后退按钮
  if (!bookid) {
    gostore.book = { id: 0, title: '' };

    // 是否显示“在xxx中搜索”
    showSearchInBook.value = false;

    gostore.headerIndex = 'search';
  }

  // 点击搜索按钮
  const handleSearch = () => {
    if (isEmpty(searchForm.q)) {
      return;
    }

    // 是否搜索某本图书中的内容
    searchForm.book_id = inbook.value ? bookid : 0;

    router.push({ name: 'search', query: searchForm });
  };

  // 搜索结果中的各种URL
  const bookUrl = (result: SearchResult) => {
    return '/book/' + result.book_id + '/index';
  };
  // 多作者时点单个名字，用作者名去图书列表筛选
  const authorUrl = (name: string) => {
    return '/?sm=author&q=' + encodeURIComponent(name);
  };
  const chapterUrl = (result: SearchResult) => {
    return '/book/' + result.book_id + '/chapter/' + result.chapter_id;
  };
  const volchaUrl = (result: SearchResult) => {
    return '/book/' + result.book_id + '/volcha/' + result.volume_id;
  };

  const showVolTitle = (result: SearchResult) => {
    return result.bookTitle !== result.volume_title;
  };

  // 高亮搜索关键字
  // 先转义内容与关键字，再拼接高亮标签，避免把用户输入当作 HTML 执行
  const colorWords = (words: string) => {
    const text = escapeHtml(words).replaceAll('　', '');
    const keyword = escapeHtml(searchForm.q);

    if (!keyword) {
      return text;
    }

    return text.split(keyword).join(`<mark class="result__mark">${keyword}</mark>`);
  };

  const clearQuery = () => {
    searchForm.q = '';
    notFound.value = false;
    resultData.length = 0;
    router.push({ name: 'search' });
  };

  const getBook = (bookid: number) => {
    BookService.getBook({ id: bookid })
      .then((resp) => {
        currentBook.title = resp.data.title;
        currentBook.id = resp.data.id;

        if (!gostore.book) {
          gostore.book = currentBook;
        }
      })
      .catch((err) => {
        ElMessage.error('CHAPBOOKERR: ' + (err.msg || err));
      });
  };

  // ***************** 列表 ***************** //
  const resultData: SearchResult[] = reactive([]);
  let searchSeq = 0;

  const searchBooks = () => {
    const seq = ++searchSeq;
    resultData.length = 0;
    notFound.value = false;

    if (!searchForm.q) {
      showSkeleton.value = false;
      return;
    }

    inbook.value = searchForm.book_id ? true : false;
    showSkeleton.value = true;

    BookService.search(searchForm)
      .then((resp) => {
        if (seq !== searchSeq) {
          return;
        }

        // 后端返回空数组（[]）而不是 null，不能只判断 !resp.data
        if (!resp.data || resp.data.length === 0) {
          notFound.value = true;
        } else {
          notFound.value = false;
          resultData.push(...resp.data);
        }
      })
      .catch((err) => {
        if (seq !== searchSeq) {
          return;
        }

        ElMessage.error('SEARCHERR: ' + (err.msg || err));
      })
      .finally(() => {
        if (seq === searchSeq) {
          showSkeleton.value = false;
        }
      });
  };

  if (gostore.book && gostore.book.id === bookid) {
    currentBook.id = gostore.book.id;
    currentBook.title = gostore.book.title;
  } else if (bookid) {
    getBook(bookid);
  }

  onMounted(() => {
    const { q, book_id: bookid = 0 } = router.currentRoute.value.query;

    searchForm.q = q?.toString() || '';
    searchForm.book_id = intval(bookid);

    searchBooks();
  });
</script>
<style scoped>
  .search-page {
    max-width: 1040px;
  }

  .search-form {
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-width: 720px;
    margin-bottom: 28px;
  }

  .search-form__row {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .search-form__row :deep(.ep-input) {
    flex: 1 1 auto;
  }

  .search-form__row :deep(.ep-input-group__append) {
    background: var(--app-action);
    border-radius: 0 8px 8px 0;
    box-shadow: none;
  }

  .search-form__row :deep(.ep-input-group__append:hover) {
    background: var(--app-action-hover);
  }

  .search-form__row :deep(.ep-input-group__append .ep-button) {
    /* Element Plus 2.14 给 input-group 内的按钮加了 flex: 1，
       会把追加盒撑宽、挤掉输入框宽度，这里固定为内容宽度。 */
    flex: 0 0 auto;
    height: 100%;
    padding: 0 18px;
    color: var(--app-on-ink);
  }

  .search-form__row :deep(.ep-input-group__append .ep-button:hover) {
    color: var(--app-on-ink);
    background: transparent;
  }

  .search-form__check {
    height: 20px;
  }

  .result-list {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .result {
    padding: 22px 0;
    border-top: 1px solid var(--app-line);
  }

  .result:first-child {
    border-top-color: var(--app-line-2);
  }

  .result__head {
    display: flex;
    gap: 16px;
    align-items: baseline;
    justify-content: space-between;
  }

  .result__title {
    font-family: var(--app-font-serif);
    font-size: 17px;
    font-weight: 500;
    line-height: 1.5;
    color: var(--app-ink);
    letter-spacing: 0.01em;
    transition: color 0.15s var(--app-ease);
  }

  .result__title:hover {
    color: var(--app-accent-ink);
  }

  .result__meta {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0;
    align-items: center;
    margin: 0;
    font-size: 11.5px;
    color: var(--app-ink-3);
    white-space: nowrap;
  }

  .result__link {
    color: var(--app-ink-3);
    transition: color 0.15s var(--app-ease);
  }

  .result__link:hover {
    color: var(--app-ink);
  }

  .result__excerpt {
    display: -webkit-box;
    max-width: 860px;
    margin: 6px 0 0;
    overflow: hidden;
    -webkit-line-clamp: 3;
    font-size: 13.5px;
    line-height: 1.8;
    color: var(--app-ink-2);
    -webkit-box-orient: vertical;
  }

  .result__excerpt :deep(mark),
  .result__excerpt :deep(.result__mark) {
    padding: 0 2px;
    color: var(--app-accent-ink);
    background: var(--app-accent-soft);
    border-radius: 3px;
  }

  .result-skeleton {
    padding: 22px 0;
    border-top: 1px solid var(--app-line);
  }

  .result-skeleton__title {
    width: 34%;
    height: 18px;
    background: var(--app-raised);
    border-radius: 4px;
  }

  .result-skeleton__meta {
    width: 22%;
    height: 12px;
    margin-top: 10px;
    background: var(--app-raised);
    border-radius: 4px;
  }

  .result-skeleton__line {
    width: 100%;
    height: 12px;
    margin-top: 14px;
    background: var(--app-raised);
    border-radius: 4px;
  }

  .result-skeleton__line--short {
    width: 64%;
    margin-top: 8px;
  }

  @media (width <= 860px) {
    .result__head {
      flex-direction: column;
      gap: 4px;
    }
  }

  @media (width <= 640px) {
    .result__head {
      flex-direction: column;
      gap: 4px;
    }

    .result__excerpt {
      max-width: none;
    }

    .result__meta {
      white-space: normal;
    }
  }
</style>
