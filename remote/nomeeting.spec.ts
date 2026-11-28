// 開會功能拿掉（使用者 2026-11-27；顧問裁示 拿掉開會-裁示-2026-11-27.md）：端點回 404、/state.json 沒有開會欄位、
// 舊的 meetings-<port>.json 改名不刪也不蓋掉已有的 .removed、舊的開會排班停用並標示、notes 沒有會議紀錄段。要用假 HOME 跑
import { expect, test } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

const fakeHome = () => [tmpdir(), '/private/var/', '/var/folders/', '/tmp/'].some(p => homedir().startsWith(p))

test('retireMeetings: renames meetings-<port>.json once, never deletes, never overwrites an existing .removed (both kept)', async () => {
  const { retireMeetings } = await import('./server')
  const d = mkdtempSync(join(tmpdir(), 'po-nomeet-'))
  try {
    expect(retireMeetings(d, 8799)).toBeUndefined() // 沒有檔：什麼都不做
    writeFileSync(join(d, 'meetings-8799.json'), '{"meetings":[1]}')
    expect(retireMeetings(d, 8799)).toBe(join(d, 'meetings-8799.json.removed'))
    expect(existsSync(join(d, 'meetings-8799.json'))).toBe(false)
    expect(readFileSync(join(d, 'meetings-8799.json.removed'), 'utf8')).toBe('{"meetings":[1]}')
    // 已經有 .removed（退版又升版）：新的一份加時間，兩份都在
    writeFileSync(join(d, 'meetings-8799.json'), '{"meetings":[2]}')
    const at = new Date(2026, 10, 27, 15, 4).getTime()
    expect(retireMeetings(d, 8799, at)).toBe(join(d, 'meetings-8799.json.removed-202611271504'))
    writeFileSync(join(d, 'meetings-8799.json'), '{"meetings":[3]}')
    expect(retireMeetings(d, 8799, at)).toBe(join(d, 'meetings-8799.json.removed-202611271504-2')) // 同一分鐘再撞
    expect(readFileSync(join(d, 'meetings-8799.json.removed'), 'utf8')).toBe('{"meetings":[1]}')
    expect(readFileSync(join(d, 'meetings-8799.json.removed-202611271504'), 'utf8')).toBe('{"meetings":[2]}')
    expect(readFileSync(join(d, 'meetings-8799.json.removed-202611271504-2'), 'utf8')).toBe('{"meetings":[3]}')
    expect(retireMeetings(d, 8800)).toBeUndefined() // 別的 port 不碰
  } finally { rmSync(d, { recursive: true, force: true }) }
})

test('server: /table-meet, /table-meet-end, /meeting.json answer 404 (also in demo); /state.json has no meeting, meetingId or meetings; meeting.json in the office folder is not read', async () => {
  if (!fakeHome()) throw new Error('要用假 HOME 跑')
  const { handle, _setGatePatch: gp } = await import('./server')
  const TK = 'e'.repeat(64)
  gp({ dev: true, key: TK, anyHost: true, log: join(tmpdir(), `po-spec-nomeet-${process.pid}.jsonl`) })
  const base = join(homedir(), '.claude', 'pixel-office'); mkdirSync(join(base, 'sessions'), { recursive: true })
  writeFileSync(join(base, 'meeting.json'), JSON.stringify({ until: Number.MAX_SAFE_INTEGER, topic: '舊的跨桌會議', participants: ['x'] })) // 舊版視窗寫的：新版不讀
  const post = (path: string, b: object) => handle(new Request(`http://127.0.0.1${path}`, { method: 'POST', headers: { 'x-po-key': TK, 'content-type': 'application/json' }, body: JSON.stringify(b) }))
  try {
    for (const b of [{ table: 1, topic: 't', ids: [] }, { table: 1, topic: 't', ids: [], demo: 0 }]) expect((await post('/table-meet', b)).status).toBe(404)
    expect((await post('/table-meet-end', { id: 'x' })).status).toBe(404)
    expect((await handle(new Request('http://127.0.0.1/meeting.json?id=x', { headers: { 'x-po-key': TK } }))).status).toBe(404)
    expect((await handle(new Request('http://127.0.0.1/meeting.json?demo=0'))).status).toBe(404)
    for (const url of ['http://127.0.0.1/state.json', 'http://127.0.0.1/state.json?demo=12']) {
      const st = await (await handle(new Request(url))).json() as any
      expect('meetings' in st).toBe(false)
      expect(st.tables.some((t: any) => 'meeting' in t || 'meetingId' in t)).toBe(false)
      expect(st.people.some((p: any) => 'meeting' in p)).toBe(false)
    }
    expect(JSON.stringify(await (await handle(new Request('http://127.0.0.1/state.json'))).json())).not.toContain('舊的跨桌會議')
  } finally {
    rmSync(join(base, 'meeting.json'), { force: true })
  }
})

