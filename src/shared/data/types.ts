export interface BlogConfig {
  site: { title: string; description: string; language: string; url?: string }
  author: { name: string; github: string; portfolio: string; role?: string; bio?: string; email?: string }
  posts: { perPage: number; sortBy: 'date' | 'title'; sortOrder: 'asc' | 'desc' }
  navigation: { previousNext: 'category' | 'all' | false }
  sidebar: { categories: boolean; archives: boolean; tags: boolean }
  rendering: { math: boolean; mermaid: boolean; toc: boolean; codeCopy: boolean }
}

export interface GroupLink { label: string; route: string }
export interface PostLink { title: string; route: string }
export interface PostSummary extends PostLink {
  description: string
  date: string
  category: GroupLink
}
export interface PostInfo extends PostSummary {
  seoTitle: string
  tags: GroupLink[]
  prev?: PostLink
  next?: PostLink
}

export interface MarkdownContent {
  html: string
  toc: { id: string; text: string; level: number }[]
  hasMath: boolean
  hasMermaid: boolean
  hasCode: boolean
}

export interface ArticlePage {
  kind: 'post'
  route: string
  post: PostInfo
  content: MarkdownContent
}

export type Section = 'categories' | 'archives' | 'tags'
export type Filters = Record<Section, (GroupLink & { count: number })[]>

export interface ListingPage {
  kind: 'listing'
  route: string
  section: Section | 'home'
  group: { route: string; label?: string }
  posts: PostSummary[]
  count: number
  number: number
  total: number
  filters: Filters
}

export interface DirectoryPage {
  kind: 'directory'
  route: string
  section: Section
  groups: (GroupLink & { posts: (PostLink & { date: string })[] })[]
}

export type Page = ArticlePage | ListingPage | DirectoryPage
export interface AppProps {
  config: BlogConfig
  basePath: string
  page: Page
}
