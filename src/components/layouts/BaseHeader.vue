<template>
  <header class="topbar">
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
        <span class="crumbs__sep" aria-hidden="true">/</span>
        <span class="crumbs__current" aria-current="page">{{ routeLabel }}</span>
      </nav>
    </div>
    <div class="topbar__right">
      <BaseHeaderExtra />
    </div>
  </header>
</template>
<script lang="ts" setup>
  import { computed } from 'vue'
  import { useRoute } from 'vue-router'
  import IconoirMenu from '~icons/tabler/menu-2'
  import BaseHeaderExtra from '~/components/layouts/BaseHeaderExtra.vue'
  import { useOptionsStore } from '~/stores'
  import { openMobileNav } from '~/composables'
  import { _t } from '~/locales'

  const gostore = useOptionsStore()
  const route = useRoute()

  const bookRoutes = [
    'bookindex',
    'bookvolumes',
    'bookchapters',
    'volumechapters',
    'editchapter',
  ]

  const bookTitle = computed(() => {
    if (!bookRoutes.includes(String(route.name))) return ''
    return gostore.book?.title || ''
  })

  const routeLabel = computed(() => {
    switch (route.name) {
      case 'booklist':
        return _t('common.booklist')
      case 'author':
        return _t('config.author_mgmt')
      case 'search':
        return _t('search.search')
      case 'bookindex':
        return _t('common.bookindex')
      case 'bookvolumes':
        return _t('volume.volume_management')
      case 'bookchapters':
      case 'volumechapters':
        return _t('ui.reading')
      case 'editchapter':
        return _t('ui.edit_chapter')
      case 'notfound':
        return _t('common.notfound')
      default:
        return _t('common.library')
    }
  })
</script>
<style scoped>
  .topbar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    height: 56px;
    padding: 0 24px;
    background: var(--app-page);
    border-bottom: 1px solid var(--app-line);
  }

  .topbar__left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .topbar__right {
    flex: 0 0 auto;
  }

  .topbar__menu {
    display: none;
    margin-left: -6px;
  }

  .crumbs {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    color: var(--app-ink-3);
    font-size: 13px;
    line-height: 1;
  }

  .crumbs__link {
    max-width: 220px;
    overflow: hidden;
    color: var(--app-ink-3);
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color 0.15s var(--app-ease);
  }

  .crumbs__link:hover {
    color: var(--app-ink);
  }

  .crumbs__link--book {
    color: var(--app-ink-2);
    font-family: var(--app-font-serif);
    font-size: 13.5px;
  }

  .crumbs__sep {
    color: var(--app-line-2);
    font-family: var(--app-font-mono);
  }

  .crumbs__current {
    max-width: 260px;
    overflow: hidden;
    color: var(--app-ink);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (max-width: 1023px) {
    .topbar {
      padding: 0 16px;
      gap: 12px;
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
  }

  @media (max-width: 640px) {
    .crumbs__link:first-child {
      display: none;
    }

    .crumbs__sep:first-of-type {
      display: none;
    }
  }
</style>
