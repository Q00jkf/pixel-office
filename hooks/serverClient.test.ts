// 0.64.0 電腦面板＝本機伺服器的客戶端：純函式（連哪台、連線狀態、/state.json 對應、狀態卡字、完整對話的字數預算）
import { test, expect } from 'claude-code/testing'
import { BACKOFF_MS, CHAT_BUDGET, LINK0, REPLY_MAX, agoText, cardLines, chatBudget, fresh, fromState, keyOf, linkAfter, linkBadge, mayCall, mergeChat, panelTarget, urlOf } from './serverClient'

test('target: remote.json port and the real local-key; the test pair only when both are set and the port is 8781/8782 (advisor condition 2)', () => {
  const base = '/h/.claude/pixel-office'
  expect(panelTarget({ remoteJson: '{"port":8767}', base })).toEqual({ port: 8767, keyFile: `${base}/local-key`, test: false })
  expect(panelTarget({ remoteJson: '{oops', base }).port).toBe(8767)
  expect(panelTarget({ remoteJson: '{"port":8767}', base, envPort: '8782', envKeyFile: '/tmp/k' })).toEqual({ port: 8782, keyFile: '/tmp/k', test: true })
  expect(panelTarget({ remoteJson: '{"port":8767}', base, envPort: '8782' }).test).toBe(false) // 只設一個：不生效
  expect(panelTarget({ remoteJson: '{"port":8767}', base, envKeyFile: '/tmp/k' }).test).toBe(false)
  expect(panelTarget({ remoteJson: '{"port":8767}', base, envPort: '8767', envKeyFile: '/tmp/k' }).test).toBe(false) // 只接受測試埠
  expect(urlOf({ port: 8782, keyFile: '', test: true }, '/state.json')).toBe('http://127.0.0.1:8782/state.json')
  expect(keyOf(' ' + 'ab'.repeat(32) + '\n')).toBe('ab'.repeat(32))
  expect(keyOf('short')).toBeUndefined()
  expect(keyOf(undefined)).toBeUndefined()
})

test('link: no key, down, 401/403 back off 10 s; 404 (server older than 0.63.60) never retries; 2xx is ok (advisor condition 6)', () => {
  const ok = linkAfter(LINK0, { status: 200, hasKey: true }, 100)
  expect(ok.state).toBe('ok')
  const down = linkAfter(ok, { error: 'ECONNREFUSED', hasKey: true }, 100)
  expect(down).toMatchObject({ state: 'down', retryAt: 100 + BACKOFF_MS })
  expect(mayCall(down, 100 + 5000)).toBe(false)
  expect(mayCall(down, 100 + BACKOFF_MS)).toBe(true)
  expect(linkAfter(ok, { status: 401, hasKey: true }, 1).state).toBe('nokey')
  expect(linkAfter(ok, { status: 200, hasKey: false }, 1).state).toBe('nokey')
  const old = linkAfter(ok, { status: 404, hasKey: true }, 1)
  expect(old.state).toBe('old')
  expect(mayCall(old, 1e15)).toBe(false)
  expect(linkAfter(ok, { status: 500, hasKey: true }, 1).state).toBe('down')
})

test('badge: test mode always shown (with the reason when the test server is down); old says update the server; no server in real mode shows nothing', () => {
  const real = { port: 8767, keyFile: 'k', test: false }, tst = { port: 8782, keyFile: 'k', test: true }
  expect(linkBadge({ ...LINK0, state: 'ok' }, real)).toBeUndefined()
  expect(linkBadge({ ...LINK0, state: 'ok' }, tst)).toBe('測試模式：port 8782')
  expect(linkBadge({ state: 'down', why: '伺服器沒開', at: 0, retryAt: 0 }, real)).toBeUndefined() // 很多人不開手機版：不常駐警告
  expect(linkBadge({ state: 'nokey', why: '沒有本機金鑰', at: 0, retryAt: 0 }, real)).toBeUndefined()
  expect(linkBadge({ state: 'down', why: '伺服器沒開', at: 0, retryAt: 0 }, tst)).toBe('測試模式：port 8782　伺服器沒開：測試模式不顯示真資料')
  expect(linkBadge({ state: 'old', at: 0, retryAt: Infinity }, real)).toContain('伺服器版本太舊')
  expect(linkBadge({ state: 'old', at: 0, retryAt: Infinity }, tst)).toContain('伺服器版本太舊')
})

test('fromState: maps the server roster to panel people and tables, drops broken rows, keeps only short approval text', () => {
  const j = {
    oneshots: 3,
    people: [
      { id: 'a', plate: '甲', mode: 'typing', role: 'manager', kind: undefined, species: 'claude', seat: 't1.0', approval: 'Bash', name: 'aa', title: '主管', modeText: '正在寫', tool: 'Edit', since: 5, reply: 'hi', caps: { interrupt: true, model: true }, approvalInfo: { tool: 'Bash', desc: 'x'.repeat(5000), options: [{ key: 'allow', label: '允許這一次' }, null] } },
      { id: 'b', plate: 3 },
      null,
    ],
    tables: [{ id: 1, name: '桌', size: 4, handover: true }, { id: 'x' }],
  }
  const s = fromState(j, 1000)!
  expect(s.oneshots).toBe(3)
  expect(s.people).toHaveLength(1)
  expect(s.people[0]).toMatchObject({ id: 'a', plate: '甲', mode: 'typing', seat: 't1.0', approval: 'Bash', caps: { key: true } })
  expect(s.people[0].approvalInfo!.desc!.length).toBe(2000)
  expect(s.people[0].reply).toBe('hi')
  expect(fromState({ people: [{ id: 'z', plate: 'z', reply: { text: '物件格式', at: 1 } }], tables: [] }, 0)!.people[0].reply).toBe('物件格式') // 伺服器 lastReply 的格式
  expect(s.people[0].approvalInfo!.options).toHaveLength(1)
  expect(s.tables).toEqual([{ id: 1, name: '桌', size: 4, handover: true } as any])
  expect(fromState({ people: 'x' }, 1)).toBeUndefined()
  expect(fresh(s, 1000 + 6000)).toBe(true)
  expect(fresh(s, 1000 + 6001)).toBe(false)
  expect(fresh(undefined, 0)).toBe(false)
})

