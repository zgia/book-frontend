<template>
  <div class="app-page">
    <header class="page-head">
      <div class="page-head__main">
        <h1 class="page-title">{{ pageTitle }}</h1>
        <p class="page-sub">
          {{ $t('ui.books_count', { total }) }}
          <template v-if="filterHint">
            <span class="dot-sep" aria-hidden="true" />
            <span>{{ filterHint }}</span>
          </template>
        </p>
      </div>
      <div class="page-head__actions">
        <el-button v-if="isFiltered" @click="resetFilters">{{ $t('ui.clear_filters') }}</el-button>
      </div>
    </header>

    <el-table
      v-loading="fsLoading"
      ref="tableRef"
      :data="bookData"
      :highlight-current-row="true"
      :default-sort="defaultSort"
      @sort-change="handleSortChange"
      @filter-change="handleRateFilterChange"
    >
      <el-table-column label="ID" width="64" prop="id" :sort-orders="sortOrders" sortable="custom">
        <template #default="scope">
          <span class="book-id u-mono">{{ scope.row.id }}</span>
        </template>
      </el-table-column>

      <el-table-column :label="$t('book.title')" min-width="240">
        <template #default="scope">
          <div class="book-cell">
            <router-link
              :to="bookUrl(scope.row)"
              class="book-link"
              :title="scope.row.summary || scope.row.title"
              >{{ scope.row.title }}</router-link
            >
            <span v-if="scope.row.alias" class="book-alias">{{ scope.row.alias }}</span>
          </div>
        </template>
      </el-table-column>

      <el-table-column
        :label="$t('book.rate')"
        width="96"
        v-if="showRate"
        prop="rate"
        column-key="rate"
        :filters="rateFilters"
        :filtered-value="rateFilteredValue"
        :sort-orders="sortOrders"
        sortable="custom"
      >
        <template #default="scope">
          <button
            type="button"
            class="book-rate"
            :disabled="!ustore.canEdit"
            :aria-label="
              scope.row.rate
                ? `${scope.row.title}，${scope.row.rate} 星`
                : `${scope.row.title}，未评分`
            "
            :title="
              scope.row.rate ? $t('book.stars_x', { star: scope.row.rate }) : $t('book.op_rate')
            "
            @click="ustore.canEdit && handleRate(scope.$index, scope.row)"
          >
            <RateStars :value="scope.row.rate || 0" size="sm" tone="neutral" />
          </button>
        </template>
      </el-table-column>

      <el-table-column :label="$t('book.category')" width="92" v-if="showAuthor">
        <template #default="scope">
          <router-link :to="categoryUrl(scope.row)" class="book-cat">{{
            bookCategory(scope.row) || '—'
          }}</router-link>
        </template>
      </el-table-column>

      <el-table-column :label="$t('book.author')" width="116" v-if="showAuthor">
        <template #default="scope">
          <div v-if="splitAuthors(scope.row.author).length" class="book-authors">
            <template v-for="(name, i) in splitAuthors(scope.row.author)" :key="`${name}-${i}`">
              <span v-if="i" class="author-sep" aria-hidden="true">×</span>
              <router-link :to="authorUrl(name)" class="book-author">{{ name }}</router-link>
            </template>
          </div>
          <span v-else class="book-author is-empty">{{ $t('book.unkown_author') }}</span>
        </template>
      </el-table-column>

      <el-table-column
        :label="$t('book.wordcount')"
        width="88"
        align="right"
        v-if="showWordcount"
        :sort-orders="sortOrders"
        prop="word_count"
        sortable="custom"
      >
        <template #default="scope">
          <span class="book-words u-num" :title="scope.row.word_count">{{
            wc2Wan(scope.row.word_count)
          }}</span>
        </template>
      </el-table-column>

      <el-table-column
        :label="$t('book.latest')"
        width="132"
        v-if="showAuthor"
        :sort-orders="sortOrders"
        prop="updated_at"
        sortable="custom"
      >
        <template #default="scope">
          <span v-if="scope.row.is_finished" class="book-done" :title="$t('book.finished_book')">
            <IconoirCheckCircled />
            {{ $t('book.finished_book') }}
          </span>
          <span v-else class="book-latest" :title="scope.row.latest || ''">{{
            latestChapter(scope.row) || '—'
          }}</span>
        </template>
      </el-table-column>

      <el-table-column
        v-if="ustore.canEdit || ustore.canDelete"
        :label="$t('common.operation')"
        width="96"
        align="right"
      >
        <template #default="scope">
          <div class="row-actions">
            <button
              v-if="ustore.canEdit"
              type="button"
              class="icon-btn"
              :aria-label="`编辑 ${scope.row.title}`"
              :title="$t('book.op_edit')"
              @click.stop="handleEdit(scope.$index, scope.row)"
            >
              <IconoirEdit />
            </button>
            <el-dropdown trigger="click" placement="bottom-end" @command="handleRowCommand">
              <button
                type="button"
                class="icon-btn"
                :aria-label="`更多操作：${scope.row.title}`"
                :title="$t('book.op_more')"
              >
                <IconoirMore />
              </button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-if="!scope.row.is_finished && ustore.canEdit"
                    icon="IconoirCheck"
                    :command="{ cmd: 'finish', index: scope.$index, row: scope.row }"
                    >{{ $t('book.op_finish') }}</el-dropdown-item
                  >
                  <el-dropdown-item
                    v-if="ustore.canEdit"
                    icon="IconoirEmoji"
                    :command="{ cmd: 'rate', index: scope.$index, row: scope.row }"
                    >{{ $t('book.op_rate') }}</el-dropdown-item
                  >
                  <el-dropdown-item
                    v-if="ustore.canDelete"
                    icon="IconoirTrash"
                    :divided="ustore.canEdit"
                    :command="{ cmd: 'delete', index: scope.$index, row: scope.row }"
                    >{{ $t('book.op_delete') }}</el-dropdown-item
                  >
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </template>
      </el-table-column>

      <template #empty>
        <EmptyState :title="$t('ui.books_empty_title')" :desc="$t('ui.books_empty_desc')">
          <el-button v-if="isFiltered" @click="resetFilters">{{
            $t('ui.clear_filters')
          }}</el-button>
        </EmptyState>
      </template>
    </el-table>

    <div v-if="total" class="list-foot">
      <p class="list-foot__meta u-num">
        {{ $t('ui.page_info', { page, total: totalPages }) }}
      </p>
      <el-pagination
        layout="prev, pager, next"
        :pager-count="pagerCount"
        :page-size="gostore.pagesize"
        :small="pagerSmall"
        :total="total"
        v-model:current-page="page"
        @current-change="handleChangePage"
      />
    </div>

    <el-backtop />

    <editBookDialog
      v-if="editBookVisible"
      :book="currentBook"
      :dgwidth="dgWidth"
      @hide="editBookVisible = false"
      @update="afterBookUpdated"
      @close-loading="closeLoading"
    />
  </div>
