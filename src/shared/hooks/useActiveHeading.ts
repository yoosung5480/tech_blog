import { useEffect, useState } from 'react'

export function useActiveHeading(toc: { id: string }[]) {
  const [active, setActive] = useState<string>()

  useEffect(() => {
    if (!toc.length) return
    const headings = toc.map(({ id }) => document.getElementById(id))

    function update() {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const index = atBottom ? toc.length - 1
        : headings.findLastIndex(item => item && item.getBoundingClientRect().top <= 110)
      setActive(toc[Math.max(index, 0)].id)
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    window.addEventListener('load', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      window.removeEventListener('load', update)
    }
  }, [toc])

  return active
}
