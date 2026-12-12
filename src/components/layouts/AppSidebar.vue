<template>
  <aside class="sidebar" :class="{ 'sidebar--drawer': inDrawer }">
    <div class="sidebar__brand">
      <router-link to="/" class="brand" @click="afterNavigate">
        <img class="brand__mark" src="/logo.png" alt="" width="40" height="40" />
        <span class="brand__text">
          <span class="brand__name">zGia! Library</span>
          <span class="brand__sub">{{ $t('ui.private_library') }}</span>
        </span>
      </router-link>
      <button
        v-if="inDrawer"
        class="icon-btn"
        type="button"
        :aria-label="$t('ui.close_nav')"
        @click="closeMobileNav"
      >
        <IconoirXmark />
      </button>
    </div>

    <div class="sidebar__scroll">
      <nav class="nav" aria-label="主导航">
        <router-link
          to="/"
          class="nav__item"
          :class="{ 'is-active': isBooksActive }"
          @click="afterNavigate"
        >
          <IconoirBook />
          <span>{{ $t('ui.books') }}</span>
          <span class="nav__count">{{ totalBooks }}</span>
        </router-link>
        <router-link
          v-if="ustore.isAdmin"
          :to="{ name: 'author' }"
          class="nav__item"
          :class="{ 'is-active': route.name === 'author' }"
          @click="afterNavigate"
        >
          <IconoirGroup />
          <span>{{ $t('ui.authors') }}</span>
        </router-link>
      </nav>

      <div class="nav__label">{{ $t('ui.categories') }}</div>
      <nav class="nav nav--cats" aria-label="分类">
        <router-link
          to="/"
          class="nav__item"
          :class="{ 'is-active': route.name === 'booklist' && !isCategoryFilter }"
          @click="afterNavigate"
        >
          <span class="nav__tick" aria-hidden="true" />
          <span>{{ $t('ui.all_books') }}</span>
          <span class="nav__count">{{ totalBooks }}</span>
        </router-link>
        <router-link
          v-for="cat in categories"
          :key="cat.id"
          :to="{ name: 'booklist', query: { sm: 'categ', q: `${cat.id}` } }"
          class="nav__item"
          :class="{ 'is-active': activeCategoryId === `${cat.id}` }"
          @click="afterNavigate"
        >
          <span class="nav__tick" aria-hidden="true" />
          <span class="nav__name">{{ cat.title }}</span>
          <span class="nav__count">{{ cat.book_count || 0 }}</span>
        </router-link>
      </nav>
    </div>

    <div class="sidebar__account">
      <div class="account">
        <div class="account__id">
          <span class="account__name">{{ accountLabel }}</span>
        </div>
        <el-dropdown trigger="click" placement="top-end" @command="handleCommand">
          <button class="icon-btn" type="button" aria-label="账户与设置">
            <IconoirMore />
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item icon="IconoirKey" command="pwd">
                {{ $t('config.edit_pwd') }}
              </el-dropdown-item>
              <el-dropdown-item :icon="themeIcon('light')" command="theme_light" divided>
                {{ $t('ui.light_mode') }}
              </el-dropdown-item>
              <el-dropdown-item :icon="themeIcon('dark')" command="theme_dark">
                {{ $t('ui.dark_mode') }}
              </el-dropdown-item>
              <el-dropdown-item :icon="themeIcon('auto')" command="theme_auto">
                {{ $t('ui.follow_system') }}
              </el-dropdown-item>
              <el-dropdown-item :icon="localeIcon('zhCN')" command="locale_zhcn" divided>
                {{ $t('config.locale_zhcn') }}
              </el-dropdown-item>
              <el-dropdown-item :icon="localeIcon('zhTW')" command="locale_zhtw">
                {{ $t('config.locale_zhtw') }}
              </el-dropdown-item>
              <el-dropdown-item :icon="localeIcon('enUS')" command="locale_en">
                English
              </el-dropdown-item>
              <el-dropdown-item v-if="ustore.isAdmin" icon="IconoirSettings" command="sysp" divided>
                {{ $t('config.system_preferences') }}
              </el-dropdown-item>
              <el-dropdown-item v-if="ustore.isAdmin" icon="IconoirGroup" command="users">
                {{ $t('user.management') }}
              </el-dropdown-item>
              <el-dropdown-item icon="IconCustomExit" command="exit" divided>
                {{ $t('ui.logout') }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <editPwdDialog
      v-if="pwdDialogVisible"
      :dgwidth="Math.min(dgWidth, 560)"
      @hide="pwdDialogVisible = false"
      @close-loading="closeDialogLoading"
    />
    <sysPrefDialog
      v-if="ustore.isAdmin && sysPrefDialogVisible"
      :dgwidth="Math.min(dgWidth, 560)"
      @hide="sysPrefDialogVisible = false"
      @close-loading="closeDialogLoading"
    />
  </aside>
</template>
<script lang="ts" setup>
  import { computed, defineAsyncComponent, ref } from 'vue';
  import { ElMessageBox } from 'element-plus';
  import { useRoute, useRouter } from 'vue-router';
  import {
    IconoirBook,
    IconoirCheck,
    IconoirGroup,
    IconoirHalfMoon,
    IconoirMore,
    IconoirSettings,
    IconoirSunLight,
    IconoirTranslate,
    IconoirXmark,
    closeMobileNav,
    selectedMode,
    setColorMode,
  } from '~/composables';
  import { useLocaleStore, useOptionsStore, useUserStore } from '~/stores';
  import { dialogWidth } from '~/utils';
  import { _t } from '~/locales';

  defineProps<{ inDrawer?: boolean }>();

  const gostore = useOptionsStore();
  const lostore = useLocaleStore();
  const ustore = useUserStore();
  const route = useRoute();
  const router = useRouter();

  const categories = computed(() => gostore.categories);
  const totalBooks = computed(() => gostore.bookCount);
  const isCategoryFilter = computed(() => route.query.sm === 'categ' && !!route.query.q);
  const activeCategoryId = computed(() => (isCategoryFilter.value ? `${route.query.q}` : ''));
  const isBooksActive = computed(
    () =>
      route.name === 'booklist' ||
      route.name === 'bookindex' ||
      route.name === 'bookvolumes' ||
      route.name === 'bookchapters' ||
      route.name === 'volumechapters' ||
      route.name === 'editchapter',
  );

  const accountLabel = computed(
    () => ustore.user?.realname?.trim() || ustore.user?.username || '—',
  );

  const dgWidth = computed(() => dialogWidth(gostore.clientWidth));

  const themeIcon = (mode: string) => {
    if (selectedMode.value === mode) return IconoirCheck;
    if (mode === 'light') return IconoirSunLight;
    if (mode === 'dark') return IconoirHalfMoon;
    return IconoirSettings;
  };
  const localeIcon = (lang: string) => (lostore.locale === lang ? IconoirCheck : IconoirTranslate);

  const afterNavigate = () => {
    if (window.innerWidth < 1024) {
      closeMobileNav();
    }
  };

  // ***************** 对话框 ***************** //
  const pwdDialogVisible = ref(false);
  const sysPrefDialogVisible = ref(false);
  const editPwdDialog = defineAsyncComponent(() => import('~/components/user/EditPwdDialog.vue'));
  const sysPrefDialog = defineAsyncComponent(
    () => import('~/components/preference/SystemPreferences.vue'),
  );

  const openDialog = () => {
    gostore.dialogPopup = true;
  };
  const closeDialogLoading = () => {
    // 沿用原有约定：子组件在打开后通知父级收起 loading
  };

  const exit = async () => {
    try {
      await ElMessageBox.confirm(_t('common.confirm_exit'), _t('ui.logout'), {
        showClose: false,
        confirmButtonText: _t('common.btn_exit'),
        cancelButtonText: _t('common.btn_cancel'),
        type: 'warning',
      });

      useUserStore().logout();
      gostore.$reset();
      closeMobileNav();
      router.push({ name: 'login' });
    } catch {
      // 取消退出
    }
  };

  const handleCommand = (cmd: string | number | object) => {
    switch (cmd) {
      case 'pwd':
        openDialog();
        pwdDialogVisible.value = true;
        break;
      case 'theme_light':
        setColorMode('light');
        break;
      case 'theme_dark':
        setColorMode('dark');
        break;
      case 'theme_auto':
        setColorMode('auto');
        break;
      case 'locale_zhcn':
        lostore.setLocale('zhCN');
        break;
      case 'locale_zhtw':
        lostore.setLocale('zhTW');
        break;
      case 'locale_en':
        lostore.setLocale('enUS');
        break;
      case 'sysp':
        if (!ustore.isAdmin) break;
        openDialog();
        sysPrefDialogVisible.value = true;
        break;
      case 'users':
        closeMobileNav();
        router.push({ name: 'users' });
        break;
      case 'exit':
        exit();
        break;
      default:
        break;
    }
  };
</script>
<style scoped>
  .sidebar {
    position: sticky;
    top: 0;
    display: flex;
    flex-direction: column;
    gap: 0;
    height: 100vh;
    padding: 18px 12px 14px;
    background: var(--app-panel);
    border-right: 1px solid var(--app-line);
  }

  .sidebar--drawer {
    position: static;
    height: 100%;
    padding-top: 16px;
    border-right: 0;
  }

  .sidebar__brand {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    padding: 0 6px 0 8px;
  }

  .brand {
    display: flex;
    gap: 10px;
    align-items: center;
    min-width: 0;
    border-radius: 8px;
  }

  .brand__mark {
    display: block;
    flex: 0 0 auto;
    width: 40px;
    height: 40px;
    background: var(--app-panel);
    border-radius: 4px;
  }

  html.dark .brand__mark {
    background: #fbf4e2;
    box-shadow: inset 0 0 0 1px rgb(88 49 27 / 10%);
  }

  .brand__text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.25;
  }

  .brand__name {
    font-family: var(--app-font-serif);
    font-size: 17px;
    font-weight: 500;
    color: var(--app-ink);
    letter-spacing: 0.01em;
    white-space: nowrap;
  }

  .brand__sub {
    font-size: 11px;
    color: var(--app-ink-3);
    letter-spacing: 0.1em;
  }

  .sidebar__scroll {
    flex: 1 1 auto;
    min-height: 0;
    padding: 0 4px;
    margin: 0 -4px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-top: 20px;
  }

  .nav--cats {
    gap: 1px;
    padding-top: 0;
  }

  .nav__label {
    margin: 22px 8px 6px;
    font-size: 11.5px;
    color: var(--app-ink-3);
    letter-spacing: 0.04em;
  }

  .nav__item {
    display: flex;
    gap: 9px;
    align-items: center;
    height: 33px;
    padding: 0 8px;
    font-size: 13.5px;
    line-height: 1;
    color: var(--app-ink-2);
    border-radius: 8px;
    transition:
      background-color 0.15s var(--app-ease),
      color 0.15s var(--app-ease);
  }

  .nav__item svg {
    width: 16px;
    height: 16px;
    color: var(--app-ink-3);
    transition: color 0.15s var(--app-ease);
  }

  .nav__item:hover {
    color: var(--app-ink);
    background: var(--app-raised);
  }

  .nav__item.is-active {
    color: var(--app-ink);
    background: var(--app-raised);
  }

  .nav--cats .nav__item.is-active {
    background: var(--app-accent-soft);
  }

  .nav__item.is-active svg {
    color: var(--app-accent-ink);
  }

  .nav__name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .nav__tick {
    flex: 0 0 auto;
    width: 5px;
    height: 5px;
    margin-left: 1px;
    background: var(--app-line-2);
    border-radius: 50%;
  }

  .nav__item.is-active .nav__tick {
    background: var(--app-accent);
  }

  .nav__count {
    margin-left: auto;
    font-family: var(--app-font-mono);
    font-size: 10.5px;
    font-variant-numeric: tabular-nums;
    color: var(--app-ink-3);
    letter-spacing: 0.01em;
  }

  .sidebar__account {
    flex: 0 0 auto;
    padding: 12px 6px 0;
    margin-top: 10px;
    border-top: 1px solid var(--app-line);
  }

  .account {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    padding: 0 2px 0 8px;
  }

  .account__id {
    min-width: 0;
    line-height: 1.3;
  }

  .account__name {
    font-family: var(--app-font-mono);
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    color: var(--app-ink);
    letter-spacing: 0.02em;
  }

  @media (width <= 1023px) {
    .sidebar {
      padding: 16px 14px 14px;
    }
  }
</style>
