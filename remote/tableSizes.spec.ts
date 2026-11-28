// 0.65.2 桌子人數（顧問裁示）：人數選項從 V2_TABLES 讀、上限＝最大那張；改小兩段式（confirm＋moving，按第二次才帶 force）；
// 從面板（本機金鑰）改小、刪桌都記 access-log（via=key），真的移出人時留一份到 deleted.jsonl。要用假 HOME 跑
import { expect, test } from 'bun:test'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { MAX_TABLE, TABLE_CHOICES, TABLE_SIZES, editTables, emptyStore, movedBySize, sizesOf } from '../hooks/officeV2'
import { V2_TABLES } from '../hooks/sheetV2'

const fakeHome = () => [tmpdir(), '/private/var/', '/var/folders/', '/tmp/'].some(p => homedir().startsWith(p))

test('sizesOf: only ctable<N> keys, sorted, de-duplicated; office2 and odd keys ignored; 10 and 12 appear as soon as their art is in the sheet', () => {
  expect(TABLE_CHOICES).toEqual([4, 8]) // 協作桌只能 4 或 8 人（使用者 11/28）
  expect(TABLE_SIZES).toEqual(sizesOf(V2_TABLES).filter(n => TABLE_CHOICES.includes(n)))
  expect(TABLE_SIZES).toEqual([4, 8])
  expect(sizesOf(V2_TABLES)).toEqual([4, 8]) // 0.65.19：素材表拿掉 ctable2、ctable6
  expect(TABLE_SIZES).toEqual([4, 8]) // 素材表多了 10、12 人桌，選項照樣只有 4、8（TABLE_CHOICES）
  expect(MAX_TABLE).toBe(8)
  expect(sizesOf({ ...V2_TABLES, ctable12: {}, ctable10: {}, ctable3x: {}, office4: {}, ctable0: {} })).toEqual([4, 8, 10, 12])
  expect(sizesOf({})).toEqual([])
})

/** 一張 6 人桌，甲乙丙丁坐 0、1、3、5 號（戊不在線，坐 4 號） */
const store = () => {
  const S = emptyStore()
  S.tables.push({ id: 1, name: '桌一', size: 6 } as any)
  S.nextId = 2
  const at = Date.now()
  S.seats = { a: { key: 't1.0', seen: at }, b: { key: 't1.1', seen: at }, c: { key: 't1.3', seen: at }, d: { key: 't1.5', seen: at }, e: { key: 't1.4', seen: at } } as any
  S.pins = { c: 't1.3', d: 't1.5' }
  return S
}
const online = new Set(['a', 'b', 'c', 'd'])
const plate = (id: string) => ({ a: '甲', b: '乙', c: '丙', d: '丁', e: '戊' } as Record<string, string>)[id] ?? id

/** 改小的機制（0.65.2～0.65.3）照舊驗：用 0.65.18 以前的人數選項；協作桌只能 4、8 另外驗 */
const OLD = [2, 4, 6, 8]
test('editTables shrink, five cases: nobody beyond → changes at once; someone beyond → refuse with names, nothing changed; force → changed and their pins dropped; growing never asks; people offline do not count', () => {
  // 1. 沒有人超出：只有甲（0 號）乙（1 號）在線時改成 2
  const S1 = store()
  expect(editTables(S1, { op: 'edit', id: 1, size: 2 }, new Set(['a', 'b']), plate, OLD)).toMatchObject({ ok: true })
  expect(S1.tables[0].size).toBe(2)
  // 2. 有人超出、沒帶 force：拒絕、列名牌、不改
  const S2 = store()
  const r2 = editTables(S2, { op: 'edit', id: 1, size: 4 }, online, plate, OLD)
  expect(r2).toEqual({ ok: false, confirm: true, moving: ['丁'], movingIds: ['d'], text: '改成 4 人座，丁 會移出這桌（改坐別處）。再按一次確定' })
  expect(S2.tables[0].size).toBe(6)
  expect(S2.pins).toEqual({ c: 't1.3', d: 't1.5' })
  expect(editTables(S2, { op: 'edit', id: 1, size: 2 }, online, plate, OLD).moving).toEqual(['丙', '丁'])
  expect(editTables(S2, { op: 'edit', id: 1, size: 2, force: 'yes' }, online, plate, OLD).ok).toBe(false) // force 要是 true
  // 3. 帶 force：改、坐不下的人釘選放掉（下次 assign 改坐別處）
  const r3 = editTables(S2, { op: 'edit', id: 1, size: 4, force: true }, online, plate, OLD)
  expect(r3).toMatchObject({ ok: true, moving: ['丁'] })
  expect(r3.text).toContain('丁 已移出')
  expect(S2.tables[0].size).toBe(4)
  expect(S2.pins).toEqual({ c: 't1.3' })
  // 4. 改大：不問
  expect(editTables(S2, { op: 'edit', id: 1, size: 8 }, online, plate, OLD)).toMatchObject({ ok: true })
  // 5. 不在線的人不算（戊坐 4 號）
  expect(movedBySize(store(), 1, 4, online)).toEqual(['d'])
  expect(movedBySize(store(), 1, 4, new Set(['a', 'b', 'c', 'd', 'e']))).toEqual(['d', 'e']) // 戊在線就算
  // 人數不在選項裡：照選項寫錯誤字
  expect(editTables(store(), { op: 'edit', id: 1, size: 5 }, online, plate, [2, 4, 6, 8, 10, 12]).text).toBe('人數只能是 2、4、6、8、10、12')
  expect(editTables(store(), { op: 'edit', id: 1, size: 12 }, online, plate, [2, 4, 6, 8, 10, 12]).ok).toBe(true)
  expect(editTables(store(), { op: 'edit', id: 1, size: 12 }, online, plate).ok).toBe(false) // 現在的素材表沒有 12
  // 協作桌只能 4 或 8（11/28）：預設的選項擋掉 2、6
  for (const n of [2, 6, 10]) expect(editTables(store(), { op: 'edit', id: 1, size: n }, online, plate)).toEqual({ ok: false, text: '人數只能是 4、8' })
  expect(editTables(store(), { op: 'edit', id: 1, size: 8 }, online, plate).ok).toBe(true)
  const A = emptyStore()
  for (const n of [2, 6]) expect(editTables(A, { op: 'add', name: 'x', size: n }, online, plate).ok).toBe(true) // 新增照舊：不在選項的大小給 4
  expect(A.tables.map(t => t.size)).toEqual([4, 4])
})

