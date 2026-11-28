// agy/agy_office.py（0.65.0）：Gemini App／CLI 分辨、App 的預設名牌與在線判斷、找 agy、install 複製外掛換直譯器。
// 一律用暫時的 HOME 跑真的 agy_office.py（載入成模組），不碰真的 ~/.gemini、~/.claude；看守（ensure_watch）在測試裡關掉
import { expect, test } from 'bun:test'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PY = join(import.meta.dir, '..', 'agy', 'agy_office.py')
const REPO_PLUGIN = JSON.parse(readFileSync(join(import.meta.dir, '..', 'agy', 'plugin.json'), 'utf8'))

/** 載入 agy_office.py 當模組（HOME 指到暫存）跑一段 python；env 可加環境變數 */
function py(home: string, code: string, env: Record<string, string> = {}) {
  const base: Record<string, string> = { PATH: '/usr/bin:/bin', HOME: home, ...env }
  const r = Bun.spawnSync(['python3', '-I', '-B', '-c', [
    'import importlib.util,io,json,os,sys,time',
    `spec=importlib.util.spec_from_file_location('ao', ${JSON.stringify(PY)}); ao=importlib.util.module_from_spec(spec); spec.loader.exec_module(ao)`,
    'ao.ensure_watch=lambda: None',
    'from pathlib import Path',
    code,
  ].join('\n')], { env: base, stdout: 'pipe', stderr: 'pipe', timeout: 20e3 })
  return r.stdout.toString().trim() + (r.exitCode ? ` [exit ${r.exitCode}] ${r.stderr.toString().slice(-400)}` : '')
}
const withHome = (fn: (home: string) => void) => { const h = mkdtempSync(join(tmpdir(), 'agy-office-')); try { fn(h) } finally { rmSync(h, { recursive: true, force: true }) } }
/** 跑一次 hook：事件、輸入 JSON；回傳 hook 印的和狀態檔 */
const hookCode = (event: string, d: object) => [
  `sys.stdin=io.TextIOWrapper(io.BytesIO(${JSON.stringify(JSON.stringify(d))}.encode()))`,
  'buf=io.StringIO(); real=sys.stdout; sys.stdout=buf',
  `ao.hook(${JSON.stringify(event)})`,
  'sys.stdout=real',
  `print(json.dumps(ao.load(ao.status_file(${JSON.stringify((d as any).conversationId)}))))`,
].join('\n')

const CID = '7f3a9c21-0b4d-4e8f-9a6b-1c2d3e4f5a6b'
const TP = '/Users/x/.gemini/antigravity-cli/brain/7f3a/.system_generated/logs/transcript_full.jsonl'

test('surface: an empty workspacePaths or AGY_ENABLE_HUB means the Gemini App, otherwise the CLI', () => withHome(home => {
  expect(py(home, [
    `print(ao.surface({'workspacePaths': []}, {}), ao.surface({}, {}), ao.surface({'workspacePaths': ['/w']}, {'AGY_ENABLE_HUB': '1'}), ao.surface({'workspacePaths': ['/w']}, {}))`,
  ].join('\n'))).toBe('app app app cli')
}))

test('default nameplate: App → gemini + the first 4 (10 characters, the plate limit) of the conversation id, CLI → folder name; collisions get a longer id', () => withHome(home => {
  const live = (id: string, name: string) => `ao.SESSIONS.mkdir(parents=True, exist_ok=True); ao.save(ao.SESSIONS/'${id}.json', {'id':'${id}','name':'${name}','updatedAt':ao.now_ms()})`
  expect(py(home, `print(ao.plate([], '${CID}', True), ao.plate(['/Users/me/my-work'], '${CID}'), ao.plate([], '${CID}'))`)).toBe('gemini7f3a mywork agy')
  // 另一位已經叫 gemini-7f3a、mywork（同一個前 4 碼的別段對話、同資料夾的別個 agy）
  expect(py(home, [live('agy-other1', 'gemini7f3a'), live('agy-other2', 'mywork'),
    `print(ao.plate([], '${CID}', True), ao.plate(['/Users/me/my-work'], '${CID}'))`].join('\n'))).toBe('gem7f3a9c2 mywork7f3a')
  // 撞到的是自己（同一段對話回來）：照舊
  expect(py(home, ["(ao.SESSIONS/'agy-other1.json').unlink()", live(`agy-${CID}`, 'gemini7f3a'), `print(ao.plate([], '${CID}', True))`].join('\n'))).toBe('gemini7f3a')
}))

