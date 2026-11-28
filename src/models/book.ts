export interface Book {
  id: number
  category_id?: number | string
  title: string
  alias?: string
  author?: string
  author_former_name?: string
  summary?: string
  source?: string
  cover?: string
  word_count?: number
  is_finished?: number
  latest?: string
  rate?: number
}

export interface Category {
  id: number
  parent_id: number
  title: string
  book_count?: number
}

export interface Chapter {
  id: number
  title: string
  volume_id?: number | string
  word_count?: number
  content?: string
}

export interface Volume {
  id: number
  book_id?: number
  title: string
  summary?: string
  cover?: string
}

export interface SearchResult {
  book_id: number | string
  author?: string
  bookTitle: string
  chapter_id: number | string
  chapter_title: string
  volume_id?: number | string
  volume_title?: string
  content: string
}

export interface Author {
  id: number
  name: string
  former_name?: string
  books?: []
}
