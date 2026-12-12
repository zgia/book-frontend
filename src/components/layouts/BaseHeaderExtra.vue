<template>
  <div class="top-actions">
    <form class="quick-search" role="search" @submit.prevent="submitSearch">
      <IconoirSearch class="quick-search__icon" aria-hidden="true" />
      <input
        v-model.trim="gostore.query"
        class="quick-search__input"
        type="search"
        autocomplete="off"
        :placeholder="$t('search.header_placeholder')"
        :aria-label="$t('ui.search_book')"
        @keyup.enter="submitSearch"
      />
      <button
        v-if="gostore.query"
        type="button"
        class="quick-search__clear"
        :aria-label="$t('ui.clear_search')"
        @click="gostore.query = ''"
      >
        <IconoirXmark />
      </button>
      <span v-else class="keycap quick-search__key">{{ searchShortcut() }}</span>
    </form>

    <button
      class="icon-btn top-actions__search"
      type="button"
      :aria-label="$t('ui.advanced_search')"
      :title="searchBookTitle()"
      @click="handleSearchDialog"
    >
      <IconZoomIn />
    </button>

    <el-button
      v-if="!compact && ustore.canEdit"
      type="primary"
      class="add-book"
      :title="newBookTitle()"
      @click="handleNewBookDialog"
    >
      <el-icon class="add-book__icon"><IconCustomAddBook /></el-icon>
      <span class="add-book__text">{{ $t('book.dialog_add_book') }}</span>
    </el-button>
  </div>

  <editBookDialog
    v-if="bookDialogVisible"
    :book="newBook"
    :dgwidth="dgWidth"
    @hide="bookDialogVisible = false"
    @close-loading="closeLoading"
    @update="afterBookUpdated"
  />
  <searchDialog
    v-if="searchDialogVisible"
    :dgwidth="searchDialogWidth"
    @hide="searchDialogVisible = false"
    @close-loading="closeLoading"
  />
</template>
<script lang="ts" setup>
  import { computed, defineAsyncComponent, reactive, ref, watch } from 'vue';
  import { useMagicKeys } from '@vueuse/core';
  import { useRouter } from 'vue-router';
  import IconoirSearch from '~icons/tabler/search';
  import IconZoomIn from '~icons/tabler/zoom-in';
  import IconoirXmark from '~icons/tabler/x';
  import IconCustomAddBook from '~icons/tabler/library-plus';
  import { Book } from '~/models';
  import { detectOS, dialogWidth, newbookShortcut, searchShortcut } from '~/utils';
  import { useOptionsStore, useUserStore } from '~/stores';
  import { _t } from '~/locales';

  defineProps<{ compact?: boolean }>();

  const gostore = useOptionsStore();
  const ustore = useUserStore();
  const router = useRouter();

  const submitSearch = () => {
    if (!gostore.query) {
      router.push({ name: 'booklist' });
      return;
    }

    router.push({
      name: 'booklist',
      query: { q: gostore.query, sm: 'title' },
    });
  };

  const dgWidth = computed(() => dialogWidth(gostore.clientWidth));
  const searchDialogWidth = computed(() => Math.min(dgWidth.value, 560));

  const closeLoading = () => {
    // 子组件打开后通知父级收起 loading；此处无全屏 loading
  };

  // ***************** 发布新书 ***************** //
  const newBook: Book = reactive({ id: 0, title: '' });
  const editBookDialog = defineAsyncComponent(() => import('~/components/book/EditBookDialog.vue'));
  const bookDialogVisible = ref(false);

  const handleNewBookDialog = () => {
    bookDialogVisible.value = true;
    gostore.dialogPopup = true;
  };
  const afterBookUpdated = (book: Book) => {
    router.push({ name: 'booklist', hash: '#newbook=' + book.id });
  };

  // ***************** 搜索 ***************** //
  const searchDialog = defineAsyncComponent(() => import('~/components/SearchDialog.vue'));
  const searchDialogVisible = ref(false);
  const handleSearchDialog = () => {
    searchDialogVisible.value = true;
    gostore.dialogPopup = true;
  };

  const searchBookTitle = () => {
    return _t('book.dialog_search_book') + ' ' + searchShortcut();
  };
  const newBookTitle = () => {
    return _t('book.dialog_add_book') + ' ' + newbookShortcut();
  };

  // 快捷键：搜索 / 新增图书（Mac 为 ⌘，其余平台为 Ctrl）
  const { meta_k, meta_b, ctrl_k, ctrl_b } = useMagicKeys();
  const isMac = detectOS() === 'MacOS';
  const searchKey = isMac ? meta_k : ctrl_k;
  const newBookKey = isMac ? meta_b : ctrl_b;
  watch(searchKey, (v) => {
    if (v) handleSearchDialog();
  });
  watch(newBookKey, (v) => {
    if (v && ustore.canEdit) handleNewBookDialog();
  });
</script>
<style scoped>
  .top-actions {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .quick-search {
    display: flex;
    gap: 7px;
    align-items: center;
    width: 248px;
    height: 34px;
    padding: 0 8px 0 10px;
    background: var(--app-panel);
    border: 1px solid var(--app-line-2);
    border-radius: 8px;
    transition:
      border-color 0.15s var(--app-ease),
      box-shadow 0.15s var(--app-ease);
  }

  .quick-search:focus-within {
    border-color: var(--app-accent);
    box-shadow: 0 0 0 3px var(--app-accent-soft);
  }

  .quick-search__icon {
    flex: 0 0 auto;
    width: 15px;
    height: 15px;
    color: var(--app-ink-3);
  }

  .quick-search__input {
    width: 100%;
    min-width: 0;
    font-family: var(--app-font-ui);
    font-size: 13px;
    color: var(--app-ink);
    outline: 0;
    background: transparent;
    border: 0;
  }

  .quick-search__input::placeholder {
    color: var(--app-ink-3);
  }

  .quick-search__input::-webkit-search-cancel-button {
    display: none;
  }

  .quick-search__clear {
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    padding: 0;
    color: var(--app-ink-3);
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: 50%;
  }

  .quick-search__clear:hover {
    color: var(--app-ink);
    background: var(--app-raised);
  }

  .quick-search__clear svg {
    width: 13px;
    height: 13px;
  }

  .quick-search__key {
    flex: 0 0 auto;
    font-size: 10px;
    background: var(--app-raised);
    border-color: transparent;
  }

  .top-actions__search {
    width: 34px;
    height: 34px;
  }

  .add-book {
    gap: 6px;
    height: 34px;
    margin-left: 2px;
  }

  .add-book__icon {
    margin-right: 6px;
    font-size: 15px;
  }

  .add-book__text {
    font-size: 13px;
  }

  @media (width <= 1100px) {
    .quick-search {
      width: 176px;
    }
  }

  @media (width <= 900px) {
    .quick-search {
      display: none;
    }

    .top-actions__search {
      width: 36px;
      height: 36px;
    }

    .add-book {
      width: 36px;
      height: 36px;
      padding: 0;
    }

    .add-book__icon {
      margin-right: 0;
    }

    .add-book__text {
      display: none;
    }
  }
</style>
