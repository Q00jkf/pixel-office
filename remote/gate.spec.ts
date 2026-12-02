// bun test remote：端點驗證（0.63.56）。分類、放行規則、PO_DEV 只限測試埠、本機金鑰檔的檢查；經 handle() 的端到端
import { afterAll, afterEach, expect, test } from 'bun:test'
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ACCESS_DEDUP_MS, accessShouldLog, BROWSER_SESSION_MAX, BROWSER_SESSION_MS, browserCookie, BrowserLogin, cookieValue, devMode, gate, gateClass, highRisk, hostOk, keyMatches, LOGIN_LINK_MS, loadLocalKey, rotateLog } from './gate'
import { _setConfigPatch, _setGatePatch, _setRosterTtl, browserLogin, HIRE_PERM_KEY_TEXT, HIRE_PERM_TEXT, handle, hirePerm, redactKey } from './server'
import { confirmScreen, typeLine } from './hr'

const dir = mkdtempSync(join(tmpdir(), 'po-gate-'))
afterAll(() => { _setGatePatch(undefined); rmSync(dir, { recursive: true, force: true }) })
// 每條測試後清掉身分與設定的替身（0.64.0，主管派工）：每條自己設 _setGatePatch，中途失敗也不會帶到下一條
afterEach(() => { _setGatePatch(undefined); _setConfigPatch(undefined); _setRosterTtl(1000) })

test('classes (0.64.1): approve/stuck/perm take JWT or key (key only from loopback, see gate test); page, scripts, styles, art, icons open; data and every other write need JWT or key', () => {
  for (const p of ['/approve', '/stuck', '/perm', '/auto-allow', '/model', '/effort']) expect(gateClass('POST', p)).toBe('either')
  for (const p of ['/', '/v2/scene.js', '/v2/scene.css', '/v2/assets/kv_splash_cat_sm.webp', '/v2/assets/desk.png', '/icon-192.png', '/icon.svg', '/manifest.webmanifest', '/vendor/marked.umd.js']) expect(gateClass('GET', p)).toBe('open')
  for (const p of ['/state.json', '/chat.json', '/live.json', '/profile.json', '/table-chat.json', '/table-notes.json', '/panel.svg', '/scene.svg', '/phone-live', '/approve-result', '/nope']) expect(gateClass('GET', p)).toBe('either')
  for (const p of ['/command', '/hire', '/fire', '/helper', '/upload', '/move', '/']) expect(gateClass('POST', p)).toBe('either')
  expect(gateClass('GET', '/v2/assets/../../remote.json')).toBe('either')
})

test('gate: JWT passes everything; key passes everything, but approve/stuck/perm/auto-allow only from loopback (0.64.1); nothing → 401 telling to use the Cloudflare address; dev and tailscale', () => {
  const none = { jwt: false, key: false }, off = { dev: false, tailscale: false }
  expect(gate('POST', '/approve', { jwt: true, key: false }, off)).toEqual({ ok: true, via: 'jwt' })
  expect(gate('POST', '/approve', { jwt: true, key: false }, { ...off, loopback: false })).toEqual({ ok: true, via: 'jwt' }) // 手機（經 Cloudflare）不看 loopback
  for (const p of ['/model', '/effort']) expect(gate('POST', p, { jwt: true, key: false }, { ...off, loopback: false })).toEqual({ ok: true, via: 'jwt' }) // 手機換模型、投入照舊
  for (const p of ['/approve', '/stuck', '/perm', '/auto-allow', '/model', '/effort']) {
    expect(gate('POST', p, { jwt: false, key: true }, off)).toEqual({ ok: true, via: 'key' }) // 沒給 loopback＝本機
    expect(gate('POST', p, { jwt: false, key: true }, { ...off, loopback: true })).toEqual({ ok: true, via: 'key' })
    expect(gate('POST', p, { jwt: false, key: true }, { ...off, loopback: false })).toMatchObject({ ok: false, status: 403, text: '用本機金鑰按允許、選項、換權限、換模型和投入程度，只收本機（127.0.0.1）連線' })
    expect(gate('POST', p, { jwt: false, key: false }, { dev: true, tailscale: true })).toMatchObject({ ok: false }) // 沒身分：測試埠、tailscale 都不能寫
  }
  expect(gate('POST', '/command', { jwt: false, key: true }, { ...off, loopback: false })).toEqual({ ok: true, via: 'key' }) // 其他端點不看 loopback（照舊）
  expect(gate('POST', '/command', { jwt: false, key: true }, off)).toEqual({ ok: true, via: 'key' })
  const r = gate('GET', '/state.json', none, off) as any
  expect(r).toMatchObject({ ok: false, status: 401 })
  expect(r.text).toContain('open_office.py')
  expect(gate('GET', '/state.json', none, { dev: true, tailscale: false })).toEqual({ ok: true, via: 'dev' })
  expect(gate('POST', '/command', none, { dev: true, tailscale: false })).toMatchObject({ ok: false, status: 401 }) // PO_DEV 只放行讀
  expect(gate('GET', '/chat.json', none, { dev: false, tailscale: true })).toEqual({ ok: true, via: 'tailscale' })
  expect(gate('POST', '/command', none, { dev: false, tailscale: true })).toMatchObject({ ok: false, status: 403, text: 'Tailscale 連進來只能看，不能改' })
  expect(gate('GET', '/', none, off)).toEqual({ ok: true, via: 'open' })
})

