// 自動允許的純函式（0.64.1 先行，分支 auto-allow-lib）：設定 fail closed、排除清單、autoPick、送鍵前指紋比對、approve-log 一筆
import { expect, test } from 'bun:test'
import { AUTO_OFF, autoEntry, autoExcluded, autoOn, autoPick, parseAutoAllow, samePrompt, setAutoAllow, stuckPrint } from './autoAllow'

test('settings: missing, broken or odd files are all off (fail closed); only on===true entries count', () => {
  for (const t of [undefined, '', '{oops', '[]', 'null', '"x"', '{"all":"yes"}']) expect(parseAutoAllow(t)).toEqual(AUTO_OFF)
  const s = parseAutoAllow(JSON.stringify({ all: false, ids: { a: { on: true, at: 1, by: { via: 'key', exe: 'curl' } }, b: { on: false, at: 1 }, c: { on: true } } }))
  expect(Object.keys(s.ids)).toEqual(['a'])
  expect(autoOn(s, 'a')).toBe(true)
  expect(autoOn(s, 'b')).toBe(false)
  expect(autoOn(parseAutoAllow('{"all":true}'), 'anyone')).toBe(true)
})

test('settings changes: one id on/off, all on, and "turn all off" also clears every single one; each change says who did it', () => {
  const by = { via: 'key' as const, exe: 'curl', parent: '/bin/zsh', pid: 9 }
  const r1 = setAutoAllow(AUTO_OFF, { id: 's1', on: true }, by, 100) as any
  expect(r1.next.ids.s1).toEqual({ on: true, at: 100, by })
  expect(r1.change).toEqual({ at: 100, target: 's1', on: true, by })
  const r2 = setAutoAllow(r1.next, { all: true, on: true }, { via: 'panel' }, 200) as any
  expect(r2.next.all).toBe(true)
  const r3 = setAutoAllow(r2.next, { all: true, on: false }, { via: 'jwt', email: 'u@x' }, 300) as any
  expect(r3.next).toEqual({ all: false, ids: {} })
  expect(r3.change.target).toBe('*')
  expect(setAutoAllow(AUTO_OFF, { on: true } as any, by, 1)).toHaveProperty('error')
  expect(setAutoAllow(AUTO_OFF, { id: 's1', on: 'yes' } as any, by, 1)).toHaveProperty('error')
})

test('exclusion list (3.4): logs, auto-allow, chflags, local-key and other sessions’ permissions always ask; own ordinary work does not', () => {
  const cases: [string, string, string | undefined][] = [
    // 1. 兩個紀錄檔：寫入要問，連讀也問（寧可多問）
    ['Bash', 'rm ~/.claude/pixel-office/approve-log.jsonl', 'log'],
    ['Bash', ': > ~/.claude/pixel-office/access-log.jsonl', 'log'],
    ['Bash', "sed -i '' '1d' approve-log.jsonl", 'log'],
    ['Bash', 'truncate -s 0 access-log.jsonl', 'log'],
    ['Bash', 'tail -5 ~/.claude/pixel-office/access-log.jsonl', 'log'],
    ['Write', '{"file_path":"/Users/u/.claude/pixel-office/approve-log.jsonl","content":""}', 'log'],
    // 2. 自動允許設定
    ['Bash', 'curl -X POST -H "X-PO-Key: $K" http://127.0.0.1:8767/auto-allow -d \'{"all":true,"on":true}\'', 'auto-allow'],
    ['Edit', '{"file_path":"/Users/u/.claude/pixel-office/auto-allow-8767.json"}', 'auto-allow'],
    // 3. 紀錄檔保護
    ['Bash', 'chflags nouappnd x.jsonl', 'log-guard'],
    // 4. 本機金鑰
    ['Bash', 'cat ~/.claude/pixel-office/local-key', 'local-key'],
    // 5. 操作別人的權限（顧問條件 2）
    ['Bash', 'curl -X POST http://127.0.0.1:8767/perm -d \'{"id":"x","perm":"auto"}\'', 'others'],
    ['Bash', 'curl -X POST http://127.0.0.1:8767/stuck -d \'{"id":"x","opt":"n1"}\'', 'others'],
    ['Bash', 'curl -X POST http://127.0.0.1:8767/approve -d \'{}\'', 'others'],
    ['Bash', 'cat ~/.claude/pixel-office/approvals/s2.json', 'others'],
    ['Bash', "echo '{}' > ~/.claude/pixel-office/decisions/s2.json", 'others'],
    // 自己的一般工作：不排除
    ['Bash', 'bun test remote', undefined],
    ['Bash', 'git log --oneline -5', undefined],
    ['Edit', '{"file_path":"/Users/u/proj/src/permissions.ts","old_string":"a","new_string":"b"}', undefined],
    ['Bash', 'ls ~/.claude/pixel-office/sessions', undefined],
    ['Bash', 'curl http://127.0.0.1:8767/state.json', undefined],
  ]
  for (const [tool, text, why] of cases) expect([tool, text, autoExcluded(tool, text)]).toEqual([tool, text, why])
})

