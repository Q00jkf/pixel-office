// 0.65.1 外掛版本太舊的標示（顧問裁示）：四種情況（沒版本、版本相同、比伺服器舊、在已知問題表）
// 純規則（hooks/pluginVer.ts）＋伺服器名冊、commandState、傳話結果。要用假 HOME 跑（會寫 sessions/、commands/）
import { expect, test } from 'bun:test'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { KNOWN_BAD, cmpVer, sendWarn, verWarn } from '../hooks/pluginVer'

const fakeHome = () => [tmpdir(), '/private/var/', '/var/folders/', '/tmp/'].some(p => homedir().startsWith(p))

test('cmpVer: numeric per part; unknown formats are NaN', () => {
  expect(cmpVer('0.63.54', '0.63.56')).toBe(-1)
  expect(cmpVer('0.63.100', '0.63.56')).toBe(1)
  expect(cmpVer('0.65.0', '0.65.0')).toBe(0)
  expect(cmpVer('0.65', '0.65.0')).toBe(0)
  expect(cmpVer('x', '0.65.0')).toBeNaN()
  expect(cmpVer('0.65.0-beta', '0.65.0')).toBeNaN()
})

test('verWarn, four cases: no version / same / older than the server / in the known-problem table', () => {
  const cases: [string, unknown, string, 'old' | 'bad' | undefined][] = [
    ['no version (Codex, agy, before 0.63.25)', undefined, '0.65.1', undefined],
    ['odd version string', 'x', '0.65.1', undefined],
    ['same as the server', '0.65.1', '0.65.1', undefined],
    ['newer than the server', '0.66.0', '0.65.1', undefined],
    ['older than the server', '0.64.3', '0.65.1', 'old'],
    ['known problem (< 0.63.56, the 2026-11-27 case)', '0.63.54', '0.65.1', 'bad'],
    ['just at the fix', '0.63.56', '0.65.1', 'old'],
  ]
  for (const [what, ver, cur, want] of cases) expect([what, verWarn(ver, cur)?.level]).toEqual([what, want])
  const bad = verWarn('0.63.54', '0.65.1')!
  expect(bad.text).toContain('0.63.54')
  expect(bad.text).toContain('/reload-plugins') // 原因和解法都寫
  expect(bad.text).toContain(KNOWN_BAD[0].why)
  expect(verWarn('0.64.3', '0.65.1')!.text).toContain('0.65.1')
  // 傳話提示只給已知有問題的
  expect(sendWarn(bad)).toMatch(/^對方外掛太舊（0\.63\.54），可能收不到：請在那個視窗 \/reload-plugins$/)
  expect(sendWarn(verWarn('0.64.3', '0.65.1'))).toBeUndefined()
  expect(sendWarn(undefined)).toBeUndefined()
})

test('the version number lives only in the known-problem table (no hard-coded 0.63.5x in server, phone page or panel code)', async () => {
  const { readFileSync } = await import('node:fs')
  for (const f of ['remote/server.ts', 'remote/page.html', 'hooks/serverClient.ts']) {
    const src = readFileSync(join(import.meta.dir, '..', f), 'utf8')
    expect([f, /verWarn|sendWarn/.test(src) && /['"`]0\.63\.5[0-9]['"`]/.test(src)]).toEqual([f, false])
  }
})

test('server: roster carries verWarn for the four cases; a message to a known-broken plugin says so at once and in its pending state', async () => {
  if (!fakeHome()) throw new Error('要用假 HOME 跑（會寫 sessions/、commands/）')
  const { roster, deliver, commandState, serverVer } = await import('./server')
  const cur = serverVer()
  expect(cur).toMatch(/^\d+\.\d+\.\d+$/)
  const sessions = join(homedir(), '.claude', 'pixel-office', 'sessions'); mkdirSync(sessions, { recursive: true })
  const cmds = join(homedir(), '.claude', 'pixel-office', 'commands')
  const now = Date.now()
  const put = (id: string, o: object) => writeFileSync(join(sessions, `${id}.json`), JSON.stringify({ instance: 'i', id, name: id, role: 'staff', mode: 'idle', updatedAt: now, since: now, ...o }))
  const ids = ['ov-none', 'ov-same', 'ov-old', 'ov-bad', 'ov-codex']
  try {
    put('ov-none', {})
    put('ov-same', { ver: cur })
    put('ov-old', { ver: '0.64.3' })
    put('ov-bad', { ver: '0.63.54' })
    put('ov-codex', { kind: 'codex', ver: '0.1.0' }) // Codex、agy 不比
    const j: any = roster(now)
    const of = (id: string) => j.people.find((p: any) => p.id === id)
    expect(of('ov-none').verWarn).toBeUndefined()
    expect(of('ov-same').verWarn).toBeUndefined()
    expect(of('ov-old').verWarn).toMatchObject({ level: 'old', ver: '0.64.3' })
    expect(of('ov-bad').verWarn).toMatchObject({ level: 'bad', ver: '0.63.54' })
    expect(of('ov-codex').verWarn).toBeUndefined()
    // 傳話：已知有問題的，送出結果直接說；比較舊的照常
    const d = deliver('ov-bad', '你好', now)
    expect(d).toMatchObject({ state: 'sent' })
    expect(d.note).toContain('對方外掛太舊（0.63.54），可能收不到')
    expect(deliver('ov-old', '你好', now)).toEqual({ state: 'sent' })
    // 還沒收：手機那行不要只寫「等它收」
    const j2: any = roster(now)
    expect(j2.people.find((p: any) => p.id === 'ov-bad').cmd).toMatchObject({ state: 'pending', warn: expect.stringContaining('可能收不到') })
    expect(j2.people.find((p: any) => p.id === 'ov-old').cmd.warn).toBeUndefined()
    expect(commandState('ov-bad', now)?.warn).toBeUndefined() // 沒給 warn 就沒有（名冊才給）
  } finally {
    for (const id of ids) { rmSync(join(sessions, `${id}.json`), { force: true }); rmSync(join(cmds, `${id}.json`), { force: true }) }
  }
})
