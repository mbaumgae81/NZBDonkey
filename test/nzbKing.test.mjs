import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { build } from 'esbuild'

// Exercise the real engine with isolated browser/network boundaries, never live credentials.
const state = {}
const bundled = await build({
  entryPoints: ['src/services/searchengines/nzbKingEngine/functions.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  define: { 'import.meta.env.FIREFOX': 'false' },
  plugins: [{
    name: 'browser-test-boundaries',
    setup(builder) {
      builder.onResolve({ filter: /^(#imports|#i18n|@\/|\.\.\/functions$|\.\.\/defaultEngine\/functions$)/ }, args => ({ path: args.path, namespace: 'mock' }))
      builder.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: `
        const state = globalThis.__nzbKingTest;
        export const browser = state.browser;
        export const i18n = { t: value => value };
        export const processHtmlResponse = async (...args) => state.process(...args);
        export const registerCookieRule = async domain => state.cookieRules.push(domain);
        export const removeCookieRule = async () => state.removed++;
        export const removeCookies = async () => { state.authenticated = false; };
        export const search = async (...args) => { state.searches.push(args); return 'search-response'; };
        export const setURL = (options, url) => ({ ...options, url });
        export const getBaseDomainFromURL = () => 'nzbking.com';
        export default { info() {}, warn() {}, error() {} };
      `, loader: 'js' }))
    },
  }],
})
globalThis.__nzbKingTest = state
const engine = { name: 'NZBKing', type: 'nzbKingEngine', settings: { username: 'example-user', password: 'example-password', searchURL: 'https://nzbking.com/?q=%s' } }
const originalFetch = globalThis.fetch
function reset() {
  Object.assign(state, {
    authenticated: false, cookieRules: [], removed: 0, searches: [], rules: [], requests: [],
    process: async () => ({ example: 'parsed NZB' }),
  })
  // The exported browser object stays stable between cases.
}
const browser = { runtime: { id: 'test-extension' }, cookies: { getAll: async () => state.authenticated ? [{ name: '__Host-nzbking' }] : [] }, declarativeNetRequest: { updateSessionRules: async rule => state.rules.push(rule) } }
// Module mocks capture the initial browser object by reference.
// Install it before rebuilding the import namespace used by the cases.
state.browser = browser
const loaded = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text + '\n// initialized browser').toString('base64')}`)
function setup(loginStatus = 0, httpStatus = 200) {
  reset()
  globalThis.fetch = async (url, options) => {
    state.requests.push({ url, options })
    if (!options?.method) return new Response('<input name="csrfmiddlewaretoken" value="test-csrf">')
    state.authenticated = loginStatus === 0 && httpStatus === 200
    return new Response(JSON.stringify({ status: loginStatus }), { status: httpStatus })
  }
}

test('NZBKing signs in with CSRF and credentials, searches and removes temporary rules', async () => {
  setup()
  try {
    assert.deepEqual(await loaded.getNZB('example-header', engine), { example: 'parsed NZB' })
    assert.equal(state.requests.length, 2)
    const request = state.requests[1]
    assert.equal(request.url, 'https://www.nzbking.com/signin/')
    assert.equal(request.options.credentials, 'include')
    assert.deepEqual(Object.fromEntries(request.options.body), { csrfmiddlewaretoken: 'test-csrf', currenturl: '', user: 'example-user', 'current-password': 'example-password' })
    assert.equal(state.searches.length, 1)
    assert.equal(state.searches[0][1].credentials, 'include')
    assert.equal(state.removed, 1)
    assert.deepEqual(state.rules.at(-1), { removeRuleIds: [10001] })
  } finally { globalThis.fetch = originalFetch }
})

test('NZBKing reuses an existing authentication cookie', async () => {
  setup()
  state.authenticated = true
  try {
    await loaded.getNZB('example-header', engine)
    assert.equal(state.requests.length, 0)
    assert.equal(state.searches.length, 1)
  } finally { globalThis.fetch = originalFetch }
})

test('NZBKing rejects invalid credentials without searching', async () => {
  setup(2)
  try {
    await assert.rejects(() => loaded.getNZB('example-header', engine), /check username and password/)
    assert.equal(state.searches.length, 0)
    assert.deepEqual(state.rules.at(-1), { removeRuleIds: [10001] })
  } finally { globalThis.fetch = originalFetch }
})

test('NZBKing reports login rate limits without searching', async () => {
  setup(2, 429)
  try {
    await assert.rejects(() => loaded.getNZB('example-header', engine), /Too many sign-in attempts/)
    assert.equal(state.searches.length, 0)
  } finally { globalThis.fetch = originalFetch }
})

test('NZBKing cleans up the cookie rule when parsing fails', async () => {
  setup()
  state.authenticated = true
  state.process = async () => { throw new Error('no matching result') }
  try {
    await assert.rejects(() => loaded.getNZB('example-header', engine), /no matching result/)
    assert.equal(state.removed, 1)
  } finally { globalThis.fetch = originalFetch }
})

test('default list exposes NZBKing credentials and cookie logs do not include values', async () => {
  const list = JSON.parse(await readFile('lists/searchEnginesList.json', 'utf8'))
  const nzbking = list.data.find(item => item.name === 'NZBKing')
  assert.equal(nzbking.type, 'nzbKingEngine')
  assert.equal(nzbking.settings.username, '')
  assert.equal(nzbking.settings.password, '')
  const source = await readFile('src/services/searchengines/functions.ts', 'utf8')
  assert.doesNotMatch(source, /log\.[a-z]+\([^\n]*\$\{cookieString\}/)
})


test('NZBKing overrides legacy URL and retries without filters only after empty results', async () => {
  setup()
  state.authenticated = true
  let parses = 0
  state.process = async () => {
    if (++parses === 1) throw new Error('no results from search engine "NZBKing"')
    return { example: 'parsed NZB' }
  }
  try {
    await loaded.getNZB('example-header', engine, { group: 'alt.binaries.test', date: '1795944868' })
    assert.equal(state.searches.length, 2)
    const first = new URL(state.searches[0][2].settings.searchURL)
    assert.equal(first.pathname, '/search/')
    assert.equal(first.searchParams.get('gr'), 'alt.binaries.test')
    assert.ok(first.searchParams.get('from'))
    const second = new URL(state.searches[1][2].settings.searchURL)
    assert.equal(second.searchParams.has('gr'), false)
    assert.equal(second.searchParams.has('from'), false)
    assert.equal(state.removed, 1)
  } finally { globalThis.fetch = originalFetch }
})
