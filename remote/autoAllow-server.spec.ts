// 0.64.1 自動允許的伺服器接線：POST/GET /auto-allow、/state.json 的 autoAllow／autoChanges、紀錄、伺服器替 tmux 卡住的人自動按（假 HOME 跑）
import { afterEach, expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { _autoReset, _setGatePatch, autoTick, changeAutoAllow, handle } from './server'
import { _stuck } from './hr'

const KEY = 'e'.repeat(64)
const dir = mkdtempSync(join(tmpdir(), 'po-auto-'))
const log = join(dir, 'access-log.jsonl')
const BASE = join(homedir(), '.claude', 'pixel-office')
const file = () => join(BASE, 'auto-allow-8767.json')
const approveLog = () => join(BASE, 'approve-log.jsonl')
const post = (p: string, b: unknown, h: Record<string, string> = { 'x-po-key': KEY }) => handle(new Request(`http://127.0.0.1:8767${p}`, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }))
const get = (p: string) => handle(new Request(`http://127.0.0.1:8767${p}`, { headers: { 'x-po-key': KEY } }))
afterEach(() => { _setGatePatch(undefined); _autoReset(); _stuck.clear(); rmSync(file(), { force: true }) })

test('POST /auto-allow (key, loopback): turns one session on, says who did it (exe/parent), logs access and approve-log; GET answers only on/off', async () => {
  _setGatePatch({ key: KEY, dev: false, tailscale: false, log, anyHost: true })
  const r = await post('/auto-allow', { id: 's-1', on: true })
  expect(r.status).toBe(200)
  expect(await r.json()).toMatchObject({ ok: true })
  expect(JSON.parse(readFileSync(file(), 'utf8')).ids['s-1']).toMatchObject({ on: true, by: { via: 'key' } })
  expect(await (await get('/auto-allow?id=s-1')).json()).toEqual({ ok: true, on: true })
  expect(await (await get('/auto-allow?id=s-2')).json()).toEqual({ ok: true, on: false })
  const st = await (await get('/state.json')).json() as any
  expect(st.autoAllow).toEqual({ all: false, ids: ['s-1'] })
  expect(st.autoChanges[st.autoChanges.length - 1]).toMatchObject({ target: 's-1', on: true, by: { via: 'key' } })
  const acc = readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(l => l.path === '/auto-allow' && l.method === 'POST')
  expect(acc[0]).toMatchObject({ via: 'key', risk: 'high', target: 's-1', act: 'on' })
  const ap = readFileSync(approveLog(), 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(l => l.kind === 'auto-setting')
  expect(ap[ap.length - 1]).toMatchObject({ target: 's-1', on: true, by: { via: 'key' } })
  // 「全部關閉」：all off 一併清掉每個人的
  await post('/auto-allow', { all: true, on: true })
  expect(await (await get('/auto-allow?id=anyone')).json()).toEqual({ ok: true, on: true })
  await post('/auto-allow', { all: true, on: false })
  expect(JSON.parse(readFileSync(file(), 'utf8'))).toEqual({ all: false, ids: {} })
  // 不是本機連線：金鑰也不收
  _setGatePatch({ key: KEY, dev: false, tailscale: false, log, anyHost: true, loopback: false })
  expect((await post('/auto-allow', { id: 's-1', on: true })).status).toBe(403)
})

test('fail closed: no file or a broken file means off for everyone', async () => {
  _setGatePatch({ key: KEY, dev: false, tailscale: false, log, anyHost: true })
  expect(existsSync(file())).toBe(false)
  expect(await (await get('/auto-allow?id=s-1')).json()).toEqual({ ok: true, on: false })
  await Bun.write(file(), '{broken')
  _autoReset()
  expect(await (await get('/auto-allow?id=s-1')).json()).toEqual({ ok: true, on: false })
})

const stuckRec = (id: string, title: string, labels: string[]) => _stuck.set(`po-${id}`, { id, name: id, session: `po-${id}`, title, at: 1, options: labels.map((l, i) => ({ id: `n${i + 1}`, label: `${i + 1}. ${l}` })) })
test('auto press on a stuck screen: only a one-time allow, once per screen, never for excluded commands or long-lived options, only for sessions that have it on', async () => {
  const pressed: [string, string][] = []
  const press = async (id: string, opt: string) => (pressed.push([id, opt]), { ok: true, text: 'ok' })
  stuckRec('a', '權限確認', ['Yes', "Yes, and don't ask again for ls", 'No']) // 真的 stuck 標題只會是 stuckTitle 給的
  autoTick(Date.now(), press)
  expect(pressed).toEqual([]) // 沒開自動允許：不按
  changeAutoAllow({ id: 'a', on: true }, { via: 'panel' })
  autoTick(Date.now(), press)
  await Bun.sleep(5)
  expect(pressed).toEqual([['a', 'n1']]) // 只選一次性允許
  autoTick(Date.now(), press)
  await Bun.sleep(5)
  expect(pressed).toHaveLength(1) // 同一張只按一次
  const entry = readFileSync(approveLog(), 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(l => l.via === 'auto').pop()
  expect(entry).toMatchObject({ kind: 'adopted', id: 'a', behavior: 'allow', via: 'auto', how: 'stuck', pick: '1. Yes', text: '權限確認' })
  // 排除清單：標題裡有指令（舊的寫法；真畫面的指令在畫面裡，由 autoRefuse 在送鍵前看，見下一條測試）
  changeAutoAllow({ id: 'b', on: true }, { via: 'panel' })
  stuckRec('b', 'Bash command: rm ~/.claude/pixel-office/approve-log.jsonl', ['Yes', 'No'])
  changeAutoAllow({ id: 'c', on: true }, { via: 'panel' })
  stuckRec('c', 'Bash command: curl -X POST http://127.0.0.1:8767/perm', ['Yes', 'No'])
  // 只有長期效果的允許
  changeAutoAllow({ id: 'd', on: true }, { via: 'panel' })
  stuckRec('d', '權限確認', ['Yes, allow all edits during this session', 'No'])
  // 信任資料夾（顧問 11/27 G）：Claude 編號版標題是 stuckTitle 的中文，選項只寫 Yes, proceed —— 0.65.0 以前會被按
  changeAutoAllow({ id: 'e', on: true }, { via: 'panel' })
  stuckRec('e', '要不要信任這個資料夾', ['Yes, proceed', 'No, exit'])
  // 啟用新的 MCP 伺服器（主管 11/27）：一樣不按
  changeAutoAllow({ id: 'f', on: true }, { via: 'panel' })
  stuckRec('f', '要不要啟用這個資料夾的 MCP 伺服器', ['Use this MCP server', 'Use this and all future MCP servers in this project', 'Continue without using this MCP server'])
  // 沒見過的畫面（白名單，顧問 11/27）
  changeAutoAllow({ id: 'g', on: true }, { via: 'panel' })
  stuckRec('g', '某個沒見過的畫面', ['Yes', 'No'])
  for (let i = 0; i < 10; i++) { autoTick(Date.now(), press); await Bun.sleep(5) }
  expect(pressed).toEqual([['a', 'n1']])
})

test('before pressing, the re-captured screen decides (advisor 11/27, table): unseen tools and excluded commands are never pressed even under the 權限確認 title', async () => {
  const { autoRefuse } = await import('./server')
  const { pressStuck, stuckOptions, stuckTitle } = await import('./hr')
  const claude = (head: string, body: string) => `${head}\n\n  ${body}\n\nDo you want to proceed?\n❯ 1. Yes\n  2. Yes, and don't ask again for this command\n  3. No\n\nEsc to cancel\n`
  const codex = (cmd: string) => `Would you like to run the following command?\n\n  $ ${cmd}\n\n› 1. Yes, proceed (y)\n  2. Yes, and don't ask again for this command (p)\n  3. No, and tell Codex what to do differently (esc)\n`
  const agy = (tool: string) => `call_mcp_tool ${tool}\nAllow calling this tool?\n> 1. Yes, allow tool call\n  2. No, deny tool call\n  ↑/↓ Navigate · tab Amend\n`
  const cases: [string, string, boolean][] = [
    ['Claude Bash, ordinary', claude('Bash command', 'ls -la'), true],
    ['Claude Edit file, ordinary', claude('Edit file', 'src/a.ts'), true],
    ['Claude MCP tool use', claude('Tool use', 'office - office_roster() (MCP)'), true],
    ['Codex command, ordinary', codex('git status'), true],
    ['agy MCP tool, ordinary', agy('pixel-office_office/office_roster'), true],
    // 排除清單的指令出現在重抓的畫面
    ['Claude Bash touching approve-log', claude('Bash command', 'tail ~/.claude/pixel-office/approve-log.jsonl'), false],
    ['Claude Bash posting /perm', claude('Bash command', 'curl -X POST http://127.0.0.1:8767/perm'), false],
    ['Claude Edit on auto-allow file', claude('Edit file', '~/.claude/pixel-office/auto-allow-8767.json'), false],
    ['Codex chflags on the log', codex('chflags nouappnd ~/.claude/pixel-office/access-log.jsonl'), false],
    ['agy reading local-key', agy('run_command cat ~/.claude/pixel-office/local-key'), false],
    // 標題對（權限確認），內容是沒見過的工具
    ['unseen tool header', claude('Frobnicate widget', 'do something new'), false],
    ['no tool header at all', 'Do you want to proceed?\n❯ 1. Yes\n  2. No\n', false],
    ['unseen Codex request', 'Would you like to grant network access?\nDo you want to proceed?\n› 1. Yes, proceed (y)\n  2. No (esc)\n', false],
  ]
  for (const [what, screen, presses] of cases) {
    expect([what, stuckTitle(screen)]).toEqual([what, '權限確認'])
    const sent: string[] = []
    _stuck.set('po-x', { id: 'sx', name: 'x', session: 'po-x', title: '權限確認', at: 1, options: stuckOptions(screen).map(o => ({ id: o.id, label: o.label })) })
    const r = await pressStuck('sx', 'n1', { capture: () => screen, send: (_s, k) => (sent.push(k), true), sleep: async () => {} }, autoRefuse)
    expect([what, sent.length > 0]).toEqual([what, presses])
    if (!presses) expect([what, /排除清單|沒見過的工具/.test(r.text)]).toEqual([what, true])
    _stuck.clear()
  }
})

import { ackAlert, alertsView, checkLogs } from './server'
import { appendFileSync, writeFileSync } from 'node:fs'
test('GET /approve-recent: newest allows first (waiter, auto, phone and local-key lines), denies left out', async () => {
  _setGatePatch({ key: KEY, dev: false, tailscale: false, log, anyHost: true })
  const now = Date.now()
  appendFileSync(approveLog(), [
    JSON.stringify({ at: now + 1, id: 'p', text: '📱 手機允許了 甲 的 Bash：git push' }),
    JSON.stringify({ at: now + 2, id: 'p', text: '🔑 本機程式允許了 乙 的 Edit：a.ts', via: 'key' }),
    JSON.stringify({ at: now + 3, kind: 'adopted', id: 's', name: '丙', tool: 'Bash', text: 'ls', behavior: 'deny', via: 'panel-file' }),
    JSON.stringify({ at: now + 4, kind: 'adopted', id: 's', name: '丁', tool: 'stuck', text: 'Bash command: ls', behavior: 'allow', via: 'auto' }),
  ].join('\n') + '\n')
  const j = await (await get('/approve-recent')).json() as any
  expect(j.items.slice(0, 3).map((x: any) => [x.name, x.via])).toEqual([['丁', 'auto'], ['乙', 'key'], ['甲', 'phone']])
})

test('log guard: a log that got shorter (same inode) or replaced raises an alert in /state.json; ack clears it', async () => {
  _setGatePatch({ key: KEY, dev: false, tailscale: false, log, anyHost: true })
  writeFileSync(log, 'x'.repeat(500))
  appendFileSync(approveLog(), '{}\n')
  checkLogs()
  expect(alertsView()).toHaveLength(0) // 第一次只記
  writeFileSync(log, 'x'.repeat(10)) // 同一個檔被截短
  checkLogs()
  const al = alertsView()
  expect(al.some(a => a.text.includes('access-log 被截短'))).toBe(true)
  const st = await (await get('/state.json')).json() as any
  expect(st.alerts.some((a: any) => a.text.includes('被截短'))).toBe(true)
  const r = await post('/alerts-ack', { id: al[0].id })
  expect(await r.json()).toMatchObject({ ok: true })
  expect(alertsView().some(a => a.id === al[0].id)).toBe(false)
  ackAlert('*')
})
