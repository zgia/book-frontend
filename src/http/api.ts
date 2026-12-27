import axios from 'axios';
import { getToken } from '~/utils';
import { request, download } from './request';
import { sprintf } from 'sprintf-js';
import {
  UserInfo,
  UserRecord,
  Book,
  Volume,
  Chapter,
  Category,
  SearchResult,
  Author,
  ChapterComment,
} from '~/models';

interface Params {
  id?: number;
  book_id?: number;
  rate?: number;
  next?: number;
  q?: string;
  chapter_id?: number;
  comment_id?: number;
  paragraph?: number;
  content?: string;
}

export class SystemService {
  static async options() {
    return request<{
      categories: Category[];
      book_count: number;
      ollama_models: string[];
      options: object;
      pagesize: number;
    }>('/options');
  }

  static async operator() {
    return request('/operator');
  }
}

export class UserService {
  static async dologin(params: object) {
    return request<{ token: string; user: UserInfo }>('/auth/login', params, 'post');
  }

  static async userInfo() {
    return request<{ user: UserInfo }>('/auth/user');
  }

  static async changePassword(params: object) {
    return request('/auth/changepassword', params, 'post');
  }
}

// 用户管理（仅内置管理员可用）
export class UserAdminService {
  static async list(params: object) {
    return request<{ total: number; items: UserRecord[] }>('/user/index', params);
  }

  static async get(params: Params) {
    return request<UserRecord>(sprintf('/user/%u', params.id));
  }

  static async update(params: object) {
    const id = (params as Params).id ?? 0;
    return request<UserRecord>(sprintf('/user/%u', id), params, 'post');
  }

  static async delete(params: Params) {
    return request(sprintf('/user/%u', params.id), params, 'delete');
  }
}

// 不受全局响应拦截器约束的 axios 实例：用于下载 blob（原图）。
// 拦截器会把响应解包成 { code, data }，二进制内容不能走那条路。
const rawClient = axios.create();
rawClient.interceptors.request.use((config) => {
  config.headers = config.headers ?? {};
  config.headers.Authorization = 'Bearer ' + getToken();
  return config;
});

// 卷插画
export interface Illustration {
  id: number;
  file_id: string;
  title: string;
  caption: string;
  width: number;
  height: number;
  display_size: number;
  origin_size: number;
  // 展示版（WebP），列表与浏览用它
  display: string;
  // 原图接口地址，需带 token 请求
  origin: string;
  is_cover: boolean;
  created_at: string;
}

// 批量上传时单张失败的明细
export interface UploadFailure {
  name: string;
  reason: string;
}

// 封面读写结果
export interface CoverInfo {
  book_id: number;
  volume_id?: number;
  cover: string;
  exists: boolean;
}

// 把文件包成 multipart 请求体，后端字段名固定为 file
const coverForm = (file: File) => {
  const form = new FormData();
  form.append('file', file, file.name);
  return form;
};

export class BookService {
  static async download(params: Params, fileName = '') {
    return download(sprintf('/book/%u/download', params.id), {}, fileName);
  }

  static async search(params: Params) {
    return request<SearchResult[]>('/search', params);
  }

  static async finish(params: Params) {
    return request(sprintf('/book/%u/finish', params.id), params, 'post');
  }

  static async list(params: object) {
    return request<{ total: number; items: Book[] }>('/book/books', params);
  }

  static async booksSize() {
    return request<{ data_size: number; index_size: number }>('/book/books/size');
  }

  static async updateBook(params: Params) {
    return request<{ id: number }>(sprintf('/book/%u', params.id), params, 'post');
  }

  static async getBook(params: Params) {
    return request<Book>(sprintf('/book/%u', params.id));
  }

  static async deleteBook(params: Params) {
    return request(sprintf('/book/%u', params.id), params, 'delete');
  }

  static async rateBook(params: Params) {
    return request(sprintf('/book/%u', params.id), params, 'post');
  }

  // 图书封面：上传成功返回刷新后的图书
  static async uploadBookCover(id: number, file: File) {
    return request<Book>(sprintf('/book/%u/cover', id), coverForm(file), 'post');
  }

  static async getBookCover(id: number) {
    return request<CoverInfo>(sprintf('/book/%u/cover', id));
  }

  static async deleteBookCover(id: number) {
    return request<CoverInfo>(sprintf('/book/%u/cover', id), {}, 'delete');
  }

  static async getVolumes(params: Params) {
    return request<{ items: Volume[]; book: Book }>(sprintf('/book/%u/volumes', params.book_id));
  }

  static async getVolume(params: Params) {
    return request<Volume>(sprintf('/book/%u/volume/%u', params.book_id, params.id));
  }

  static async updateVolume(params: Volume & { position?: number }) {
    return request<{ id: number }>(
      sprintf('/book/%u/volume/%u', params.book_id, params.id),
      params,
      'post',
    );
  }

  static async deleteVolume(params: Params) {
    return request(sprintf('/book/%u/volume/%u', params.book_id, params.id), {}, 'delete');
  }

  // 卷封面：卷 ID 为 0 时尚未创建，必须先保存卷
  static async uploadVolumeCover(bookId: number, volumeId: number, file: File) {
    return request<Volume>(
      sprintf('/book/%u/volume/%u/cover', bookId, volumeId),
      coverForm(file),
      'post',
    );
  }

