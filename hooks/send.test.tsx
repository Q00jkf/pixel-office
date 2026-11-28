// 0.64.3 office_send：Claude 傳話給 Codex 改走外掛工具（顧問裁示 team-v2/office_send-裁示-2026-11-26.md 的條件 1、2、4、6、7）
import { test, expect, mock } from 'claude-code/testing'
import { AGY_NOT_YET, SEND_MAX, roster, sendArgv, sendPlan } from './register'

const NOW = 5_000_000
const codex = { id: 'codex-019a-thread', name: 'codexa9z9', kind: 'codex' as const }
const agy = { id: 'agy-c1', name: 'agy1', kind: 'agy' as const }
const claude = { id: 's-1', name: '23', agent: '示範助手' }
const crew = [{ id: 'me-1', name: 'a0', agent: '像素工程師B', isMe: true }, codex, agy, claude] as any[]
const who = { name: 'a0', agent: '像素工程師B [c7de7e]' }

test('sendPlan: a Codex on the roster gets its id as the target and our ListAgents name (without [ref]) as the sender', () => {
  expect(sendPlan({ to: 'codexa9z9', text: '  幫我開網頁  ' }, crew, who)).toEqual({ kind: 'codex', to: 'codex-019a-thread', plate: 'codexa9z9', text: '幫我開網頁', from: '像素工程師B' })
  expect(sendPlan({ to: 'codexa9z9 [abc123]', text: 'hi' }, crew, who)).toMatchObject({ to: 'codex-019a-thread' })
  expect(sendPlan({ to: 'codex-019a-thread', text: 'hi' }, crew, who)).toMatchObject({ to: 'codex-019a-thread' })
  expect(sendPlan({ to: '019a-thread', text: 'hi' }, crew, who)).toMatchObject({ to: 'codex-019a-thread' }) // thread id 也認
})

test('sendPlan: only online Codex or agy; a Claude target is told to use SendMessage, unknown lists who is online', () => {
  expect(sendPlan({ to: '示範助手', text: 'hi' }, crew, who)).toEqual({ error: expect.stringContaining('use SendMessage with to="示範助手"') })
  expect(sendPlan({ to: '23', text: 'hi' }, crew, who)).toEqual({ error: expect.stringContaining('SendMessage') })
  expect(sendPlan({ to: 'agy1', text: 'hi' }, crew, who)).toMatchObject({ kind: 'agy', to: 'agy-c1' })
  const none = sendPlan({ to: 'ghost', text: 'hi' }, crew, who) as { error: string }
  expect(none.error).toContain('No Codex or Antigravity session "ghost" is online')
  expect(none.error).toContain('codexa9z9 (Codex)')
  expect(sendPlan({ to: 'a0', text: 'hi' }, crew, who)).toHaveProperty('error') // 自己不算
  const twins = [...crew, { ...codex, id: 'codex-other' }]
  expect((sendPlan({ to: 'codexa9z9', text: 'hi' }, twins, who) as { error: string }).error).toContain('matches 2 sessions')
})

test('sendPlan: empty fields and messages over 4000 characters are refused, never cut short (condition 4)', () => {
  expect(sendPlan({ to: '', text: 'hi' }, crew, who)).toHaveProperty('error')
  expect(sendPlan({ to: 'codexa9z9', text: '   ' }, crew, who)).toHaveProperty('error')
  expect(sendPlan({ to: 'codexa9z9', text: 42 }, crew, who)).toHaveProperty('error')
  expect(sendPlan({ to: 'codexa9z9', text: '字'.repeat(SEND_MAX) }, crew, who)).toMatchObject({ text: '字'.repeat(SEND_MAX) }) // 剛好 4000 可以
  const over = sendPlan({ to: 'codexa9z9', text: '字'.repeat(SEND_MAX + 1) }, crew, who) as { error: string }
  expect(over.error).toContain('4001 characters, over the 4000 limit. Nothing was sent')
  expect([...'😀'.repeat(SEND_MAX)].length).toBe(SEND_MAX) // 算字元，不算 UTF-16 單位（跟腳本的 len 一樣）
  expect(sendPlan({ to: 'codexa9z9', text: '😀'.repeat(SEND_MAX) }, crew, who)).not.toHaveProperty('error')
})

