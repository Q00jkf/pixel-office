// 紀錄檔保護（0.64.1 先行，分支 auto-allow-lib）：只在建檔時給 0600、換檔時 uappnd 的處理（任何一步失敗都設回去）、變短告警、最近允許清單
// 真的 chflags 只在 macOS 跑，用測試自己的暫存資料夾，不碰 ~/.claude
import { afterAll, expect, test } from 'bun:test'
import { appendFileSync, chmodSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { realAppend, realRotateFs, recentAllows, rotateLog, shrinkAlert, type RotateFs } from './logGuard'

const dir = mkdtempSync(join(tmpdir(), 'po-logguard-'))
const mac = process.platform === 'darwin'
const flag = (f: string, on: boolean) => spawnSync('/usr/bin/chflags', [on ? 'uappnd' : 'nouappnd', f])
const isAppendOnly = (f: string) => / uappnd /.test(` ${spawnSync('/bin/ls', ['-lO', f]).stdout.toString()} `)
afterAll(() => {
  if (mac) for (const n of ['a.jsonl', 'r.jsonl', 'r.jsonl.1', 'r.jsonl.2', 'r.jsonl.3']) if (existsSync(join(dir, n))) flag(join(dir, n), false)
  rmSync(dir, { recursive: true, force: true })
})

test.if(mac)('uappnd (advisor condition 3, real chflags): append still works, chmod/overwrite/rename are EPERM; realAppend never chmods so it never fails', () => {
  const f = join(dir, 'a.jsonl')
  realAppend.append(f, '{"n":1}')
  expect(statSync(f).mode & 0o777).toBe(0o600) // 只在建檔時給 0600
  expect(flag(f, true).status).toBe(0)
  expect(() => chmodSync(f, 0o600)).toThrow() // 原本 logAccess 每行都 chmod：這裡會 EPERM，被 catch 吞掉
  expect(() => writeFileSync(f, 'x')).toThrow()
  expect(() => renameSync(f, f + '.1')).toThrow()
  appendFileSync(f, '{"n":2}\n') // append 不受影響
  realAppend.append(f, '{"n":3}') // 新寫法：不 chmod，不會丟例外
  expect(readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l).n)).toEqual([1, 2, 3])
  expect(statSync(f).mode & 0o777).toBe(0o600)
})

/** 假的檔案系統：記每一步，能在指定步驟丟例外 */
function fakeFs(files: Record<string, number>, failOn?: (op: string, f: string) => boolean) {
  const flags: Record<string, boolean> = Object.fromEntries(Object.keys(files).map(f => [f, true]))
  const ops: string[] = []
  const fail = (op: string, f: string) => { if (failOn?.(op, f)) throw new Error(`${op} ${f} failed`) }
  const fs: RotateFs = {
    exists: f => f in files,
    size: f => files[f],
    setAppendOnly: (f, on) => { ops.push(`${on ? 'uappnd' : 'nouappnd'} ${f}`); fail(on ? 'uappnd' : 'nouappnd', f); flags[f] = on },
    rename: (a, b) => { ops.push(`rename ${a} ${b}`); if (flags[a]) throw new Error('EPERM rename of an append-only file'); fail('rename', a); files[b] = files[a]; flags[b] = flags[a]; delete files[a]; delete flags[a] },
    remove: f => { ops.push(`remove ${f}`); if (flags[f]) throw new Error('EPERM remove of an append-only file'); delete files[f]; delete flags[f] },
    create: (f, first) => { ops.push(`create ${f}`); fail('create', f); files[f] = first.length + 1; flags[f] = false },
  }
  return { fs, ops, flags, files }
}

test('rotate (advisor 11/26): unflag → rename → new file flagged; every file ends up append-only; first line of the new file says rotate', () => {
  const z = fakeFs({ L: 6_000_000, 'L.1': 100, 'L.2': 100, 'L.3': 100 })
  expect(rotateLog('L', z.fs, { max: 5_000_000, keep: 3, now: 9 })).toEqual({ ok: true, rotated: true })
  const i = (s: string) => z.ops.indexOf(s)
  expect(i('nouappnd L')).toBeLessThan(i('rename L L.1')) // 先解除才改名
  expect(i('remove L.3')).toBeLessThan(i('rename L.2 L.3')) // 最舊的丟掉
  expect(i('rename L.2 L.3')).toBeLessThan(i('rename L.1 L.2'))
  expect(i('rename L.1 L.2')).toBeLessThan(i('rename L L.1'))
  expect(i('create L')).toBeGreaterThan(i('rename L L.1'))
  expect(Object.keys(z.files).sort()).toEqual(['L', 'L.1', 'L.2', 'L.3'])
  expect(z.files['L.1']).toBe(6_000_000)
  for (const f of Object.keys(z.files)) expect([f, z.flags[f]]).toEqual([f, true])
  expect(rotateLog('L', z.fs, { max: 5_000_000, keep: 3, now: 10 })).toEqual({ ok: true, rotated: false }) // 新檔還小：不換
})

