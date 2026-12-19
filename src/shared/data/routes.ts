import type { Section } from './types.ts'

export const sectionTitles = {
  categories: '카테고리',
  archives: '아카이브',
  tags: '태그',
} satisfies Record<Section, string>

export function pagePath(route: string, number: number) {
  return number === 1 ? route : `${route}page/${number}/`
}
