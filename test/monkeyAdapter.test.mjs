import assert from 'node:assert/strict'
import test from 'node:test'

import { fetchMonkeyNzb, safeAdapterFilename } from '../src/services/nzbfile/monkeyAdapter.ts'
import { shouldUseMonkey } from '../src/services/nzbfile/monkeyRouting.ts'

const config = { adapterURL: 'https://monkey.example/', token: 'top-secret' }

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

test('submits the complete nzblnk in the job payload and authenticates every adapter request', async () => {
  const calls = []
  const fetcher = async (input, init) => {
    calls.push({ url: String(input), init })
    if (calls.length === 1) return jsonResponse({ id: 'job-1' }, 202)
    if (calls.length === 2) return jsonResponse({ id: 'job-1', state: 'finished', status: 200, result: { file: '../unsafe name.nzb' } })
    return new Response('<nzb><file /></nzb>', { status: 200 })
  }

  const result = await fetchMonkeyNzb('nzblnk:?h=header&t=Title&p=secret&g=group&d=2026-01-01', config, {
    fetch: fetcher,
    sleep: async () => undefined,
    now: (() => { let tick = 0; return () => (tick += 1) })(),
  })

  assert.equal(calls.length, 3)
  assert.equal(calls[0].url, 'https://monkey.example/api/jobs')
  assert.deepEqual(JSON.parse(String(calls[0].init?.body)), { nzblnk: 'nzblnk:?h=header&t=Title&p=secret&g=group&d=2026-01-01' })
  assert.equal(new Headers(calls[0].init?.headers).get('Authorization'), 'Bearer top-secret')
  assert.equal(calls[1].url, 'https://monkey.example/api/jobs?id=job-1')
  assert.equal(new Headers(calls[1].init?.headers).get('Authorization'), 'Bearer top-secret')
  assert.equal(new URL(calls[2].url).searchParams.get('file'), '../unsafe name.nzb')
  assert.equal(new Headers(calls[2].init?.headers).get('Authorization'), 'Bearer top-secret')
  assert.equal(result.filename, 'unsafe name.nzb')
  assert.equal(result.nzbText, '<nzb><file /></nzb>')
})

test('rejects adapter failures and never falls back to a normal search', async () => {
  await assert.rejects(
    () => fetchMonkeyNzb('nzblnk:?h=header&g=group&d=date', config, {
      fetch: async (_input, init) => init?.method === 'POST'
        ? jsonResponse({ id: 'job-1' }, 202)
        : jsonResponse({ id: 'job-1', state: 'running', status: null, result: null }),
      sleep: async () => undefined,
      now: (() => { let calls = 0; return () => calls++ === 0 ? 0 : 921_000 })(),
    }),
    /timed out/
  )
})

test('accepts only safe adapter filenames', () => {
  assert.equal(safeAdapterFilename('../evil.nzb'), 'evil.nzb')
  assert.equal(safeAdapterFilename('folder/unsafe name.nzb'), 'unsafe name.nzb')
  assert.throws(() => safeAdapterFilename('../'), /safe NZB filename/)
  assert.throws(() => safeAdapterFilename('release.exe'), /\.nzb/)
})


test('does not select Monkey when disabled, preserving normal search behavior', () => {
  assert.equal(shouldUseMonkey(false, { g: '', d: '' }), false)
  assert.equal(shouldUseMonkey(true, { g: 'alt.binaries.example', d: '2026-01-01' }), true)
  assert.throws(() => shouldUseMonkey(true, { g: '', d: '2026-01-01' }), /g and d/)
})

test('reports a finished Monkey job error without downloading or searching elsewhere', async () => {
  let calls = 0
  await assert.rejects(
    () => fetchMonkeyNzb('nzblnk:?h=header&g=group&d=date', config, {
      fetch: async (_input, init) => {
        calls += 1
        return init?.method === 'POST'
          ? jsonResponse({ id: 'job-1' }, 202)
          : jsonResponse({ id: 'job-1', state: 'finished', status: 422, result: { error: 'unresolvable link' } })
      },
      now: () => 0,
    }),
    /Monkey job failed: unresolvable link/
  )
  assert.equal(calls, 2)
})
