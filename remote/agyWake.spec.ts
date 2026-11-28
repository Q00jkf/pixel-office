// 叫醒閒著的 agy（顧問裁示 叫醒agy-裁示-2026-11-27.md）：假的 tmux runner，不碰真的 tmux、不碰真的 agy
import { afterAll, expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AgyInboxWatch, SKIP_TEXT, WAKE_GAP_MS, WAKE_LINE, agyIdleWhy, agyScreen, wakeAgy, type WakeLog, type WakeTarget } from './agyWake'
import { confirmScreen } from './hr'
import { agyDeliverNote } from './server'
import { isoTmux } from './tmux-iso'

const SEP = '─'.repeat(220)
// 11/27 唯讀實測的畫面結構（對話文字換成 x）
const IDLE = ['  • xxx ~xxx', '', SEP, '>', SEP, '? for shortcuts' + ' '.repeat(180) + 'auto · xxx x xxx · xxx', '', ''].join('\n')
const BUSY = ['● xxx', '⣟  xxx xxx · xxx …', SEP, '>', SEP, 'esc to cancel   ⋯   auto · xxx · xxx'].join('\n')
const SPIN_ONLY = ['⣟  xxx xxx · xxx …', SEP, '>', SEP, '? for shortcuts'].join('\n') // 最下面看起來閒著、但上一行在轉圈：一樣不叫
const TYPED = (box: string) => IDLE.replace('\n>\n', `\n> ${box}\n`)
const CONFIRM = ['Do you want to run this command?', '❯ 1. Yes', '  2. No', SEP, '>', SEP, '? for shortcuts'].join('\n')

type Call = string[]
function fake(o: { screen?: string; mode?: string; clients?: string; afterType?: string; readonly?: boolean; now?: number } = {}) {
  const calls: Call[] = []
  let typed = false
  const ok = (s: string) => ({ exitCode: 0, stdout: { toString: () => s } })
  const tmux = (...a: string[]) => {
    calls.push(a)
    if (a[0] === 'display-message') return ok(o.mode ?? '0')
    if (a[0] === 'list-clients') return ok(o.clients ?? '')
    if (a[0] === 'capture-pane') return ok(typed ? (o.afterType ?? TYPED(WAKE_LINE)) : (o.screen ?? IDLE))
    if (a[0] === 'send-keys' && a.includes('-l')) typed = true
    return ok('')
  }
  const now = o.now ?? 1_800_000_000_000
  return { calls, sends: () => calls.filter(c => c[0] === 'send-keys'), io: { tmux, sleep: async () => {}, now: () => now, readonly: () => !!o.readonly, confirmScreen } }
}
const T = (x: Partial<WakeTarget> = {}): WakeTarget => ({ id: 'agy-c1', cid: 'c1', pane: '%7', session: 'po-agp-c1', mode: 'idle', hookAt: 1_800_000_000_000 - 10_000, ...x })

test('agyScreen reads the measured agy layout: composer between the last two separators, the bottom line, a braille spinner above', () => {
  expect(agyScreen(IDLE)).toEqual({ composer: '', bottom: expect.stringMatching(/^\? for shortcuts/), spinner: false })
  expect(agyScreen(BUSY)).toMatchObject({ composer: '', spinner: true, bottom: expect.stringMatching(/^esc to cancel/) })
  expect(agyScreen(TYPED('hello'))?.composer).toBe('hello')
  expect(agyScreen('no separators here')).toBeUndefined()
  expect(agyIdleWhy(IDLE)).toBeUndefined()
  expect(agyIdleWhy(BUSY)).toBe('busy-screen') // 輸入框空，但最下面是 esc to cancel（裁示補記指定的一則）
  expect(agyIdleWhy(SPIN_ONLY)).toBe('busy-screen')
  expect(agyIdleWhy(TYPED('hi'))).toBe('composer')
  expect(agyIdleWhy([SEP, '>', SEP, 'something else'].join('\n'))).toBe('not-idle-screen')
})