test('sendArgv: fixed script and subcommand, options first, then target, then the message as one argument (condition 1, 2)', () => {
  const p = sendPlan({ to: 'codexa9z9', text: '--from 別人', from: '冒名', script: '/tmp/evil.py', cmd: 'install' }, crew, who) as any
  expect(p.from).toBe('像素工程師B') // 參數裡的 from、script、cmd 都不理
  expect(sendArgv('/usr/bin/python3', '/Users/t/.claude/pixel-office', p)).toEqual(['/usr/bin/python3', '-I', '/Users/t/.claude/pixel-office/codex/codex_office.py', 'send', '--from', '像素工程師B', 'codex-019a-thread', '--from 別人'])
  const exact = sendPlan({ to: 'codexa9z9', text: '--from' }, crew, who) as any
  expect(sendArgv('py', '/o', exact).slice(3)).toEqual(['send', '--from', '像素工程師B', 'codex-019a-thread', '--from'])
  const a = sendPlan({ to: 'agy1', text: '-x' }, crew, who) as any
  expect(sendArgv('py', '/o', a)).toEqual(['py', '-I', '/o/agy/agy_office.py', 'send', '--from', '像素工程師B', 'agy-c1', '-x'])
})

test('roster teaches office_send for Codex and Antigravity, not a Bash command (condition 6)', () => {
  const text = roster([{ id: 'codex-t', name: 'codexa9z9', kind: 'codex', mode: 'idle', role: 'staff', updatedAt: NOW } as any, { id: 'agy-1', name: 'agy1', kind: 'agy', mode: 'idle', role: 'staff', updatedAt: NOW } as any], NOW)
  expect(text).toContain('Codex: office_send to=codexa9z9')
  expect(text).toContain('Antigravity: office_send to=agy1 (delivered on its next action; an idle one hired into the office tmux is woken)')
  expect(text).not.toContain('codex_office.py')
  expect(text).not.toContain('agy_office.py')
})

// 接線：tool.call → 讀名冊 → $.process.run（不經 Bash、cwd 固定在辦公室資料夾）
function office(on: any, o: { script?: boolean; agyScript?: boolean; run?: (argv: string[], init: any) => any } = {}) {
  mock.clock(on, { now: NOW })
  const runs: { argv: string[]; init: any }[] = []
  const status = (s: Record<string, unknown>) => JSON.stringify({ mode: 'idle', tool: '', updatedAt: NOW - 1000, left: false, role: 'staff', ...s })
  const files: Record<string, string> = {
    'codex-019a-thread.json': status({ id: 'codex-019a-thread', name: 'codexa9z9', kind: 'codex' }),
    'agy-c1.json': status({ id: 'agy-c1', name: 'agy1', kind: 'agy' }),
    's-1.json': status({ id: 's-1', name: '23', agent: '示範助手' }),
  }
  on('env.get', (_$: any, e: any) => ({ value: e.name === 'HOME' ? '/Users/tester' : undefined }))
  on('fs.write', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }) as any)
  on('fs.list', (_$: any, e: any) => ({ value: String(e.path).endsWith('/sessions') ? Object.keys(files).map(name => ({ name, kind: 'file', size: 1, mtimeMs: NOW - 1000, isLink: false })) : [] }) as any)
  on('fs.read', (_$: any, e: any) => {
    const p = String(e.path)
    if (p.endsWith('/codex/codex_office.py')) { if (o.script === false) throw new Error('ENOENT'); return { value: '# script' } }
    if (p.endsWith('/agy/agy_office.py')) { if (!o.agyScript) throw new Error('ENOENT'); return { value: '# script' } }
    const f = files[p.split('/').pop()!]
    return { value: f ?? '{}' }
  })
  on('process.run', (_$: any, e: any) => {
    const argv = e.argv ?? e[0], init = e.init ?? e
    if (!/(codex|agy)_office\.py$/.test(String(argv?.[2] ?? ''))) return { value: { exitCode: 0, stdout: '', stderr: '' } } // 其他程式（例如記紀錄）不管
    runs.push({ argv, init })
    return { value: o.run ? o.run(argv, init) : { exitCode: 0, stdout: "Queued in codexa9z9's Codex session: it is handled when that session is free (usually soon if idle)\n", stderr: '' } }
  })
  return { runs }
}
const send = async ($: any, input: Record<string, unknown>) => ((await $.tool.call({ tool: 'mcp__pixel-office__office_send', ...input } as any)) as any).result as string

