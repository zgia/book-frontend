import { RouteLocationNormalized, createRouter, createWebHistory } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useUserStore, useOptionsStore } from '~/stores';
import { getToken } from '~/utils';
import { routes } from './routes';
import { _t } from '~/locales';

// scrollBehavior:
// - only available in html5 history mode
// - defaults to no scroll behavior
// - return false to prevent scroll
const scrollBehavior = (to, from, savedPosition) => {
  if (to.meta.reader && (to.query.resume === '1' || typeof to.query.bookmark === 'string')) {
    // 正文加载后，由阅读器恢复到保存的段落。
    return false;
  }

  if (savedPosition) {
    // savedPosition is only available for popstate navigations.
    return savedPosition;
  }

  if (to.meta.keepScroll) {
    return false;
  }

  // 从图书列表到目录页时，强制滚动到顶部
  if (from.name === 'booklist' && to.name === 'bookindex') {
    return { top: 0 };
  }

  const position = {};
  // new navigation.
  // scroll to anchor by returning the selector
  if (to.hash) {
    position['selector'] = to.hash;
  }
  // check if any matched route config has meta that requires scrolling to top
  if (to.matched.some((m) => m.meta.scrollToTop)) {
    // cords will be used if no selector is provided,
    // or if the selector didn't match any element.
    position['top'] = 0;
    position['left'] = 0;
  }
  // if the returned position is falsy or an empty object,
  // will retain current scroll position.
  return position;
};

// 使用createWebHistory时，浏览器直接打开非首页链接时会404，这时需要在
// nginx 的 location / {...} 内添加: try_files $uri $uri/ /index.html;
//
// location / {
//   try_files $uri $uri/ /index.html;
// }
//
// @see https://router.vuejs.org/zh/guide/essentials/history-mode.html
const router = createRouter({
  history: createWebHistory(),
  routes, // `routes: routes` 的缩写
  scrollBehavior,
});

const haveNoPermission = (status = 0) => {
  ElMessage.error('ROUTER' + status + ': ' + _t('common.no_permission'));

  return { name: 'booklist' };
};

router.beforeEach(async (to: RouteLocationNormalized, from: RouteLocationNormalized) => {
  localStorage.setItem('reqtoken', '' + Date.now());

  if (getToken()) {
    if (to.name === 'login') {
      return { name: 'booklist' };
    } else {
      try {
        const userStore = useUserStore();
        await userStore.getUser();

        if (!useOptionsStore().loaded) {
          await useOptionsStore().getOptions();
        }

        // 部分路由需要检查权限，其他路由不需要检查权限
        const required = to.meta.permission as string | undefined;
        if (required && !userStore.hasPermission(required)) {
          return haveNoPermission(403);
        }

        // 管理页面仅内置管理员可访问
        if (to.meta.admin && !userStore.isAdmin) {
          return haveNoPermission(403);
        }

        // 编辑章节等写操作页面需要编辑权限
        if (to.meta.edit && !userStore.canEdit) {
          return haveNoPermission(403);
        }

        // 控制目录页是否需要缓存数据
        if (to.name === 'bookindex') {
          // 从章节页进入目录页，保留数据和滚动
          if (from.name === 'bookchapters' || from.name === 'volumechapters') {
            to.meta.keepAlive = true;
            to.meta.keepScroll = false;
          } else {
            // 其他情况（如从首页进入），刷新数据+回顶部
            to.meta.keepAlive = false;
            to.meta.keepScroll = true;
          }
        }
      } catch (err: any) {
        console.error('router.beforeEach.error', err, typeof err);
        // 已经登录，有些页面无权限查看，则跳转回首页
        if (err.status === 403) {
          return haveNoPermission(403);
        } else {
          ElMessage.error('ROUTERX: ' + (err.message || err.msg || err));

          useUserStore().logout();
          return { name: 'login' };
        }
      }
    }
  } else if (to.name !== 'login') {
    useUserStore().logout();
    return { name: 'login' };
  }
});

export default router;
