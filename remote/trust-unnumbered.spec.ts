// 0.66.3：Claude Code 2.1.332 的「信任資料夾」畫面是沒有編號的清單，游標 ❯ 一開始停在「No, exit」，底下是「Enter to confirm · Esc to cancel」。
// 原本 stuckOptions 對不到編號清單、畫面上也沒有「↑/↓ Navigate」，掉進只給「確認（Enter）」那一支 → 手機上按確認＝選 No，新人直接關掉。
// 畫面原文取自 2026-11-30 卡住的兩位新人（tmux capture-pane），只把工作資料夾路徑換成 /x/work
import { expect, test } from 'bun:test'
import { _stuck, pressStuck, stuckOptions, stuckTitle } from './hr'

const RULE = '─'.repeat(60)
const TRUST_2_1_332 = [
  RULE,
  ' Accessing workspace:',
  '',
  ' /x/work',
  '',
  ' Quick safety check: Is this a project you created or one',
  ' you trust? (Like your own code, a well-known open source',
  ' project, or work from your team). If not, take a moment to',
  " review what's in this folder first.",
  '',
  " Claude Code'll be able to read, edit, and execute files",
  ' here.',
  '',
  ' Security guide',
  '',
  ' ❯ No, exit',
  '   Yes, I trust this folder',
  '',
  ' Enter to confirm · Esc to cancel',
  '',
].join('\n')
// 同一個畫面在寬視窗（120 欄）長這樣：說明文字換行位置不同
const TRUST_WIDE = TRUST_2_1_332.replace(/ Quick safety check:[\s\S]*?first\.\n/, ' Quick safety check: Is this a project you created or one you trust? (Like your own code, a well-known open source\n project, or work from your team). If not, take a moment to review what\'s in this folder first.\n')

test('0.66.3 Claude Code 2.1.332 trust screen: each option gets its own keys; Yes is Down+Enter; no lone Enter button', () => {
  for (const screen of [TRUST_2_1_332, TRUST_WIDE]) {
    expect(stuckTitle(screen)).toBe('要不要信任這個資料夾')
    expect(stuckOptions(screen)).toEqual([
      { id: 'u1', label: 'No, exit', keys: ['Enter'] },
      { id: 'u2', label: 'Yes, I trust this folder', keys: ['Down', 'Enter'] },
      { id: 'esc', label: '取消（Esc）', keys: ['Escape'] },
    ])
    expect(stuckOptions(screen).some(o => o.id === 'enter')).toBe(false)
  }
})

test('0.66.3 cursor already on Yes: Yes is Enter, No is Up+Enter', () => {
  const s = TRUST_2_1_332.replace(' ❯ No, exit', '   No, exit').replace('   Yes, I trust this folder', ' ❯ Yes, I trust this folder')
  expect(stuckOptions(s).filter(o => o.id !== 'esc')).toEqual([
    { id: 'u1', label: 'No, exit', keys: ['Up', 'Enter'] },
    { id: 'u2', label: 'Yes, I trust this folder', keys: ['Enter'] },
  ])
})

test('0.66.3 pressing "Yes, I trust this folder" on the phone sends Down then Enter to that tmux session (never a lone Enter)', async () => {
  const sent: string[] = []
  let screen = TRUST_2_1_332
  _stuck.set('po-t1', { id: 't1', name: '新人', session: 'po-t1', title: stuckTitle(screen)!, at: 1, options: stuckOptions(screen).map(o => ({ id: o.id, label: o.label })) })
  // 假的信任畫面：Down 把游標移到 Yes（0.66.4 起移完會重抓畫面確認）
  const io = { capture: () => screen, send: (_s: string, k: string) => { sent.push(k); if (k === 'Down') screen = screen.replace(' ❯ No, exit\n   Yes', '   No, exit\n ❯ Yes'); if (k === 'Enter') screen = 'Welcome\n> '; return true }, sleep: async () => {} }
  const r = await pressStuck('t1', 'u2', io)
  expect(sent).toEqual(['Down', 'Enter'])
  expect(r.ok).toBe(true)
  expect(_stuck.has('po-t1')).toBe(false)
})