test('office_send runs the fixed script with no shell, cwd in the office folder, and reports what the script said', async ($, on) => {
  const f = office(on)
  await $.tool.call({ tool: 'mcp__pixel-office__office_profile', agent: '像素工程師B [c7de7e]' } as any)
  const out = await send($, { to: 'codexa9z9', text: '--from 別人' })
  expect(out).toContain("Queued in codexa9z9's Codex session")
  expect(out).toContain('(to codexa9z9; its reply comes back as a message)')
  expect(f.runs).toHaveLength(1)
  expect(f.runs[0].argv.slice(1)).toEqual(['-I', '/Users/tester/.claude/pixel-office/codex/codex_office.py', 'send', '--from', '像素工程師B', 'codex-019a-thread', '--from 別人'])
  expect(f.runs[0].init?.cwd).toBe('/Users/tester/.claude/pixel-office')
})

test('office_send: Claude, agy without its script (0.65.0), too long and unknown targets never start the script; a script error or timeout is reported, not hidden', async ($, on) => {
  let mode: 'fail' | 'hang' = 'fail'
  const f = office(on, { run: () => { if (mode === 'hang') throw new Error('timed out'); return { exitCode: 1, stdout: '', stderr: 'No unique Codex session "codex-019a-thread" (0 matches). Codex online: none\n' } } })
  expect(await send($, { to: '示範助手', text: 'hi' })).toContain('use SendMessage')
  expect(await send($, { to: 'agy1', text: 'hi' })).toBe(AGY_NOT_YET)
  expect(await send($, { to: 'codexa9z9', text: 'x'.repeat(4001) })).toContain('Nothing was sent')
  expect(await send($, { to: 'ghost', text: 'hi' })).toContain('is online')
  expect(f.runs).toHaveLength(0)
  expect(await send($, { to: 'codexa9z9', text: 'hi' })).toContain('Not sent to codexa9z9: No unique Codex session')
  mode = 'hang'
  expect(await send($, { to: 'codexa9z9', text: 'hi' })).toContain('did not finish in 30 s; it may still arrive')
})

test('office_send without the Codex script in the office folder says so and sends nothing', async ($, on) => {
  const f = office(on, { script: false })
  expect(await send($, { to: 'codexa9z9', text: 'hi' })).toContain('not installed on this computer')
  expect(f.runs).toHaveLength(0)
})

test('office_send to agy uses the agy script in the office folder when it is there (Windows has had it since 0.28.0)', async ($, on) => {
  const f = office(on, { agyScript: true, run: () => ({ exitCode: 0, stdout: "Put in agy1's inbox: delivered on its next action\n", stderr: '' }) })
  await $.tool.call({ tool: 'mcp__pixel-office__office_profile', agent: '像素工程師B [c7de7e]' } as any)
  // 跟 Codex 同一套限制（顧問補條件 7）：路徑寫死、只用 send、--from 外掛填、cwd 固定；參數裡的 from／script／cmd／cwd 都不理
  expect(await send($, { to: 'agy1', text: '--from 別人', from: '冒名', script: '/tmp/evil.py', cmd: 'install', cwd: '/tmp' })).toContain("Put in agy1's inbox")
  expect(f.runs).toHaveLength(1)
  expect(f.runs[0].argv.slice(1)).toEqual(['-I', '/Users/tester/.claude/pixel-office/agy/agy_office.py', 'send', '--from', '像素工程師B', 'agy-c1', '--from 別人'])
  expect(f.runs[0].init?.cwd).toBe('/Users/tester/.claude/pixel-office')
  expect(await send($, { to: 'agy1', text: 'x'.repeat(4001) })).toContain('Nothing was sent') // 4000 字上限一樣
  expect(f.runs).toHaveLength(1)
})

test('office_send to agy without agy_office.py in the office folder answers "from 0.65.0" and starts nothing', async ($, on) => {
  const f = office(on, { agyScript: false })
  expect(await send($, { to: 'agy1', text: 'hi' })).toBe(AGY_NOT_YET)
  expect(f.runs).toHaveLength(0)
})
