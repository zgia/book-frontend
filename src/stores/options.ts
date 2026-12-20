import { defineStore } from 'pinia';
import { SystemService } from '~/http';
import { intval } from '~/utils';
import { Book, Category } from '~/models';

const VITE_PAGE_SIZE = intval(import.meta.env.VITE_PAGE_SIZE);

export const useOptionsStore = defineStore('globalOptions', {
  state: () => ({
    pagesize: VITE_PAGE_SIZE,
    categories: [] as Category[],
    bookCount: 0,
    ollamaModels: [] as string[],
    ollamaModel: '',
    categoryMap: {},
    options: {},
    book: null as Book | null,
    chapterTitle: '',
    headerIndex: '',
    dialogPopup: false,
    clientWidth: document.body.clientWidth,
    loaded: false,
    optionsRequestId: 0,
    query: '',
  }),
  actions: {
    async getOptions() {
      const requestId = ++this.optionsRequestId;
      try {
        const resp = await SystemService.options();
        if (requestId === this.optionsRequestId) {
          this.loaded = true;

          this.options = resp.data.options;
          this.pagesize = intval(resp.data.pagesize) ?? this.pagesize;
          this.categories = resp.data.categories;
          this.bookCount = resp.data.book_count;
          this.ollamaModels = resp.data.ollama_models ?? [];
          if (!this.ollamaModels.includes(this.ollamaModel)) {
            this.ollamaModel = this.ollamaModels[0] ?? '';
          }
          this.categories.forEach((v) => {
            this.categoryMap[v['id']] = v['title'];
          });
        }
        return resp;
      } catch (error) {
        console.error('getOptions', error);
        throw error;
      }
    },
  },
});
