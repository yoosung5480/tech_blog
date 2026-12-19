import { useBlog } from '../data/BlogContext.tsx'
import type { DirectoryPage } from '../data/types.ts'
import { PostDate } from './PostMeta.tsx'

export function Directory({ groups, title }: { groups: DirectoryPage['groups']; title: string }) {
  const { href } = useBlog()
  return (
    <>
      <h1 className="page-title">{title}</h1>
      <div className="directory">
        {!groups.length && <p className="empty">아직 작성한 글이 없습니다.</p>}
        {groups.map(group => (
          <section key={group.route} className="group">
            <h2>
              <a href={href(group.route)}>
                {group.label} <span className="count">{group.posts.length}</span>
              </a>
            </h2>
            {group.posts.map(post => (
              <a key={post.route} className="index-row" href={href(post.route)}>
                <span>{post.title}</span><PostDate date={post.date} />
              </a>
            ))}
          </section>
        ))}
      </div>
    </>
  )
}
