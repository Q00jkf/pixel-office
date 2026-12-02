// 0.67.0 office_ask：伺服器讀問題卡（askOf）、算「在問你」（askingNow）、手機按按鈕記「你回了」（markAnswered）；
// Codex、agy 那一半的 office_ask 工具與清卡（用暫時的 HOME 跑真的 codex_office.py／agy_office.py，不碰真的 ~/.claude、~/.gemini）
import { expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { ASK_STALE_MS, askOf, askingNow, markAnswered } from './server'

const ASKS = join(homedir(), '.claude', 'pixel-office', 'asks')
const NOW = 1_800_000_000_000
const put = (id: string, card: unknown) => { mkdirSync(ASKS, { recursive: true }); writeFileSync(join(ASKS, `${id}.json`), JSON.stringify(card)) }
const card = { askId: 'k1', summary: '跑到第 3 份找不到模型。', question: '要改回 SSD 再重跑嗎？', options: ['改回並重跑', '先不要動'], at: NOW - 60e3 }

test('askOf: reads the card, caps every field again and drops broken, cleared or day-old cards', () => {
  put('s-ok', { ...card, options: ['改回並重跑', 7, '', 'x'.repeat(30), '四', '五'] })
  expect(askOf('s-ok', NOW)).toEqual({ ...card, options: ['改回並重跑', 'x'.repeat(20), '四'] })
  put('s-cleared', { cleared: NOW })
  expect(askOf('s-cleared', NOW)).toBeUndefined()
  put('s-noopt', { ...card, options: [] })
  expect(askOf('s-noopt', NOW)).toBeUndefined()
  put('s-old', { ...card, at: NOW - ASK_STALE_MS - 1 })
  expect(askOf('s-old', NOW)).toBeUndefined()
  expect(askOf('s-none', NOW)).toBeUndefined()
  put('s-long', { ...card, question: 'q'.repeat(200), summary: 's'.repeat(500) })
  expect(askOf('s-long', NOW)).toMatchObject({ question: 'q'.repeat(120), summary: 's'.repeat(300) })
})

test('askingNow: an unanswered card counts as waiting for you unless he is busy (thinking, typing, reading) or stuck on an approval', () => {
  const a = askOf('s-ok', NOW)!
  for (const mode of ['idle', 'done', 'waiting']) expect(askingNow({ mode, ask: a })).toBe(true)
  for (const mode of ['thinking', 'typing', 'reading']) expect(askingNow({ mode, ask: a })).toBe(false)
  expect(askingNow({ mode: 'waiting', ask: a, approval: 'Bash' })).toBe(false)
  expect(askingNow({ mode: 'idle', ask: { ...a, answered: { text: '好', at: NOW } } })).toBe(false)
  expect(askingNow({ mode: 'idle' })).toBe(false)
})

test('markAnswered: records 你回了 on the same card only once; a different, cleared or missing card is left alone', () => {
  put('s-m', card)
  expect(markAnswered('s-m', 'other', '改回並重跑', NOW)).toBe(false)
  expect(markAnswered('s-m', 'k1', '改回並重跑', NOW)).toBe(true)
  expect(askOf('s-m', NOW)!.answered).toEqual({ text: '改回並重跑', at: NOW })
  expect(markAnswered('s-m', 'k1', '先不要動', NOW + 1)).toBe(false) // 回過了
  expect(askOf('s-m', NOW)!.answered!.text).toBe('改回並重跑')
  put('s-c', { cleared: NOW })
  expect(markAnswered('s-c', 'k1', 'x', NOW)).toBe(false)
  expect(markAnswered('s-missing', 'k1', 'x', NOW)).toBe(false)
})

// ---------- Codex、agy 那一半 ----------
const withHome = (fn: (home: string) => void) => { const h = mkdtempSync(join(tmpdir(), 'po-ask-')); try { fn(h) } finally { rmSync(h, { recursive: true, force: true }) } }
function py(file: string, home: string, code: string) {
  const r = Bun.spawnSync(['python3', '-I', '-B', '-c', [
    'import importlib.util,io,json,os,sys,time',
    `spec=importlib.util.spec_from_file_location('m', ${JSON.stringify(join(import.meta.dir, '..', file))}); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)`,
    'm.ensure_watch=lambda: None',
    code,
  ].join('\n')], { env: { PATH: '/usr/bin:/bin', HOME: home }, stdout: 'pipe', stderr: 'pipe', timeout: 20e3 })
  return r.stdout.toString().trim() + (r.exitCode ? ` [exit ${r.exitCode}] ${r.stderr.toString().slice(-400)}` : '')
}
const askFileIn = (home: string, id: string) => join(home, '.claude', 'pixel-office', 'asks', `${id}.json`)
const ARGS = JSON.stringify({ summary: '跑到第 3 份找不到模型', question: ' 要改回 SSD  再重跑嗎？ ', options: ['改回並重跑', '先不要動', '改回並重跑'] })

for (const [file, prefix] of [['codex/codex_office.py', 'codex-'], ['agy/agy_office.py', 'agy-']] as const) {
  test(`${file}: office_ask is in the tool list, writes asks/${prefix}<id>.json with the same limits as the Claude side, and refuses bad cards`, () => withHome(home => {
    const out = py(file, home, [
      'print(json.dumps([t["name"] for t in m.TOOLS]))',
      `print(m.tool_ask("abc12345-0000", json.loads(${JSON.stringify(ARGS)})))`,
      'for bad in [{"options": ["好"]}, {"question": "好嗎？", "options": []}, {"question": "好嗎？", "options": ["a", "b", "c", "d"]}, {"question": "好嗎？", "options": ["x" * 21]}]:',
      '    try:',
      '        m.ask_card(bad, 1); print("no error")',
      '    except ValueError as e:',
      '        print("refused:", str(e)[:40])',
    ].join('\n'))
    const lines = out.split('\n')
    expect(JSON.parse(lines[0])).toContain('office_ask')
    expect(lines[1]).toContain('End your turn now')
    expect(lines.slice(2).every(l => l.startsWith('refused:'))).toBe(true)
    expect(lines.slice(2)).toHaveLength(4)
    const c = JSON.parse(readFileSync(askFileIn(home, `${prefix}abc12345-0000`), 'utf8'))
    expect(c).toMatchObject({ summary: '跑到第 3 份找不到模型', question: '要改回 SSD 再重跑嗎？', options: ['改回並重跑', '先不要動'] })
    expect(typeof c.askId).toBe('string')
    expect(typeof c.at).toBe('number')
  }))
}

test('agy: a card made mid-turn survives the next PreInvocation of the same turn; Stop marks the turn ended; the first PreInvocation after that (a new turn) clears it', () => withHome(home => {
  const CID = '7f3a9c21-0b4d-4e8f-9a6b-1c2d3e4f5a6b', f = askFileIn(home, `agy-${CID}`)
  const hook = (event: string) => [
    `sys.stdin=io.TextIOWrapper(io.BytesIO(${JSON.stringify(JSON.stringify({ conversationId: CID, workspacePaths: ['/tmp'], cwd: '/tmp' }))}.encode()))`,
    'buf=io.StringIO(); real=sys.stdout; sys.stdout=buf',
    `m.hook(${JSON.stringify(event)})`,
    'sys.stdout=real',
  ].join('\n')
  expect(py('agy/agy_office.py', home, `m.tool_ask(${JSON.stringify(CID)}, json.loads(${JSON.stringify(ARGS)}))\n${hook('PreInvocation')}\nprint('ok')`)).toBe('ok')
  expect(JSON.parse(readFileSync(f, 'utf8')).ended).toBeUndefined() // 同一輪：還在
  expect(py('agy/agy_office.py', home, `${hook('Stop')}\nprint('ok')`)).toBe('ok')
  expect(typeof JSON.parse(readFileSync(f, 'utf8')).ended).toBe('number')
  expect(py('agy/agy_office.py', home, `${hook('PreInvocation')}\nprint('ok')`)).toBe('ok')
  expect(existsSync(f)).toBe(false)
}))

test('Codex: the next UserPromptSubmit (the user answered, or a phone message was queued in) clears the card', () => withHome(home => {
  const SID = '01a2feed-0000-7000-8000-0000000000ab'
  const dir = join(home, '.claude', 'pixel-office', 'sessions'); mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, `codex-${SID}.json`), JSON.stringify({ id: `codex-${SID}`, kind: 'codex', mode: 'idle', ended: false, left: false }))
  expect(py('codex/codex_office.py', home, `m.tool_ask(${JSON.stringify(SID)}, json.loads(${JSON.stringify(ARGS)})); print('ok')`)).toBe('ok')
  expect(existsSync(askFileIn(home, `codex-${SID}`))).toBe(true)
  Bun.spawnSync(['python3', '-I', '-B', join(import.meta.dir, '..', 'codex', 'codex_office.py'), 'hook', 'UserPromptSubmit'],
    { env: { PATH: '/usr/bin:/bin', HOME: home }, stdin: Buffer.from(JSON.stringify({ session_id: SID, hook_event_name: 'UserPromptSubmit', cwd: home, prompt: '改回並重跑' })), stdout: 'ignore', stderr: 'ignore', timeout: 20e3 })
  expect(existsSync(askFileIn(home, `codex-${SID}`))).toBe(false)
}))
