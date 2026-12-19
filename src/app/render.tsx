import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { sectionTitles } from '../shared/data/routes.ts'
import type { AppProps, BlogConfig, Page } from '../shared/data/types.ts'
import { App } from './App.tsx'

const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')

export function sitemap(routes: Iterable<string>, base: URL) {
  const entries = [...routes].map(route =>
    `  <url><loc>${escape(new URL(route.slice(1), base).href)}</loc></url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`
}

function pageTitle(page: Page) {
  if (page.kind === 'post') return page.post.seoTitle
  if (page.kind === 'directory') return sectionTitles[page.section]
  return [page.group.label, page.number > 1 && `${page.number}페이지`].filter(Boolean).join(' · ')
}

function Head({ config, page, base }: { config: BlogConfig; page: Page; base: URL }) {
  const { site, author } = config
  const canonical = new URL(page.route.slice(1), base).href
  const title = pageTitle(page)
  const article = page.kind === 'post' ? page : undefined
  const description = article?.post.description ?? site.description
  return (
    <>
      <title>{title ? `${title} | ${site.title}` : site.title}</title>
      <meta name="description" content={description} />
      <meta name="author" content={author.name} />
      <link rel="canonical" href={canonical} />
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:site_name" content={site.title} />
      <meta property="og:title" content={article?.post.title || title || site.title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta name="twitter:card" content="summary" />
      {article && <meta property="article:published_time" content={article.post.date} />}
      <link rel="stylesheet" href={`${base.pathname}fonts/font.css`} />
      {article?.content.hasMath && <link rel="stylesheet" href={`${base.pathname}assets/katex/katex.min.css`} />}
      {article?.content.hasMermaid && <script defer src={`${base.pathname}assets/mermaid.min.js`} />}
    </>
  )
}

export function renderPage(template: string, config: BlogConfig, base: URL, page: Page) {
  const props: AppProps = { config, page, basePath: base.pathname }
  const data = JSON.stringify(props, (key, value) => key === 'html' ? undefined : value)
    .replaceAll('<', '\\u003c')
  const head = renderToStaticMarkup(<Head config={config} page={page} base={base} />)
  const html = renderToString(<App {...props} />)
  return template
    .replace('lang="ko"', () => `lang="${escape(config.site.language)}"`)
    .replace('<!--blog-head-->', () => head)
    .replace('<!--blog-data-->', () => `<script id="blog-data" type="application/json">${data}</script>`)
    .replace('<!--blog-app-->', () => html)
}
