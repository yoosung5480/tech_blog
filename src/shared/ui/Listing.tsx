import { useBlog } from '../data/BlogContext.tsx'
import { pagePath, sectionTitles } from '../data/routes.ts'
import type { ListingPage, Section } from '../data/types.ts'
import { PostDate, TagList } from './PostMeta.tsx'

function Pagination({ page }: { page: ListingPage }) {
  const { href } = useBlog()
  const { group, number, total } = page
  if (total < 2) return null
  const start = Math.max(1, Math.min(number - 2, total - 4))
  const numbers = Array.from({ length: Math.min(total, 5) }, (_, index) => start + index)
  const url = (n: number) => href(pagePath(group.route, n))
  return (
    <nav className="pagination" aria-label="페이지">
      {number > 1 && <a rel="prev" href={url(number - 1)}>이전</a>}
      {numbers.map(n => <a key={n} href={url(n)} aria-current={n === number ? 'page' : undefined}>{n}</a>)}
      {number < total && <a rel="next" href={url(number + 1)}>다음</a>}
    </nav>
  )
}

function Sidebar({ page: { filters, group } }: { page: ListingPage }) {
  const { href } = useBlog()
  const sections = (Object.keys(sectionTitles) as Section[]).filter(key => filters[key].length)
  if (!sections.length) return null
  return (
    <aside className="filters" aria-label="글 찾아보기">
      {sections.map(key => (
        <section key={key}>
          <h2><a href={href(`/${key}/`)}>{sectionTitles[key]}</a></h2>
          {key === 'tags' ? <TagList tags={filters.tags} active={group.route} /> :
            filters[key].map(({ route, label, count }) => (
              <a key={route} className="side-row" href={href(route)}
                aria-current={route === group.route ? 'page' : undefined}>
                <span>{label}</span><span>{count}</span>
              </a>
            ))}
        </section>
      ))}
    </aside>
  )
}

export function Listing({ page }: { page: ListingPage }) {
  const { config, href } = useBlog()
  const { posts, group } = page
  const heading = <h1 className="page-title">{group.label ?? config.site.description}</h1>
  const feed = (
    <>
      <section className="feed">
        <h2>{group.label ? '게시글' : '전체 글'} <span className="count">{page.count}</span></h2>
        {posts.map(post => (
          <article key={post.route} className="summary">
            {group.route !== post.category.route &&
              <a className="category" href={href(post.category.route)}>{post.category.label}</a>}
            <h3><a href={href(post.route)}>{post.title}</a></h3>
            <p>{post.description}</p>
            <div className="byline"><PostDate date={post.date} /><span>{config.author.name}</span></div>
          </article>
        ))}
        {!posts.length && <p className="empty">아직 작성한 글이 없습니다.</p>}
        <Pagination page={page} />
      </section>
      <Sidebar page={page} />
    </>
  )
  return page.route === '/'
    ? <div id="articles">{heading}{feed}</div>
    : <>{heading}<div className="columns">{feed}</div></>
}