test('hook from the Gemini App: surface app, gemini- nameplate, title = nameplate, pid of agy, transcriptPath and the plugin version recorded', () => withHome(home => {
  const out = py(home, hookCode('PreInvocation', { conversationId: CID, workspacePaths: [], cwd: '/', transcriptPath: TP }), { AGY_ENABLE_HUB: '1' })
  const s = JSON.parse(out)
  expect(s).toMatchObject({ id: `agy-${CID}`, kind: 'agy', surface: 'app', name: 'gemini7f3a', title: 'gemini7f3a', left: false, transcriptPath: TP, pluginVersion: REPO_PLUGIN.version })
  expect(typeof s.pid).toBe('number')
  expect(s.hookAt).toBe(s.updatedAt)
  expect(s.cwd).toBeUndefined() // App 的 cwd 可能是 /，不當工作資料夾
}))

test('hook from the CLI: surface cli, folder nameplate; a transcriptPath that is not a string is not recorded', () => withHome(home => {
  const s = JSON.parse(py(home, hookCode('SessionStart', { conversationId: CID, workspacePaths: ['/Users/me/proj'], transcriptPath: 42 })))
  expect(s).toMatchObject({ surface: 'cli', name: 'proj', title: 'proj', cwd: '/Users/me/proj' })
  expect(s.transcriptPath).toBeUndefined()
}))

test('hook with --add-dir: the nameplate and cwd come from the working folder (cwd), not the first workspacePaths entry', () => withHome(home => {
  const s = JSON.parse(py(home, hookCode('SessionStart', { conversationId: CID, cwd: '/Users/me/work', workspacePaths: ['/Users/me/.claude/pixel-office/checkpoints', '/Users/me/work'] })))
  expect(s).toMatchObject({ surface: 'cli', name: 'work', title: 'work', cwd: '/Users/me/work' })
}))

test('App: alive for 10 minutes after the last hook; marked left (leftIdle) after that; the next hook brings back the same person', () => withHome(home => {
  const out = py(home, [
    hookCode('Stop', { conversationId: CID, workspacePaths: [], transcriptPath: TP }).split('\n').slice(0, 4).join('\n'),
    `f=ao.status_file('${CID}'); s=ao.load(f)`,
    `print(ao.APP_IDLE_MS, ao.alive('${CID}', s), ao.alive('${CID}', s, s['hookAt'] + ao.APP_IDLE_MS - 1), ao.alive('${CID}', s, s['hookAt'] + ao.APP_IDLE_MS))`,
    // 看守跑一圈（hookAt 改成 11 分鐘前、不睡）
    `s['hookAt'] -= 11*60000; s['name']='mine'; ao.save(f, s)`,
    'ao.time.sleep=lambda _: (_ for _ in ()).throw(SystemExit)',
    'try:\n  ao.watch()\nexcept SystemExit:\n  pass',
    `s=ao.load(f); print(s['left'], s.get('leftIdle'))`,
    // 同一段對話又有 hook：回到同一個人（名牌照舊）、不再是離開
    `sys.stdin=io.TextIOWrapper(io.BytesIO(json.dumps({'conversationId':'${CID}','workspacePaths':[]}).encode())); buf=io.StringIO(); real=sys.stdout; sys.stdout=buf; ao.hook('PreInvocation'); sys.stdout=real`,
    `s=ao.load(f); print(s['left'], s.get('leftIdle'), s['name'], s['id'])`,
  ].join('\n'), { AGY_ENABLE_HUB: '1' })
  expect(out.split('\n')).toEqual(['600000 True True False', 'True True', `False None mine agy-${CID}`])
}))

test('CLI: alive only while its presence lock is held; a missing presence folder is not an error', () => withHome(home => {
  expect(py(home, `print(ao.PRESENCE.exists(), ao.alive('${CID}', {'surface':'cli','hookAt':ao.now_ms()}))`)).toBe('False False')
}))

test('agy_exe: PATH first, then Gemini.app\'s bundled agy, then the Windows folder, then plain agy', () => withHome(home => {
  const bin = join(home, 'bin'); mkdirSync(bin); writeFileSync(join(bin, 'agy'), '#!/bin/sh\n'); chmodSync(join(bin, 'agy'), 0o755)
  const mac = join(home, 'Gemini.app', 'agy'); mkdirSync(join(home, 'Gemini.app')); writeFileSync(mac, '')
  const win = join(home, 'local'); mkdirSync(join(win, 'agy', 'bin'), { recursive: true }); writeFileSync(join(win, 'agy', 'bin', 'agy.exe'), '')
  expect(py(home, `print(ao.agy_exe())`, { PATH: `${bin}:/usr/bin:/bin` })).toBe(join(bin, 'agy'))
  expect(py(home, `ao.MAC_AGY=Path(${JSON.stringify(mac)}); print(ao.agy_exe())`, { LOCALAPPDATA: win })).toBe(mac)
  expect(py(home, `ao.MAC_AGY=Path('/nope/agy'); print(ao.agy_exe())`, { LOCALAPPDATA: win })).toBe(join(win, 'agy', 'bin', 'agy.exe'))
  expect(py(home, `ao.MAC_AGY=Path('/nope/agy'); print(ao.agy_exe())`)).toBe('agy')
}))

