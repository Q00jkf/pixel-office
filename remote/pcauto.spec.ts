// 0.65.6 電腦也能招自動模式（使用者 2026-11-27；顧問裁示 team-v2/電腦招自動模式-裁示-2026-11-27.md）。要用假 HOME 跑（座位表寫在 HOME 底下）
import { afterAll, afterEach, expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { autoByPC, emptyStore, parseStore, promotePin, recordHire, type Store } from '../hooks/officeV2'
import { PC_AUTO_NOTE, cardLines, pcNotes } from '../hooks/serverClient'
import { _resetStore, _setGatePatch, _setHireFns, handle, hiredPerm, resolveCodexPins } from './server'

const dir = mkdtempSync(join(tmpdir(), 'po-pcauto-'))
const PORT = '8796', prevPort = process.env.PO_PORT
afterEach(() => { _setGatePatch(undefined); _setHireFns(undefined); _resetStore(); rmSync(join(homedir(), '.claude', 'pixel-office', `office-${PORT}.json`), { force: true }) }) // 每則從空的座位表開始
afterAll(() => { process.env.PO_PORT = prevPort; rmSync(dir, { recursive: true, force: true }); rmSync(join(homedir(), '.claude', 'pixel-office', `office-${PORT}.json`), { force: true }) })

test('condition 2: an old office file without "hired" reads fine and nobody is "hired by PC in auto"; a bad "hired" value is ignored; a good one is kept', () => {
  const old = parseStore(JSON.stringify({ tables: [], seats: { a: { key: 'o1', seen: 1 } }, pins: { a: 'o1' }, nextId: 2 }))
  expect(old.hired).toBeUndefined()
  expect(autoByPC(old, { id: 'a', perm: 'auto' })).toBe(false)
  expect(parseStore(JSON.stringify({ tables: [], seats: {}, pins: {}, nextId: 1, hired: ['x'] })).hired).toBeUndefined()
  const kept = parseStore(JSON.stringify({ tables: [], seats: {}, pins: {}, nextId: 1, hired: { a: { via: 'key', perm: 'auto', at: 5 } } }))
  expect(kept.hired).toEqual({ a: { via: 'key', perm: 'auto', at: 5 } })
})

test('condition 4: autoByPC needs all three — hired with the key, hired in auto, and auto now; phone hires never; agy never (condition 1)', () => {
  const S = emptyStore()
  recordHire(S, 'k', 'key', 'auto', 1)
  recordHire(S, 'kd', 'key', 'default', 1)
  recordHire(S, 'j', 'jwt', 'auto', 1)
  recordHire(S, 'g', 'key', 'preset', 1)
  expect(autoByPC(S, { id: 'k', perm: 'auto' })).toBe(true)
  expect(autoByPC(S, { id: 'k', kind: 'codex', perm: 'auto' })).toBe(true)
  expect(autoByPC(S, { id: 'k', perm: 'default' })).toBe(false) // /perm 改成手動後就消失
  expect(autoByPC(S, { id: 'k' })).toBe(false) // 現在的模式讀不到
  expect(autoByPC(S, { id: 'kd', perm: 'auto' })).toBe(false) // 招聘時是手動、後來才改自動
  expect(autoByPC(S, { id: 'j', perm: 'auto' })).toBe(false) // 手機招的
  expect(autoByPC(S, { id: 'g', kind: 'agy', perm: 'auto' })).toBe(false)
  recordHire(S, 'g2', 'key', 'auto', 1) // 就算紀錄長得像，agy 也不算
  expect(autoByPC(S, { id: 'g2', kind: 'agy', perm: 'auto' })).toBe(false)
  expect(autoByPC(S, { id: 'nobody', perm: 'auto' })).toBe(false)
})

test('condition 3: when a Codex temporary id (cxp-) is promoted, the hire record moves with the pin (agp- for agy too)', () => {
  const S: Store = { ...emptyStore(), pins: { 'cxp-1234abcd': 't1.2', 'agp-99' : 't1.3' } }
  recordHire(S, 'cxp-1234abcd', 'key', 'auto', 10)
  recordHire(S, 'agp-99', 'key', 'preset', 10)
  promotePin(S, 'cxp-1234abcd', 'codex-0193aaaa-bbbb-cccc-dddd-eeeeeeeeeeee', 20)
  promotePin(S, 'agp-99', 'agy-xyz', 20)
  expect(S.pins).toEqual({ 'codex-0193aaaa-bbbb-cccc-dddd-eeeeeeeeeeee': 't1.2', 'agy-xyz': 't1.3' })
  expect(S.hired).toEqual({ 'codex-0193aaaa-bbbb-cccc-dddd-eeeeeeeeeeee': { via: 'key', perm: 'auto', at: 10 }, 'agy-xyz': { via: 'key', perm: 'preset', at: 10 } })
  expect(autoByPC(S, { id: 'codex-0193aaaa-bbbb-cccc-dddd-eeeeeeeeeeee', kind: 'codex', perm: 'auto' })).toBe(true)
  // 沒有招聘紀錄的暫代 id：只搬座位，不多出紀錄
  const T: Store = { ...emptyStore(), pins: { 'cxp-x': 't2.1' } }
  promotePin(T, 'cxp-x', 'codex-y', 1)
  expect(T.hired).toBeUndefined()
})

test('old hire records (30 days, no seat, no pin) are pruned when a new one is written; seated ones stay', () => {
  const S: Store = { ...emptyStore(), seats: { stay: { key: 'o1', seen: 1 } } }
  recordHire(S, 'gone', 'key', 'auto', 0)
  recordHire(S, 'stay', 'key', 'auto', 0)
  recordHire(S, 'new', 'key', 'auto', 31 * 24 * 3600e3)
  expect(Object.keys(S.hired!).sort()).toEqual(['new', 'stay'])
})

test('hiredPerm: agy is always "preset"; no perm means auto on the phone and default elsewhere', () => {
  expect(hiredPerm({ agent: 'agy', perm: 'auto' }, 'key')).toBe('preset')
  expect(hiredPerm({}, 'jwt')).toBe('auto')
  expect(hiredPerm({}, 'key')).toBe('default')
  expect(hiredPerm({ perm: 'plan' }, 'key')).toBe('plan')
})

test('status card: the line shows only for autoByPC, never for agy', () => {
  const base = { id: 'a', plate: '甲', mode: 'idle' } as any
  expect(pcNotes({ ...base, autoByPC: true })).toEqual([PC_AUTO_NOTE])
  expect(PC_AUTO_NOTE).toBe('電腦招的・自動模式')
  expect(pcNotes(base)).toEqual([])
  expect(pcNotes({ ...base, kind: 'agy', autoByPC: true })).toEqual([])
  expect(cardLines({ ...base, autoByPC: true }, 0).notes).toContain(PC_AUTO_NOTE)
  expect(cardLines(base, 0).notes).not.toContain(PC_AUTO_NOTE)
})

test('through handle(), Claude: /hire with the key and perm auto hires in auto, records {via key, perm auto} under the real session id; the access log has agent/perm/name but not the task (condition 5)', async () => {
  process.env.PO_PORT = PORT
  _resetStore()
  const key = 'e'.repeat(64), log = join(dir, 'access.jsonl')
  const sid = '0193f00d-1111-2222-3333-444444444444'
  const got: any[] = []
  _setHireFns({ claude: (b: any) => { got.push(b); return { ok: true, text: `招聘了 ${b.name}`, sid } }, codex: () => ({ ok: false, text: 'x' }), agy: () => ({ ok: false, text: 'x' }) } as any)
  _setGatePatch({ key, dev: false, tailscale: false, log })
  const SECRET = '秘密任務內容-不該進紀錄-7f3a', DIRX = '/private/secret-dir-9c1e'
  const r = await handle(new Request(`http://127.0.0.1:${PORT}/hire`, { method: 'POST', headers: { 'x-po-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ name: '自動小幫手\u0007', perm: 'auto', task: SECRET, dir: DIRX }) }))
  expect(r.status).toBe(200)
  expect((await r.json()).ok).toBe(true)
  expect(got[0].perm).toBe('auto')
  const file = join(homedir(), '.claude', 'pixel-office', `office-${PORT}.json`)
  expect(existsSync(file)).toBe(true)
  const S = parseStore(readFileSync(file, 'utf8'))
  expect(S.hired?.[sid]).toMatchObject({ via: 'key', perm: 'auto' }) // Claude 招聘時就是正式 id（--session-id），不用轉正
  expect(autoByPC(S, { id: sid, perm: 'auto' })).toBe(true)
  const lines = readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l))
  const e = lines.find(l => l.path === '/hire')
  expect(e).toMatchObject({ method: 'POST', path: '/hire', via: 'key', risk: 'high', agent: 'claude', perm: 'auto', name: '自動小幫手 ' })
  const raw = readFileSync(log, 'utf8')
  expect(raw).not.toContain(SECRET) // 隱私：task 不進紀錄
  expect(raw).not.toContain('secret-dir')
})

test('through handle(), Codex: the key hire in auto records the temporary id with {via key, perm auto}; without perm it is default and not autoByPC', async () => {
  process.env.PO_PORT = PORT
  _resetStore()
  const key = 'd'.repeat(64)
  const seen: any[] = []
  _setHireFns({ claude: () => ({ ok: false, text: 'x' }), codex: (b: any) => { seen.push(b); return { ok: true, text: 'ok', sid: `cxp-${seen.length.toString().padStart(8, '0')}` } }, agy: () => ({ ok: false, text: 'x' }), started: async () => ({ ok: true, text: '' }) } as any)
  _setGatePatch({ key, dev: false, tailscale: false, log: join(dir, 'a2.jsonl') })
  const post = (body: any) => handle(new Request(`http://127.0.0.1:${PORT}/hire`, { method: 'POST', headers: { 'x-po-key': key, 'content-type': 'application/json' }, body: JSON.stringify(body) }))
  expect((await post({ agent: 'codex', name: 'cx', perm: 'auto' })).status).toBe(200)
  await post({ agent: 'codex', name: 'cx2' })
  expect(seen.map(b => b.perm)).toEqual(['auto', 'default'])
  const S = parseStore(readFileSync(join(homedir(), '.claude', 'pixel-office', `office-${PORT}.json`), 'utf8'))
  expect(S.hired?.['cxp-00000001']).toMatchObject({ via: 'key', perm: 'auto' })
  expect(S.hired?.['cxp-00000002']).toMatchObject({ via: 'key', perm: 'default' })
  expect(autoByPC(S, { id: 'cxp-00000002', kind: 'codex', perm: 'auto' })).toBe(false)
})

test('tester 0.65.6: a Codex hired with the key in auto and no seat (no pin) — when it registers under its real id, the hire record moves and autoByPC becomes true; agy the same move (but never autoByPC)', async () => {
  process.env.PO_PORT = PORT
  _resetStore()
  const key = 'c'.repeat(64)
  _setHireFns({ claude: () => ({ ok: false, text: 'x' }), codex: () => ({ ok: true, text: 'ok', sid: 'cxp-0000abcd' }), agy: () => ({ ok: true, text: 'ok', sid: 'agp-0000ef01' }), started: async () => ({ ok: true, text: '' }) } as any)
  _setGatePatch({ key, dev: false, tailscale: false, log: join(dir, 'a3.jsonl') })
  const post = (body: any) => handle(new Request(`http://127.0.0.1:${PORT}/hire`, { method: 'POST', headers: { 'x-po-key': key, 'content-type': 'application/json' }, body: JSON.stringify(body) }))
  expect((await post({ agent: 'codex', name: 'cx', perm: 'auto' })).status).toBe(200) // SKILL.md 的例子：沒帶座位
  expect((await post({ agent: 'agy', name: 'ag', perm: 'auto' })).status).toBe(200)
  const file = join(homedir(), '.claude', 'pixel-office', `office-${PORT}.json`)
  const S = parseStore(readFileSync(file, 'utf8'))
  expect(S.pins).toEqual({}) // 沒有釘選，只有招聘紀錄
  expect(Object.keys(S.hired ?? {}).sort()).toEqual(['agp-0000ef01', 'cxp-0000abcd'])
  const real = 'codex-0193aaaa-bbbb-cccc-dddd-000000000001', realAgy = 'agy-11112222'
  const tmux: Record<string, string> = { [real]: 'po-cxp-0000abcd', [realAgy]: 'po-agp-0000ef01' }
  resolveCodexPins(S, [{ id: real, kind: 'codex' }, { id: realAgy, kind: 'agy' }, { id: 'codex-other', kind: 'codex' }], 1_000_000_000, (_k, id) => tmux[id])
  expect(S.hired?.['cxp-0000abcd']).toBeUndefined()
  expect(S.hired?.[real]).toMatchObject({ via: 'key', perm: 'auto' })
  expect(S.hired?.[realAgy]).toMatchObject({ via: 'key', perm: 'preset' })
  expect(S.pins).toEqual({})
  expect(autoByPC(S, { id: real, kind: 'codex', perm: 'auto' })).toBe(true)
  expect(autoByPC(S, { id: realAgy, kind: 'agy', perm: 'auto' })).toBe(false)
  expect(parseStore(readFileSync(file, 'utf8')).hired?.[real]).toMatchObject({ via: 'key', perm: 'auto' }) // 存了檔
})

test('a temporary hire record with no one coming for 10 minutes is dropped (with or without a pin)', () => {
  const S: Store = { ...emptyStore(), pins: { 'cxp-pinned1': 't1.1' } }
  recordHire(S, 'cxp-pinned1', 'key', 'auto', 0)
  recordHire(S, 'cxp-nopin01', 'key', 'auto', 0)
  const t0 = 2_000_000_000
  resolveCodexPins(S, [], t0, () => undefined)
  expect(Object.keys(S.hired!).sort()).toEqual(['cxp-nopin01', 'cxp-pinned1']) // 還在等
  resolveCodexPins(S, [], t0 + 11 * 60e3, () => undefined)
  expect(S.hired).toEqual({})
  expect(S.pins).toEqual({})
})

test('through handle(): Codex or agy that exits right away → the temporary hire record is deleted at once (tester 0.65.6)', async () => {
  process.env.PO_PORT = PORT
  _resetStore()
  const key = 'b'.repeat(64)
  _setHireFns({ claude: () => ({ ok: false, text: 'x' }), codex: () => ({ ok: true, text: 'ok', sid: 'cxp-dead0001' }), agy: () => ({ ok: true, text: 'ok', sid: 'agp-dead0002' }), started: async () => ({ ok: false, text: '一開就結束了' }) } as any)
  _setGatePatch({ key, dev: false, tailscale: false, log: join(dir, 'a4.jsonl') })
  const post = (body: any) => handle(new Request(`http://127.0.0.1:${PORT}/hire`, { method: 'POST', headers: { 'x-po-key': key, 'content-type': 'application/json' }, body: JSON.stringify(body) }))
  expect((await (await post({ agent: 'codex', name: 'cx', perm: 'auto' })).json()).ok).toBe(false)
  expect((await (await post({ agent: 'agy', name: 'ag' })).json()).ok).toBe(false)
  const S = parseStore(readFileSync(join(homedir(), '.claude', 'pixel-office', `office-${PORT}.json`), 'utf8'))
  expect(S.hired ?? {}).toEqual({})
})
