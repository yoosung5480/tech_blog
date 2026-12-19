import MarkdownIt, { type Token } from 'markdown-it'
import { katex } from '@mdit/plugin-katex'
import hljs from 'highlight.js'

import type { BlogConfig, MarkdownContent } from './types.ts'

function addHeadingIds(tokens: Token[], toc: MarkdownContent['toc'] | null) {
  const used = new Set(['main', 'root', 'blog-data'])
  for (const [index, token] of tokens.entries()) {
    if (token.type !== 'heading_open') continue

    const text = (tokens[index + 1].children ?? []).map(child => child.content).join('').trim()
    const slug = text.normalize('NFC').toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'section'
    let id = slug
    for (let suffix = 2; used.has(id); suffix++) id = `${slug}-${suffix}`
    used.add(id)
    token.attrSet('id', id)

    const level = Number(token.tag.slice(1))
    if (text && (level === 2 || level === 3)) toc?.push({ id, text, level })
  }
}

export function renderMarkdown(source: string, rendering: Partial<BlogConfig['rendering']> = {}) {
  const { math = true, mermaid = true, toc = true, codeCopy = true } = rendering
  const result: MarkdownContent = { html: '', toc: [], hasMath: false, hasMermaid: false, hasCode: false }
  const md = new MarkdownIt({ html: false })
  const { escapeHtml } = md.utils

  md.core.ruler.push('heading_ids', ({ tokens }) => {
    addHeadingIds(tokens, toc ? result.toc : null)
  })

  function renderCode(tokens: Token[], index: number) {
    const { info, content } = tokens[index]
    const language = info.trim().split(/\s+/)[0].toLowerCase()
    if (mermaid && language === 'mermaid') {
      result.hasMermaid = true
      return `<pre class="mermaid">${escapeHtml(content)}</pre>\n`
    }

    result.hasCode = true
    const code = hljs.getLanguage(language)
      ? hljs.highlight(content, { language }).value
      : escapeHtml(content)
    const label = escapeHtml(language || 'text')
    const header = codeCopy
      ? `<div class="code-header"><span>${label}</span><button type="button" data-copy>복사</button></div>`
      : ''
    return `<div class="code-block">${header}<pre><code class="hljs language-${label}">${code}</code></pre></div>\n`
  }
  md.renderer.rules.fence = renderCode
  md.renderer.rules.code_block = renderCode

  if (math) {
    md.use(katex, {
      mathFence: true,
      transformer(html: string) {
        result.hasMath = true
        return html
      },
    })
  }

  result.html = md.render(source)
  return result
}
