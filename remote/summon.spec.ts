// bun test remote/summon.spec.ts：手機叫角色、開專案（設計 windows-hire 4.）。cards.py、open_role.py 換成假的；
// 只收清單裡有的代號、手機拿不到卡的路徑、已在線不開
import { afterAll, expect, test } from 'bun:test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { _setOpenRoleRun } from './hr'
import { _setCardsRun, cardCode, memberCards, projectCards, summonAt } from './server'

const dir = mkdtempSync(join(tmpdir(), 'po-summon-'))
const CARD = join(dir, 'roles', '小隊長.md')
const OTHER = join(dir, 'other-project')
const calls: string[][] = []
const oldCards = _setCardsRun(args => {
  calls.push(args)
  if (args[0] === 'projects') return { projects: [{ project_dir: dir, name: 'demo', managers: ['老闆'], roles: [{ name: 'po-summon-測試主管', file: CARD, desc: '管一切', top: true }] }] }
  if (args[0] === 'roster') return { project_dir: dir, from_session: true, project: [{ name: '本專案員工', file: join(dir, 'roles', '本專案員工.md'), desc: '' }], squads: [],
    others: [{ project_dir: OTHER, name: 'other', roles: [{ name: '別專案員工', file: join(OTHER, 'roles', '別專案員工.md'), desc: '做別的' }] }] }
  if (args[0] === 'launch') return { ready: null, fallback: null, choices: [], has_start: true }
})
const opened: string[][] = []
let code = 0
const oldOpen = _setOpenRoleRun(args => { opened.push(args); return code ? { code, out: JSON.stringify({ error: 'STOP', code }) + '\n', err: '' } : { code: 0, out: JSON.stringify({ error: 'fake: not opened', code: 1 }) + '\n', err: '' } })
afterAll(() => { _setCardsRun(oldCards); _setOpenRoleRun(oldOpen); rmSync(dir, { recursive: true, force: true }) })

test('開專案清單：手機那份只有代號、名字、說明、分組、在線主管，沒有卡的路徑', () => {
  const r = projectCards()
  expect(r.ok).toBe(true)
  const c = (r as any).list[0]
  expect(c).toMatchObject({ code: cardCode(CARD), name: 'po-summon-測試主管', desc: '管一切', group: 'demo', managers: ['老闆'] })
})

test('/summon：kind 錯、代號不在清單、被點的人不在線，都不開', () => {
  expect(summonAt({ kind: 'x', code: 'a' }).text).toBe('kind 要是 member 或 project')
  expect(summonAt({ kind: 'project', code: 'deadbeef0000' }).text).toBe('不在清單上的角色卡')
  expect(summonAt({ kind: 'project', code: CARD }).text).toBe('不在清單上的角色卡') // 送路徑也不收
  expect(summonAt({ kind: 'member', id: 'nobody-here', code: cardCode(CARD) }).text).toBe('這位已經不在線')
  expect(opened).toHaveLength(0)
})

test('/summon 開專案：沒有啟動位置就開在專案資料夾、主管身分；open_role 說已在線（3）回改傳話', () => {
  code = 3
  const r = summonAt({ kind: 'project', code: cardCode(CARD), trustOk: true })
  if (process.platform === 'win32') {
    expect(r).toMatchObject({ ok: false, online: true })
    const a = opened.at(-1)!
    expect(a[a.indexOf('--dir') + 1]).toBe(dir)
    expect(a[a.indexOf('--card') + 1]).toBe(CARD)
    expect(a[a.indexOf('--role-type') + 1]).toBe('manager')
  }
  code = 0
})

test('0.64.2 跨專案叫人：團隊成員清單多「其他專案・<名>」分組，標 other、記那張卡自己的專案', () => {
  const r = memberCards('someone') as any
  expect(r.ok).toBe(true)
  expect(r.list.map((c: any) => c.group)).toEqual(['專案', '其他專案・other'])
  expect(r.list[0].other).toBeUndefined()
  expect(r.list[1]).toMatchObject({ name: '別專案員工', other: true, project: OTHER })
})

test('0.64.2 叫到協作桌：桌號不對、桌子不存在都不開（走招聘的座位規則；用沒在用的埠，不碰真的辦公室）', () => {
  const prev = process.env.PO_PORT
  process.env.PO_PORT = '8799'
  try {
    const n = opened.length
    expect(summonAt({ kind: 'project', code: cardCode(CARD), table: 'x', trustOk: true }).text).toBe('桌號不對')
    expect(summonAt({ kind: 'project', code: cardCode(CARD), table: 987654, trustOk: true }).text).toBe('找不到這張桌子')
    expect(opened.length).toBe(n)
  } finally {
    if (prev === undefined) delete process.env.PO_PORT; else process.env.PO_PORT = prev
    rmSync(join(require('node:os').homedir(), '.claude', 'pixel-office', 'office-8799.json'), { force: true })
  }
})

test('0.67.4 /summon 開成功就記招聘紀錄（跟 /hire 對齊）：金鑰沒指定模式記 default、手機記 auto；沒開成不記', async () => {
  const { summonRecord, _resetStore } = await import('./server')
  const { parseStore } = await import('../hooks/officeV2')
  const PORT = '8797', prev = process.env.PO_PORT, file = join(homedir(), '.claude', 'pixel-office', `office-${PORT}.json`)
  process.env.PO_PORT = PORT; _resetStore()
  try {
    summonRecord({ ok: true, sid: 'po-summon-rec-1' }, { kind: 'project', code: 'x', perm: 'default' }, 'key', 1000)
    summonRecord({ ok: true, sid: 'po-summon-rec-2' }, { kind: 'project', code: 'x' }, 'jwt', 1000)
    summonRecord({ ok: false, sid: 'po-summon-rec-3' }, { kind: 'project', code: 'x', perm: 'auto' }, 'key', 1000)
    summonRecord({ ok: true, sid: 'po-summon-rec-4' }, { kind: 'project', code: 'x', perm: 'auto' }, 'key', 1000)
    const H = parseStore(readFileSync(file, 'utf8')).hired ?? {}
    expect(H['po-summon-rec-1']).toEqual({ via: 'key', perm: 'default', at: 1000 })
    expect(H['po-summon-rec-2']).toEqual({ via: 'jwt', perm: 'auto', at: 1000 })
    expect(H['po-summon-rec-3']).toBeUndefined()
    expect(H['po-summon-rec-4']).toEqual({ via: 'key', perm: 'auto', at: 1000 })
  } finally { process.env.PO_PORT = prev; _resetStore(); rmSync(file, { force: true }) }
})

test('0.67.4 GET /projects.json（帶金鑰）：每張卡只有代號、名字、說明、分組（沒人在線時沒有 online 欄位），沒有路徑', async () => {
  const { handle, _setGatePatch } = await import('./server')
  const TK = 'a1'.repeat(32)
  _setGatePatch({ dev: true, key: TK, anyHost: true })
  try {
    const j = await handle(new Request('http://127.0.0.1/projects.json', { headers: { 'x-po-key': TK } })).then(r => r.json() as any)
    expect(j.ok).toBe(true)
    const c = j.cards.find((x: any) => x.name === 'po-summon-測試主管')
    expect(c).toMatchObject({ code: cardCode(CARD), name: 'po-summon-測試主管', desc: '管一切', group: 'demo' })
    expect(c.online).toBeUndefined()
    expect(JSON.stringify(j)).not.toContain(dir)
  } finally { _setGatePatch(undefined) }
})