test('idle, empty composer, nobody typing: types the fixed line, presses Enter only once the composer shows the whole line', async () => {
  const f = fake()
  expect(await wakeAgy(T(), f.io)).toEqual({ result: 'woke' })
  expect(f.sends()).toEqual([['send-keys', '-t', '%7', '-l', WAKE_LINE], ['send-keys', '-t', '%7', 'Enter']])
  expect(WAKE_LINE).toBe('（辦公室）收件夾有新訊息，請照收件夾的內容處理')
})

test('never sends a key when any condition fails: working, hook within 3 s, confirm screen, text in the composer, copy mode, a client typing within 10 s, busy screen with an empty composer, spinner, read-only client', async () => {
  const now = 1_800_000_000_000
  const cases: [string, Parameters<typeof fake>[0], Partial<WakeTarget>, string][] = [
    ['working', {}, { mode: 'working' }, 'busy'],
    ['no mode', {}, { mode: undefined }, 'busy'],
    ['hook 2 s ago', {}, { hookAt: now - 2000 }, 'just-ended'],
    ['confirm screen', { screen: CONFIRM }, {}, 'confirm'],
    ['composer has text', { screen: TYPED('使用者打到一半') }, {}, 'composer'],
    ['copy mode', { mode: '1' }, {}, 'copy-mode'],
    ['client pressed a key 5 s ago', { clients: `${Math.floor((now - 5000) / 1000)}\n` }, {}, 'typing'],
    ['busy, composer empty, esc to cancel', { screen: BUSY }, {}, 'busy-screen'],
    ['spinner above', { screen: SPIN_ONLY }, {}, 'busy-screen'],
    ['read-only client', { readonly: true }, {}, 'readonly'],
  ]
  for (const [name, o, t, why] of cases) {
    const f = fake(o)
    expect([name, await wakeAgy(T(t), f.io)]).toEqual([name, { result: 'skip', why }])
    expect([name, f.sends()]).toEqual([name, []])
  }
  // 30 秒前按過鍵的 client 不算在打字
  const f = fake({ clients: `${Math.floor((now - 30_000) / 1000)}\n` })
  expect((await wakeAgy(T(), f.io)).result).toBe('woke')
})

test('composer does not match within 2 s: clears only our own half-typed line, keeps anything else, never presses Enter', async () => {
  const half = fake({ afterType: TYPED(WAKE_LINE.slice(0, 6)) })
  expect(await wakeAgy(T(), half.io)).toEqual({ result: 'skip', why: 'not-matched' })
  expect(half.sends()).toEqual([['send-keys', '-t', '%7', '-l', WAKE_LINE], ['send-keys', '-t', '%7', 'C-u']])
  const other = fake({ afterType: TYPED('使用者的字' + WAKE_LINE) })
  expect(await wakeAgy(T(), other.io)).toEqual({ result: 'skip', why: 'not-matched' })
  expect(other.sends()).toEqual([['send-keys', '-t', '%7', '-l', WAKE_LINE]])
})

test('the fixed line shows up late: cleared after one more look; a line left over from an earlier try (composer is exactly the fixed line) is cleared next time, and no Enter', async () => {
  // 打字後前 10 次 capture 輸入框都是空的，第 11 次才出現那句（測試員重現的情況）
  const calls: string[][] = []
  let typed = false, caps = 0
  const ok = (x: string) => ({ exitCode: 0, stdout: { toString: () => x } })
  const io = { sleep: async () => {}, now: () => 1_800_000_000_000, readonly: () => false, confirmScreen,
    tmux: (...a: string[]) => { calls.push(a); if (a[0] === 'display-message') return ok('0'); if (a[0] === 'list-clients') return ok('')
      if (a[0] === 'capture-pane') return ok(!typed ? IDLE : ++caps >= 11 ? TYPED(WAKE_LINE) : IDLE)
      if (a[0] === 'send-keys' && a.includes('-l')) typed = true
      return ok('') } }
  expect(await wakeAgy(T(), io)).toEqual({ result: 'skip', why: 'not-matched' })
  expect(calls.filter(c => c[0] === 'send-keys')).toEqual([['send-keys', '-t', '%7', '-l', WAKE_LINE], ['send-keys', '-t', '%7', 'C-u']])
  // 留在輸入框的那句（例如更晚才出現）：下一次看到整行剛好是那句，清掉、不按 Enter、這次不叫
  const left = fake({ screen: TYPED(WAKE_LINE) })
  expect(await wakeAgy(T(), left.io)).toEqual({ result: 'skip', why: 'composer' })
  expect(left.sends()).toEqual([['send-keys', '-t', '%7', 'C-u']])
  // 使用者自己打的字不會被清
  const user = fake({ screen: TYPED('使用者打到一半') })
  await wakeAgy(T(), user.io)
  expect(user.sends()).toEqual([])
})

