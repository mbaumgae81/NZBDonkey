import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { enqueueMonkeyNzb, normalizeMonkeyToken } from '../src/services/nzbfile/monkeyAdapter.ts'
import { shouldUseMonkey } from '../src/services/nzbfile/monkeyRouting.ts'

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

test('does not select Monkey when disabled, preserving normal search behavior', () => {
  assert.equal(shouldUseMonkey(false), false)
  assert.equal(shouldUseMonkey(true), true)
})

test('NZBFileObject queue route has no polling, NZB download, validation, or target dispatch after acceptance', async () => {
  const source = await readFile(new URL('../src/services/nzbfile/nzbFile.class.ts', import.meta.url), 'utf8')
  const monkeyMethod = source.slice(source.indexOf('private async searchMonkey'), source.indexOf('private async processResult'))

  assert.match(monkeyMethod, /enqueueMonkeyNzb\(this\.nzblnk \|\| '', settings\)/)
  assert.match(monkeyMethod, /this\.status = 'queued'/)
  assert.doesNotMatch(monkeyMethod, /processResult|addNzbFile|validate\(|sendToTargets|fetchMonkeyNzb/)
  assert.match(source, /if \(shouldUseMonkey\(monkeySettings\.enabled\)\) \{\n        await this\.searchMonkey\(monkeySettings\)\n      \} else \{\n        this\.targets/)
})
