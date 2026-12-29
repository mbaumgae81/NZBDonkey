export type SearchContext = { group?: string; date?: string }

/** NZBLNK d is Unix seconds. Use a UTC day window to tolerate indexing boundaries. */
export function buildNzbKingSearchURL(context: SearchContext = {}): string {
  const url = new URL('https://www.nzbking.com/search/')
  url.searchParams.set('q', '%s')
  if (context.group) url.searchParams.set('gr', context.group)
  const seconds = context.date && /^\d+$/.test(context.date) ? Number(context.date) : NaN
  const date = new Date(seconds * 1000)
  if (Number.isFinite(seconds) && seconds > 0 && !Number.isNaN(date.getTime())) {
    const day = date.toISOString().slice(0, 10)
    url.searchParams.set('from', day)
    url.searchParams.set('to', day)
  }
  // The shared search helper replaces %s with the header.
  return url.toString().replace('%25s', '%s')
}