function watch(o: { files: Map<string, number>; targets?: Map<string, WakeTarget>; wake?: (t: WakeTarget) => Promise<any> }) {
  let now = 1_800_000_000_000
  const logs: WakeLog[] = [], woken: string[] = []
  const w = new AgyInboxWatch({
    list: () => [...o.files].map(([cid, size]) => ({ cid, size })),
    targets: () => o.targets ?? new Map([['c1', T()]]),
    wake: o.wake ?? (async t => { woken.push(t.id); return { result: 'woke' } }),
    log: e => logs.push(e),
    now: () => now,
  })
  return { w, logs, woken, files: o.files, tick: async (ms = 2000) => { now += ms; await w.tick() } }
}

test('inbox watch: lines already there at start are not woken; a new line wakes once; taken by the hook (file gone or smaller) starts over; 60 s gap per agy', async () => {
  const s = watch({ files: new Map([['c1', 120]]) })
  s.w.start()
  await s.tick()
  expect(s.woken).toEqual([]) // 啟動時已經有的行不叫
  s.files.set('c1', 200)
  await s.tick()
  expect(s.woken).toEqual(['agy-c1'])
  await s.tick()
  expect(s.woken).toEqual(['agy-c1']) // 同一批不再叫
  s.files.delete('c1') // hook 讀走（改名拿走）
  await s.tick()
  s.files.set('c1', 80) // 60 秒內又來一則：先不叫
  await s.tick()
  expect(s.woken).toEqual(['agy-c1'])
  expect(s.w.lastOf('c1')).toMatchObject({ ok: false, why: SKIP_TEXT.recent })
  await s.tick(WAKE_GAP_MS)
  expect(s.woken).toEqual(['agy-c1', 'agy-c1'])
  expect(s.w.lastOf('c1')).toMatchObject({ ok: true })
  expect(s.logs.filter(l => l.result === 'woke').length).toBe(2) // woke 每次都記
})

test('inbox watch: a file not on the roster (or not a tmux agy) never triggers any send-keys', async () => {
  const f = fake()
  const s = watch({ files: new Map([['c1', 0]]), targets: new Map(), wake: t => wakeAgy(t, f.io) })
  s.w.start()
  s.files.set('stranger', 50); s.files.set('c1', 40)
  await s.tick(); await s.tick()
  expect(f.calls).toEqual([])
  expect(s.logs).toEqual([])
})

test('access-log: skip is logged once per batch even while the agy stays busy; woke every time; never any message text or the fixed line', async () => {
  let busy = true
  const s = watch({ files: new Map([['c1', 10]]), wake: async () => (busy ? { result: 'skip', why: 'busy' } : { result: 'woke' }) })
  s.w.start()
  s.files.set('c1', 90)
  for (let i = 0; i < 10; i++) await s.tick()
  s.files.set('c1', 150) // 同一批裡再多一行
  await s.tick()
  expect(s.logs.map(l => l.result)).toEqual(['skip'])
  expect(s.logs[0]).toEqual({ path: 'agy-wake', via: 'server', target: 'agy-c1', result: 'skip', why: 'busy', at: expect.any(Number) })
  busy = false
  await s.tick()
  expect(s.logs.map(l => l.result)).toEqual(['skip', 'woke'])
  s.files.set('c1', 0); await s.tick() // 讀走
  busy = true; s.files.set('c1', 30)
  await s.tick(); await s.tick()
  expect(s.logs.map(l => l.result)).toEqual(['skip', 'woke', 'skip']) // 新的一批再記一次
  expect(JSON.stringify(s.logs)).not.toContain(WAKE_LINE)
  expect(Object.keys(s.logs[0]).sort()).toEqual(['at', 'path', 'result', 'target', 'via', 'why'])
})

