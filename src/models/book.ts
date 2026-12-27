export type ContentFormat = 'text' | 'markdown';

export interface Book {
  id: number;
  category_id?: number | string;
  title: string;
  alias?: string;
  author?: string;
  author_former_name?: string;
  summary?: string;
  summary_format?: ContentFormat;
  source?: string;
  cover?: string;
  word_count?: number;
  is_finished?: number;
  latest?: string;
  latest_volume_title?: string;
  rate?: number;
}

export interface Category {
  id: number;
  parent_id: number;
  title: string;
  book_count?: number;
}

export interface Chapter {
  id: number;
  title: string;
  volume_id?: number | string;
  word_count?: number;
  content?: string;
  content_format?: ContentFormat;
  created_at?: string;
}

import type { Illustration } from '~/http/api';

export interface Volume {
  id: number;
  book_id?: number;
  title: string;
  summary?: string;
  cover?: string;
  // 目录接口（/book/:id/chapters）会带上本卷插画
  illustrations?: Illustration[];
}

// 封面大图预览里的一张图
// 单独的封面预览（CoverPreview）：一张图，可带说明
export interface PreviewItem {
  src: string;
  alt?: string;
  caption?: string;
}

// 大图查看器里的一项（MediaViewer）：可以是卷封面，也可以是带原图的插画
export interface MediaItem {
  // 展示版地址
  display: string;
  // 插画 ID；为 0 表示没有原图接口（例如单独上传的卷封面）
  id?: number;
  title?: string;
  caption?: string;
  width?: number;
  height?: number;
}

export interface SearchResult {
  book_id: number | string;
  author?: string;
  bookTitle: string;
  chapter_id: number | string;
  chapter_title: string;
  volume_id?: number | string;
  volume_title?: string;
  content: string;
}

export interface Author {
  id: number;
  name: string;
  former_name?: string;
  books?: Pick<Book, 'id' | 'title'>[] | null;
}

// 章节/段落评论。paragraph 为 0 表示针对整章，大于 0 表示按回车换行切分后的第 N 段（从 1 开始）。
export interface ChapterComment {
  id: number;
  book_id: number;
  chapter_id: number;
  paragraph: number;
  quote: string;
  content: string;
  user_id: number;
  username: string;
  realname?: string;
  mine: boolean;
  can_delete: boolean;
  created_at?: string;
  updated_at?: string;
}