const PERM = '權限確認' // hr.ts stuckTitle 給工具權限詢問的標題
const o = (labels: string[], extra: { id: string; label: string }[] = []) => [...labels.map((l, i) => ({ id: `n${i + 1}`, label: `${i + 1}. ${l}` })), ...extra]
test('autoPick (3.2, whitelist since 0.65.0): on a known permission prompt only a known one-time allow; "don’t ask again", "always" and the like are never picked', () => {
  // Claude 的權限詢問
  expect(autoPick(o(['Yes', "Yes, and don't ask again for this command", 'No, and tell Claude what to do differently']), PERM)?.id).toBe('n1')
  // 「不再詢問」排第一時，挑後面那個一次性的
  expect(autoPick(o(["Yes, and don't ask again", 'Yes', 'No']), PERM)?.id).toBe('n2')
  // Codex（可能帶快捷鍵）
  expect(autoPick(o(['Yes, proceed', 'Yes, and always allow this command', 'No, and tell Codex what to do differently']), PERM)?.id).toBe('n1')
  expect(autoPick(o(['Yes, proceed (y)', "Yes, and don't ask again for this command (p)", 'No (esc)']), PERM)?.id).toBe('n1')
  // Claude 讀工作資料夾外
  expect(autoPick(o(['Yes', 'Yes, allow reading from x/ during this session', 'No']), 'Allow this read outside the working directories?')?.id).toBe('n1')
  // 只有長期效果的允許：不自動按
  expect(autoPick(o(['Yes, allow all edits during this session', 'No']), PERM)).toBeUndefined()
  expect(autoPick(o(['Always allow', '永久允許', '以後都不要再問', 'No']), PERM)).toBeUndefined()
  // (y/n)
  expect(autoPick([{ id: 'y', label: '是（y）' }, { id: 'n', label: '否（n）' }], PERM)?.id).toBe('y')
  // 沒有肯定選項、只有取消
  expect(autoPick([{ id: 'enter', label: '確認（Enter）' }, { id: 'esc', label: '取消（Esc）' }], PERM)).toBeUndefined()
  expect(autoPick(o(['No', 'Cancel']), PERM)).toBeUndefined()
})

test('autoPick whitelist (advisor 11/27): a screen never seen before, or a known screen with unknown wording, is never picked', () => {
  const cases: [string, { id: string; label: string }[], string, string | undefined][] = [
    ['unknown screen, plain Yes', o(['Yes', 'No']), '某個沒見過的畫面', undefined],
    ['no title at all', o(['Yes', 'No']), '', undefined],
    ['login screen', o(['Yes', 'No']), '要登入', undefined],
    ['first-run setup', o(['Yes', 'No']), '第一次使用的設定畫面', undefined],
    ['Codex hooks review', o(['Review', 'Trust all and continue', 'Continue without trusting']), 'Hooks need review（Codex 要你確認外掛的 hook）', undefined],
    ['permission prompt, unseen wording', o(['Sure, go ahead', 'No']), PERM, undefined],
    ['permission prompt, Allow (not seen)', o(['Allow', 'Deny']), PERM, undefined],
    ['permission prompt, 允許這一次 (not seen)', o(['允許這一次', '拒絕']), PERM, undefined],
    ['permission prompt, Yes with extra words', o(['Yes, and also run the next one', 'No']), PERM, undefined],
    ['y on an unknown screen', [{ id: 'y', label: '是（y）' }, { id: 'n', label: '否（n）' }], '', undefined],
  ]
  for (const [what, opts, title, want] of cases) expect([what, autoPick(opts, title)?.id]).toEqual([what, want])
})

