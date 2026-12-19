import { useBlog } from '../../shared/data/BlogContext.tsx'
import type { ListingPage } from '../../shared/data/types.ts'
import { Listing } from '../../shared/ui/Listing.tsx'

function ContactLink({ label, url }: { label: string; url: string }) {
  return (
    <a href={url}>
      <span>{label}</span><span>{url.replace(/^(?:https?:\/\/|mailto:)|\/$/g, '')}</span>
    </a>
  )
}

export function Home({ page }: { page: ListingPage }) {
  const { config: { author } } = useBlog()
  if (page.number !== 1) return <Listing page={page} />
  return (
    <div className="landing">
      <section className="profile" id="about-me" aria-labelledby="profile-title">
        <h2 id="profile-title">About me</h2>
        <p className="identity">
          <strong>{author.name}</strong>
          {author.role && <span>{author.role}</span>}
        </p>
        {author.bio && <p className="bio">{author.bio}</p>}
        <h2 id="contact">Contact</h2>
        <address aria-labelledby="contact">
          {author.email && <ContactLink label="이메일" url={`mailto:${author.email}`} />}
          <ContactLink label="포트폴리오" url={author.portfolio} />
          <ContactLink label="깃허브" url={author.github} />
        </address>
      </section>
      <Listing page={page} />
    </div>
  )
}