test('0.65.3 expect (advisor ruling): the second press carries the first movingIds; same set → change; someone joined, left or swapped → refuse again with the new list, nothing changed; nobody to move now → change; force without expect → 0.65.2 behaviour', () => {
  const first = editTables(store(), { op: 'edit', id: 1, size: 4 }, online, plate, OLD)
  expect(first).toMatchObject({ ok: false, confirm: true, moving: ['丁'], movingIds: ['d'] })
  // 1. 一樣就改（順序不算）
  const S1 = store()
  const r1 = editTables(S1, { op: 'edit', id: 1, size: 2, force: true, expect: ['d', 'c'] }, online, plate, OLD)
  expect(r1).toMatchObject({ ok: true, moving: ['丙', '丁'], movingIds: ['c', 'd'] })
  expect(S1.tables[0].size).toBe(2)
  // 2. 多一人（戊上線坐 4 號）：不改，列新名單
  const S2 = store()
  const r2 = editTables(S2, { op: 'edit', id: 1, size: 4, force: true, expect: ['d'] }, new Set(['a', 'b', 'c', 'd', 'e']), plate, OLD)
  expect(r2).toEqual({ ok: false, confirm: true, moving: ['丁', '戊'], movingIds: ['d', 'e'], text: '名單變了：改成 4 人座，丁、戊 會移出這桌（改坐別處）。再按一次確定' })
  expect(S2.tables[0].size).toBe(6)
  expect(S2.pins).toEqual({ c: 't1.3', d: 't1.5' })
  // 3. 少一人（丙離線）：不改
  const S3 = store()
  const r3 = editTables(S3, { op: 'edit', id: 1, size: 2, force: true, expect: ['c', 'd'] }, new Set(['a', 'b', 'd']), plate, OLD)
  expect(r3).toMatchObject({ ok: false, confirm: true, moving: ['丁'], movingIds: ['d'] })
  expect(S3.tables[0].size).toBe(6)
  // 4. 換人（卡上寫丁，現在是戊）：不改
  const S4 = store()
  const r4 = editTables(S4, { op: 'edit', id: 1, size: 4, force: true, expect: ['d'] }, new Set(['a', 'b', 'c', 'e']), plate, OLD)
  expect(r4).toMatchObject({ ok: false, confirm: true, moving: ['戊'], movingIds: ['e'] })
  expect(S4.tables[0].size).toBe(6)
  // 現在沒有人會被移出：直接改（不會移出卡上沒寫的人）
  const S5 = store()
  expect(editTables(S5, { op: 'edit', id: 1, size: 4, force: true, expect: ['d'] }, new Set(['a', 'b', 'c']), plate, OLD)).toMatchObject({ ok: true })
  expect(S5.tables[0].size).toBe(4)
  // 5. 沒帶 expect（舊手機頁）：照 0.65.2，帶 force 就改
  const S6 = store()
  expect(editTables(S6, { op: 'edit', id: 1, size: 4, force: true }, new Set(['a', 'b', 'c', 'd', 'e']), plate, OLD)).toMatchObject({ ok: true, moving: ['丁', '戊'] })
  expect(S6.tables[0].size).toBe(4)
  // expect 不是陣列、裡面混了非字串：不是陣列當沒帶；非字串不算
  expect(editTables(store(), { op: 'edit', id: 1, size: 4, force: true, expect: 'd' }, online, plate, OLD).ok).toBe(true)
  expect(editTables(store(), { op: 'edit', id: 1, size: 4, force: true, expect: ['d', 7] }, online, plate, OLD).ok).toBe(true)
  expect(editTables(store(), { op: 'edit', id: 1, size: 4, force: true, expect: [] }, online, plate, OLD).confirm).toBe(true)
})