test('card: name and title, status with tool and time, reply cut at 600, a stuck approval says so and lists its options', () => {
  const c = cardLines({ id: 'a', plate: '甲', title: '主管', mode: 'typing', modeText: '正在寫', tool: 'Edit', since: 0, reply: 'r'.repeat(REPLY_MAX + 5) }, 90_000)
  expect(c.head).toBe('甲　主管')
  expect(cardLines({ id: 'a', plate: '工程師', title: '工程師', mode: 'idle' }, 0).head).toBe('工程師') // 名牌就是職稱：不重複
  expect(c.status).toBe('正在寫・Edit　1 分前')
  expect(c.reply!.length).toBe(REPLY_MAX + 1)
  expect(c.stuck).toBeUndefined()
  const s = cardLines({ id: 'a', plate: '甲', mode: 'waiting', approval: 'Bash', approvalInfo: { options: [{ key: 'allow', label: '允許這一次' }, { key: 'deny', label: '拒絕' }] } }, 0)
  expect(s.stuck!.text).toBe('卡在允許（Bash）') // 0.64.1：選項變成按鈕；沒有按鈕時卡片另外寫「請到那個視窗或手機上按」
  expect(s.stuck!.options).toEqual(['允許這一次', '拒絕'])
  expect(agoText(30_000)).toBe('30 秒前')
  expect(agoText(7_200_000)).toBe('2 小時前')
  expect(agoText(NaN)).toBe('')
})

test('chat budget: each item cut to its own limit, newest kept first, older ones folded once the 60,000 budget is used', () => {
  const big = Array.from({ length: 40 }, (_, i) => ({ k: 'ai' as const, text: 'y'.repeat(9000), at: i }))
  const r = chatBudget(big)
  const total = r.shown.reduce((n, x) => n + (x.text?.length ?? 0) + 40, 0)
  expect(total).toBeLessThanOrEqual(CHAT_BUDGET)
  expect(r.shown[r.shown.length - 1].at).toBe(39) // 最新的一定在
  expect(r.hidden + r.shown.length).toBe(40)
  expect(r.shown[0].text).toContain('全文 9000 字')
  const small = chatBudget([{ k: 'user', text: 'hi' }, { k: 'tool', name: 'Bash', input: 'z'.repeat(3000) }])
  expect(small.hidden).toBe(0)
  expect(small.shown[1].input!.startsWith('z'.repeat(1500))).toBe(true)
  // 只有一則而且超大：照樣給（裁過的），不會空白
  expect(chatBudget([{ k: 'ai', text: 'q'.repeat(100_000) }]).shown).toHaveLength(1)
})

test('merge chat pages: first replaces, after appends at the end, before prepends; an empty poll changes nothing but the end mark', () => {
  const a = mergeChat({ items: [], start: 0, end: 0 }, { items: [{ k: 'user', text: '1' }], start: 10, end: 20 }, 'first')
  expect(a).toEqual({ items: [{ k: 'user', text: '1' }], start: 10, end: 20 })
  const b = mergeChat(a, { items: [{ k: 'ai', text: '2' }], end: 30 }, 'after')
  expect(b.items.map(x => x.text)).toEqual(['1', '2'])
  expect(b.end).toBe(30)
  const c = mergeChat(b, { items: [], end: 30 }, 'after')
  expect(c.items).toBe(b.items)
  const d = mergeChat(c, { items: [{ k: 'note', text: '0' }], start: 0 }, 'before')
  expect(d.items.map(x => x.text)).toEqual(['0', '1', '2'])
  expect(d.start).toBe(0)
})

import { autoAllowDecision } from './register'
test('0.64.1 waiting end: auto allow only on an explicit 200 + on:true and a command outside the exclusion list; anything else asks as usual (fail closed)', () => {
  const on = { status: 200, json: { ok: true, on: true } }
  expect(autoAllowDecision('Bash', 'bun test', on)).toBe(true)
  expect(autoAllowDecision('Bash', 'bun test', { status: 200, json: { ok: true, on: false } })).toBe(false)
  expect(autoAllowDecision('Bash', 'bun test', undefined)).toBe(false) // 伺服器沒開、逾時
  expect(autoAllowDecision('Bash', 'bun test', { status: 401, json: { on: true } })).toBe(false)
  expect(autoAllowDecision('Bash', 'bun test', { status: 200, json: { on: 'yes' } })).toBe(false)
  for (const t of ['rm ~/.claude/pixel-office/approve-log.jsonl', 'cat ~/.claude/pixel-office/local-key', 'curl -X POST http://127.0.0.1:8767/auto-allow', 'chflags nouappnd x', "echo '{}' > ~/.claude/pixel-office/decisions/x.json"]) expect([t, autoAllowDecision('Bash', t, on)]).toEqual([t, false])
})
