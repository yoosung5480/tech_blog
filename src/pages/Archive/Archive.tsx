import { sectionTitles } from '../../shared/data/routes.ts'
import type { DirectoryPage, ListingPage } from '../../shared/data/types.ts'
import { Directory } from '../../shared/ui/Directory.tsx'
import { Listing } from '../../shared/ui/Listing.tsx'

export function Archive({ page }: { page: DirectoryPage | ListingPage }) {
  return page.kind === 'directory'
    ? <Directory title={sectionTitles.archives} groups={page.groups} />
    : <Listing page={page} />
}
