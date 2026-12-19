import baseHeader from '~/components/layouts/BaseHeader.vue';

export const routes = [
  {
    name: 'login',
    path: '/login',
    component: () => import('~/components/Login.vue'),
  },
  {
    name: 'booklist',
    path: '/',
    components: {
      default: () => import('~/components/book/BookList.vue'),
      header: baseHeader,
    },
    meta: { scrollToTop: true, permission: 'read' },
  },
  {
    name: 'bookvolumes',
    path: '/book/:book_id/volume',
    components: {
      default: () => import('~/components/book/BookVolumes.vue'),
      header: baseHeader,
    },
    meta: { permission: 'read' },
  },
  {
    name: 'volumechapters',
    path: '/book/:book_id/volcha/:volume_id',
    components: {
      default: () => import('~/components/book/VolumeChapters.vue'),
      header: baseHeader,
    },
    meta: { permission: 'read', hideSidebar: true, reader: true },
  },
  {
    name: 'bookindex',
    path: '/book/:book_id/index',
    components: {
      default: () => import('~/components/book/BookIndex.vue'),
      header: baseHeader,
    },
    meta: { permission: 'read' },
  },
  {
    name: 'bookchapters',
    path: '/book/:book_id/chapter/:chapter_id',
    components: {
      default: () => import('~/components/book/BookChapters.vue'),
      header: baseHeader,
    },
    meta: { scrollToTop: true, permission: 'read', hideSidebar: true, reader: true },
  },
  {
    name: 'editchapter',
    path: '/book/:book_id/editchapter/:chapter_id',
    components: {
      default: () => import('~/components/book/EditChapter.vue'),
      header: baseHeader,
    },
    meta: { permission: 'read', edit: true },
  },
  {
    name: 'search',
    path: '/search',
    components: {
      default: () => import('~/components/Search.vue'),
      header: baseHeader,
    },
    meta: { scrollToTop: true, permission: 'read' },
  },
  {
    name: 'author',
    path: '/author/index',
    components: {
      default: () => import('~/components/author/Index.vue'),
      header: baseHeader,
    },
    meta: { admin: true },
  },
  {
    // 用户管理：仅内置管理员（ID=1）可访问
    name: 'users',
    path: '/users',
    components: {
      default: () => import('~/components/user/UserManagement.vue'),
      header: baseHeader,
    },
    meta: { admin: true },
  },
  {
    name: 'notfound',
    path: '/:pathMatch(.*)*',
    component: () => import('~/components/NotFound.vue'),
  },
];