test('old whole-table meet shifts: shown as off with the note, run and toggle refused, the clock skips them; delete still works; report shifts untouched', async () => {
  if (!fakeHome()) throw new Error('要用假 HOME 跑')
  const { handle, _setGatePatch: gp, _setRosterTtl } = await import('./server')
  const { MEET_GONE, shiftGone, editShift } = await import('./hr')
  _setRosterTtl(0) // /state.json 有 1 秒快取：前一則測試剛拿過
  const TK = 'f'.repeat(64)
  gp({ dev: true, key: TK, anyHost: true, log: join(tmpdir(), `po-spec-nomeet2-${process.pid}.jsonl`) })
  const port = Number(process.env.PO_PORT) || 8767
  const base = join(homedir(), '.claude', 'pixel-office'); mkdirSync(base, { recursive: true })
  const f = join(base, `remote-schedule-${port}.json`)
  const before = existsSync(f) ? readFileSync(f, 'utf8') : undefined
  writeFileSync(f, JSON.stringify([
    { sid: 'oldmeet1', who: { id: 'table:1', name: '整桌：甲桌' }, time: '09:00', days: 'weekly', dow: 1, table: 1, action: 'meet', text: '本週計畫', on: true },
    { sid: 'report01', who: { id: 'table:1', name: '整桌：甲桌' }, time: '18:00', days: 'daily', table: 1, action: 'report', text: '回報', on: true },
  ]))
  try {
    expect(shiftGone({ action: 'meet' })).toBe(true)
    expect(shiftGone({ action: 'report' })).toBe(false)
    const st = await (await handle(new Request('http://127.0.0.1/state.json'))).json() as any
    const m = st.shifts.find((x: any) => x.sid === 'oldmeet1'), r = st.shifts.find((x: any) => x.sid === 'report01')
    expect(m).toMatchObject({ on: false, gone: MEET_GONE, action: 'meet', text: '本週計畫' })
    expect(r.on).toBe(true); expect('gone' in r).toBe(false)
    expect(editShift({ op: 'run', sid: 'oldmeet1' })).toEqual({ ok: false, text: MEET_GONE })
    expect(editShift({ op: 'toggle', sid: 'oldmeet1' })).toEqual({ ok: false, text: MEET_GONE })
    const saved = JSON.parse(readFileSync(f, 'utf8'))
    expect(saved.find((x: any) => x.sid === 'oldmeet1')).toMatchObject({ on: true, action: 'meet' }) // 檔案不動：退版還原得回來
    expect(saved.find((x: any) => x.sid === 'oldmeet1').last).toBeUndefined() // 沒有跑
    expect(editShift({ op: 'del', sid: 'oldmeet1' }).ok).toBe(true)
    expect(JSON.parse(readFileSync(f, 'utf8')).map((x: any) => x.sid)).toEqual(['report01'])
  } finally {
    if (before === undefined) rmSync(f, { force: true }); else writeFileSync(f, before)
    _setRosterTtl(1000)
  }
})

test('shared notes no longer carry a meetings section; the 會議/ folder is left alone', async () => {
  const src = readFileSync(join(import.meta.dir, 'server.ts'), 'utf8')
  expect(src).not.toContain("join(dir, '會議'")
  expect(src).not.toContain('meetings: meetingsLog')
})
