// 0.65.3（顧問裁示）：桌子 pane 後半送的「回覆等你的人」「📝 交代」內容不進 access-log、approve-log；回覆的短句也不帶內容。要用假 HOME 跑
import { expect, test } from 'bun:test'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

const fakeHome = () => [tmpdir(), '/private/var/', '/var/folders/', '/tmp/'].some(p => homedir().startsWith(p))

test('privacy: /table-reply and /table-note text never reaches access-log, approve-log or the reply sentence; notes content is only in /table-notes.json', async () => {
  if (!fakeHome()) throw new Error('要用假 HOME 跑（會寫 sessions/、office-<port>.json、筆記）')
  const { handle, _setGatePatch: gp } = await import('./server')
  const TK = 'd'.repeat(64)
  const log = join(tmpdir(), `po-spec-tpriv-${process.pid}.jsonl`)
  gp({ dev: true, key: TK, anyHost: true, log })
  const sessions = join(homedir(), '.claude', 'pixel-office', 'sessions'); mkdirSync(sessions, { recursive: true })
  const now = Date.now()
  writeFileSync(join(sessions, 'tp-a.json'), JSON.stringify({ instance: 'i', id: 'tp-a', name: '隱私甲', role: 'staff', mode: 'idle', updatedAt: now, since: now }))
  const post = (path: string, b: object) => handle(new Request(`http://127.0.0.1${path}`, { method: 'POST', headers: { 'x-po-key': TK, 'content-type': 'application/json' }, body: JSON.stringify(b) })).then(r => r.json() as any)
  const REPLY = 'REPLY-SECRET-回覆內容', NOTE = 'NOTE-SECRET-交代內容'
  try {
    const before = new Set(((await (await handle(new Request('http://127.0.0.1/state.json'))).json()) as any).tables.map((t: any) => t.id))
    expect((await post('/tables', { op: 'add', name: '隱私桌', size: 4 })).ok).toBe(true)
    const t = ((await (await handle(new Request('http://127.0.0.1/state.json'))).json()) as any).tables.find((x: any) => !before.has(x.id))
    expect((await post('/move', { id: 'tp-a', seat: `t${t.id}.0` })).ok).toBe(true)
    const r1 = await post('/table-reply', { table: t.id, ids: ['tp-a'], text: REPLY }) // 沒有人在等：不會送出，只看紀錄
    expect(JSON.stringify(r1)).not.toContain(REPLY)
    const r2 = await post('/table-note', { table: t.id, text: NOTE })
    expect(r2.ok).toBe(true)
    expect(JSON.stringify(r2)).not.toContain(NOTE)
    const notes = await (await handle(new Request(`http://127.0.0.1/table-notes.json?table=${t.id}`))).json() as any
    expect(JSON.stringify(notes.asks)).toContain(NOTE) // 內容只在筆記裡
    const acc = readFileSync(log, 'utf8')
    expect(acc).toContain('/table-reply'); expect(acc).toContain('/table-note')
    for (const k of [REPLY, NOTE]) expect(acc).not.toContain(k)
    const ap = join(homedir(), '.claude', 'pixel-office', 'approve-log.jsonl')
    if (existsSync(ap)) for (const k of [REPLY, NOTE]) expect(readFileSync(ap, 'utf8')).not.toContain(k)
    await post('/tables', { op: 'delete', id: t.id, force: true })
  } finally {
    rmSync(join(sessions, 'tp-a.json'), { force: true })
    gp({ dev: true, key: TK, anyHost: true, log: join(tmpdir(), `po-spec-access-${process.pid}.jsonl`) })
    rmSync(log, { force: true })
  }
})