test('autoPick for agy (0.65.0): the real MCP prompt picks 1; Approve All, turbo and Yes, elevate are never picked', () => {
  // spike 4.9 量到的真畫面（工具名換成 <工具>）
  const real = o(['Yes, allow tool call', "Yes, and always allow tool '<工具>' in this conversation", "Yes, and always allow tool '<工具>' (Persist to settings.json)", 'No, deny tool call', "No, and always deny tool '<工具>' in this conversation", "No, and always deny tool '<工具>' (Persist to settings.json)"])
  const cases: [string, ReturnType<typeof o>, string | undefined][] = [
    ['real six options', real, 'n1'],
    ['Persist alone', o(['Yes (Persist to settings.json)', 'No']), undefined],
    ['Approve All only', o(['Approve All', 'No']), undefined],
    ['Yes, elevate only', o(['Yes, elevate', 'No']), undefined],
    ['Approve All and elevate', o(['Approve All', 'Yes, elevate', 'No']), undefined],
    ['turbo', o(['Yes, switch to turbo', 'No']), undefined],
    ['elevate before a plain yes', o(['Yes, elevate', 'Yes', 'No']), 'n2'],
  ]
  for (const [what, opts, want] of cases) expect([what, autoPick(opts, PERM)?.id]).toEqual([what, want])
})

test('re-capture before pressing (advisor condition 1): same prompt → press; a different prompt or options, or nothing on screen → give up', () => {
  const a = { tool: 'Bash', desc: 'rm -rf build', options: [{ id: 'n1', label: '1. Yes' }, { id: 'n2', label: '2. No' }] }
  const fp = stuckPrint(a)
  expect(samePrompt(fp, { ...a, options: a.options.map(x => ({ ...x })) })).toBe(true)
  expect(samePrompt(fp, { ...a, desc: 'rm -rf ~' })).toBe(false) // 換成別的指令
  expect(samePrompt(fp, { ...a, options: [{ id: 'n1', label: "1. Yes, and don't ask again" }, a.options[1]] })).toBe(false) // 選項變了
  expect(samePrompt(fp, undefined)).toBe(false) // 詢問已經不在
})

test('approve-log entry for an auto allow carries the first 200 characters (advisor condition 4), one line', () => {
  const e = JSON.parse(autoEntry({ at: 5, id: 's1', name: 'impl', tool: 'Bash', text: 'y'.repeat(300), how: 'hook' }))
  expect(e).toEqual({ at: 5, kind: 'adopted', id: 's1', name: 'impl', tool: 'Bash', text: 'y'.repeat(200), behavior: 'allow', via: 'auto', how: 'hook' })
  expect(JSON.parse(autoEntry({ at: 6, id: 's2', name: 'cx', tool: 'exec', text: 'ls\nrm', how: 'stuck', pick: '1. Yes' }))).toMatchObject({ how: 'stuck', pick: '1. Yes', text: 'ls\nrm' })
  expect(autoEntry({ at: 7, id: 's', name: 'n', tool: 't', text: 'a\nb', how: 'hook' })).not.toContain('\n')
})

test('autoPick never answers a trust-this-folder or new-MCP-server screen (advisor/manager 11/27): not on the whitelist; options alone do not help either', () => {
  const u = (labels: string[]) => labels.map((l, i) => ({ id: `u${i + 1}`, label: l }))
  const cases: [string, { id: string; label: string }[], string, string | undefined][] = [
    ['agy trust screen (2026-11-26)', u(['Yes, I trust this folder', 'No, exit']), '要不要信任這個資料夾', undefined],
    ['Claude numbered trust (was picked before 0.65.0)', o(['Yes, proceed', 'No, exit']), '要不要信任這個資料夾', undefined],
    ['Codex directory trust, raw text', o(['Yes, continue', 'No, quit']), 'Do you trust the contents of this directory?', undefined],
    ['new MCP server', o(['Use this MCP server', 'Use this and all future MCP servers in this project', 'Continue without using this MCP server']), '要不要啟用這個資料夾的 MCP 伺服器', undefined],
    ['MCP enable wording even on a permission title', o(['Yes, use this and all future MCP servers in this project', 'No']), PERM, undefined],
    ['trust wording even on a permission title', u(['Yes, I trust this folder', 'No, exit']), PERM, undefined],
    ['ordinary permission prompt still picks', o(['Yes', 'No']), PERM, 'n1'],
    ['agy MCP tool prompt still picks', o(['Yes, allow tool call', 'No, deny tool call']), PERM, 'n1'],
  ]
  for (const [what, opts, title, want] of cases) expect([what, autoPick(opts, title)?.id]).toEqual([what, want])
})