test('reply to the sender: tmux agy "will be woken if idle"; Gemini App and plain terminal say why it cannot', () => {
  expect(agyDeliverNote({ pane: '%3' })).toBe('已送到；agy 閒著的話會叫它起來讀')
  expect(agyDeliverNote({ surface: 'app' })).toBe('在 Gemini App 裡，傳話會在下一輪收到')
  expect(agyDeliverNote({})).toBe('開在一般終端機，叫不醒；它下一個動作才看得到')
  expect(agyDeliverNote(undefined)).toBe('開在一般終端機，叫不醒；它下一個動作才看得到')
})

// ---------- 隔離的 tmux（tmux-iso）：開一個假 agy（印出跟 agy 一樣的輸入框，收到一行就印「收到:」），真的打字、按 Enter ----------

const ISO = isoTmux()
const dir = mkdtempSync(join(tmpdir(), 'po-fakeagy-'))
afterAll(() => { ISO?.close(); rmSync(dir, { recursive: true, force: true }) })
const FAKE_AGY = `import codecs, os, sys, tty
SEP = '─' * 60
busy = len(sys.argv) > 1
buf, got = '', []
dec = codecs.getincrementaldecoder('utf-8')()
def draw():
    tail = ['⣟  xxx', SEP, '> ' + buf, SEP, 'esc to cancel'] if busy else ['', SEP, '> ' + buf, SEP, '? for shortcuts']
    sys.stdout.write('\\x1b[2J\\x1b[H' + '\\r\\n'.join(got + tail)); sys.stdout.flush()
tty.setraw(0)
draw()
while True:
    for ch in dec.decode(os.read(0, 256)):
        if ch in '\\r\\n': got.append('收到:' + buf); buf = ''
        elif ch == '\\x15': buf = ''
        else: buf += ch
    draw()
`
writeFileSync(join(dir, 'fakeagy.py'), FAKE_AGY)
const openAgy = (name: string, busy = false) => Bun.spawnSync([ISO!.bin, ...ISO!.pre, 'new-session', '-d', '-x', '120', '-y', '30', '-s', name, 'python3', '-I', join(dir, 'fakeagy.py'), ...(busy ? ['busy'] : [])]).exitCode
const realIO = () => ({ tmux: (...a: string[]) => ISO!.run(...a), sleep: (ms: number) => Bun.sleep(ms), now: () => Date.now(), readonly: () => false, confirmScreen })
const screenOf = (name: string) => ISO!.run('capture-pane', '-p', '-t', `=${name}:`).stdout.toString()

test('isolated tmux: an idle fake agy gets the fixed line typed and Enter pressed (it prints 收到:<line>)', async () => {
  if (!ISO) return
  expect(openAgy('po-agp-wake0001')).toBe(0)
  await Bun.sleep(600)
  const r = await wakeAgy({ id: 'agy-w1', cid: 'w1', pane: '=po-agp-wake0001:', session: 'po-agp-wake0001', mode: 'idle', hookAt: Date.now() - 10_000 }, realIO())
  expect(r).toEqual({ result: 'woke' })
  await Bun.sleep(300)
  expect(screenOf('po-agp-wake0001')).toContain('收到:' + WAKE_LINE)
  expect(agyScreen(screenOf('po-agp-wake0001'))?.composer).toBe('') // 輸入框清空了（Enter 送出）
})

test('isolated tmux: a busy fake agy (esc to cancel, empty composer) gets nothing typed', async () => {
  if (!ISO) return
  expect(openAgy('po-agp-wake0002', true)).toBe(0)
  await Bun.sleep(600)
  const r = await wakeAgy({ id: 'agy-w2', cid: 'w2', pane: '=po-agp-wake0002:', session: 'po-agp-wake0002', mode: 'idle', hookAt: Date.now() - 10_000 }, realIO())
  expect(r).toEqual({ result: 'skip', why: 'busy-screen' })
  await Bun.sleep(300)
  expect(screenOf('po-agp-wake0002')).not.toContain('收到:')
})
