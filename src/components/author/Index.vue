<template>
  <div class="app-page">
    <header class="page-head">
      <div>
        <h1 class="page-title">{{ $t('ui.authors') }}</h1>
        <p class="page-sub">
          {{ $t('ui.authors_count', { total }) }}
          <template v-if="searchForm.q">
            <span class="dot-sep" aria-hidden="true" />
            {{ $t('ui.contains', { q: searchForm.q }) }}
          </template>
        </p>
      </div>
      <div class="page-head__actions author-actions">
        <el-input
          v-model.trim="searchForm.q"
          class="author-search"
          clearable
          :placeholder="$t('author.search_placeholder')"
          @keyup.enter="submitForm"
          @clear="submitForm"
        >
          <template #prefix>
            <IconoirSearch />
          </template>
        </el-input>
        <el-button v-if="ustore.canEdit" type="primary" @click="handleNewAuthor">
          <el-icon class="btn-icon"><IconCustomAddBook /></el-icon>
          {{ $t('author.dialog_add_author') }}
        </el-button>
      </div>
    </header>

    <el-table v-loading="fsLoading" :data="authorData" :highlight-current-row="true">
      <el-table-column :label="$t('author.name')" width="220">
        <template #default="scope">
          <span class="author-name">{{ scope.row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('author.former_name')" width="180" v-if="showAuthor">
        <template #default="scope">
          <span class="author-former">{{ scope.row.former_name || '—' }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('author.books')" min-width="300" v-if="showAuthor">
        <template #default="scope">
          <div v-if="scope.row.books?.length" class="author-books">
            <router-link
              v-for="book in scope.row.books"
              :key="book.id"
              :to="bookUrl(book.id)"
              class="author-book"
            >
              <IconoirBook />
              <span>{{ book.title }}</span>
            </router-link>
          </div>
          <span v-else class="author-former">—</span>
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
              aria-label="编辑作者"
              :title="$t('common.btn_edit')"
              @click="handleEdit(scope.$index, scope.row)"
            >
              <IconoirEdit />
            </button>
            <button
              v-if="ustore.canDelete"
              type="button"
              class="icon-btn"
              aria-label="删除作者"
              :title="$t('common.btn_delete')"
              @click="handleDelete(scope.$index, scope.row)"
            >
              <IconoirTrash />
            </button>
          </div>
        </template>
      </el-table-column>

      <template #empty>
        <EmptyState :title="$t('ui.authors_empty_title')" :desc="$t('ui.authors_empty_desc')">
          <el-button v-if="ustore.canEdit" @click="handleNewAuthor">{{
            $t('author.dialog_add_author')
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

    <editAuthorDialog
      v-if="editAuthorVisible"
      @hide="editAuthorVisible = false"
      v-model="current.author"
      :dgwidth="Math.min(dgWidth, 560)"
      @update="afterAuthorUpdated"
      @close-loading="closeLoading"
    />
  </div>
</template>
<script lang="ts" setup>
  import { computed, onMounted } from 'vue';
  import { ElMessage, ElMessageBox } from 'element-plus';
  import { AuthorService } from '~/http';
  import { Author } from '~/models';
  import { intval, dialogWidth, defaultDialogWidth } from '~/utils';
  import { useOptionsStore, useUserStore } from '~/stores';
  import { _t } from '~/locales';
  import EmptyState from '~/components/ui/EmptyState.vue';

  const gostore = useOptionsStore();
  const ustore = useUserStore();

  const router = useRouter();

  // 加载动画
  const fsLoading = ref(false);
  const openLoading = () => {
    fsLoading.value = true;
  };
  const closeLoading = () => {
    fsLoading.value = false;
  };

  const searchForm = reactive({
    p: 0 as any,
    q: '' as any,
  });
  const submitForm = () => {
    searchForm.p = 1;
    page.value = 1;
    getAuthors();
  };

  // 分页导航
  const page = ref(0);
  // 总条目数
  const total = ref(0);
  // 5 | 7 | 9 | 11 | 13 | 15 | 17 | 19 | 21
  const pagerCount = ref(7);
  // 是否使用小型分页样式
  const pagerSmall = ref(false);

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / (gostore.pagesize || 20))));

  // 调整页面宽度
  const showAuthor = ref(true);
  const dgWidth = ref(defaultDialogWidth);
  watch(
    () => gostore.clientWidth,
    (sw: number) => {
      showAuthor.value = sw > 768;

      // 小屏幕时，使用小型的页面导航
      pagerCount.value = sw < 640 ? 5 : 7;
      pagerSmall.value = sw < 640;

      // 小屏幕时，增大编辑图书对话框的宽度
      dgWidth.value = dialogWidth(sw);
    },
    { immediate: true, deep: true },
  );

  // ***************** 图书信息 ***************** //
  const bookUrl = (bookId) => {
    return `/book/${bookId}/index`;
  };

  // 当前操作的作者
  const current = reactive({ author: {} as any });
  const currentAuthorIdx = ref(0);

  // ***************** 编辑 ***************** //
  const editAuthorDialog = defineAsyncComponent(() => import('./EditAuthorDialog.vue'));
  const editAuthorVisible = ref(false);

  // 更新列表
  const afterAuthorUpdated = (author: Author) => {
    if (currentAuthorIdx.value < 0) {
      // 新建：插到第一行
      authorData.unshift(author);
      currentAuthorIdx.value = 0;
    } else {
      authorData[currentAuthorIdx.value] = author;
    }
  };

  const handleNewAuthor = () => {
    openLoading();

    current.author = { id: 0, name: '', former_name: '' };

    // -1 表示新建，避免依赖 id（保存后 id 会被服务端回填）
    currentAuthorIdx.value = -1;
    editAuthorVisible.value = true;
  };

  const handleEdit = (index: number, row: Author) => {
    openLoading();

    current.author = row;

    currentAuthorIdx.value = index;
    editAuthorVisible.value = true;
  };

  // ***************** 删除 ***************** //
  const handleDelete = (index: number, row: Author) => {
    ElMessageBox.confirm(
      _t('author.confirm_delete_author', { title: row.name }),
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
        AuthorService.deleteAuthor({ id: row.id })
          .then(() => {
            authorData.splice(index, 1);
            ElMessage.success(_t('author.author_deleted_ok', { title: row.name }));
          })
          .catch((err) => {
            ElMessage.error('AUTHORERR: ' + _t('common.deleted_error', { err: err.msg }));
          });
      })
      .catch(() => {
        // 不删除
      });
  };

  // ***************** 翻页 ***************** //
  const handleChangePage = (p: number) => {
    searchForm.p = p;
    router.push({ name: 'author', query: searchForm });
    getAuthors();
  };

  // ***************** 列表 ***************** //
  const authorData: Author[] = reactive([]);
  const getAuthors = () => {
    AuthorService.list(searchForm)
      .then((resp) => {
        const d = resp.data;

        total.value = d.total;

        authorData.length = 0;
        authorData.push(...d.items);
      })
      .catch((err) => {
        ElMessage.error('AUTHORERR: ' + (err.msg || err));
      });
  };

  onMounted(() => {
    const { p, q } = router.currentRoute.value.query;
    searchForm.p = p || 1;
    searchForm.q = q || '';

    page.value = intval(searchForm.p);

    getAuthors();
  });
</script>
<style scoped>
  .author-actions {
    align-items: center;
  }

  .author-search {
    width: 220px;
  }

  .author-search :deep(.ep-input__prefix) {
    color: var(--app-ink-3);
  }

  .author-search :deep(svg) {
    width: 15px;
    height: 15px;
  }

  .btn-icon {
    margin-right: 5px;
    font-size: 15px;
  }

  .author-name {
    font-family: var(--app-font-serif);
    font-size: 15.5px;
    font-weight: 500;
    color: var(--app-ink);
    letter-spacing: 0.01em;
  }

  .author-former {
    font-size: 12.5px;
    color: var(--app-ink-3);
  }

  .author-books {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 4px 0;
  }

  .author-book {
    display: flex;
    gap: 6px;
    align-items: center;
    max-width: 100%;
    overflow: hidden;
    font-size: 13px;
    color: var(--app-ink-2);
    transition: color 0.15s var(--app-ease);
  }

  .author-book span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .author-book svg {
    flex: 0 0 auto;
    width: 14px;
    height: 14px;
    color: var(--app-ink-3);
  }

  .author-book:hover {
    color: var(--app-accent-ink);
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

  @media (width <= 768px) {
    .author-search {
      width: 100%;
    }

    .author-actions {
      flex-wrap: wrap;
      width: 100%;
    }

    .list-foot {
      flex-direction: column;
      align-items: flex-start;
    }
  }
</style>
