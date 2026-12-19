import { createContext, useContext } from 'react'
import type { BlogConfig } from './types.ts'

export const BlogContext = createContext<{
  config: BlogConfig
  href: (route: string) => string
} | null>(null)

export function useBlog() {
  const blog = useContext(BlogContext)
  if (!blog) throw new Error('BlogContext가 필요합니다.')
  return blog
}