</template>
<script lang="ts" setup>
  import { computed, h, onMounted } from 'vue';
  import { onBeforeRouteUpdate } from 'vue-router';
  import { ElMessage, ElMessageBox, ElRate, TableInstance } from 'element-plus';
  import { BookService } from '~/http';
  import { Book, wc2Wan, santSearchMode } from '~/models';
  import { intval, isEmpty, dialogWidth, defaultDialogWidth, splitAuthors } from '~/utils';
  import { useOptionsStore, useUserStore } from '~/stores';
  import { _t } from '~/locales';
  import EmptyState from '~/components/ui/EmptyState.vue';
  import RateStars from '~/components/ui/RateStars.vue';

  const gostore = useOptionsStore();
  const ustore = useUserStore();
  gostore.headerIndex = 'booklist';
  if (gostore.book) {
    gostore.book.id = 0;
    gostore.book.title = '';
  }

  const router = useRouter();

  // 加载动画
  const fsLoading = ref(false);
  const openLoading = () => {
    fsLoading.value = true;
  };
  const closeLoading = () => {
    fsLoading.value = false;
  };

  // 分页导航
  const page = ref(intval(localStorage.getItem('topage')));
  // 总条目数
  const total = ref(0);
  // 5 | 7 | 9 | 11 | 13 | 15 | 17 | 19 | 21
  const pagerCount = ref(7);
  // 是否使用小型分页样式
  const pagerSmall = ref(false);

  const searchForm = reactive({
    p: 1,
    q: '',
    sm: '',
    ob: '', // 排序列
    dt: '', // 排序方向
    rate: '', // 列出指定评分，逗号分隔
  });

  // 页面标题 / 筛选状态
  const pageTitle = computed(() => {
    if (searchForm.sm === 'categ' && searchForm.q) {
      return gostore.categoryMap[searchForm.q] || _t('ui.categories');
    }
    if (searchForm.sm === 'author' && searchForm.q) {
      return _t('ui.by_author', { author: searchForm.q });
    }
    if (searchForm.sm === 'title' && searchForm.q) {
      return _t('ui.title_contains', { q: searchForm.q });
    }
    if (searchForm.sm === 'content' && searchForm.q) {
      return _t('ui.content_contains', { q: searchForm.q });
    }
    return _t('ui.all_books');
  });

  const isFiltered = computed(() => !!(searchForm.q && searchForm.sm) || !!searchForm.rate);

  const filterHint = computed(() => {
    return searchForm.rate ? _t('ui.rate_filtered', { rate: searchForm.rate }) : '';
  });

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / (gostore.pagesize || 20))));

  // 翻页时，更新路由
  onBeforeRouteUpdate(async (to, from) => {
    if (to.fullPath === '/') {
      searchForm.p = 1;
      searchForm.q = '';
      searchForm.sm = '';
      searchForm.ob = '';
      searchForm.dt = '';
      searchForm.rate = '';

      clearFilter();
      clearSort();
    }

    if (!from.query.q) {
      from.query.q = '';
    }
    if (!from.query.sm) {
      from.query.sm = '';
    }

    // 添加新书，不做判断直接加到当前页的顶部
    if (to.hash.startsWith('#newbook')) {
      // '#newbook=123456'
      getBookAfterAddedBook(intval(to.hash.substring(9)));
    }
    // 搜索（改变关键字或者搜索类型）
    else if (to.query.q !== from.query.q || to.query.sm !== from.query.sm) {
      searchForm.p = 1;
      searchForm.q = to.query.q?.toString() ?? '';
      searchForm.sm = santSearchMode(`${to.query.sm}`);

      getBooks();
    }
    // 排序
    else if (to.query.ob !== from.query.ob || to.query.dt !== from.query.dt) {
      getBooks();
    }
    // 筛选
    else if (to.query.rate !== from.query.rate) {
      getBooks();
    }
    // 翻页
    else if (to.query.p !== from.query.p) {
      searchForm.p = intval(to.query.p?.toString() ?? 1);

      getBooks();
    }
  });

  // 调整页面宽度
  const showAuthor = ref(true);
  const showRate = ref(true);
  const showWordcount = ref(true);
  const dgWidth = ref(defaultDialogWidth);
  watch(
    () => gostore.clientWidth,
    (sw: number) => {
      showAuthor.value = sw > 768;
      showRate.value = sw > 640;
      showWordcount.value = sw > 640;

      // 小屏幕时，使用小型的页面导航
      pagerCount.value = sw < 768 ? 5 : 7;
      pagerSmall.value = sw < 768;

      // 小屏幕时，增大编辑图书对话框的宽度
      dgWidth.value = dialogWidth(sw);
    },
    { immediate: true, deep: true },
  );

  // ***************** 图书信息 ***************** //
  const bookCategory = (row: Book) => {
    return row.category_id ? gostore.categoryMap[row.category_id] : '';
  };
  const categoryUrl = (row: Book) => {
    return '/?sm=categ&q=' + row.category_id;
  };
  const bookUrl = (row: Book) => {
    return '/book/' + row.id + '/index';
  };
  const authorUrl = (name: string) => {
    return '/?sm=author&q=' + encodeURIComponent(name);
  };

  // 是否完本、最新章节
  const latestChapter = (book: Book) => {
    if (book.is_finished === 1) {
      return '';
    }

    // 不要章节名称，只要：第xxx章
    let lc = '';
    if (book.latest) {
      // eslint-disable-next-line no-irregular-whitespace
      const match = book.latest.match(/(.*?)(章|回|　| |:|：|、|）)/) || [
        book.latest.substring(0, 9),
      ];
      lc = match[0];
    }

    return lc;
  };

  // 当前操作的图书
  const currentBook: Book = reactive({ id: 0, title: '' });
  const currentBookIdx = ref(0);

  // ***************** 编辑 ***************** //
  const editBookDialog = defineAsyncComponent(() => import('./EditBookDialog.vue'));
  const editBookVisible = ref(false);

  // 更新列表
  const afterBookUpdated = (book: Book) => {
    if (currentBook.id === 0) {
      bookData.unshift(book);
    } else {
      bookData[currentBookIdx.value] = book;
    }
  };

  const handleEdit = (index: number, row: Book) => {
    openLoading();

    for (var i in row) {
      currentBook[i] = row[i];
    }

    currentBookIdx.value = index;
    editBookVisible.value = true;
  };

  const handleFinish = (index: number, row: Book) => {
    ElMessageBox.confirm(_t('book.confirm_finish_book', { title: row.title }), row.title, {
      buttonSize: 'small',
      showClose: false,
      confirmButtonText: _t('common.btn_finish'),
      cancelButtonText: _t('common.btn_cancel'),
      type: 'info',
    })
      .then(() => {
        BookService.finish({ id: row.id })
          .then(() => {
            row.is_finished = 1;
            ElMessage.success(_t('book.book_finished_ok'));
          })
          .catch((err) => {
            ElMessage.error(_t('book.book_finished_error', { err: err.msg }));
          });
      })
      .catch(() => {
        // 放弃
      });
  };

  // ***************** 评分 ***************** //
  const rateVal = ref(0);
  const handleRate = (index: number, row: Book) => {
    rateVal.value = row.rate ?? 0;

    ElMessageBox({
      title: _t('book.msgbox_rate_book_title'),
      message: () =>
        h(ElRate, {
          'modelValue': rateVal.value,
          'onUpdate:modelValue': (val: number) => {
            rateVal.value = val;
          },
        }),
      customClass: 'small-msgbox-rate',
      center: true,
      buttonSize: 'small',
      showCancelButton: true,
      showClose: false,
      confirmButtonText: _t('common.btn_ok'),
      cancelButtonText: _t('common.btn_cancel'),
      beforeClose: (action, instance, done) => {
        if (action !== 'confirm') {
          done();
          return;
        }

        // 后端把 rate=0 视为“未评分”，不会真正写入；
        // 这里直接拦截，避免用户看到虚假的成功提示。
        if (rateVal.value < 1) {
          ElMessage.warning(_t('book.rate_is_empty'));
          return;
        }

        BookService.rateBook({ id: row.id, rate: rateVal.value })
          .then(() => {
            row.rate = rateVal.value;
            ElMessage.success(
              _t('book.book_rated_ok', {
                title: row.title,
                rate: rateVal.value,
              }),
            );
          })
          .catch((err) => {
            ElMessage.error(_t('book.book_rated_error', { err: err.msg || err }));
          })
          .finally(() => done());
      },
    });
  };

  // ***************** 删除 ***************** //
  const handleDelete = (index: number, row: Book) => {
    ElMessageBox.confirm(
      _t('book.confirm_delete_book', { title: row.title }),
      _t('common.library'),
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
        BookService.deleteBook({ id: row.id })
          .then(() => {
            void gostore.getOptions().catch(() => undefined);
            bookData.splice(index, 1);
            total.value = Math.max(0, total.value - 1);

            // 删除当前页最后一条时回到上一页
            if (bookData.length === 0 && page.value > 1) {
              handleChangePage(page.value - 1);
            }

            ElMessage.success(_t('book.book_deleted_ok', { title: row.title }));
          })
          .catch((err) => {
            ElMessage.error('BOOKERR: ' + _t('common.deleted_error', { err: err.msg || err }));
          });
      })
      .catch(() => {
        // 不删除
      });
  };

  const handleRowCommand = (command: { cmd: string; index: number; row: Book }) => {
    if (command.cmd === 'finish') {
      handleFinish(command.index, command.row);
    } else if (command.cmd === 'rate') {
      handleRate(command.index, command.row);
    } else if (command.cmd === 'delete') {
      handleDelete(command.index, command.row);
    }
  };

  // ***************** 翻页 ***************** //
  const handleChangePage = (p: number) => {
    searchForm.p = p;

    router.push({ name: 'booklist', query: searchForm });
  };

  const resetFilters = () => {
    clearFilter();
    clearSort();
    router.push({ name: 'booklist' });
  };

  // ***************** 添加图书后，获取图书信息 ***************** //
  const getBookAfterAddedBook = (bookid: number) => {
    if (bookid === 0) {
      return;
    }

    BookService.getBook({ id: bookid })
      .then((resp) => {
        afterBookUpdated(resp.data);

        total.value += 1;
      })
      .catch((err) => {
        ElMessage.error('NEWBOOKERR: ' + (err.msg || err));
      });
  };

  const defaultSort: { prop: string; order: 'descending' | 'ascending' } = {
    prop: 'updated_at',
    order: 'descending',
  };
  const sortOrders: Array<'descending' | 'ascending' | null> = ['descending', 'ascending', null];
  const handleSortChange = ({ prop, order }) => {
    if (
      isEmpty(searchForm.ob) &&
      isEmpty(searchForm.dt) &&
      prop === 'updated_at' &&
      order === 'descending'
    ) {
      return;
    }

    if (isEmpty(order)) {
      prop = null;
    }
    searchForm.ob = prop;
    searchForm.dt = order;

    router.push({ name: 'booklist', query: searchForm });
  };

  const rateFilters = [
    { text: '5 分', value: '5' },
    { text: '4 分', value: '4' },
    { text: '3 分', value: '3' },
    { text: '2 分', value: '2' },
    { text: '1 分', value: '1' },
    { text: '未评分', value: '0' },
  ];

  const rateFilteredValue = ref<string[]>([]);

  const handleRateFilterChange = (columnKey: any) => {
    searchForm.rate = columnKey['rate'].join(',');
    searchForm.p = 1;
    router.push({ name: 'booklist', query: searchForm });
  };

  const clearSort = () => {
    tableRef.value?.clearSort();
  };
  const clearFilter = () => {
    tableRef.value?.clearFilter();
  };

  const tableRef = ref<TableInstance>();
  // ***************** 列表 ***************** //
  const bookData: Book[] = reactive([]);
  let booksSeq = 0;

  const getBooks = () => {
    const seq = ++booksSeq;
    page.value = intval(searchForm.p);
    localStorage.setItem('topage', `${searchForm.p}`);

    if (searchForm.sm === 'content') {
      // 搜索内容
      bookData.length = 0;
      total.value = 0;
      router.push({ name: 'search', query: { q: searchForm.q } });
    } else {
      BookService.list(searchForm)
        .then((resp) => {
          // 丢弃过期响应，避免快速切换时旧数据覆盖新数据
          if (seq !== booksSeq) {
            return;
          }

          const d = resp.data;

          total.value = d.total;

          bookData.length = 0;
          bookData.push(...d.items);
        })
        .catch((err) => {
          if (seq !== booksSeq) {
            return;
          }

          ElMessage.error('BOOKERR: ' + (err.msg || err));
        });
    }
  };

  onMounted(() => {
    const { q, sm, p = 1, ob, dt, rate } = router.currentRoute.value.query;

    searchForm.q = q?.toString() || '';
    searchForm.p = intval(p);
    searchForm.sm = sm?.toString() || '';
    searchForm.ob = ob?.toString() || '';
    searchForm.dt = dt?.toString() || '';
    searchForm.rate = rate?.toString() || '';
    if (searchForm.rate) {
      rateFilteredValue.value = searchForm.rate.split(',');
    }

    getBooks();
  });
