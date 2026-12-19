import { useBlog } from '../data/BlogContext.tsx'
import type { GroupLink } from '../data/types.ts'

export function PostDate({ date }: { date: string }) {
  const [year, month, day] = date.split('-')
  return <time dateTime={date}>{`${year}년 ${Number(month)}월 ${Number(day)}일`}</time>
}

export function TagList({ tags, active }: { tags: GroupLink[]; active?: string }) {
  const { href } = useBlog()
  if (!tags.length) return null
  return (
    <div className="tags">
      {tags.map(tag => (
        <a key={tag.route} href={href(tag.route)} aria-current={tag.route === active ? 'page' : undefined}>
          {tag.label}
        </a>
      ))}
    </div>
  )
}
