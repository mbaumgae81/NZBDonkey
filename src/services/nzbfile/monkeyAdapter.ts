export type MonkeySettings = {
  adapterURL: string
  token: string
}

type JobResponse = {
  id?: unknown
  state?: unknown
  status?: unknown
  result?: unknown
}

type FetchDependencies = {
  fetch?: typeof fetch
  sleep?: (milliseconds: number) => Promise<void>
  now?: () => number
  keepAlive?: () => Promise<unknown>
}

export type MonkeyNzb = {
  filename: string
  nzbText: string
}

const REQUEST_TIMEOUT = 25_000
const POLL_INTERVAL = 2_000
const TOTAL_TIMEOUT = 920_000
const KEEPALIVE_INTERVAL = 20_000

export const safeAdapterFilename = (file: string): string => {
  const filename = file.split(/[\\/]/).pop()?.trim() || ''
  if (!filename || filename === '.' || filename === '..' || /[\0\r\n]/.test(filename)) {
    throw new Error('Monkey returned no safe NZB filename')
  }
  if (!filename.toLowerCase().endsWith('.nzb')) throw new Error('Monkey returned a filename without .nzb')
  return filename
}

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
    if (!response.ok) throw new Error(`Monkey adapter request failed (${response.status})`)
    return response
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw new Error('Monkey adapter request timed out')
    throw e instanceof Error ? e : new Error(String(e))
  } finally {
    clearTimeout(timeout)
  }
}

const getJobResultFile = (job: JobResponse): string | undefined => {
  if (!job.result || typeof job.result !== 'object') return undefined
  const file = (job.result as { file?: unknown }).file
  return typeof file === 'string' ? file : undefined
}

export const fetchMonkeyNzb = async (
  nzblnk: string,
  settings: MonkeySettings,
  dependencies: FetchDependencies = {}
): Promise<MonkeyNzb> => {
  if (!settings.adapterURL.trim()) throw new Error('Monkey adapter URL is not configured')
  if (!settings.token.trim()) throw new Error('Monkey adapter token is not configured')
  const fetcher = dependencies.fetch ?? fetch
  const sleep = dependencies.sleep ?? ((milliseconds) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds)))
  const now = dependencies.now ?? Date.now
  const jobsURL = adapterURL(settings.adapterURL, '/api/jobs')
  const started = await request(fetcher, jobsURL, settings.token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nzblnk }),
  })
  if (started.status !== 202) throw new Error(`Monkey adapter returned ${started.status} instead of 202`)
  const job = (await started.json()) as JobResponse
  if (typeof job.id !== 'string' || !job.id) throw new Error('Monkey adapter returned no job ID')

  const startedAt = now()
  let lastKeepAlive = startedAt
  const pollURL = new URL(jobsURL)
  pollURL.searchParams.set('id', job.id)
  while (now() - startedAt < TOTAL_TIMEOUT) {
    const response = await request(fetcher, pollURL, settings.token)
    const poll = (await response.json()) as JobResponse
    if (poll.state === 'finished') {
      const file = getJobResultFile(poll)
      if (typeof poll.status !== 'number' || poll.status < 200 || poll.status >= 300 || !file) {
        const detail = typeof (poll.result as { error?: unknown } | null)?.error === 'string'
          ? `: ${(poll.result as { error: string }).error}`
          : ''
        throw new Error(`Monkey job failed${detail}`)
      }
      const downloadURL = adapterURL(settings.adapterURL, '/api/download')
      downloadURL.searchParams.set('file', file)
      const download = await request(fetcher, downloadURL, settings.token)
      return { filename: safeAdapterFilename(file), nzbText: await download.text() }
    }
    if (poll.state !== 'running') throw new Error('Monkey adapter returned an invalid job state')
    if (dependencies.keepAlive && now() - lastKeepAlive >= KEEPALIVE_INTERVAL) {
      await dependencies.keepAlive()
      lastKeepAlive = now()
    }
    await sleep(POLL_INTERVAL)
  }
  throw new Error('Monkey adapter job timed out after 920 seconds')
}