  static async getVolumeCover(bookId: number, volumeId: number) {
    return request<CoverInfo>(sprintf('/book/%u/volume/%u/cover', bookId, volumeId));
  }

  static async deleteVolumeCover(bookId: number, volumeId: number) {
    return request<CoverInfo>(sprintf('/book/%u/volume/%u/cover', bookId, volumeId), {}, 'delete');
  }

  // 卷插画：列表、批量上传、改标题、删除、设为封面
  static async listIllustrations(bookId: number, volumeId: number) {
    return request<{ items: Illustration[]; total: number }>(
      sprintf('/book/%u/volume/%u/illustrations', bookId, volumeId),
    );
  }

  static async uploadIllustrations(
    bookId: number,
    volumeId: number,
    files: File[],
    titles: string[] = [],
  ) {
    const form = new FormData();
    files.forEach((file) => form.append('files', file, file.name));
    // 标题与文件按顺序对应，缺省的视为空
    files.forEach((_, i) => form.append('titles', titles[i] ?? ''));

    return request<{ items: Illustration[]; failed: UploadFailure[]; created: number }>(
      sprintf('/book/%u/volume/%u/illustrations', bookId, volumeId),
      form,
      'post',
    );
  }

  static async updateIllustration(
    bookId: number,
    volumeId: number,
    illustId: number,
    data: { title?: string; caption?: string },
  ) {
    return request<Illustration>(
      sprintf('/book/%u/volume/%u/illustrations/%u', bookId, volumeId, illustId),
      data,
      'patch',
    );
  }

  static async deleteIllustration(bookId: number, volumeId: number, illustId: number) {
    return request(
      sprintf('/book/%u/volume/%u/illustrations/%u', bookId, volumeId, illustId),
      {},
      'delete',
    );
  }

  static async setVolumeCoverFromIllustration(bookId: number, volumeId: number, illustId: number) {
    return request<{ cover: string; id: number }>(
      sprintf('/book/%u/volume/%u/illustrations/%u/cover', bookId, volumeId, illustId),
      {},
      'post',
    );
  }

  // 原图需要带 token 取 blob（<img src> 无法携带 Authorization）
  // 全局响应拦截器会解包 { code, data }，binary 响应不能走那条路，
  // 这里用独立实例请求，返回原始 Blob。
  static async fetchIllustrationOrigin(
    bookId: number,
    volumeId: number,
    illustId: number,
  ): Promise<Blob> {
    const resp: unknown = await rawClient.get(
      sprintf('/book/%u/volume/%u/illustrations/%u/origin', bookId, volumeId, illustId),
      { responseType: 'blob' },
    );
    return (resp as { data: Blob }).data;
  }

  static async getChapters(params: Params) {
    return request<{
      book: Book;
      volumes: Volume[];
      items: Record<string, Chapter[]>;
    }>(sprintf('/book/%u/chapters', params.book_id));
  }

  static async getChapter(params: Params) {
    return request<{
      prev: Chapter;
      next: Chapter;
      current: Chapter;
      book: Book;
    }>(sprintf('/book/%u/chapter/%u', params.book_id, params.id), params);
  }

  static async getVolumeChapters(params: Params) {
    return request<{
      content?: string;
      chapters?: Pick<Chapter, 'title' | 'content' | 'content_format'>[];
    }>(sprintf('/book/%u/volchapters/%u', params.book_id, params.id), { ...params, structured: 1 });
  }

  static async updateChapter(params: Params) {
    return request(sprintf('/book/%u/chapter/%u', params.book_id, params.id), params, 'post');
  }

  static async deleteChapter(params: Params) {
    return request(sprintf('/book/%u/chapter/%u', params.book_id, params.id), {}, 'delete');
  }

  // 章节评论：paragraph = 0 为整章评论，>= 1 为第 N 段评论
  static async getChapterComments(params: Params) {
    return request<{ total: number; items: ChapterComment[] }>(
      sprintf('/book/%u/chapter/%u/comments', params.book_id, params.id),
    );
  }

  static async createChapterComment(params: Params) {
    return request<ChapterComment>(
      sprintf('/book/%u/chapter/%u/comments', params.book_id, params.id),
      params,
      'post',
    );
  }

  static async deleteChapterComment(params: Params) {
    return request(
      sprintf('/book/%u/chapter/%u/comments/%u', params.book_id, params.id, params.comment_id),
      {},
      'delete',
    );
  }
}

export class AuthorService {
  static async list(params: object) {
    return request<{ total: number; items: Author[] }>('/author/index', params);
  }

  static async updateAuthor(params: Params) {
    return request<{ id: number }>(sprintf('/author/%u', params.id), params, 'post');
  }

  static async getAuthor(params: Params) {
    return request<Author>(sprintf('/author/%u', params.id));
  }

  static async deleteAuthor(params: Params) {
    return request(sprintf('/author/%u', params.id), params, 'delete');
  }
}

export class ConfigService {
  static async list(params: object) {
    return request('/cnf/categories', params);
  }

  static async updateCategory(params: Params) {
    return request(sprintf('/cnf/category/%u', params.id), params, 'post');
  }

  static async deleteCategory(params: Params) {
    return request(sprintf('/cnf/category/%u', params.id), params, 'delete');
  }
}