test('0.66.3 a cursor list we cannot read (only one option line) gets no Enter button — better no button than one that picks No', () => {
  const one = [' Do you trust the files in this folder?', '', ' ❯ No, exit', '', ' Enter to confirm · Esc to cancel'].join('\n')
  expect(stuckOptions(one).map(o => o.id)).toEqual(['esc'])
})

test('0.66.3 other "Enter to confirm" screens: numbered lists unchanged, plain "press enter" screens without a cursor list keep the Enter button', () => {
  // 有編號的信任畫面（舊版 Claude Code）：照舊 n1/n2
  const numbered = 'Do you trust the files in this folder?\n ❯ 1. Yes, proceed\n   2. No, exit\n Enter to confirm · Esc to cancel'
  expect(stuckOptions(numbered)).toEqual([
    { id: 'n1', label: '1. Yes, proceed', keys: ['Enter'] },
    { id: 'n2', label: '2. No, exit', keys: ['Down', 'Enter'] },
    { id: 'esc', label: '取消（Esc）', keys: ['Escape'] },
  ])
  // MCP 伺服器詢問（有編號）
  const mcp = 'New MCP server found in .mcp.json: x\n ❯ 1. Use this and all future MCP servers in this project\n   2. Use this MCP server\n   3. Continue without using this MCP server\n Enter to confirm · Esc to reject all servers'
  expect(stuckOptions(mcp).map(o => o.id)).toEqual(['n1', 'n2', 'n3'])
  // 沒有清單的「按 Enter 繼續」：照舊一顆確認
  expect(stuckOptions('Login successful. Press Enter to continue…')).toEqual([{ id: 'enter', label: '確認（Enter）', keys: ['Enter'] }])
  // agy 的 > 清單（「↑/↓ Navigate」）：照舊
  const agy = ['Do you trust the contents of this project?', '> Yes, I trust this folder', '  No, exit', '↑/↓ Navigate · Enter Select'].join('\n')
  expect(stuckOptions(agy).map(o => [o.id, o.keys.join('+')])).toEqual([['u1', 'Enter'], ['u2', 'Down+Enter']])
})

// ---------- 0.66.4（沒編號清單的三個邊角） ----------
test('0.66.4 cursor is searched from the bottom: an old "❯ …" line scrolled up above the trust list does not hide the real list', () => {
  const s = [' ❯ 幫我整理這個資料夾', '', TRUST_2_1_332].join('\n')
  expect(stuckOptions(s).map(o => [o.id, o.label, o.keys.join('+')])).toEqual([
    ['u1', 'No, exit', 'Enter'],
    ['u2', 'Yes, I trust this folder', 'Down+Enter'],
    ['esc', '取消（Esc）', 'Escape'],
  ])
})

test('0.66.4 an indented explanation line right above the cursor is not an option (it used to become an Up+Enter button)', () => {
  // 說明行縮排兩格、緊貼在游標行上面；選項的文字從第 4 欄起頭，說明行從第 3 欄，對不齊就不算選項
  const s = [' Do you trust the files in this folder?', '  Claude Code may read, edit, and run files here', ' ❯ No, exit', '   Yes, I trust this folder', ' Enter to confirm · Esc to cancel'].join('\n')
  const o = stuckOptions(s)
  expect(o.map(x => x.label)).toEqual(['No, exit', 'Yes, I trust this folder', '取消（Esc）'])
  expect(o.some(x => x.keys[0] === 'Up')).toBe(false)
  // 游標在第二項時，上面那項（同一欄）照樣是選項
  const s2 = s.replace(' ❯ No, exit', '   No, exit').replace('   Yes, I trust this folder', ' ❯ Yes, I trust this folder')
  expect(stuckOptions(s2).filter(x => x.id !== 'esc').map(x => [x.label, x.keys.join('+')])).toEqual([['No, exit', 'Up+Enter'], ['Yes, I trust this folder', 'Enter']])
})