test('PO_DEV=1 only on 8781/8782; elsewhere ignored (and reported)', () => {
  expect(devMode('1', 8782)).toEqual({ dev: true, ignored: false })
  expect(devMode('1', 8781)).toEqual({ dev: true, ignored: false })
  expect(devMode('1', 8767)).toEqual({ dev: false, ignored: true })
  expect(devMode(undefined, 8782)).toEqual({ dev: false, ignored: false })
  expect(devMode('true', 8782)).toEqual({ dev: false, ignored: false })
})

test('local key file on Windows: mode is not checked (lstat always says 666), format still is', () => {
  const f = join(dir, 'kw'); writeFileSync(f, 'd'.repeat(64) + '\n')
  try { chmodSync(f, 0o666) } catch {}
  expect((loadLocalKey(f, undefined, 'win32') as any).key).toBe('d'.repeat(64))
  const m = join(dir, 'kw2'); writeFileSync(m, 'short\n')
  expect((loadLocalKey(m, undefined, 'win32') as any).error).toContain('格式不對')
})

// POSIX 權限只在 Mac／Linux 驗得到（Windows 的 lstat 沒有 600 可言）
test.skipIf(process.platform === 'win32')('local key file: created 0600 with 64 hex; reused; refused when too open, a symlink, or malformed', () => {
  const f = join(dir, 'k1')
  const a = loadLocalKey(f) as any
  expect(a.key).toMatch(/^[0-9a-f]{64}$/)
  expect(statSync(f).mode & 0o777).toBe(0o600)
  expect((loadLocalKey(f) as any).key).toBe(a.key)
  chmodSync(f, 0o644)
  expect((loadLocalKey(f) as any).error).toContain('權限太寬')
  chmodSync(f, 0o600)
  const l = join(dir, 'k2'); symlinkSync(f, l)
  expect((loadLocalKey(l) as any).error).toContain('不是一般檔')
  const m = join(dir, 'k3'); writeFileSync(m, 'short\n', { mode: 0o600 })
  expect((loadLocalKey(m) as any).error).toContain('格式不對')
  expect(readFileSync(f, 'utf8').trim()).toBe(a.key) // 沒被蓋掉
})

test('keyMatches: exact 64-hex only', () => {
  const k = 'a'.repeat(64)
  expect(keyMatches(k, k)).toBe(true)
  expect(keyMatches('b'.repeat(64), k)).toBe(false)
  expect(keyMatches(k.slice(1), k)).toBe(false)
  expect(keyMatches(null, k)).toBe(false)
  expect(keyMatches(k, undefined)).toBe(false)
})

