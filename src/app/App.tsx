import { Archive } from '../pages/Archive/Archive.tsx'
import { Category } from '../pages/Category/Category.tsx'
import { Home } from '../pages/Home/Home.tsx'
import { Post } from '../pages/Post/Post.tsx'
import { Tag } from '../pages/Tag/Tag.tsx'
import { BlogContext } from '../shared/data/BlogContext.tsx'
import type { AppProps, Page } from '../shared/data/types.ts'

const navigation = [
  ['home', '/#articles', '전체 글'],
  ['categories', '/categories/', '카테고리'],
  ['archives', '/archives/', '아카이브'],
  ['about', '/#about-me', 'About me'],
] as const

function PageView({ page }: { page: Page }) {
  if (page.kind === 'post') return <Post page={page} />
  switch (page.section) {
    case 'home': return <Home page={page} />
    case 'categories': return <Category page={page} />
    case 'archives': return <Archive page={page} />
    case 'tags': return <Tag page={page} />
  }
}

export function App({ config, page, basePath }: AppProps) {
  const href = (route: string) => basePath + encodeURI(route.slice(1))
  const { site, author } = config
  const section = page.kind === 'post' ? null : page.section
  return (
    <BlogContext.Provider value={{ config, href }}>
      <a className="skip" href="#main">본문으로 건너뛰기</a>
      <header className="site-header">
        <div className="wrap bar">
          <a className="brand" href={href('/')}>{site.title}</a>
          <nav aria-label="주 메뉴">
            {navigation.map(([key, path, label]) => (
              <a key={key} href={href(path)} aria-current={section === key ? 'page' : undefined}>{label}</a>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="wrap"><PageView page={page} /></main>
      <footer className="site-footer">
        <div className="wrap bar">
          <span>© {author.name}</span>
          {page.route === '/' ? <a href="#">맨 위로</a> : (
            <nav aria-label="외부 링크">
              <a href={author.github}>GitHub</a>
              <a href={author.portfolio}>포트폴리오</a>
            </nav>
          )}
        </div>
      </footer>
    </BlogContext.Provider>
  )
}