test('install: copies the plugin, swaps python for the absolute interpreter (quoted in hook commands), runs agy plugin install on the copy without auto-update', () => withHome(home => {
  const bin = join(home, 'bin'); mkdirSync(bin)
  const log = join(home, 'agy-calls.log')
  writeFileSync(join(bin, 'agy'), `#!/bin/sh\necho "$* AU=$AGY_CLI_DISABLE_AUTO_UPDATE" >> ${JSON.stringify(log)}\n`); chmodSync(join(bin, 'agy'), 0o755)
  const out = py(home, `ao.install()`, { PATH: `${bin}:/usr/bin:/bin` })
  const copy = join(home, '.claude', 'pixel-office', 'agy', 'plugin')
  const exe = py(home, 'print(os.path.abspath(sys.executable))')
  expect(out).toContain(`Python for hooks/MCP: ${exe}`)
  expect(out).toContain(`Plugin copied to: ${copy}`)
  expect(out).toContain('agy plugin install: OK')
  expect(readFileSync(log, 'utf8').trim()).toBe(`plugin install ${copy} AU=1`)
  const hooks = JSON.parse(readFileSync(join(copy, 'hooks.json'), 'utf8'))['pixel-office']
  const q = /\s/.test(exe) ? `"${exe}"` : exe // 有空白才加引號（Windows 加引號會壞）
  expect(hooks.Stop[0].command).toBe(`${q} ./agy_office.py hook Stop`)
  expect(hooks.PostToolUse[0].hooks[0].command).toBe(`${q} ./agy_office.py hook PostToolUse`)
  expect(JSON.stringify(hooks)).not.toMatch(/"python /)
  const mcp = JSON.parse(readFileSync(join(copy, 'mcp_config.json'), 'utf8'))
  expect(mcp.mcpServers.office).toEqual({ command: exe, args: ['${PLUGIN_ROOT}/agy_office.py', 'mcp'] })
  expect(JSON.parse(readFileSync(join(copy, 'plugin.json'), 'utf8')).version).toBe(REPO_PLUGIN.version)
  expect(existsSync(join(copy, 'skills', 'office', 'SKILL.md'))).toBe(true)
  // repo 裡的檔不動（Windows 照樣用 python）
  expect(readFileSync(join(import.meta.dir, '..', 'agy', 'hooks.json'), 'utf8')).toContain('"python ./agy_office.py hook Stop"')
  // 重跑：覆蓋那份（不會疊兩層引號）
  writeFileSync(join(copy, 'stale.txt'), 'x')
  py(home, `ao.install()`, { PATH: `${bin}:/usr/bin:/bin` })
  expect(existsSync(join(copy, 'stale.txt'))).toBe(false)
  expect(JSON.parse(readFileSync(join(copy, 'hooks.json'), 'utf8'))['pixel-office'].Stop[0].command).toBe(`${q} ./agy_office.py hook Stop`)
  // uninstall：agy 移除、刪掉那份
  expect(py(home, `ao.uninstall()`, { PATH: `${bin}:/usr/bin:/bin` })).toContain('agy plugin uninstall: OK')
  expect(existsSync(copy)).toBe(false)
  expect(readFileSync(log, 'utf8').trim().split('\n').pop()).toBe('plugin uninstall pixel-office AU=1')
}))

test('with_python: an interpreter path with spaces is quoted in hook commands, one without is not; the MCP command is never quoted', () => withHome(home => {
  expect(py(home, [
    `h={'x':{'Stop':[{'type':'command','command':'python ./agy_office.py hook Stop'}]}}; m={'mcpServers':{'office':{'command':'python','args':['a']}}}`,
    `print(json.dumps([ao.with_python(h,'/usr/bin/python3')['x']['Stop'][0]['command'], ao.with_python(h,'C:/Program Files/Python/python.exe')['x']['Stop'][0]['command'], ao.with_python(m,'C:/Program Files/Python/python.exe')['mcpServers']['office']['command']], separators=(',',':')))`,
  ].join('\n'))).toBe(JSON.stringify(['/usr/bin/python3 ./agy_office.py hook Stop', '"C:/Program Files/Python/python.exe" ./agy_office.py hook Stop', 'C:/Program Files/Python/python.exe']))
}))

test('install refuses a virtual-environment python and changes nothing', () => withHome(home => {
  const out = py(home, `ao.sys.prefix='/tmp/venv'; ao.install()`)
  expect(out).toContain('virtual environment')
  expect(out).toContain('[exit 1]')
  expect(existsSync(join(home, '.claude', 'pixel-office', 'agy', 'plugin'))).toBe(false)
}))

test('install on Windows refuses an interpreter path with a space (advisor 11/27 D) and changes nothing; Mac paths with spaces still install', () => withHome(home => {
  expect(py(home, `print(ao.windows_space('C:/Program Files/Python/python.exe', True), ao.windows_space('C:/Python312/python.exe', True), ao.windows_space('/Users/a b/py/bin/python3', False))`)).toBe('True False False')
  const out = py(home, `ao.windows_space=lambda e: True; ao.install()`)
  expect(out).toContain('has a space')
  expect(out).toContain('nothing was installed')
  expect(out).toContain('[exit 1]')
  expect(existsSync(join(home, '.claude', 'pixel-office', 'agy', 'plugin'))).toBe(false)
}))

test('install reports a failing agy plugin install', () => withHome(home => {
  const bin = join(home, 'bin'); mkdirSync(bin); writeFileSync(join(bin, 'agy'), '#!/bin/sh\nexit 3\n'); chmodSync(join(bin, 'agy'), 0o755)
  const out = py(home, `ao.install()`, { PATH: `${bin}:/usr/bin:/bin` })
  expect(out).toContain('agy plugin install: failed (exit 3)')
  expect(out).toContain('[exit 1]')
}))

/** 照 0.64.3 office_send 的 sendArgv 跑真的腳本：python3 -I agy_office.py send --from <寄件者> <收件者> <訊息> */
function sendRun(home: string, args: string[]) {
  const r = Bun.spawnSync(['python3', '-I', PY, 'send', ...args], { env: { PATH: '/usr/bin:/bin', HOME: home }, stdout: 'pipe', stderr: 'pipe', timeout: 20e3 })
  return { code: r.exitCode, out: r.stdout.toString().trim(), err: r.stderr.toString().trim() }
}
const liveAgy = (home: string, id = 'agy-c1', name = 'agy1') => {
  const d = join(home, '.claude', 'pixel-office', 'sessions'); mkdirSync(d, { recursive: true })
  writeFileSync(join(d, `${id}.json`), JSON.stringify({ id, kind: 'agy', name, updatedAt: Date.now(), left: false }))
}
const inbox = (home: string, cid = 'c1') => readFileSync(join(home, '.claude', 'pixel-office', 'agy', 'inbox', `${cid}.jsonl`), 'utf8').trim().split('\n').map(l => JSON.parse(l))

test('send (0.64.3 office_send order): options first, then the target id, then the message; only the first --from counts, a message that is "--from …" is just text', () => withHome(home => {
  liveAgy(home)
  expect(sendRun(home, ['--from', '像素工程師B', 'agy-c1', '--from 別人']).code).toBe(0)
  expect(sendRun(home, ['--from', '像素工程師B', 'agy-c1', '--from']).code).toBe(0)
  expect(sendRun(home, ['--from', '像素工程師B', 'agy-c1', '-x']).code).toBe(0)
  expect(inbox(home).map(m => [m.from, m.text])).toEqual([['像素工程師B', '--from 別人'], ['像素工程師B', '--from'], ['像素工程師B', '-x']])
  // 名牌也找得到；寄件者不能被訊息裡的 --from 蓋掉
  expect(sendRun(home, ['--from', '甲', 'agy1', '你好', '--from', '冒名']).code).toBe(0)
  expect(inbox(home).pop()).toMatchObject({ from: '甲', text: '你好 --from 冒名' })
}))

test('send refuses an unknown target or a missing message and writes nothing', () => withHome(home => {
  liveAgy(home)
  const r = sendRun(home, ['--from', '甲', 'nobody', 'hi'])
  expect(r.code).not.toBe(0)
  expect(r.err).toContain('No unique recipient')
  expect(sendRun(home, ['--from', '甲', 'agy-c1']).code).not.toBe(0)
  expect(existsSync(join(home, '.claude', 'pixel-office', 'agy', 'inbox', 'c1.jsonl'))).toBe(false)
}))
