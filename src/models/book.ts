export interface Book {
  id: number;
  category_id?: number | string;
  title: string;
  alias?: string;
  author?: string;
  author_former_name?: string;
  summary?: string;
  source?: string;
  cover?: string;
  word_count?: number;
  is_finished?: number;
  latest?: string;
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
  created_at?: string;
}

export interface Volume {
  id: number;
  book_id?: number;
  title: string;
  summary?: string;
  cover?: string;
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
  books?: [];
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
