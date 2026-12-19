import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { Page } from '../data/types.ts'

// 개발 서버와 배포 빌드가 동일한 공개 경로를 사용한다.
export function resources(root: string, pages: Map<string, Page>, directories: Map<string, string>) {
  const files = new Map<string, string>()
  function add(url: string, path: string) {
    if (statSync(path).isFile()) {
      files.set(url, path)
      return
    }
    for (const entry of readdirSync(path, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || entry.name === '.DS_Store') continue
      const file = join(entry.parentPath, entry.name)
      const name = relative(path, file).replaceAll('\\', '/').normalize('NFC')
      files.set(`${url}/${name}`, file)
    }
  }

  const modules = join(root, 'node_modules')
  const font = join(modules, 'pretendard/dist/web/variable')
  add('/fonts/font.css', join(font, 'pretendardvariable-dynamic-subset.css'))
  add('/fonts/woff2-dynamic-subset', join(font, 'woff2-dynamic-subset'))
  const articles = [...pages.values()].filter(page => page.kind === 'post')
  if (articles.some(page => page.content.hasMath)) {
    add('/assets/katex/katex.min.css', join(modules, 'katex/dist/katex.min.css'))
    add('/assets/katex/fonts', join(modules, 'katex/dist/fonts'))
    add('/assets/katex/LICENSE', join(modules, 'katex/LICENSE'))
  }
  if (articles.some(page => page.content.hasMermaid)) {
    add('/assets/mermaid.min.js', join(modules, 'mermaid/dist/mermaid.min.js'))
    add('/assets/mermaid-LICENSE', join(modules, 'mermaid/LICENSE'))
  }
  for (const [route, dir] of directories) {
    const path = join(dir, 'content')
    if (existsSync(path)) add(`${route}content`, path)
  }
  return files
}
