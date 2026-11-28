// e2e 假 HOME 的心跳（remote/tests/fixture-home.js）：PID 寫進檔，--stop 只停自己那一個，而且先確認是 fixture-home.js（2026-11-27：pkill -f 停掉別人的心跳）
import { expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir, userInfo } from 'node:os'
import { join } from 'node:path'

const JS = join(import.meta.dir, 'tests', 'fixture-home.js')
const alive = (pid: number) => { try { process.kill(pid, 0); return true } catch { return false } }

test('--beat writes its own PID; --stop stops only that PID; a PID that is not fixture-home.js is left alone', async () => {
  const a = mkdtempSync(join(tmpdir(), 'po-fh-a-')), b = mkdtempSync(join(tmpdir(), 'po-fh-b-'))
  const pa = Bun.spawn(['node', JS, a, '--beat', '60'], { stdout: 'ignore' }), pb = Bun.spawn(['node', JS, b, '--beat', '60'], { stdout: 'ignore' })
  const other = Bun.spawn(['sleep', '30'])
  try {
    for (let i = 0; i < 50 && !(existsSync(join(a, '.fixture-beat.pid')) && existsSync(join(b, '.fixture-beat.pid'))); i++) await Bun.sleep(100)
    expect(Number(readFileSync(join(a, '.fixture-beat.pid'), 'utf8'))).toBe(pa.pid)
    expect(Bun.spawnSync(['node', JS, '--stop', a]).exitCode).toBe(0)
    await Bun.sleep(300)
    expect(alive(pa.pid)).toBe(false)
    expect(alive(pb.pid)).toBe(true) // 別人的心跳還在
    const fake = join(a, 'other.pid'); writeFileSync(fake, String(other.pid))
    expect(Bun.spawnSync(['node', JS, '--stop', fake]).stdout.toString()).toContain('不是 fixture-home.js')
    expect(alive(other.pid)).toBe(true)
  } finally {
    pb.kill(); other.kill(); try { pa.kill() } catch {}
    rmSync(a, { recursive: true, force: true }); rmSync(b, { recursive: true, force: true })
  }
})

// smallfix：--clean 刪跑完的假 HOME（伺服器把 access-log 設成 uappnd，rm -rf 刪不掉）。只刪暫存區底下、有記號檔的；真的家目錄一律拒絕
test('--clean removes a finished fixture HOME even with an append-only log inside; the new HOME carries the .fixture-home mark', () => {
  const d = mkdtempSync(join(tmpdir(), 'po-fh-c-'))
  expect(Bun.spawnSync(['node', JS, d]).exitCode).toBe(0)
  expect(existsSync(join(d, '.fixture-home'))).toBe(true)
  const log = join(d, '.claude', 'pixel-office', 'access-log.jsonl')
  writeFileSync(log, '{}\n')
  if (process.platform === 'darwin') Bun.spawnSync(['chflags', 'uappnd', log]) // 跟伺服器一樣設成只能附加
  const r = Bun.spawnSync(['node', JS, '--clean', d])
  expect(r.exitCode).toBe(0)
  expect(existsSync(d)).toBe(false)
})

test('--clean refuses the real home, its office folder, folders outside the temp area, folders without the mark, and a folder whose heartbeat still runs — and touches nothing', async () => {
  const realHome = userInfo().homedir // 不看 HOME（測試時是假的），看帳號真正的家目錄
  for (const p of [realHome, join(realHome, '.claude'), join(realHome, '.claude', 'pixel-office')]) {
    if (!existsSync(p)) continue
    const r = Bun.spawnSync(['node', JS, '--clean', p])
    expect([p, r.exitCode]).toEqual([p, 2])
    expect(existsSync(p)).toBe(true)
  }
  const nomark = mkdtempSync(join(tmpdir(), 'po-fh-n-'))
  writeFileSync(join(nomark, 'keep.txt'), 'x')
  const r1 = Bun.spawnSync(['node', JS, '--clean', nomark])
  expect(r1.exitCode).toBe(2)
  expect(r1.stderr.toString()).toContain('.fixture-home')
  expect(existsSync(join(nomark, 'keep.txt'))).toBe(true)
  // 暫存區裡的連結指到暫存區外：照解開後的路徑判斷，拒絕
  const link = join(nomark, 'to-home')
  symlinkSync(realHome, link)
  expect(Bun.spawnSync(['node', JS, '--clean', link]).exitCode).toBe(2)
  // TMPDIR 被設到家目錄底下：那裡就算有記號也不刪（只認家目錄外的暫存區）。用假的家目錄、假的暫存區清單驗 cleanWhy，不碰真的
  const { cleanWhy } = require(JS)
  const fakeHome = mkdtempSync(join(tmpdir(), 'po-fh-h-')), inHome = join(fakeHome, 'tmp', 'x')
  Bun.spawnSync(['mkdir', '-p', inHome]); writeFileSync(join(inHome, '.fixture-home'), 'x')
  expect(cleanWhy(inHome, fakeHome, [join(fakeHome, 'tmp')])).toContain('不在暫存區底下') // 家目錄裡的 TMPDIR 不算暫存區
  expect(cleanWhy(inHome, '/nonexistent-home', [join(fakeHome, 'tmp')])).toBeUndefined() // 同一個資料夾，家目錄在別處時才算
  expect(existsSync(join(inHome, '.fixture-home'))).toBe(true)
  rmSync(fakeHome, { recursive: true, force: true })
  // 心跳還在跑：先 --stop
  const d = mkdtempSync(join(tmpdir(), 'po-fh-b-'))
  const beat = Bun.spawn(['node', JS, d, '--beat', '60'], { stdout: 'ignore' })
  try {
    for (let i = 0; i < 50 && !existsSync(join(d, '.fixture-beat.pid')); i++) await Bun.sleep(100)
    const r2 = Bun.spawnSync(['node', JS, '--clean', d])
    expect(r2.exitCode).toBe(2)
    expect(r2.stderr.toString()).toContain('--stop')
    expect(existsSync(d)).toBe(true)
    expect(Bun.spawnSync(['node', JS, '--stop', d]).exitCode).toBe(0)
    await Bun.sleep(300)
    expect(Bun.spawnSync(['node', JS, '--clean', d]).exitCode).toBe(0)
    expect(existsSync(d)).toBe(false)
  } finally { try { beat.kill() } catch {}; rmSync(nomark, { recursive: true, force: true }); rmSync(d, { recursive: true, force: true }) }
})