</script>
<style scoped>
  .page-head__main {
    min-width: 0;
  }

  .book-id {
    font-size: 11.5px;
    color: var(--app-ink-3);
  }

  .book-cell {
    display: flex;
    gap: 8px;
    align-items: baseline;
    min-width: 0;
  }

  .book-link {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: var(--app-font-serif);
    font-size: 15.5px;
    font-weight: 500;
    line-height: 1.45;
    color: var(--app-ink);
    letter-spacing: 0.01em;
    white-space: nowrap;
  }

  .book-link:hover {
    color: var(--app-accent-ink);
  }

  .book-alias {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 11.5px;
    color: var(--app-ink-3);
    white-space: nowrap;
  }

  .book-rate {
    display: inline-flex;
    align-items: center;
    padding: 6px 0;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: 6px;
    transition: background-color 0.15s var(--app-ease);
  }

  .book-rate:hover {
    background: var(--app-raised);
  }

  .book-rate:disabled {
    cursor: default;
  }

  .book-rate:disabled:hover {
    background: transparent;
  }

  .book-cat {
    font-size: 12.5px;
    color: var(--app-ink-2);
    transition: color 0.15s var(--app-ease);
  }

  .book-cat:hover {
    color: var(--app-accent-ink);
  }

  .book-authors {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }

  .book-authors .author-sep {
    flex: none;
  }

  .book-author {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 13px;
    color: var(--app-ink-2);
    white-space: nowrap;
    transition: color 0.15s var(--app-ease);
  }

  .book-authors .book-author {
    display: inline-block;
    max-width: 100%;
  }

  .book-author:hover {
    color: var(--app-accent-ink);
  }

  .book-author.is-empty {
    color: var(--app-ink-3);
  }

  .book-words {
    font-size: 12px;
    color: var(--app-ink-2);
  }

  .book-latest {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 12px;
    line-height: 1.5;
    color: var(--app-ink-3);
    white-space: nowrap;
  }

  .book-done {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    font-size: 12px;
    color: var(--app-ink-3);
  }

  .book-done svg {
    width: 14px;
    height: 14px;
    color: var(--app-positive);
  }

  .row-actions {
    display: inline-flex;
    gap: 2px;
    align-items: center;
    justify-content: flex-end;
    opacity: 0.55;
    transition: opacity 0.15s var(--app-ease);
  }

  .row-actions:focus-within {
    opacity: 1;
  }

  .ep-table__row:hover .row-actions {
    opacity: 1;
  }

  .list-foot {
    display: flex;
    gap: 16px;
    align-items: center;
    justify-content: space-between;
    padding: 20px 0 40px;
    margin-top: 4px;
    border-top: 1px solid var(--app-line);
  }

  .list-foot__meta {
    margin: 0;
    font-size: 12px;
    color: var(--app-ink-3);
  }

  @media (width <= 640px) {
    .list-foot {
      flex-direction: column;
      align-items: flex-start;
      padding-bottom: 32px;
    }
  }
</style>