test('through handle(): no auth → 401 on data and writes, page still served; right key passes; wrong key does not; key opens /approve,/perm,/stuck only from loopback and each press is logged (0.64.1)', async () => {
  const key = 'c'.repeat(64)
  const log = join(dir, 'access-log.jsonl')
  _setGatePatch({ key, dev: false, tailscale: false, log })
  const get = (p: string, h: Record<string, string> = {}) => handle(new Request(`http://127.0.0.1:8767${p}`, { headers: h }))
  const post = (p: string, b: unknown, h: Record<string, string> = {}) => handle(new Request(`http://127.0.0.1:8767${p}`, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }))
  expect((await get('/')).status).toBe(200)
  const s = await get('/state.json')
  expect(s.status).toBe(401)
  expect((await s.json()).text).toContain('open_office.py')
  expect((await get('/chat.json?id=x')).status).toBe(401)
  expect((await get('/phone-live')).status).toBe(401)
  expect((await post('/command', { id: 'nobody', text: 'hi' })).status).toBe(401)
  expect((await post('/hire', { name: 'x' })).status).toBe(401)
  expect((await get('/state.json', { 'x-po-key': 'd'.repeat(64) })).status).toBe(401)
  expect((await get('/phone-live', { 'x-po-key': key })).status).toBe(200)
  expect((await post('/command', { id: 'nobody', text: 'hi' }, { 'x-po-key': key })).status).toBe(400) // 過了身分這關：這位不在線
  // 0.64.1：金鑰過得了身分這關（本機連線），後面照端點自己的規則：這位不在線
  const ap = await post('/approve', { id: 'x', key: 'allow', nonce: 'n' }, { 'x-po-key': key })
  expect(ap.status).toBe(200)
  expect((await ap.json()).text).toBe('這位已經不在線')
  expect((await post('/perm', { id: 'x', perm: 'auto' }, { 'x-po-key': key })).status).not.toBe(403)
  expect((await post('/model', { id: 'x', model: 'opus' }, { 'x-po-key': key })).status).not.toBe(403) // 本機連線帶金鑰：過閘門
  expect((await post('/effort', { id: 'x', effort: 'high' }, { 'x-po-key': key })).status).not.toBe(403)
  expect((await post('/stuck', { id: 'x', opt: 'n1', label: '1. Yes' }, { 'x-po-key': key })).status).not.toBe(403)
  // 不是本機連線（例如被轉送進來）：金鑰也不收
  _setGatePatch({ key, dev: false, tailscale: false, log, loopback: false })
  expect((await post('/approve', { id: 'x', key: 'allow', nonce: 'n' }, { 'x-po-key': key })).status).toBe(403)
  expect((await post('/stuck', { id: 'x', opt: '1' }, { 'x-po-key': key })).status).toBe(403)
  // pc-model-effort（顧問裁示 1）：/model、/effort 用金鑰也只收本機連線
  expect((await post('/model', { id: 'x', model: 'opus' }, { 'x-po-key': key })).status).toBe(403)
  expect((await post('/effort', { id: 'x', effort: 'high' }, { 'x-po-key': key })).status).toBe(403)
  _setGatePatch({ key, dev: false, tailscale: false, log })
  // 用金鑰的都記（0600），不記內容；按允許／選項／換權限每次都記，帶目標與動作（0.64.1）
  const lines = readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l))
  expect(lines.map(l => `${l.method} ${l.path} ${l.via}`)).toEqual(['GET /phone-live key', 'POST /command key', 'POST /approve key', 'POST /perm key', 'POST /model key', 'POST /effort key', 'POST /stuck key'])
  expect(lines[2]).toMatchObject({ target: 'x', act: 'allow', risk: 'high' })
  expect(lines[3]).toMatchObject({ target: 'x', act: 'auto' })
  expect(lines[6]).toMatchObject({ target: 'x', act: 'n1 1. Yes' })
  if (process.platform !== 'win32') expect(statSync(log).mode & 0o777).toBe(0o600) // Windows 沒有 600 可言
  expect(JSON.stringify(lines)).not.toContain('"hi"') // 傳話內容不進紀錄（risk:"high" 裡也有 hi，所以比對帶引號的）
  _setGatePatch({ key, dev: false, tailscale: true, log })
  expect((await get('/phone-live')).status).toBe(200)
  expect((await post('/command', { id: 'nobody', text: 'hi' })).status).toBe(403)
  // 測試埠（dev）：只認 JWT 的端點只放示意請求（body 帶 demo），真的照樣 403；/approve 連示意都不放
  _setGatePatch({ key, dev: true, tailscale: false, log })
  expect((await get('/state.json')).status).toBe(200) // PO_DEV：讀可以
  expect((await post('/command', { id: 'nobody', text: 'hi' })).status).toBe(401) // 寫不行
  expect((await post('/command', { id: 'nobody', text: 'hi', demo: 1 })).status).toBe(401) // 沒有示意分支的，帶 demo 也不行
  expect((await post('/hire', { name: 'x', demo: 1 })).status).toBe(401)
  expect((await post('/move', { id: 'x', seat: 'o1', demo: 1 })).status).toBe(200) // 示意的換座位可以
  expect((await post('/stuck', { id: 'x', opt: '1', demo: 1 })).status).toBe(200)
  expect((await post('/stuck', { id: 'x', opt: '1' })).status).toBe(401) // 0.64.1：不再只認 JWT，沒身分＝401
  expect((await post('/perm', { id: 'x', perm: 'auto', demo: 1 })).status).toBe(200)
  expect((await post('/approve', { id: 'x', key: 'allow', nonce: 'n', demo: 1 })).status).toBe(401) // /approve 連示意都不放（沒身分＝401）
  _setGatePatch({ key: undefined, dev: false, tailscale: false, log }) // 金鑰檔驗不過：本機程式都過不了
  expect((await get('/phone-live', { 'x-po-key': key })).status).toBe(401)
})

