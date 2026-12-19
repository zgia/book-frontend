<template>
  <header class="topbar" :class="{ 'topbar--reader': compact }">
    <div class="topbar__inner">
      <div class="topbar__left">
        <button
          class="icon-btn topbar__menu"
          type="button"
          :aria-label="$t('ui.open_nav')"
          @click="openMobileNav"
        >
          <IconoirMenu />
        </button>
        <nav class="crumbs" :aria-label="$t('ui.breadcrumb')">
          <router-link to="/" class="crumbs__link">{{ $t('common.library') }}</router-link>
          <template v-if="bookTitle">
            <span class="crumbs__sep" aria-hidden="true">/</span>
            <router-link
              :to="{ name: 'bookindex', params: { book_id: gostore.book?.id } }"
              class="crumbs__link crumbs__link--book"
              :title="bookTitle"
              >{{ bookTitle }}</router-link
            >
          </template>
          <template v-if="chapterTitle">
            <span class="crumbs__sep" aria-hidden="true">/</span>
            <span class="crumbs__chapter" :title="chapterTitle">{{ chapterTitle }}</span>
          </template>
          <span class="crumbs__sep" aria-hidden="true">/</span>
          <span class="crumbs__current" aria-current="page">{{ routeLabel }}</span>
        </nav>
      </div>
      <div class="topbar__right">
        <ReadingSettings v-if="route.meta.reader" />
        <BaseHeaderExtra :compact="compact" />
      </div>
    </div>
  </header>
</template>
<script lang="ts" setup>
  import { computed } from 'vue';
  import { useRoute } from 'vue-router';
  import IconoirMenu from '~icons/tabler/menu-2';
  import BaseHeaderExtra from '~/components/layouts/BaseHeaderExtra.vue';
  import ReadingSettings from '~/components/book/ReadingSettings.vue';
  import { useOptionsStore } from '~/stores';
  import { openMobileNav } from '~/composables';
  import { _t } from '~/locales';

  const gostore = useOptionsStore();
  const route = useRoute();

  // 阅读页等沉浸场景：顶栏内容收窄居中、隐藏与阅读无关的操作
  const compact = computed(() => !!route.meta.hideSidebar);

  const bookRoutes = ['bookindex', 'bookvolumes', 'bookchapters', 'volumechapters', 'editchapter'];

  const bookTitle = computed(() => {
    if (!bookRoutes.includes(String(route.name))) return '';
    return gostore.book?.title || '';
  });

  const chapterTitle = computed(() => {
    if (!['bookchapters', 'editchapter'].includes(String(route.name))) {
      return '';
    }
    return gostore.chapterTitle || '';
  });

  const routeLabel = computed(() => {
    switch (route.name) {
      case 'booklist':
        return _t('common.booklist');
      case 'author':
        return _t('config.author_mgmt');
      case 'search':
        return _t('search.search');
      case 'bookindex':
        return _t('common.bookindex');
      case 'bookvolumes':
        return _t('volume.volume_management');
      case 'bookchapters':
      case 'volumechapters':
        return _t('ui.reading');
      case 'editchapter':
        return _t('ui.edit_chapter');
      case 'notfound':
        return _t('common.notfound');
      default:
        return _t('common.library');
    }
  });
</script>
<style scoped>
  .topbar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    gap: 20px;
    align-items: center;
    justify-content: space-between;
    height: 56px;
    padding: 0 24px;
    background: var(--app-page);
    border-bottom: 1px solid var(--app-line);
  }

  .topbar__inner {
    position: relative;
    display: flex;
    gap: 20px;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-width: 0;
  }

  /* 阅读页：顶栏内容与正文列一起居中 */
  .topbar--reader .topbar__inner {
    max-width: 960px;
    margin: 0 auto;
  }

  .topbar__left {
    display: flex;
    gap: 10px;
    align-items: center;
    min-width: 0;
  }

  .topbar__right {
    display: flex;
    flex: 0 0 auto;
    gap: 6px;
    align-items: center;
  }

  .topbar__menu {
    display: none;
    margin-left: -6px;
  }

  .crumbs {
    display: flex;
    gap: 8px;
    align-items: center;
    min-width: 0;
    font-size: 13px;
    line-height: 1;
    color: var(--app-ink-3);
  }

  .crumbs__link {
    max-width: 220px;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--app-ink-3);
    white-space: nowrap;
    transition: color 0.15s var(--app-ease);
  }

  .crumbs__link:hover {
    color: var(--app-ink);
  }

  .crumbs__link--book {
    font-family: var(--app-font-serif);
    font-size: 13.5px;
    color: var(--app-ink-2);
  }

  .crumbs__chapter {
    max-width: 220px;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--app-ink-3);
    white-space: nowrap;
  }

  .crumbs__sep {
    font-family: var(--app-font-mono);
    color: var(--app-line-2);
  }

  .crumbs__current {
    max-width: 260px;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--app-ink);
    white-space: nowrap;
  }

  @media (width <= 1023px) {
    .topbar {
      gap: 12px;
      padding: 0 16px;
    }

    .topbar__menu {
      display: inline-grid;
    }

    .crumbs__link--book {
      max-width: 140px;
    }

    .crumbs__current {
      max-width: 120px;
    }

    .crumbs__chapter {
      max-width: 140px;
    }
  }

  @media (width <= 640px) {
    .crumbs__link:first-child {
      display: none;
    }

    .crumbs__chapter {
      max-width: 96px;
    }

    .crumbs__sep:first-of-type {
      display: none;
    }
  }
</style>
