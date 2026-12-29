import assert from 'node:assert/strict'
import test from 'node:test'
import { buildNzbKingSearchURL } from '../src/services/searchengines/nzbKingEngine/query.ts'

test('new endpoint carries group and UTC posting day from Unix seconds', () => {
  const url = new URL(buildNzbKingSearchURL({ group: 'alt.binaries.test', date: '1795944868' }))
  assert.equal(url.origin + url.pathname, 'https://www.nzbking.com/search/')
  assert.equal(url.searchParams.get('q'), '%s')
  assert.equal(url.searchParams.get('gr'), 'alt.binaries.test')
  const day = new Date(1795944868 * 1000).toISOString().slice(0, 10)
  assert.equal(url.searchParams.get('from'), day)
  assert.equal(url.searchParams.get('to'), day)
})
test('optional and malformed dates never produce invalid date filters', () => {
  for (const date of [undefined, '', 'not-a-date', '-1', '999999999999999999999']) {
    const url = new URL(buildNzbKingSearchURL({ date }))
    assert.equal(url.searchParams.has('from'), false)
    assert.equal(url.searchParams.has('to'), false)
  }
})
test('group values cannot inject additional query parameters', () => {
  const url = new URL(buildNzbKingSearchURL({ group: 'a&po=other' }))
  assert.equal(url.searchParams.get('gr'), 'a&po=other')
  assert.equal(url.searchParams.has('po'), false)
})
