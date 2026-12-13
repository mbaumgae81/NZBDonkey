import assert from 'node:assert/strict'
import test from 'node:test'

import { enqueueMonkeyNzb, normalizeMonkeyToken } from '../src/services/nzbfile/monkeyAdapter.ts'
import { isAbortError, runMonkeySearchRoute, shouldFallbackToMonkey, shouldUseMonkey } from '../src/services/nzbfile/monkeyRouting.ts'

const config = { adapterURL: 'https://monkey.example/base/', token: '  Bearer top-secret  ' }
const fullLink = 'nzblnk:?h=header&t=Title&p=secret&g=group&d=2026-01-01'

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

test('submits the complete NZBLNK once to the durable server queue and completes on acceptance', async () => {
  const calls = []
  const result = await enqueueMonkeyNzb(fullLink, config, {
    fetch: async (input, init) => {
      calls.push({ url: String(input), init })
      return jsonResponse({ id: 'queue-1', state: 'queued', accepted: true, duplicate: false }, 202)
    },
  })

  assert.deepEqual(result, { id: 'queue-1', state: 'queued', duplicate: false })
  assert.equal(calls.length, 1, 'acceptance must not poll or fetch an NZB')
  assert.equal(calls[0].url, 'https://monkey.example/base/api/queue')
  assert.equal(calls[0].init?.method, 'POST')
  assert.deepEqual(JSON.parse(String(calls[0].init?.body)), { nzblnk: fullLink })
  assert.equal(new Headers(calls[0].init?.headers).get('Authorization'), 'Bearer top-secret')
})

test('records duplicate durable acceptance without a second request', async () => {
  let calls = 0
  const result = await enqueueMonkeyNzb(fullLink, config, {
    fetch: async () => {
      calls += 1
      return jsonResponse({ id: 'queue-1', state: 'queued', accepted: true, duplicate: true }, 202)
    },
  })

  assert.equal(calls, 1)
  assert.equal(result.duplicate, true)
})

test('trims raw tokens and optionally strips a Bearer prefix', () => {
  assert.equal(normalizeMonkeyToken(' raw-token '), 'raw-token')
  assert.equal(normalizeMonkeyToken(' Bearer raw-token '), 'raw-token')
  assert.equal(normalizeMonkeyToken('bearer\t raw-token'), 'raw-token')
})

test('reports clear adapter errors and rejects incomplete queue responses', async () => {
  await assert.rejects(
    () => enqueueMonkeyNzb(fullLink, config, { fetch: async () => jsonResponse({}, 401) }),
    /rejected the token \(401\)/
  )
  await assert.rejects(
    () => enqueueMonkeyNzb(fullLink, config, { fetch: async () => jsonResponse({}, 429) }),
    /queue is busy or full \(429\)/
  )
  await assert.rejects(
    () => enqueueMonkeyNzb(fullLink, config, {
      fetch: async () => jsonResponse({ id: 'queue-1', state: 'queued', accepted: false, duplicate: false }, 202),
    }),
    /did not accept/
  )
})

test('search-engines-first keeps Monkey idle after a usable browser NZB', async () => {
  let normalSearches = 0
  const route = await runMonkeySearchRoute(true, 'search-engines-first', async () => {
    normalSearches += 1
    return 'found'
  }, async () => {
    throw new Error('Monkey must not run when an engine found an NZB')
  })
  assert.equal(route, 'found')
  assert.equal(normalSearches, 1)
})

test('search-engines-first queues Monkey exactly once after all enabled engines have no usable NZB', async () => {
  let normalSearches = 0
  let monkeyQueues = 0
  const route = await runMonkeySearchRoute(true, 'search-engines-first', async () => {
    normalSearches += 1
    return 'no-results'
  }, async () => {
    monkeyQueues += 1
  })

  assert.equal(route, 'monkey')
  assert.equal(monkeyQueues, 1)
})

test('disabled Monkey and direct mode preserve their normal and queue ownership respectively', async () => {
  let disabledSearches = 0
  const disabledRoute = await runMonkeySearchRoute(false, 'search-engines-first', async () => {
    disabledSearches += 1
    return 'no-results'
  }, async () => {
    throw new Error('disabled Monkey must not queue')
  })
  let directSearches = 0
  let directQueues = 0
  const directRoute = await runMonkeySearchRoute(true, 'direct', async () => {
    directSearches += 1
    return 'found'
  }, async () => {
    directQueues += 1
  })

  assert.equal(disabledRoute, 'no-results')
  assert.equal(disabledSearches, 1)
  assert.equal(directRoute, 'monkey')
  assert.equal(directSearches, 0, 'direct mode must bypass browser search engines')
  assert.equal(directQueues, 1)
  assert.equal(shouldUseMonkey(true, 'direct'), true)
  assert.equal(shouldFallbackToMonkey(true, 'search-engines-first'), true)
})

test('mixed engine failures and no-engine configuration fall back, while cancellation propagates', async () => {
  const engineOutcomes = [new Error('first engine unavailable'), 'no-results']
  let queues = 0
  const normalSearch = async () => {
    for (const outcome of engineOutcomes) {
      if (outcome instanceof Error) continue
      if (outcome === 'found') return 'found'
    }
    return 'no-results'
  }
  const mixedRoute = await runMonkeySearchRoute(true, 'search-engines-first', normalSearch, async () => { queues += 1 })
  const noEngineRoute = await runMonkeySearchRoute(true, 'search-engines-first', async () => 'no-engines', async () => { queues += 1 })
  const abort = new DOMException('cancelled', 'AbortError')

  assert.equal(mixedRoute, 'monkey')
  assert.equal(noEngineRoute, 'monkey')
  assert.equal(queues, 2)
  assert.equal(isAbortError(abort), true)
  await assert.rejects(
    () => runMonkeySearchRoute(true, 'search-engines-first', async () => { throw abort }, async () => { queues += 1 }),
    (error) => error === abort
  )
  assert.equal(queues, 2, 'cancellation must not queue Monkey')
})