test('server: /state.json carries tableSizes; from the panel (local key) a shrink asks first, force only on the second press, the access log says via=key with size and force, and the moved-out table is kept in deleted.jsonl', async () => {
  if (!fakeHome()) throw new Error('要用假 HOME 跑（會寫 sessions/、office-<port>.json）')
  const { handle, deletedFile, _setGatePatch: gp } = await import('./server')
  const TK = 'c'.repeat(64)
  const log = join(tmpdir(), `po-spec-tsize-${process.pid}.jsonl`)
  gp({ dev: true, key: TK, anyHost: true, log })
  const sessions = join(homedir(), '.claude', 'pixel-office', 'sessions'); mkdirSync(sessions, { recursive: true })
  const ids = ['ts-a', 'ts-b', 'ts-c']
  const now = Date.now()
  for (const [i, id] of ids.entries()) writeFileSync(join(sessions, `${id}.json`), JSON.stringify({ instance: 'i', id, name: ['甲子', '乙丑', '丙寅'][i], role: 'staff', mode: 'idle', updatedAt: now, since: now }))
  const post = (path: string, b: object) => handle(new Request(`http://127.0.0.1${path}`, { method: 'POST', headers: { 'x-po-key': TK, 'content-type': 'application/json' }, body: JSON.stringify(b) })).then(r => r.json() as any)
  const state = () => handle(new Request('http://127.0.0.1/state.json')).then(r => r.json() as any)
  rmSync(deletedFile(), { force: true })
  try {
    const st0 = await state()
    expect(st0.tableSizes).toEqual([4, 8])
    const before = new Set(st0.tables.map((t: any) => t.id))
    expect((await post('/tables', { op: 'add', name: '改小桌', size: 8 })).ok).toBe(true)
    const t = (await state()).tables.find((x: any) => !before.has(x.id) && x.name === '改小桌')
    expect((await post('/move', { id: 'ts-a', seat: `t${t.id}.0` })).ok).toBe(true)
    expect((await post('/move', { id: 'ts-b', seat: `t${t.id}.4` })).ok).toBe(true)
    expect((await post('/move', { id: 'ts-c', seat: `t${t.id}.6` })).ok).toBe(true)
    const plates = new Map((await state()).people.map((p: any) => [p.id, p.plate]))
    const first = await post('/tables', { op: 'edit', id: t.id, size: 4 })
    expect(first).toMatchObject({ ok: false, confirm: true, moving: [plates.get('ts-b'), plates.get('ts-c')], movingIds: ['ts-b', 'ts-c'] })
    expect((await state()).tables.find((x: any) => x.id === t.id).size).toBe(8) // 沒改
    expect(existsSync(deletedFile())).toBe(false)
    const stale = await post('/tables', { op: 'edit', id: t.id, size: 4, force: true, expect: ['ts-b'] }) // 0.65.3：名單對不上就不改
    expect(stale).toMatchObject({ ok: false, confirm: true, movingIds: ['ts-b', 'ts-c'] })
    expect((await state()).tables.find((x: any) => x.id === t.id).size).toBe(8)
    expect(existsSync(deletedFile())).toBe(false)
    const second = await post('/tables', { op: 'edit', id: t.id, size: 4, force: true, expect: first.movingIds })
    expect(second.ok).toBe(true)
    expect((await state()).tables.find((x: any) => x.id === t.id).size).toBe(4)
    const rows = readFileSync(deletedFile(), 'utf8').trim().split('\n').map(l => JSON.parse(l))
    expect(rows.at(-1)).toMatchObject({ table: { id: t.id, name: '改小桌', size: 8 }, shrink: { from: 8, to: 4, moved: [plates.get('ts-b'), plates.get('ts-c')] } })
    expect((await post('/tables', { op: 'delete', id: t.id, force: true })).ok).toBe(true)
    const acc = readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(l => l.path === '/tables')
    expect(acc.map(l => [l.op, l.size ?? null, l.force ?? false])).toEqual([['add', 8, false], ['edit', 4, false], ['edit', 4, true], ['edit', 4, true], ['delete', null, true]])
    expect(acc.every(l => l.via === 'key')).toBe(true)
  } finally {
    for (const id of ids) rmSync(join(sessions, `${id}.json`), { force: true })
    gp({ dev: true, key: TK, anyHost: true, log: join(tmpdir(), `po-spec-access-${process.pid}.jsonl`) })
    rmSync(log, { force: true })
  }
})
