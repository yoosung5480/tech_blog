import type { ArticlePage } from '../../shared/data/types.ts'
import { useBlog } from '../../shared/data/BlogContext.tsx'
import { useActiveHeading } from '../../shared/hooks/useActiveHeading.ts'
import { useArticleBody } from '../../shared/hooks/useArticleBody.ts'
import { PostDate, TagList } from '../../shared/ui/PostMeta.tsx'

export function Post({ page }: { page: ArticlePage }) {
  const { config, href } = useBlog()
  const { post, content } = page
  const prose = useArticleBody(content)
  const active = useActiveHeading(content.toc)
  const anchors = content.toc.map(({ id, text, level }) => (
    <a key={id} className={`level-${level}`} href={`#${id}`}
      aria-current={active === id ? 'location' : undefined}>
      {text}
    </a>
  ))

  return (
    <article className="columns reading">
      <header className="article-head">
        <a className="category" href={href(post.category.route)}>{post.category.label}</a>
        <h1>{post.title}</h1>
        <div className="byline"><PostDate date={post.date} /><span>{config.author.name}</span></div>
        {anchors.length > 0 && (
          <details className="mobile-toc">
            <summary>목차 <span>보기</span><span>닫기</span></summary>
            <nav aria-label="목차">{anchors}</nav>
          </details>
        )}
      </header>
      <div className="article-body">
        <div className="prose" ref={prose} dangerouslySetInnerHTML={{ __html: content.html }} />
        <TagList tags={post.tags} />
        <nav className="more" aria-label="다른 글">
          {post.prev && (
            <a className="index-row" rel="prev" href={href(post.prev.route)}>
              <span>이전 글</span>{post.prev.title}
            </a>
          )}
          {post.next && (
            <a className="index-row" rel="next" href={href(post.next.route)}>
              <span>다음 글</span>{post.next.title}
            </a>
          )}
          <a className="back" href={href('/')}>전체 글 보기</a>
        </nav>
      </div>
      {anchors.length > 0 && (
        <aside className="toc">
          <nav aria-label="목차"><h2>목차</h2>{anchors}</nav>
        </aside>
      )}
    </article>
  )
}
