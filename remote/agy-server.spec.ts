// 0.65.0 agy 的伺服器那半：完整對話（agyTranscript／agyLineItems／agyChat）、⚡（agySelfAuto）、第一句話、名冊欄位、招聘的擋法。
// 要用假 HOME 跑（會寫 sessions/）；transcript 樣本照 spike 量到的鍵自己造，不用真對話
import { expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

const fakeHome = () => homedir().startsWith(tmpdir()) || homedir().startsWith('/private/var/') || homedir().startsWith('/var/folders/') || homedir().startsWith('/tmp/')
const withDir = (fn: (d: string) => void) => { const d = mkdtempSync(join(tmpdir(), 'agy-srv-')); try { fn(d) } finally { rmSync(d, { recursive: true, force: true }) } }
const line = (o: object) => JSON.stringify(o)
const T = '2026-11-26T08:43:43Z'

/** 照 spike 第 4.9 節的鍵造一段對話：使用者一句、模型叫兩個工具（shell、MCP）、兩個結果（一個錯）、模型回覆（帶 thinking） */
const SAMPLE = [
  line({ step_index: 0, source: 'USER_EXPLICIT', type: 'USER_INPUT', status: 'DONE', created_at: T, content: '<USER_REQUEST>\n幫我跑 echo hi\n</USER_REQUEST>\n<ADDITIONAL_METADATA>\nThe current local time is: x.\n</ADDITIONAL_METADATA>' }),
  line({ step_index: 1, source: 'MODEL', type: 'PLANNER_RESPONSE', status: 'DONE', created_at: T, model: 'm', thinking: '秘密的思考', input_tokens: 1, output_tokens: 2,
    tool_calls: [{ name: 'run_command', args: { CommandLine: 'echo hi', WaitMsBeforeAsync: 5000, toolSummary: 'Echo hi' } }, { name: 'call_mcp_tool', args: { ServerName: 'pixel-office_office', ToolName: 'office_send', Arguments: { to: 'a', text: 'b' } } }] }),
  line({ step_index: 2, source: 'MODEL', type: 'GENERIC', status: 'DONE', created_at: T, content: 'Created At: 2026-11-26T16:43:55+08:00\nCompleted At: 2026-11-26T16:43:55+08:00\nCommand exited with code 0.\n\nCommand output:\nhi\r\n' }),
  line({ step_index: 3, source: 'MODEL', type: 'GENERIC', status: 'ERROR', error: 'No unique recipient "a"', created_at: T, content: 'Created At: 2026-11-26T16:43:56+08:00\nCompleted At: 2026-11-26T16:43:56+08:00\n' }),
  line({ step_index: 4, source: 'SYSTEM', type: 'SYSTEM_MESSAGE', status: 'DONE', created_at: T, content: 'The following is a <SYSTEM_MESSAGE> …' }),
  line({ step_index: 5, source: 'MODEL', type: 'PLANNER_RESPONSE', status: 'DONE', created_at: T, model: 'm', thinking: '又一段思考', content: 'DONE' }),
]

test('agyLineItems: user text only from <USER_REQUEST>, the reply without thinking, tool rows paired with their results by step', async () => {
  const { agyLineItems } = await import('./hr')
  const items = SAMPLE.flatMap(agyLineItems)
  expect(items.map(i => i.k)).toEqual(['user', 'tool', 'tool', 'result', 'result', 'ai'])
  expect(items[0]).toMatchObject({ k: 'user', text: '幫我跑 echo hi', at: Date.parse(T) })
  expect(items[1]).toMatchObject({ k: 'tool', id: 's2', name: 'run_command', desc: 'echo hi' })
  expect(items[2]).toMatchObject({ k: 'tool', id: 's3', name: 'office_send', desc: 'pixel-office_office/office_send' })
  expect(items[3]).toMatchObject({ k: 'result', id: 's2', text: 'Command exited with code 0.\n\nCommand output:\nhi' })
  expect(items[3].err).toBeUndefined()
  expect(items[4]).toMatchObject({ k: 'result', id: 's3', err: true, text: 'No unique recipient "a"' })
  expect(items[5]).toMatchObject({ k: 'ai', text: 'DONE' })
  expect(JSON.stringify(items)).not.toContain('思考') // thinking 一律不送
  expect(agyLineItems('not json')).toEqual([])
  expect(agyLineItems(line({ step_index: 9, type: 'PLANNER_RESPONSE', content: '' }))).toEqual([])
})

test('agyTranscript: only transcript(_full).jsonl under ~/.gemini after resolving symlinks', async () => {
  const { agyTranscript } = await import('./hr')
  withDir(home => {
    const logs = join(home, '.gemini', 'antigravity-cli', 'brain', 'c1', '.system_generated', 'logs')
    mkdirSync(logs, { recursive: true })
    const full = join(logs, 'transcript_full.jsonl'); writeFileSync(full, SAMPLE.join('\n') + '\n')
    writeFileSync(join(logs, 'transcript.jsonl'), '')
    writeFileSync(join(logs, 'other.jsonl'), '')
    const outside = join(home, 'secret', 'transcript_full.jsonl'); mkdirSync(join(home, 'secret')); writeFileSync(outside, 'x')
    symlinkSync(outside, join(logs, 'link.jsonl'))
    mkdirSync(join(logs, 'sub')); symlinkSync(outside, join(logs, 'sub', 'transcript.jsonl'))
    expect(agyTranscript(full, home)).toBeTruthy()
    expect(agyTranscript(join(logs, 'transcript.jsonl'), home)).toBeTruthy()
    expect(agyTranscript(join(logs, 'other.jsonl'), home)).toBeUndefined() // 檔名不對
    expect(agyTranscript(outside, home)).toBeUndefined() // 不在 ~/.gemini
    expect(agyTranscript(join(logs, 'sub', 'transcript.jsonl'), home)).toBeUndefined() // 連結指到外面
    expect(agyTranscript(join(logs, '..', '..', '..', '..', '..', '..', 'secret', 'transcript_full.jsonl'), home)).toBeUndefined()
    expect(agyTranscript(join(logs, 'nope', 'transcript.jsonl'), home)).toBeUndefined()
    expect(agyTranscript(42, home)).toBeUndefined()
    expect(agyTranscript('', home)).toBeUndefined()
  })
})

test('agyChat: pages the transcript the hook recorded; falls back to the last reply with an agy hint (not Codex)', async () => {
  if (!fakeHome()) throw new Error('要用假 HOME 跑（會寫 sessions/）')
  const { agyChat } = await import('./server')
  const sessions = join(homedir(), '.claude', 'pixel-office', 'sessions'); mkdirSync(sessions, { recursive: true })
  const logs = join(homedir(), '.gemini', 'antigravity-cli', 'brain', 'c2', '.system_generated', 'logs'); mkdirSync(logs, { recursive: true })
  const full = join(logs, 'transcript_full.jsonl'); writeFileSync(full, SAMPLE.join('\n') + '\n')
  const f = join(sessions, 'agy-spec-chat.json')
  try {
    writeFileSync(f, JSON.stringify({ id: 'agy-spec-chat', kind: 'agy', name: 'x', transcriptPath: full, updatedAt: Date.now() }))
    const r: any = agyChat('agy-spec-chat')
    expect(r.ok).toBe(true)
    expect(r.items.map((i: any) => i.k)).toEqual(['user', 'tool', 'tool', 'result', 'result', 'ai'])
    writeFileSync(f, JSON.stringify({ id: 'agy-spec-chat', kind: 'agy', name: 'x', transcriptPath: '/etc/passwd', updatedAt: Date.now() }))
    const b: any = agyChat('agy-spec-chat')
    expect(b.items[0].k).toBe('note')
    expect(b.items[0].text).toContain('agy 的完整對話讀不到')
    expect(b.items[0].text).not.toContain('Codex')
  } finally { rmSync(f, { force: true }) }
})

test('agySelfAuto: only permissionPreset; DEFAULT and REQUEST_REVIEW ask, anything else (or unreadable) is automatic; mtime cache', async () => {
  const { agySelfAuto } = await import('./hr')
  withDir(home => {
    expect(agySelfAuto(home)).toBe(true) // 沒有 config.json
    const cfg = join(home, '.gemini', 'config'); mkdirSync(cfg, { recursive: true })
    const f = join(cfg, 'config.json')
    const put = (o: unknown, t: number) => { writeFileSync(f, typeof o === 'string' ? o : JSON.stringify(o)); utimesSync(f, t, t) }
    put({ permissionPreset: 'AGENT_PERMISSION_PRESET_DEFAULT', account: 'x' }, 1000); expect(agySelfAuto(home)).toBe(false)
    put({ permissionPreset: 'AGENT_PERMISSION_PRESET_REQUEST_REVIEW' }, 1001); expect(agySelfAuto(home)).toBe(false)
    put({ permissionPreset: 'AGENT_PERMISSION_PRESET_AUTO' }, 1002); expect(agySelfAuto(home)).toBe(true)
    put({ permissionPreset: 'AGENT_PERMISSION_PRESET_TURBO' }, 1003); expect(agySelfAuto(home)).toBe(true)
    put({}, 1004); expect(agySelfAuto(home)).toBe(true)
    put('{broken', 1005); expect(agySelfAuto(home)).toBe(true)
    // mtime 沒變：用快取（內容換了也照上次）
    put({ permissionPreset: 'AGENT_PERMISSION_PRESET_DEFAULT' }, 1006); expect(agySelfAuto(home)).toBe(false)
    put({ permissionPreset: 'AGENT_PERMISSION_PRESET_AUTO' }, 1006); expect(agySelfAuto(home)).toBe(false)
  })
})

test('agyBrief: asks it to register title and manager with office_profile; checkpoint note as for Codex', async () => {
  const { agyBrief } = await import('./hr')
  const b = agyBrief({ name: '小幫手', title: '整理資料', team: '主管A', cpFile: '/x/cp.md' })
  expect(b).toContain('你是「小幫手」，從手機像素辦公室招進來的 agy')
  expect(b).toContain('ToolName="office_profile", Arguments={"title":"整理資料","team":"主管A"}')
  expect(b).toContain('主管是 主管A')
  expect(b).toContain('在 /x/cp.md 存一筆檢查點')
  expect(b).toContain('登記完回一句「到了」就好')
  expect(agyBrief({ name: '小幫手', task: '做 A\n寫在 /x/cp.md', cpFile: '/x/cp.md' })).toContain('先重讀 /x/cp.md')
})

test('agyBin: PATH first, then Gemini.app\'s bundled agy, else none; hireAgy without agy says so', async () => {
  const { agyBin, hireAgy } = await import('./hr')
  withDir(d => {
    const mac = join(d, 'agy'); writeFileSync(mac, '')
    expect(agyBin(() => '/usr/local/bin/agy', mac)).toBe('/usr/local/bin/agy')
    expect(agyBin(() => null, mac)).toBe(mac)
    expect(agyBin(() => null, join(d, 'nope'))).toBeUndefined()
  })
  const r = hireAgy({ name: 'x' }, {}, () => undefined) // 🔴 一定要給找不到：預設會開真的 tmux（2026-11-26 踩過）
  expect(r.ok).toBe(false)
  expect(r.text).toMatch(/tmux|沒有 agy/)
})

test('roster: an agy from the Gemini App carries surface app, ⚡ when agy itself runs automatically, agyOld when its plugin copy is older; no interrupt', async () => {
  if (!fakeHome()) throw new Error('要用假 HOME 跑（會寫 sessions/）')
  const { roster } = await import('./server')
  const { agyPluginVersion } = await import('./hr')
  const sessions = join(homedir(), '.claude', 'pixel-office', 'sessions'); mkdirSync(sessions, { recursive: true })
  const put = (id: string, o: object) => writeFileSync(join(sessions, `${id}.json`), JSON.stringify({ id, kind: 'agy', mode: 'idle', updatedAt: Date.now(), ...o }))
  try {
    put('agy-spec-app1', { name: 'gemini-spec', surface: 'app', pluginVersion: '0.0.1' })
    put('agy-spec-cli1', { name: 'speccli', surface: 'cli', pluginVersion: agyPluginVersion() })
    const j: any = roster()
    const app = j.people.find((p: any) => p.id === 'agy-spec-app1'), cli = j.people.find((p: any) => p.id === 'agy-spec-cli1')
    expect(app).toMatchObject({ host: 'agy', surface: 'app', agyAuto: true, agyOld: true, src: 'app' })
    expect(app.why.all).toContain('Gemini App')
    expect(app.caps).toMatchObject({ send: true, interrupt: false, keys: false })
    expect(cli).toMatchObject({ host: 'agy', surface: 'cli', agyAuto: true })
    expect(cli.agyOld).toBeUndefined()
    expect(typeof app.agyAuto).toBe('boolean') // 只帶布林，不帶設定原文
  } finally { for (const id of ['agy-spec-app1', 'agy-spec-cli1']) rmSync(join(sessions, `${id}.json`), { force: true }) }
})

test('agyPythonOf: the interpreter at the front of the first hook command, quoted or not; nothing for an empty or odd file', async () => {
  const { agyPythonOf } = await import('./hr')
  const hooks = (cmd: string) => ({ 'pixel-office': { SessionStart: [{ type: 'command', command: cmd, timeout: 10 }], Stop: [{ type: 'command', command: 'x' }] } })
  expect(agyPythonOf(hooks('/Library/Frameworks/Python.framework/Versions/3.15/bin/python3 ./agy_office.py hook SessionStart'))).toBe('/Library/Frameworks/Python.framework/Versions/3.15/bin/python3')
  expect(agyPythonOf(hooks('"/Users/a b/py/bin/python3" ./agy_office.py hook SessionStart'))).toBe('/Users/a b/py/bin/python3')
  expect(agyPythonOf(hooks('python ./agy_office.py hook SessionStart'))).toBe('python')
  expect(agyPythonOf({})).toBeUndefined()
  expect(agyPythonOf(null)).toBeUndefined()
  expect(agyPythonOf({ 'pixel-office': { SessionStart: [{ command: '' }] } })).toBeUndefined()
})

test('agy python gone (0.65.1): hooks.json in the office folder points to a python that is not there → roster flag on the agy and at the top, card note; there → nothing', async () => {
  if (!fakeHome()) throw new Error('要用假 HOME 跑（會寫 sessions/、pixel-office/agy/plugin/）')
  const { roster } = await import('./server')
  const { agyPythonGone, _resetAgyPython } = await import('./hr')
  const plug = join(homedir(), '.claude', 'pixel-office', 'agy', 'plugin'); mkdirSync(plug, { recursive: true })
  const sessions = join(homedir(), '.claude', 'pixel-office', 'sessions'); mkdirSync(sessions, { recursive: true })
  const hooks = (py: string) => writeFileSync(join(plug, 'hooks.json'), JSON.stringify({ 'pixel-office': { SessionStart: [{ type: 'command', command: `${py} ./agy_office.py hook SessionStart`, timeout: 10 }] } }))
  writeFileSync(join(sessions, 'agy-spec-py1.json'), JSON.stringify({ id: 'agy-spec-py1', kind: 'agy', name: 'specpy', surface: 'cli', mode: 'idle', updatedAt: Date.now() }))
  try {
    _resetAgyPython()
    expect(agyPythonGone()).toBe(false) // 還沒裝過（沒有 hooks.json）
    hooks(join(homedir(), 'no-such', 'python3')); _resetAgyPython()
    expect(agyPythonGone()).toBe(true)
    const p: any = (roster() as any).people.find((x: any) => x.id === 'agy-spec-py1')
    expect(p.agyPyGone).toBe(true)
    // 顧問條件 ②：只帶布林，不帶直譯器的完整路徑（名冊、/state.json 都看不到）
    expect(JSON.stringify(roster())).not.toContain('no-such')
    const { handle, _setGatePatch } = await import('./server')
    _setGatePatch({ key: 'f'.repeat(64), dev: false, tailscale: false, log: join(plug, 'access.jsonl'), anyHost: true })
    try {
      const st = await (await handle(new Request('http://127.0.0.1:8767/state.json', { headers: { 'x-po-key': 'f'.repeat(64) } }))).text()
      expect(JSON.parse(st).agyPyGone).toBe(true)
      expect(st).not.toContain('no-such')
      expect(st).not.toContain('python3')
    } finally { _setGatePatch(undefined) }
    hooks(process.execPath); _resetAgyPython() // 存在的完整路徑
    expect(agyPythonGone()).toBe(false)
    expect((roster() as any).people.find((x: any) => x.id === 'agy-spec-py1').agyPyGone).toBeUndefined()
    hooks('python'); _resetAgyPython() // 相對名稱（Windows、舊版）：不判斷
    expect(agyPythonGone()).toBe(false)
    writeFileSync(join(plug, 'hooks.json'), '{oops'); _resetAgyPython()
    expect(agyPythonGone()).toBe(false) // 讀不懂：不亂報
  } finally { rmSync(join(sessions, 'agy-spec-py1.json'), { force: true }); rmSync(plug, { recursive: true, force: true }); _resetAgyPython() }
})

test('stuckOptions: agy\'s unnumbered lists (cursor ">", "↑/↓ Navigate") become buttons; the trust screen as seen 2026-11-26', async () => {
  const { stuckOptions, stuckTitle } = await import('./hr')
  const screen = ['Accessing workspace:', '/x/work', 'Do you trust the contents of this project?', 'Antigravity CLI requires permission to read, edit, and execute files here.', '> Yes, I trust this folder', '  No, exit', '  ↑/↓ Navigate · enter Confirm', '', '   auto · Gemini · high'].join('\n')
  expect(stuckTitle(screen)).toBe('要不要信任這個資料夾')
  expect(stuckOptions(screen)).toEqual([{ id: 'u1', label: 'Yes, I trust this folder', keys: ['Enter'] }, { id: 'u2', label: 'No, exit', keys: ['Down', 'Enter'] }])
  // 游標在第二項
  expect(stuckOptions(screen.replace('> Yes', '  Yes').replace('  No, exit', '> No, exit')).map(o => o.keys)).toEqual([['Up', 'Enter'], ['Enter']])
  // 編號清單照舊（spike 4.9 的 MCP 詢問）
  const mcp = ['Allow calling this tool?', '> 1. Yes, allow tool call', '  2. No, deny tool call', '  ↑/↓ Navigate · tab Amend'].join('\n')
  expect(stuckOptions(mcp).map(o => o.id)).toEqual(['n1', 'n2'])
  // 沒有 ↑/↓ 提示：不猜
  expect(stuckOptions('> just a prompt line\n  something')).toEqual([])
})

test('hired agy: --settings allows only the office\'s own four MCP tools for that conversation (format as agy writes it, nothing saved)', async () => {
  const { AGY_OFFICE_SETTINGS } = await import('./hr')
  expect(JSON.parse(AGY_OFFICE_SETTINGS)).toEqual({ permissions: { allow: ['mcp(pixel-office_office/office_profile)', 'mcp(pixel-office_office/office_roster)', 'mcp(pixel-office_office/office_send)', 'mcp(pixel-office_office/office_takeover)'] } })
})

test('hireAgy with a stand-in agy (isolated tmux): pane works in the chosen folder (tmux -c, advisor E); --settings lists exactly the four office tools written out, no wildcard, nothing saved (advisor C)', async () => {
  const { hireAgy, AGY_OFFICE_TOOLS } = await import('./hr')
  const { existsSync, readFileSync, realpathSync, chmodSync } = await import('node:fs')
  expect(fakeHome()).toBe(true)
  expect(process.env.TMUX_TMPDIR).toBeTruthy() // preload 隔離的 tmux
  expect(AGY_OFFICE_TOOLS.every(t => /^mcp\(pixel-office_office\/office_(profile|roster|send|takeover)\)$/.test(t))).toBe(true)
  const d = mkdtempSync(join(tmpdir(), 'agy-hire-'))
  const work = join(d, 'work'); mkdirSync(work)
  const out = join(d, 'out'); mkdirSync(out)
  // 假 agy：記下工作資料夾、參數、更新開關，然後等著（不碰 ~/.gemini）
  const exe = join(d, 'agy')
  writeFileSync(exe, `#!/bin/sh\npwd -P > '${out}/pwd'\nprintf '%s\\n' "$@" > '${out}/argv'\necho "$AGY_CLI_DISABLE_AUTO_UPDATE" > '${out}/noupd'\nsleep 30\n`)
  chmodSync(exe, 0o755)
  const r = hireAgy({ name: '測試agy', title: '測試' }, { cwd: work, cpFile: join(d, 'cp', 'x.md') }, () => exe)
  const sess = `po-${r.sid}`
  try {
    expect(r.ok).toBe(true)
    for (let i = 0; i < 50 && !existsSync(join(out, 'argv')); i++) await Bun.sleep(100)
    const pane = Bun.spawnSync(['tmux', 'display-message', '-p', '-t', `=${sess}:`, '#{pane_current_path}']).stdout.toString().trim()
    expect(realpathSync(pane)).toBe(realpathSync(work))
    expect(readFileSync(join(out, 'pwd'), 'utf8').trim()).toBe(realpathSync(work))
    expect(readFileSync(join(out, 'noupd'), 'utf8').trim()).toBe('1')
    const argv = readFileSync(join(out, 'argv'), 'utf8').split('\n')
    expect(argv).not.toContain('-c') // agy 的 -c 是「接續上一段對話」
    const settings = JSON.parse(argv[argv.indexOf('--settings') + 1])
    expect(settings).toEqual({ permissions: { allow: [...AGY_OFFICE_TOOLS] } })
    expect(JSON.stringify(settings)).not.toContain('*')
    // 不寫 settings 檔：假 HOME 底下沒有 ~/.gemini
    expect(existsSync(join(homedir(), '.gemini', 'antigravity-cli', 'settings.json'))).toBe(false)
  } finally {
    Bun.spawnSync(['tmux', 'kill-session', '-t', `=${sess}`])
    rmSync(d, { recursive: true, force: true })
  }
})
