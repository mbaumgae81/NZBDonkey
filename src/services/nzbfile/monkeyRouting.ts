import type { SearchMode } from '@/services/monkey/settings'

/** Server-managed queue accepts the complete valid NZBLNK without client-side search metadata. */
export const shouldUseMonkey = (enabled: boolean, searchMode: SearchMode = 'direct'): boolean =>
  enabled && searchMode === 'direct'

/** Use Monkey only after every enabled browser search engine produced no usable NZB. */
export const shouldFallbackToMonkey = (enabled: boolean, searchMode: SearchMode = 'direct'): boolean =>
  enabled && searchMode === 'search-engines-first'

export type SearchOutcome = 'found' | 'no-engines' | 'no-results'
export type SearchRoute = SearchOutcome | 'monkey'

/**
 * Selects ownership of a valid NZBLNK. Engine failures are represented as
 * no-results by the caller; a rejection (including AbortError) is preserved.
 */
export const runMonkeySearchRoute = async (
  enabled: boolean,
  searchMode: SearchMode,
  searchNormal: () => Promise<SearchOutcome>,
  enqueueMonkey: () => Promise<void>
): Promise<SearchRoute> => {
  if (shouldUseMonkey(enabled, searchMode)) {
    await enqueueMonkey()
    return 'monkey'
  }
  const normalOutcome = await searchNormal()
  if (normalOutcome === 'found') return normalOutcome
  if (shouldFallbackToMonkey(enabled, searchMode)) {
    await enqueueMonkey()
    return 'monkey'
  }
  return normalOutcome
}

/** Abort signals are control flow, not failed search results. */
export const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException ? error.name === 'AbortError' : error instanceof Error && error.name === 'AbortError'
