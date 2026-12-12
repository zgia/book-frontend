import { defineStore } from 'pinia';
import { getToken, clearCaches, setCaches } from '~/utils';
import { UserService } from '~/http';
import { UserInfo } from '~/models';

export const useUserStore = defineStore('userinfo', {
  state: () => ({
    token: getToken(),
    user: null as UserInfo | null,
    permissions: [] as string[],
    isAdmin: false,
  }),

  getters: {
    hasPermission: (state) => (code: string) => {
      return state.isAdmin || state.permissions.includes(code);
    },
    canRead: (state) => state.isAdmin || state.permissions.includes('read'),
    canDownload: (state) => state.isAdmin || state.permissions.includes('book_download'),
    canEdit: (state) => state.isAdmin || state.permissions.includes('book_edit'),
    canDelete: (state) => state.isAdmin || state.permissions.includes('book_delete'),
    canComment: (state) => state.isAdmin || state.permissions.includes('comment_create'),
    canDeleteComment: (state) => state.isAdmin || state.permissions.includes('comment_delete'),
  },

  actions: {
    setUser(user: UserInfo) {
      this.user = user;
      this.permissions = Array.isArray(user.permissions) ? [...user.permissions] : [];
      this.isAdmin = !!user.is_admin;
    },

    dologin(user: object) {
      return new Promise((resolve, reject) => {
        UserService.dologin(user)
          .then((resp) => {
            setCaches(resp.data.token, resp.data.user);

            this.token = resp.data.token;
            this.setUser(resp.data.user);

            resolve(resp);
          })
          .catch((err) => {
            reject(err);
          });
      });
    },

    getUser() {
      // eslint-disable-next-line no-async-promise-executor
      return new Promise(async (resolve, reject) => {
        try {
          const resp = await UserService.userInfo();
          this.setUser(resp.data.user);

          resolve(resp);
        } catch (err) {
          console.error('useUserStore.getUser.userInfo', err);
          reject(err);
        }
      });
    },

    logout() {
      this.user = null;
      this.token = null;
      this.permissions = [];
      this.isAdmin = false;

      clearCaches();
    },
  },
});