test('access log never keeps the key: 64+ hex in a command line is masked', () => {
  const k = 'ab'.repeat(32)
  expect(redactKey(`curl -H X-PO-Key: ${k} http://127.0.0.1:8767/state.json`)).toBe('curl -H X-PO-Key: … http://127.0.0.1:8767/state.json')
  expect(redactKey('bun remote/server.ts')).toBe('bun remote/server.ts')
})

test('F-1 Host: only 127.0.0.1/localhost with this port, publicHosts, or a request with a verified JWT', () => {
  expect(hostOk('127.0.0.1:8767', 8767, [], false)).toBe(true)
  expect(hostOk('LOCALHOST:8767', 8767, [], false)).toBe(true)
  expect(hostOk('127.0.0.1:8782', 8767, [], false)).toBe(false) // 別的埠
  expect(hostOk('evil.example:8767', 8767, [], false)).toBe(false) // DNS rebinding
  expect(hostOk('office.example.com', 8767, ['office.example.com'], false)).toBe(true)
  expect(hostOk('office.example.com:443', 8767, ['office.example.com'], false)).toBe(true)
  expect(hostOk('evil.example', 8767, ['office.example.com'], false)).toBe(false)
  expect(hostOk('anything.example', 8767, [], true)).toBe(true) // 帶了驗過的 Access JWT（壞網站拿不到）
  expect(hostOk(null, 8767, [], false)).toBe(false)
  expect(hostOk('a b', 8767, ['a b'], false)).toBe(false)
})

test('F-1 through handle(): an evil Host gets 403 even for the page, with a key, in dev or tailscale mode; publicHosts passes', async () => {
  const key = 'e'.repeat(64)
  const req = (host: string, path = '/state.json', h: Record<string, string> = {}) => handle(new Request(`http://127.0.0.1:8767${path}`, { headers: { host, ...h } }))
  for (const p of [{ key, dev: true, tailscale: true }, { key, dev: false, tailscale: false }]) {
    _setGatePatch({ ...p, log: join(dir, 'l2.jsonl') })
    expect((await req('evil.example:8767')).status).toBe(403)
    expect((await req('evil.example:8767', '/')).status).toBe(403)
    expect((await req('evil.example:8767', '/state.json', { 'x-po-key': key })).status).toBe(403)
  }
  _setGatePatch({ key, dev: false, tailscale: true, log: join(dir, 'l2.jsonl'), publicHosts: ['office.example.com'] })
  expect((await req('office.example.com')).status).toBe(200) // tailscale 的對外網址：只能讀
  _setGatePatch(undefined)
})

