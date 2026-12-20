import { AUTHOR, PAGE_DATES, longDate } from '../lib/aeo'
import { cx } from '../lib/format'

/** "By Smuggler's Paradise team · Published … · Updated …", with machine-readable <time> dates for search and AI answers. */
export default function Byline({ path, className }: { path: string; className?: string }) {
  const d = PAGE_DATES[path]
  return (
    <p className={cx('text-sm text-ink-400', className)}>
      By <a href={AUTHOR.url} rel="author" className="font-semibold text-current hover:underline">{AUTHOR.name}</a>
      {d && <>
        <span aria-hidden> &middot; </span>Published <time dateTime={d.published}>{longDate(d.published)}</time>
        {d.modified !== d.published && <><span aria-hidden> &middot; </span>Updated <time dateTime={d.modified}>{longDate(d.modified)}</time></>}
      </>}
    </p>
  )
}