test('0.66.4 unnumbered lists longer than 9 options give no option buttons, only cancel', async () => {
  const { UNNUMBERED_MAX } = await import('./hr')
  expect(UNNUMBERED_MAX).toBe(9)
  const list = (n: number) => [' Pick one', ...Array.from({ length: n }, (_, i) => (i ? '   ' : ' ❯ ') + `Choice ${i + 1}`), ' Enter to confirm · Esc to cancel'].join('\n')
  expect(stuckOptions(list(9)).filter(o => o.id !== 'esc').length).toBe(9)
  expect(stuckOptions(list(9))[8].keys).toEqual([...Array(8).fill('Down'), 'Enter'])
  expect(stuckOptions(list(10)).map(o => o.id)).toEqual(['esc'])
})

// ---------- 0.66.4 補（同欄說明行緊貼清單會多一顆假選項，往上會繞到最下面＝可能選到 Yes） ----------
const CHOOSE = [' Do you trust the files in this folder?', '', '   Choose carefully:', ' ❯ No, exit', '   Yes, I trust this folder', '', ' Enter to confirm · Esc to cancel'].join('\n')

test('0.66.4 "Choose carefully:" right above the list (same column) is a header, not an option: no Up+Enter button', () => {
  const o = stuckOptions(CHOOSE)
  expect(o.map(x => [x.label, x.keys.join('+')])).toEqual([['No, exit', 'Enter'], ['Yes, I trust this folder', 'Down+Enter'], ['取消（Esc）', 'Escape']])
  // 問句結尾（? ？）、全形冒號也一樣
  for (const h of ['   Which one?', '   要選哪一個？', '   請選擇：']) expect(stuckOptions(CHOOSE.replace('   Choose carefully:', h)).some(x => x.keys[0] === 'Up')).toBe(false)
})

test('0.66.4 list top we cannot be sure of (a same-column line we cannot tell apart, under a longer-indented paragraph): only cancel', () => {
  const s = [' Do you trust the files in this folder?', '     This folder was shared with you by someone else', '   Pick the access level', ' ❯ No, exit', '   Yes, I trust this folder', ' Enter to confirm · Esc to cancel'].join('\n')
  expect(stuckOptions(s).map(o => o.id)).toEqual(['esc'])
})

test('0.66.4 pressStuck: after the arrow keys it re-reads the screen and presses Enter only if the cursor is on the chosen option (a wrong parse that wraps to Yes sends no Enter)', async () => {
  // 清單被認成 3 項（上面多一行假選項）、游標在第 2 項；按那顆假選項＝Up。真的 TUI 從最上面往上會繞到最下面的 Yes
  const fake = [' Do you trust the files in this folder?', '', '   Pick the access level', ' ❯ No, exit', '   Yes, I trust this folder', '', ' Enter to confirm · Esc to cancel'].join('\n')
  const opts = stuckOptions(fake)
  expect(opts[0]).toEqual({ id: 'u1', label: 'Pick the access level', keys: ['Up', 'Enter'] }) // 這種沒辦法從畫面分出來，靠送鍵前的確認擋住
  const wrapped = fake.replace(' ❯ No, exit\n   Yes', '   No, exit\n ❯ Yes')
  let screen = fake
  const sent: string[] = []
  _stuck.set('po-w1', { id: 'w1', name: '新人', session: 'po-w1', title: stuckTitle(fake)!, at: 1, options: opts.map(o => ({ id: o.id, label: o.label })) })
  const io = { capture: () => screen, send: (_s: string, k: string) => { sent.push(k); if (k === 'Up') screen = wrapped; if (k === 'Enter') screen = 'Welcome'; return true }, sleep: async () => {} }
  const r = await pressStuck('w1', 'u1', io)
  expect(sent).toEqual(['Up']) // 沒有 Enter
  expect(r.ok).toBe(false)
  expect(r.text).toContain('Yes, I trust this folder')
  expect(r.text).toContain('沒有按 Enter')
  _stuck.clear()
})
