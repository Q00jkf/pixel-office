// 測試防護（0.65.0）：preload 有生效——HOME 不是真家目錄、TMUX_TMPDIR 是存在的暫存資料夾、沒有 TMUX；testGuard 在真 HOME 或沒隔離時擋下
import { expect, test } from 'bun:test'
import { statSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { realHome } from './realHome'

test('preload: HOME is a temporary folder, TMUX_TMPDIR an existing temporary folder, no TMUX, PO_TEST=1', () => {
  expect(realHome()).toMatch(/^\/(Users|home)\//)
  expect(homedir()).not.toBe(realHome())
  expect(process.env.HOME).not.toBe(realHome())
  const iso = process.env.TMUX_TMPDIR ?? ''
  expect(iso.startsWith(tmpdir())).toBe(true)
  expect(statSync(iso).isDirectory()).toBe(true)
  expect(process.env.TMUX).toBeUndefined()
  expect(process.env.PO_TEST).toBe('1')
})

test('testGuard: passes under the preload; refuses the real home, a missing TMUX_TMPDIR or a live TMUX in test mode; does nothing outside tests', async () => {
  const { testGuard, hireAgy, hireCodex } = await import('./hr')
  expect(testGuard()).toBeUndefined()
  const real = realHome()!
  expect(testGuard({ PO_TEST: '1', TMUX_TMPDIR: '/tmp/x' }, real, real)).toContain('HOME 是真的家目錄')
  expect(testGuard({ PO_TEST: '1' }, '/tmp/fake', real)).toContain('TMUX_TMPDIR')
  expect(testGuard({ NODE_ENV: 'test', TMUX_TMPDIR: '/tmp/x', TMUX: '/tmp/s,1,0' }, '/tmp/fake', real)).toContain('TMUX')
  expect(testGuard({}, real, real)).toBeUndefined() // 正式執行（不是測試）照常
  // 招聘類函式在沒隔離時直接丟錯、不啟動
  const saved = process.env.TMUX_TMPDIR
  delete process.env.TMUX_TMPDIR
  try {
    expect(() => hireAgy({ name: 'x' }, {}, () => '/nope/agy')).toThrow('TMUX_TMPDIR')
    expect(() => hireCodex({ name: 'x' })).toThrow('TMUX_TMPDIR')
  } finally { process.env.TMUX_TMPDIR = saved }
})