test('F-5, 0.65.6: hires without the phone page or the local key only in modes that never skip approval; the local key may also pick auto (not acceptEdits/bypass); the phone page is unchanged', () => {
  for (const via of [undefined, 'dev', 'tailscale', 'open', 'key']) {
    expect(hirePerm({ name: 'a' }, via)).toEqual({ ok: true, b: { name: 'a', perm: 'default' } }) // 沒指定一律手動（手機以外）
    expect(hirePerm({ name: 'a', perm: '' }, via)).toEqual({ ok: true, b: { name: 'a', perm: 'default' } })
    expect(hirePerm({ name: 'a', perm: 'plan' }, via)).toMatchObject({ ok: true })
    expect(hirePerm({ agent: 'codex', perm: 'read-only' }, via)).toMatchObject({ ok: true })
    for (const perm of ['acceptEdits', 'bypassPermissions', 'constructor']) expect(hirePerm({ name: 'a', perm }, via)).toMatchObject({ ok: false })
  }
  for (const via of [undefined, 'dev', 'tailscale', 'open']) expect(hirePerm({ name: 'a', perm: 'auto' }, via)).toEqual({ ok: false, text: HIRE_PERM_TEXT })
  expect(hirePerm({ name: 'a', perm: 'auto' }, 'key')).toEqual({ ok: true, b: { name: 'a', perm: 'auto' } })
  expect(hirePerm({ agent: 'codex', name: 'a', perm: 'auto' }, 'key')).toEqual({ ok: true, b: { agent: 'codex', name: 'a', perm: 'auto' } })
  expect(hirePerm({ name: 'a', perm: 'acceptEdits' }, 'key')).toEqual({ ok: false, text: HIRE_PERM_KEY_TEXT })
  expect(hirePerm({ name: 'a', perm: 'auto' }, 'jwt')).toEqual({ ok: true, b: { name: 'a', perm: 'auto' } })
  expect(hirePerm({ name: 'a' }, 'jwt')).toEqual({ ok: true, b: { name: 'a' } }) // 手機沒指定照舊交給招聘（auto）
  expect(HIRE_PERM_TEXT).toBe('沒帶本機金鑰的招聘只能用手動模式（default）；要自動（auto）請用電腦面板（本機金鑰）或手機')
})

