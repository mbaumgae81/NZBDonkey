export type MonkeySettings = {
  adapterURL: string
  token: string
}

type QueueResponse = {
  id?: unknown
  state?: unknown
  accepted?: unknown
  duplicate?: unknown
}

type FetchDependencies = {
  fetch?: typeof fetch
}

export type MonkeyQueueAcceptance = {
  id: string
  state: string
  duplicate: boolean
}

const REQUEST_TIMEOUT = 25_000

const adapterURL = (baseURL: string, path: string): URL => {
  let base: URL
  try {
    base = new URL(baseURL)
  } catch {
    throw new Error('Monkey adapter URL is invalid')
  }
  if (!['http:', 'https:'].includes(base.protocol)) throw new Error('Monkey adapter URL must use HTTP or HTTPS')
  base.pathname = `${base.pathname.replace(/\/$/, '')}${path}`
  base.search = ''
  base.hash = ''
  return base
}

export const normalizeMonkeyToken = (token: string): string => token.trim().replace(/^Bearer\s+/i, '').trim()

const responseError = (status: number): Error => {
  switch (status) {
    case 401:
      return new Error('Monkey adapter rejected the token (401). Check the adapter token.')
    case 403:
      return new Error('Monkey adapter denied this request (403).')
    case 404:
      return new Error('Monkey adapter queue endpoint was not found (404). Check the adapter URL.')
    case 429:
      return new Error('Monkey adapter queue is busy or full (429). Try again later.')
    case 422:
      return new Error('Monkey adapter rejected this NZBLNK (422).')
    default:
      return new Error(`Monkey adapter queue request failed (${status}).`)
  }
}

const request = async (
  fetcher: typeof fetch,
  url: URL,
  token: string,
  init: RequestInit = {}
): Promise<Response> => {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)
  try {
    const response = await fetcher(url, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, ...init.headers },
      signal: controller.signal,
    })
    if (!response.ok) throw responseError(response.status)
    return response
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw new Error('Monkey adapter queue request timed out')
    throw e instanceof Error ? e : new Error(String(e))
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Submit a complete NZBLNK to the server-managed queue. A 202 means the server
 * has durably accepted the work; the extension deliberately does not poll,
 * download an NZB, validate it, or send it to local download targets.
 */
export const enqueueMonkeyNzb = async (
  nzblnk: string,
  settings: MonkeySettings,
  dependencies: FetchDependencies = {}
): Promise<MonkeyQueueAcceptance> => {
  if (!settings.adapterURL.trim()) throw new Error('Monkey adapter URL is not configured')
  const token = normalizeMonkeyToken(settings.token)
  if (!token) throw new Error('Monkey adapter token is not configured')

  const response = await request(dependencies.fetch ?? fetch, adapterURL(settings.adapterURL, '/api/queue'), token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nzblnk }),
  })
  if (response.status !== 202) throw new Error(`Monkey adapter returned ${response.status} instead of 202`)

  const accepted = (await response.json()) as QueueResponse
  if (typeof accepted.id !== 'string' || !accepted.id) throw new Error('Monkey adapter returned no queue ID')
  if (typeof accepted.state !== 'string' || !accepted.state) throw new Error('Monkey adapter returned no queue state')
  if (accepted.accepted !== true) throw new Error('Monkey adapter did not accept the queue request')
  if (typeof accepted.duplicate !== 'boolean') throw new Error('Monkey adapter returned an invalid duplicate flag')

  return { id: accepted.id, state: accepted.state, duplicate: accepted.duplicate }
}
