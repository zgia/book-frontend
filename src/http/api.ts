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

  static async getVolumes(params: Params) {
    return request<{ items: Volume[]; book: Book }>(sprintf('/book/%u/volumes', params.book_id));
  }

  static async getVolume(params: Params) {
    return request<Volume>(sprintf('/book/%u/volume/%u', params.book_id, params.id));
  }

  static async updateVolume(params: Params) {
    return request<{ id: number }>(
      sprintf('/book/%u/volume/%u', params.book_id, params.id),
      params,
      'post',
    );
  }

  static async deleteVolume(params: Params) {
    return request(sprintf('/book/%u/volume/%u', params.book_id, params.id), {}, 'delete');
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
    return request<{ content: string }>(
      sprintf('/book/%u/volchapters/%u', params.book_id, params.id),
      params,
    );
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
