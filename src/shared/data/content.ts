import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import type { BlogConfig, GroupLink, PostInfo, PostLink, Section } from './types.ts'

function yaml(path: string) {
  try {
    return parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new Error(`${path}을 읽을 수 없습니다. ${error}`)
  }
}

function required(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field}에 문자열을 입력해 주세요.`)
  return value.trim().normalize('NFC')
}

export function readConfig(root: string): BlogConfig {
  const config: BlogConfig = yaml(join(root, 'blog.config.yaml'))
  const { site, author, posts, navigation, sidebar, rendering } = config
  for (const key of ['title', 'description', 'language'] as const) {
    site[key] = required(site[key], `site.${key}`)
  }
  author.name = required(author.name, 'author.name')
  for (const key of ['role', 'bio', 'email'] as const) {
    if (author[key] != null) author[key] = required(author[key], `author.${key}`)
  }
  if (author.email && !/^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(author.email)) {
    throw new Error('author.email 주소를 확인해 주세요.')
  }
  for (const key of ['github', 'portfolio'] as const) {
    if (!/^https?:\/\//.test(author[key])) throw new Error(`author.${key} 주소를 확인해 주세요.`)
  }
  if (!Number.isInteger(posts.perPage) || posts.perPage < 1) {
    throw new Error('posts.perPage는 1 이상의 정수여야 합니다.')
  }
  if (!['date', 'title'].includes(posts.sortBy) || !['asc', 'desc'].includes(posts.sortOrder)) {
    throw new Error('posts.sortBy는 date 또는 title, sortOrder는 asc 또는 desc를 사용하세요.')
  }
  if (!['category', 'all', false].includes(navigation.previousNext)) {
    throw new Error('navigation.previousNext는 category, all 또는 false를 사용하세요.')
  }
  for (const key of ['categories', 'archives', 'tags'] as const) {
    if (typeof sidebar[key] !== 'boolean') throw new Error(`sidebar.${key}는 true 또는 false를 사용하세요.`)
  }
  for (const key of ['math', 'mermaid', 'toc', 'codeCopy'] as const) {
    if (typeof rendering[key] !== 'boolean') throw new Error(`rendering.${key}는 true 또는 false를 사용하세요.`)
  }
  return config
}

function directories(root: string) {
  if (!existsSync(root)) return []
  return readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
    .map(entry => entry.name)
    .sort()
}

function slug(name: string) {
  const value = name.toLowerCase().replace(/[\s/]+/g, '-')
    .replace(/\+/g, '-plus').replace(/#/g, '-sharp')
    .replace(/[^\p{L}\p{M}\p{N}._-]+/gu, '-').replace(/^[.-]+|[.-]+$/g, '')
  if (!value) throw new Error(`주소를 만들 수 없는 이름입니다. ${name}`)
  return value
}

function readPost(dir: string, folder: string, category: string): PostInfo {
  const match = /^(\d{4}-\d\d-\d\d)-([\p{L}\p{N}]+(?:[-_.][\p{L}\p{N}]+)*)$/u.exec(folder)
  if (!match) throw new Error(`${dir} 게시글 폴더 이름은 YYYY-MM-DD-slug 형식이어야 합니다.`)
  const [, date, id] = match
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error(`${dir}의 작성일이 유효하지 않습니다.`)
  }
  const meta = yaml(join(dir, 'config.yaml'))
  const title = required(meta?.title, `${dir} title`)
  const description = required(meta.description, `${dir} description`)
  const seoTitle = meta.seo_title == null ? title : required(meta.seo_title, `${dir} seo_title`)
  const tags = meta.tags ?? []
  if (!Array.isArray(tags)) throw new Error(`${dir} tags는 목록이어야 합니다.`)
  const labels = new Set(tags.map(tag => required(tag, `${dir} tags`)))
  const categoryId = slug(category)
  return {
    date, title, description, seoTitle,
    category: { label: category, route: `/categories/${categoryId}/` },
    route: `/${categoryId}/${id.toLowerCase()}/`,
    tags: [...labels].map(label => ({ label, route: `/tags/${slug(label)}/` })),
  }
}

interface Group extends GroupLink { posts: PostInfo[] }
const byDate = (a: PostInfo, b: PostInfo) => a.date.localeCompare(b.date) || a.route.localeCompare(b.route)

function group(map: Map<string, Group>, { route, label }: GroupLink, post: PostInfo) {
  const entry = map.get(route) ?? { route, label, posts: [] }
  if (entry.label !== label) throw new Error(`분류 주소 중복 ${route} (${entry.label}, ${label})`)
  entry.posts.push(post)
  map.set(route, entry)
}

function connect(posts: PostInfo[]) {
  const chronological = posts.toSorted(byDate)
  const links: PostLink[] = chronological.map(({ title, route }) => ({ title, route }))
  chronological.forEach((post, i) => {
    post.prev = links[i - 1]
    post.next = links[i + 1]
  })
}

export function loadPosts(root: string, config: BlogConfig) {
  const posts: PostInfo[] = []
  const base = join(root, 'posts')
  const directoriesByRoute = new Map<string, string>()
  for (const name of directories(base)) {
    const category = name.normalize('NFC')
    for (const folder of directories(join(base, name))) {
      const dir = join(base, name, folder)
      const post = readPost(dir, folder.normalize('NFC'), category)
      if (directoriesByRoute.has(post.route)) throw new Error(`게시글 URL 중복 ${post.route} (${dir})`)
      directoriesByRoute.set(post.route, dir)
      posts.push(post)
    }
  }

  const { sortBy, sortOrder } = config.posts
  posts.sort(sortBy === 'date' ? byDate : (a, b) => a.title.localeCompare(b.title, 'ko') || byDate(a, b))
  if (sortOrder === 'desc') posts.reverse()

  const categories = new Map<string, Group>()
  const archives = new Map<string, Group>()
  const tags = new Map<string, Group>()
  for (const post of posts) {
    const [year, month] = post.date.split('-')
    group(categories, post.category, post)
    group(archives, { route: `/archives/${year}/${month}/`, label: `${year}년 ${Number(month)}월` }, post)
    for (const tag of post.tags) group(tags, tag, post)
  }
  if (config.navigation.previousNext === 'category') {
    for (const category of categories.values()) connect(category.posts)
  } else if (config.navigation.previousNext === 'all') connect(posts)

  const groups: Record<Section, Group[]> = {
    categories: [...categories.values()].sort((a, b) => a.label.localeCompare(b.label, 'ko')),
    archives: [...archives.values()].sort((a, b) => b.route.localeCompare(a.route)),
    tags: [...tags.values()].sort((a, b) => b.posts.length - a.posts.length),
  }
  return { posts, groups, directoriesByRoute }
}