test('F-5, 0.65.6 through handle(): /hire with the key and perm acceptEdits → 403 with the new text, before anything is opened', async () => {
  const key = 'f'.repeat(64)
  _setGatePatch({ key, dev: false, tailscale: false, log: join(dir, 'l3.jsonl') })
  const r = await handle(new Request('http://127.0.0.1:8767/hire', { method: 'POST', headers: { 'x-po-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'x', perm: 'acceptEdits' }) }))
  expect(r.status).toBe(403)
  expect((await r.json()).text).toBe(HIRE_PERM_KEY_TEXT)
  _setGatePatch(undefined)
})

test('F-2: confirmation screens are recognised (permission prompt, numbered options, Esc to cancel); a plain idle box is not', () => {
  const ask = ` Bash command\n   touch ~/x\n Do you want to proceed?\n ❯ 1. Yes\n   2. Yes, and allow access\n   3. No\n Esc to cancel · Tab to amend`
  expect(confirmScreen(ask)).toBe(true)
  expect(confirmScreen('Trust this folder?\n ❯ 1. Yes, proceed\n   2. No, exit\n Enter to confirm · Esc to cancel')).toBe(true)
  const idle = `⏺ 好了\n✻ Cooked for 1s\n────────────\n❯ \n────────────\n  ⏵⏵ auto mode on (shift+tab to cycle)`
  expect(confirmScreen(idle)).toBe(false)
  expect(confirmScreen('⏺ 步驟：\n  1. 先讀檔\n  2. 再改\n────\n❯ \n────')).toBe(false) // 回覆裡的編號清單（沒有游標）不算
  expect(confirmScreen('  Would you like to run the following command?\n  $ rm x\n› 1. Yes, proceed (y)\n  2. No (esc)\n  Press enter to confirm or esc to cancel')).toBe(true) // Codex
})

test('typeLine: refuses on a confirmation screen (nothing typed), types and presses Enter on an idle box, refuses when the screen cannot be read', async () => {
  const sent: string[][] = []
  const run = (screen: string | null) => (...a: string[]) => { if (a[0] === 'capture-pane') return { exitCode: screen === null ? 1 : 0, stdout: { toString: () => screen ?? '' } }; sent.push(a); return { exitCode: 0, stdout: { toString: () => '' } } }
  const ask = ' Do you want to proceed?\n ❯ 1. Yes\n   2. No\n Esc to cancel'
  expect(await typeLine('%1', '/model sonnet', 'A', 0, run(ask))).toContain('確認畫面')
  expect(sent).toEqual([])
  expect(await typeLine('%1', '/effort medium', 'A', 0, run(null))).toContain('看不到')
  expect(sent).toEqual([])
  expect(await typeLine('%1', '/compact', 'A', 0, run('❯ \n  ⏵⏵ auto mode on'))).toBeUndefined()
  expect(sent).toEqual([['send-keys', '-t', '%1', '-l', '/compact'], ['send-keys', '-t', '%1', 'Enter']])
})

test('0.63.60 access log: every write is logged; reads once per (via, exe, parent, path) per 10 minutes; demo (dev) never', () => {
  const seen = new Map<string, number>(), t = 1_000_000
  const w = { method: 'POST', path: '/command', via: 'jwt' }
  expect(accessShouldLog(seen, w, t)).toBe(true)
  expect(accessShouldLog(seen, w, t + 1)).toBe(true) // 寫入每次都記
  expect(accessShouldLog(seen, { method: 'DELETE', path: '/x', via: 'key' }, t)).toBe(true)
  const r = { method: 'GET', path: '/chat.json', via: 'key', exe: 'curl', parent: 'zsh' }
  expect(accessShouldLog(seen, r, t)).toBe(true)
  expect(accessShouldLog(seen, r, t + ACCESS_DEDUP_MS - 1)).toBe(false) // 10 分鐘內同一組只記第一筆
  expect(accessShouldLog(seen, { ...r, path: '/state.json' }, t + 5)).toBe(true) // 換路徑
  expect(accessShouldLog(seen, { ...r, exe: 'python3' }, t + 5)).toBe(true) // 換程式
  expect(accessShouldLog(seen, { ...r, parent: 'claude' }, t + 5)).toBe(true) // 換父程序
  expect(accessShouldLog(seen, { ...r, via: 'tailscale' }, t + 5)).toBe(true) // 換身分
  expect(accessShouldLog(seen, { method: 'HEAD', path: '/chat.json', via: 'key', exe: 'curl', parent: 'zsh' }, t + 5)).toBe(false) // HEAD 跟 GET 同一組（顧問裁示的四個欄位沒有 method）
  expect(accessShouldLog(seen, r, t + ACCESS_DEDUP_MS)).toBe(true) // 過了 10 分鐘再記一筆
  expect(accessShouldLog(seen, { method: 'GET', path: '/state.json', via: 'dev' }, t)).toBe(false) // 測試埠沒帶驗證的讀
  expect(accessShouldLog(seen, { method: 'POST', path: '/move', via: 'dev' }, t)).toBe(false) // 示意請求
  // 去重表太大時清掉過期的
  const big = new Map<string, number>()
  for (let i = 0; i < 2001; i++) big.set(`old${i}`, 0)
  accessShouldLog(big, { method: 'GET', path: '/p', via: 'key' }, ACCESS_DEDUP_MS + 1)
  expect(big.size).toBe(1)
})

test('0.63.60 high risk: /perm, /stuck, /hire, /helper always; /tables only for delete and edit; never for GET', () => {
  for (const p of ['/perm', '/stuck', '/hire', '/summon', '/helper', '/approve', '/auto-allow', '/model', '/effort', '/login-link']) expect(highRisk('POST', p)).toBe(true) // 0.66.0：兩條線聯集＋換模型、投入程度、發登入連結
  expect(highRisk('POST', '/tables', 'delete')).toBe(true)
  expect(highRisk('POST', '/tables', 'edit')).toBe(true)
  expect(highRisk('POST', '/tables', 'add')).toBe(false)
  expect(highRisk('POST', '/tables')).toBe(false)
  expect(highRisk('GET', '/tables', 'delete')).toBe(false)
  expect(highRisk('POST', '/command', 'delete')).toBe(false)
})

test('0.63.60 access log rotation: over the limit the file moves to .1, .1 to .2, the oldest is dropped; at most 3 files', () => {
  const f = join(dir, 'rot.jsonl')
  rotateLog(f, 10) // 檔案不在：什麼都不做
  expect(existsSync(f)).toBe(false)
  writeFileSync(f, 'a'.repeat(10))
  rotateLog(f, 10) // 剛好 10：不換
  expect(readFileSync(f, 'utf8')).toBe('a'.repeat(10))
  for (const c of ['b', 'c', 'd']) { writeFileSync(f, c.repeat(11)); rotateLog(f, 10) }
  expect(existsSync(f)).toBe(false)
  expect(readFileSync(`${f}.1`, 'utf8')).toBe('d'.repeat(11))
  expect(readFileSync(`${f}.2`, 'utf8')).toBe('c'.repeat(11))
  expect(existsSync(`${f}.3`)).toBe(false) // b 那份已經刪掉
})

test('0.63.60 through handle(): a second identical key read within 10 minutes is not logged again; writes always are', async () => {
  const key = 'f'.repeat(64)
  const log = join(dir, 'l60.jsonl')
  _setGatePatch({ key, dev: false, tailscale: false, log })
  const get = (p: string) => handle(new Request(`http://127.0.0.1:8767${p}`, { headers: { 'x-po-key': key } }))
  const post = (p: string, b: unknown) => handle(new Request(`http://127.0.0.1:8767${p}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-po-key': key }, body: JSON.stringify(b) }))
  expect((await get('/approve-result?n=1')).status).not.toBe(401)
  await get('/approve-result?n=2') // 同一組 (key, 程式, 父程序, 路徑)：不再記
  await post('/command', { id: 'nobody', text: 'hi' })
  await post('/command', { id: 'nobody', text: 'hi' })
  const lines = readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l))
  expect(lines.map(l => `${l.method} ${l.path}`)).toEqual(['GET /approve-result', 'POST /command', 'POST /command'])
  expect(JSON.stringify(lines)).not.toContain('n=1') // 不記查詢字串
})

test('0.64.1 browser login: link is one-time and expires in 60 s; session cookie passes like the key but never opens /approve, /stuck, /perm', () => {
  const b = new BrowserLogin()
  const t = b.link(1000)
  expect(b.redeem('f'.repeat(64), 1000)).toBeUndefined()
  expect(b.redeem(t, 1000 + LOGIN_LINK_MS)).toBeUndefined() // 過期
  expect(b.redeem(t, 1000)).toBeUndefined() // 過期那次已作廢
  const t2 = b.link(5000)
  const sid = b.redeem(t2, 5001)!
  expect(sid).toMatch(/^[0-9a-f]{64}$/)
  expect(b.redeem(t2, 5002)).toBeUndefined() // 只能用一次
  expect(b.valid(`a=1; po_b=${sid}`, "po_b", 5002)).toBe(true) // 測試用假時間（0.66.0 起 session 會過期）
  expect(b.valid('po_b=' + 'e'.repeat(64))).toBe(false)
  expect(b.valid(null)).toBe(false)
  expect(cookieValue(' x=1 ;po_b=abc', 'po_b')).toBe('abc')
  // 0.66.0（顧問）：12 小時到期；最多 20 個，超過丟最舊的；cookie 名帶埠，測試埠登入不會蓋掉 8767
  expect(b.valid(`po_b=${sid}`, 'po_b', 5001 + BROWSER_SESSION_MS)).toBe(false)
  expect(browserCookie(8767)).toBe('po_b_8767')
  expect(b.valid(`po_b_8781=${sid}`, browserCookie(8767), 5002)).toBe(false)
  expect(b.valid(`po_b_8767=${sid}`, browserCookie(8767), 5002)).toBe(true)
  const many = new BrowserLogin(), first = many.redeem(many.link(0), 0)!
  for (let i = 1; i <= BROWSER_SESSION_MAX; i++) many.redeem(many.link(i), i)
  expect(many.sessions.size).toBe(BROWSER_SESSION_MAX)
  expect(many.valid(`po_b=${first}`, 'po_b', 100)).toBe(false)
  const off = { dev: false, tailscale: false }, br = { jwt: false, key: false, browser: true }
  expect(gate('GET', '/state.json', br, off)).toEqual({ ok: true, via: 'browser' })
  expect(gate('POST', '/command', br, off)).toEqual({ ok: true, via: 'browser' })
  // 0.66.0 合併（顧問審）：KEY_LOOPBACK_ONLY 那幾個 browser 一律 403，金鑰（本機連線）照樣過
  for (const p of ['/approve', '/stuck', '/perm', '/auto-allow', '/model', '/effort', '/login-link']) {
    expect(gate('POST', p, br, off)).toMatchObject({ ok: false, status: 403 })
    expect(gate('POST', p, br, { ...off, loopback: true })).toMatchObject({ ok: false, status: 403 })
    expect(gate('POST', p, { jwt: false, key: true }, { ...off, loopback: true })).toEqual({ ok: true, via: 'key' })
    expect(gate('POST', p, { jwt: false, key: true }, { ...off, loopback: false })).toMatchObject({ ok: false, status: 403 })
  }
  expect(gateClass('GET', '/login')).toBe('open')
  expect(gateClass('POST', '/login-link')).toBe('either')
})

test('0.64.1 browser login through handle(): key gets a link, /login sets the cookie, the cookie reads data; other hosts, other origins, bad links refused', async () => {
  const key = 'c'.repeat(64)
  _setGatePatch({ key, dev: false, tailscale: false, log: join(dir, 'access-log-browser.jsonl') })
  const at = (p: string, init: RequestInit = {}, host = '127.0.0.1:8767') => handle(new Request(`http://127.0.0.1:8767${p}`, { ...init, headers: { host, ...(init.headers as any) } }))
  expect((await at('/login-link', { method: 'POST', body: '{}' })).status).toBe(401) // 沒金鑰拿不到連結
  const r = await (await at('/login-link', { method: 'POST', body: '{}', headers: { 'x-po-key': key } })).json() as any
  expect(r.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/login\?t=[0-9a-f]{64}$/)
  const t = new URL(r.url).searchParams.get('t')!
  expect((await at(`/login?t=${t}`, {}, 'evil.example')).status).toBe(403) // 本機網址以外不換
  const ok = await at(`/login?t=${t}`)
  expect(ok.status).toBe(302)
  const set = ok.headers.get('set-cookie')!
  expect(set).toContain('HttpOnly')
  expect(set).toContain('SameSite=Strict')
  expect(set).toMatch(/^po_b_\d+=/) // 0.66.0：cookie 名帶埠
  expect((await at(`/login?t=${t}`)).status).toBe(401) // 用過了
  const cookie = set.split(';')[0]
  expect((await at('/state.json')).status).toBe(401)
  expect((await at('/state.json', { headers: { cookie } })).status).toBe(200)
  expect((await at('/state.json', { headers: { cookie } }, 'localhost:8767')).status).toBe(200)
  // 寫入：同源才算；別的埠、別的網站帶著 cookie 送不進來
  const cmd = (h: Record<string, string>) => at('/command', { method: 'POST', body: JSON.stringify({ id: 'nobody', text: 'hi' }), headers: { 'content-type': 'application/json', cookie, ...h } })
  expect((await cmd({ origin: 'http://127.0.0.1:8767' })).status).toBe(400) // 過了身分這關：這位不在線
  expect((await cmd({ origin: 'http://127.0.0.1:9999' })).status).toBe(403) // 原本的同源檢查擋
  expect((await at('/perm', { method: 'POST', body: '{}', headers: { cookie, origin: 'http://127.0.0.1:8767' } })).status).toBe(403)
  expect((await at('/login-link', { method: 'POST', body: '{}', headers: { cookie } })).status).toBe(403) // cookie 不能再要連結
  expect(browserLogin.sessions.size).toBeGreaterThan(0)
  // 0.66.0：cookie 要本機連線才算（cloudflared／tailscale 轉進來的也是 loopback，所以 Host 也要是本機網址；這裡用 gatePatch.loopback 模擬別台連進來）
  _setGatePatch({ key, dev: false, tailscale: false, loopback: false, log: join(dir, 'access-log-browser.jsonl') })
  expect((await at('/state.json', { headers: { cookie } })).status).toBe(401)
  _setGatePatch({ key, dev: false, tailscale: false, log: join(dir, 'access-log-browser.jsonl') })
  for (const p of ['/approve', '/stuck', '/auto-allow', '/model', '/effort']) expect((await at(p, { method: 'POST', body: '{}', headers: { cookie, origin: 'http://127.0.0.1:8767', 'content-type': 'application/json' } })).status).toBe(403)
  // 叫角色、招聘：瀏覽器跟沒帶金鑰一樣只能手動類模式（auto 要金鑰或手機）
  for (const p of ['/summon', '/hire']) {
    const r = await at(p, { method: 'POST', body: JSON.stringify({ kind: 'project', code: 'x', name: 'a', perm: 'auto' }), headers: { cookie, origin: 'http://127.0.0.1:8767', 'content-type': 'application/json' } })
    expect(r.status).toBe(403)
    expect((await r.json() as any).text).toBe(HIRE_PERM_TEXT)
  }
})

test('demo dispatch and access logging share the action body with the handler', async () => {
  const key = 'c'.repeat(64)
  _setGatePatch({ key, dev: true, anyHost: true, log: join(dir, 'body.jsonl') })
  for (const headers of [{ 'x-po-key': key }, {}]) {
    const req = new Request('http://127.0.0.1:8767/stuck', {
      method: 'POST', headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ demo: 0, label: '繼續' }),
    })
    req.clone = () => { throw new Error('unexpected second consumer') }
    const result = await handle(req)
    expect(result.status).toBe(200)
    expect(await result.json()).toMatchObject({ ok: true })
  }
})
