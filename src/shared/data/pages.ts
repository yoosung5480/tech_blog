import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadPosts } from './content.ts'
import { renderMarkdown } from './markdown.ts'
import { pagePath } from './routes.ts'
import type { BlogConfig, Filters, ListingPage, Page, PostInfo, Section } from './types.ts'

export function loadPages(root: string, config: BlogConfig) {
  const { posts, groups, directoriesByRoute } = loadPosts(root, config)
  const pages = new Map<string, Page>()
  function add(page: Page) {
    if (pages.has(page.route)) throw new Error(`URL 중복 ${page.route}`)
    pages.set(page.route, page)
  }

  const sections = Object.keys(groups) as Section[]
  const filters: Filters = { categories: [], archives: [], tags: [] }
  for (const section of sections) {
    if (config.sidebar[section]) {
      filters[section] = groups[section].map(({ label, route, posts }) => ({ label, route, count: posts.length }))
    }
  }

  function listing(section: ListingPage['section'], items: PostInfo[], route: string, label?: string) {
    const { perPage } = config.posts
    const total = Math.max(1, Math.ceil(items.length / perPage))
    for (let number = 1; number <= total; number++) {
      const start = (number - 1) * perPage
      add({
        kind: 'listing', section, route: pagePath(route, number), group: { route, label },
        count: items.length, number, total, filters,
        posts: items.slice(start, start + perPage).map(({ route, title, description, category, date }) =>
          ({ route, title, description, category, date })),
      })
    }
  }

  listing('home', posts, '/')
  for (const section of sections) {
    add({
      kind: 'directory', section, route: `/${section}/`,
      groups: groups[section].map(({ label, route, posts }) => ({
        label, route, posts: posts.map(({ title, route, date }) => ({ title, route, date })),
      })),
    })
    for (const group of groups[section]) listing(section, group.posts, group.route, group.label)
  }
  for (const post of posts) {
    const dir = directoriesByRoute.get(post.route)!
    const source = readFileSync(join(dir, 'content.md'), 'utf8')
    add({ kind: 'post', route: post.route, post, content: renderMarkdown(source, config.rendering) })
  }
  return { pages, directoriesByRoute }
}