test('rotate: a failure at step 1, 2 or 3 always sets uappnd back on every file still there, and says which step', () => {
  const start = () => ({ L: 6_000_000, 'L.1': 100, 'L.2': 100 })
  const cases: [string, (op: string, f: string) => boolean, 1 | 2 | 3][] = [
    ['unflag fails', (op, f) => op === 'nouappnd' && f === 'L.1', 1],
    ['rename fails half way', (op, f) => op === 'rename' && f === 'L.1', 2],
    ['new file fails', op => op === 'create', 3],
  ]
  for (const [name, failOn, step] of cases) {
    const z = fakeFs(start(), failOn)
    const r = rotateLog('L', z.fs, { max: 5_000_000, keep: 3, now: 9 })
    expect([name, r.ok, (r as any).step]).toEqual([name, false, step])
    for (const f of Object.keys(z.files)) expect([name, f, z.flags[f]]).toEqual([name, f, true]) // 每個還在的檔都設回 uappnd
  }
  // 解除失敗：一個檔都沒改名，原檔照舊附加
  const z = fakeFs(start(), (op, f) => op === 'nouappnd' && f === 'L')
  rotateLog('L', z.fs, { max: 5_000_000, keep: 3, now: 9 })
  expect(z.ops.some(o => o.startsWith('rename'))).toBe(false)
  expect(z.files.L).toBe(6_000_000)
})

test.if(mac)('rotate on the real file system: append-only files get rotated and all of them are append-only afterwards', () => {
  const f = join(dir, 'r.jsonl')
  writeFileSync(f, 'x'.repeat(2000) + '\n', { mode: 0o600 })
  writeFileSync(f + '.1', 'old\n', { mode: 0o600 })
  flag(f, true)
  flag(f + '.1', true)
  expect(rotateLog(f, realRotateFs, { max: 1000, keep: 3, now: 42 })).toEqual({ ok: true, rotated: true })
  expect(JSON.parse(readFileSync(f, 'utf8').trim())).toEqual({ at: 42, kind: 'rotate', from: 'r.jsonl.1', size: 2001 })
  expect(readFileSync(f + '.2', 'utf8')).toBe('old\n')
  for (const n of [f, f + '.1', f + '.2']) expect([n, isAppendOnly(n)]).toEqual([n, true])
  expect(statSync(f).mode & 0o777).toBe(0o600)
})

test('shrink alert: same inode got smaller, the file is gone, or the inode changed without our own rotation', () => {
  const prev = { size: 500, ino: 7, at: 100 }
  expect(shrinkAlert('approve-log', undefined, { size: 1, ino: 1, at: 1 })).toBeUndefined() // 第一次：沒有比較對象
  expect(shrinkAlert('approve-log', prev, { size: 600, ino: 7, at: 200 })).toBeUndefined()
  expect(shrinkAlert('approve-log', prev, { size: 120, ino: 7, at: 200 })).toContain('500 → 120')
  expect(shrinkAlert('approve-log', prev, undefined)).toContain('不見了')
  expect(shrinkAlert('access-log', prev, { size: 50, ino: 8, at: 200 })).toContain('換掉')
  expect(shrinkAlert('access-log', prev, { size: 50, ino: 8, at: 200 }, 150)).toBeUndefined() // 我們自己換的檔
})

test('recent allows: newest first, at most 20, only allows, both the waiter lines and the server’s phone lines; a half line at the top is skipped', () => {
  const lines = [
    '"half line cut by the tail read',
    JSON.stringify({ at: 1, id: 'p', text: '📱 手機允許了 文書助理 的 Bash：git push  origin' }),
    JSON.stringify({ at: 2, id: 'p', text: '📱 手機拒絕了 文書助理 的 Bash：rm -rf' }),
    JSON.stringify({ at: 3, kind: 'adopted', id: 's1', name: 'impl', tool: 'Edit', text: 'a\nb', behavior: 'allow', via: 'panel-file' }),
    JSON.stringify({ at: 4, kind: 'adopted', id: 's1', name: 'impl', tool: 'Bash', text: 'ls', behavior: 'deny', via: 'phone' }),
    JSON.stringify({ at: 5, kind: 'adopted', id: 's2', name: 'cx', tool: 'exec', text: 'z'.repeat(200), behavior: 'allow', via: 'auto' }),
    JSON.stringify({ at: 6, kind: 'auto-setting', target: 's2', on: true }),
  ]
  const r = recentAllows(lines.join('\n'))
  expect(r.map(x => x.at)).toEqual([5, 3, 1])
  expect(r[0]).toEqual({ at: 5, name: 'cx', tool: 'exec', text: 'z'.repeat(80), via: 'auto' })
  expect(r[1].text).toBe('a b')
  expect(r[2]).toEqual({ at: 1, name: '文書助理', tool: 'Bash', text: 'git push origin', via: 'phone' })
  const many = Array.from({ length: 30 }, (_, i) => JSON.stringify({ at: i, kind: 'adopted', behavior: 'allow', name: 'n', tool: 't', text: '', via: 'auto' })).join('\n')
  expect(recentAllows(many).map(x => x.at)).toEqual(Array.from({ length: 20 }, (_, i) => 29 - i))
})
