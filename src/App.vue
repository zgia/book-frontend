<template>
  <el-config-provider size="default" namespace="ep" :locale="locale">
    <router-view v-if="isAuth" />

    <div
      v-else
      class="app-shell"
      :class="{
        'app-shell--flush': hideSidebar,
        'app-shell--reader-night':
          route.meta.reader && reader.customBackground === readingPalettes.night.background,
      }"
    >
      <AppSidebar v-if="!hideSidebar" />
      <div class="app-shell__body">
        <router-view name="header" />
        <main
          class="app-main"
          :class="{
            'app-main--reading': route.meta.reader,
            'app-main--reader-background': route.meta.reader && reader.customBackground,
          }"
          :style="route.meta.reader ? reader.styles : undefined"
        >
          <router-view v-slot="{ Component }">
            <keep-alive include="BookDirectory">
              <component :is="Component" />
            </keep-alive>
          </router-view>
        </main>
        <footer class="app-foot">
          <span class="app-foot__mark">{{ $t('ui.private_library') }}</span>
          <span class="u-num">{{ VITE_COPYRIGHT }} · {{ year }}</span>
        </footer>
      </div>
    </div>

    <el-drawer
      v-if="!isAuth"
      v-model="mobileNavOpen"
      direction="ltr"
      size="280px"
      :with-header="false"
      class="nav-drawer"
    >
      <AppSidebar in-drawer />
    </el-drawer>
  </el-config-provider>
</template>
<script lang="ts" setup>
  import { computed, watch } from 'vue';
  import { useEventListener, useTitle } from '@vueuse/core';
  import { ElConfigProvider } from 'element-plus';
  import { useRoute } from 'vue-router';
  import zhCN from 'element-plus/dist/locale/zh-cn';
  import zhTW from 'element-plus/dist/locale/zh-tw';
  import enUS from 'element-plus/dist/locale/en';
  import AppSidebar from '~/components/layouts/AppSidebar.vue';
  import { useOptionsStore, useLocaleStore } from '~/stores';
  import { readingPalettes, useReaderStore } from '~/stores/reader';
  import { mobileNavOpen, closeMobileNav } from '~/composables';
  import { _t } from '~/locales';

  const gostore = useOptionsStore();
  const lostore = useLocaleStore();
  const route = useRoute();
  const reader = useReaderStore();

  const isAuth = computed(() => route.name === 'login');
  const hideSidebar = computed(() => !!route.meta.hideSidebar);

  const VITE_COPYRIGHT = import.meta.env.VITE_COPYRIGHT;
  const year = new Date().getFullYear();

  // 设置网页 Title
  const setWebTitle = () => {
    useTitle(_t('app.title'));
  };
  setWebTitle();

  const locale = computed(() =>
    lostore.locale === 'enUS' ? enUS : lostore.locale === 'zhTW' ? zhTW : zhCN,
  );
  watch(
    () => lostore.locale,
    () => {
      setWebTitle();
    },
  );

  // 路由变化时收起移动端导航
  watch(
    () => route.fullPath,
    () => closeMobileNav(),
  );

  // 调整页面宽度（表格列、对话框宽度依赖）
  useEventListener(window, 'resize', () => {
    gostore.clientWidth = document.body.clientWidth;
  });
</script>
