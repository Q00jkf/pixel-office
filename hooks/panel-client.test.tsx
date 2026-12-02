// 0.64.0 電腦面板＝本機伺服器的客戶端：接線測試（假的伺服器回應）。點人 → 狀態卡 → 傳話、打斷 → 完整對話 pane；
// 測試模式標記、伺服器太舊不重試、關掉 pane 停止輪詢、別人的對話不進 toast／log（顧問條件 2、3、6）
import { test, expect, mock } from 'claude-code/testing'
import { LITE_AT, v2PanelSvg } from './v2panel'
import { AGY_AUTO_NOTE } from './serverClient'

const KEY = 'ab'.repeat(32)
const SECRET = 'SECRET-REPLY-別人說的話'
const DESK = {
  plugin: 'pixel-office', surface: 'desktop', component: 'Pane', requestId: 'pixel-office',
  props: { title: '像素辦公室', isFocused: false, bodyColumns: 140, placement: 'dock', scroll: { offset: 0, bodyRows: 46 }, view: undefined },
} as any
const CHAT = { ...DESK, requestId: 'po-chat', props: { ...DESK.props, title: '💬 甲' } } as any

type Call = { url: string; method?: string; body?: string; key?: string }
function fakeServer(on: any, o: { test?: boolean; status?: number; key?: boolean; local?: boolean; down?: boolean; stuck?: boolean; crowd?: number; bigChat?: boolean; extra?: Record<string, unknown>; statusOf?: Record<string, number>; posts?: Record<string, (b: any) => unknown>; hang?: string[] } = {}) {
  const clock = mock.clock(on, { now: 3_000_000 })
  const calls: Call[] = [], toasts: string[] = [], logs: string[] = [], opened: string[] = []
  const state = {
    oneshots: 0,
    people: [{ id: 's-1', plate: '甲', name: 'jia', title: '工程師', mode: 'typing', modeText: '正在寫', tool: 'Edit', since: 2_990_000, role: 'staff', seat: 'o0', reply: { text: SECRET, at: 2_995_000 }, caps: { interrupt: true } }],
    tables: [],
    ...(o.extra ?? {}),
  } as any
  for (let i = 0; i < (o.crowd ?? 0); i++) state.people.push({ id: `c-${i}`, plate: `同事${i}號很長的名牌`, name: `c${i}`, title: '一個很長很長的職稱', mode: i % 3 ? 'typing' : 'waiting', modeText: '正在寫', tool: 'Edit', since: 2_990_000, role: i % 8 ? 'staff' : 'manager', seat: `o${i + 2}`, reply: { text: '回'.repeat(5000), at: 2_995_000 }, approval: 'Bash', approvalInfo: { tool: 'Bash', desc: 'x'.repeat(2000), options: Array.from({ length: 8 }, (_, k) => ({ key: 'allow', label: `選項${k}`.repeat(10) })) }, caps: { interrupt: true } } as any)
  if (o.stuck) state.people.push({ id: 's-2', plate: '乙', name: 'yi', title: '測試員', mode: 'waiting', modeText: '等你回覆', tool: 'Bash', since: 2_990_000, role: 'staff', seat: 'o1', approval: 'Bash', approvalInfo: { tool: 'Bash', desc: 'rm -rf build', options: [{ key: 'allow', label: '允許這一次' }, { key: 'deny', label: '拒絕' }] }, caps: { interrupt: false } } as any)
  on('env.get', (_$: any, e: any) => ({ value: e.name === 'HOME' ? '/Users/tester' : o.test !== false && e.name === 'PO_PANEL_PORT' ? '8782' : o.test !== false && e.name === 'PO_PANEL_KEYFILE' ? '/fake/key' : undefined }))
  on('fs.write', () => ({ value: undefined }))
  on('fs.list', (_$: any, e: any) => ({ value: o.local && String(e.path).endsWith('/sessions') ? [{ name: 's-1.json', kind: 'file', size: 1, mtimeMs: 0, isLink: false }] : [] }) as any)
  on('fs.read', (_$: any, e: any) => ({ value: String(e.path).endsWith('/fake/key') || String(e.path).endsWith('/local-key') ? (o.key === false ? 'nope' : KEY) : String(e.path).endsWith('remote.json') ? '{"port":8767}' : String(e.path).endsWith('/sessions/s-1.json') ? JSON.stringify({ id: 's-1', name: 'jia', title: '工程師', role: 'staff', mode: 'typing', tool: 'Edit', updatedAt: 3_000_000, since: 2_990_000, left: false }) : '[]' }))
  on('ui.open', (_$: any, e: any) => { opened.push(e.id); return { value: { isPlaced: true } } as any })
  on('ui.toast', (_$: any, e: any) => { toasts.push(e.text); return { value: undefined } as any })
  on('ui.log', (_$: any, e: any) => { logs.push(e.text); return { value: undefined } as any })
  on('http.fetch', (_$: any, e: any) => {
    if (o.down) { calls.push({ url: e.url }); throw new Error('ECONNREFUSED') }
    const u = new URL(e.url)
    calls.push({ url: e.url, method: e.init?.method, body: e.init?.body, key: e.init?.headers?.['x-po-key'] })
    const reply = (j: unknown, status = o.statusOf?.[u.pathname] ?? o.status ?? 200) => ({ value: { status, ok: status < 300, headers: {}, text: JSON.stringify(j) } }) as any
    if (o.hang?.includes(u.pathname)) return new Promise(() => {}) as any // 伺服器一直沒回（pc-model-effort 30 秒逾時）
    if (u.pathname === '/state.json') return reply(state)
    if (u.pathname === '/command') return reply({ ok: true })
    if (u.pathname === '/key') return reply({ ok: true, text: '✋ 叫 甲 先停下來' })
    if (['/approve', '/stuck', '/perm', '/auto-allow', '/alerts-ack'].includes(u.pathname)) return reply({ ok: true, text: '好了' })
    if (u.pathname === '/approve-recent') return reply({ ok: true, items: [{ at: 3_000_000, name: '丁', tool: 'Bash', text: 'ls', via: 'auto' }] })
    if (u.pathname === '/chat.json' && o.bigChat) return reply({ ok: true, sid: 's-1', start: 100, end: 200, items: Array.from({ length: 200 }, (_, i) => i % 4 === 3 ? { k: 'tool', name: 'Bash', desc: 'd'.repeat(300), input: 'i'.repeat(4000) } : { k: i % 2 ? 'ai' : 'user', text: 'w'.repeat(60000) }) })
    if (u.pathname === '/chat.json') return reply({ ok: true, sid: 's-1', start: 100, end: 200, items: [{ k: 'user', text: '幫我看一下' }, { k: 'ai', text: SECRET }, { k: 'tool', name: 'Bash', desc: 'ls', input: 'ls -la' }] })
    if (u.pathname === '/live.json') return reply({ ok: true, writing: '正在打的字' })
    if (o.posts?.[u.pathname] && !o.statusOf?.[u.pathname]) return reply(o.posts[u.pathname](JSON.parse(e.init?.body || '{}')))
    return reply({ ok: false }, 404)
  })
  return { calls, toasts, logs, opened, clock, state }
}
const texts = async (ui: any) => (await ui.findAll({ type: 'Text' } as any)).map((t: any) => t.text).join('\n')

test('0.64.0 panel: test mode badge, seats from /state.json, press a person → card with status and reply → send and interrupt through the server', async ($, on) => {
  const s = fakeServer(on)
  let ui = await $.ui.mount(DESK) // 重畫時順便拿 /state.json
  await s.clock.advance(100)
  await ui.unmount()
  ui = await $.ui.mount(DESK)
  expect(await texts(ui)).toContain('測試模式：port 8782')
  const st = s.calls.find(c => c.url.endsWith('/state.json'))!
  expect(st.url).toBe('http://127.0.0.1:8782/state.json')
  expect(st.key).toBe(KEY)
  expect(await ui.find({ key: 'person-s-1' })).toBeDefined()
  await ui.press({ key: 'person-s-1' })
  const t = await texts(ui)
  expect(t).toContain('甲　工程師')
  expect(t).toContain('正在寫・Edit')
  const md = (await ui.findAll({ type: 'Markdown' } as any)).map((m: any) => m.text ?? m.props?.text).join('\n')
  expect(md).toContain('SECRET-REPLY') // 最後說的話：畫在卡片上（UI），伺服器給的是 { text, at } 物件
  expect(await ui.find({ key: 'pcard-esc' })).toBeDefined() // caps.interrupt＝true 才有打斷鈕
  const input = (await ui.findAll({ type: 'Input' } as any))[0]
  expect(input).toBeDefined()
  await ui.input({ key: input.key, text: '你好' } as any)
  const cmd = s.calls.find(c => c.url.endsWith('/command'))!
  expect(cmd.method).toBe('POST')
  expect(JSON.parse(cmd.body!)).toEqual({ id: 's-1', text: '你好' })
  expect(await texts(ui)).toContain('✓ 已送出') // 結果留在卡片上（toast 在桌面 app 不一定看得到）
  await ui.press({ key: 'pcard-esc' })
  expect(JSON.parse(s.calls.find(c => c.url.endsWith('/key'))!.body!)).toEqual({ id: 's-1', key: 'esc' })
  // 別人的對話只畫在 UI：toast 只有短狀態，log 沒有（顧問條件 3）
  for (const x of [...s.toasts, ...s.logs]) expect(x).not.toContain('SECRET-REPLY')
  expect(s.toasts.every(x => x.length <= 60)).toBe(true)
  await ui.unmount()
})

test('0.64.0 chat pane: opens from the card, shows the conversation, polls only while open; closing it stops /chat.json', async ($, on) => {
  const s = fakeServer(on)
  let ui = await $.ui.mount(DESK) // 重畫時順便拿 /state.json
  await s.clock.advance(100)
  await ui.unmount()
  ui = await $.ui.mount(DESK)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-chat' })
  expect(s.opened).toContain('po-chat')
  expect(s.calls.some(c => c.url.includes('/chat.json?id=s-1&limit=20'))).toBe(true)
  const chat = await $.ui.mount(CHAT)
  const md = (await chat.findAll({ type: 'Markdown' } as any)).map((m: any) => m.text ?? m.props?.text).join('\n')
  expect(md).toContain('幫我看一下')
  expect(md).toContain(SECRET)
  expect(await chat.find({ key: 'ch-esc' })).toBeDefined()
  await chat.unmount()
  await s.clock.advance(2500)
  const chat2 = await $.ui.mount(CHAT) // 開著：2 秒後重畫會拿新的
  await s.clock.advance(100)
  expect(s.calls.some(c => c.url.includes('/chat.json?id=s-1&after=200'))).toBe(true)
  await chat2.press({ key: 'ch-close' }) // 關掉對話 pane
  await chat2.unmount()
  const before = s.calls.filter(c => c.url.includes('/chat.json')).length
  await s.clock.advance(5000)
  await ui.unmount()
  ui = await $.ui.mount(DESK)
  await s.clock.advance(100)
  expect(s.calls.filter(c => c.url.includes('/chat.json')).length).toBe(before) // 關了就不再拿
  for (const x of [...s.toasts, ...s.logs]) expect(x).not.toContain('SECRET-REPLY')
  await ui.unmount()
})

test('0.64.0 server too old (404): badge says so and the panel stops calling until it is opened again (advisor condition 6)', async ($, on) => {
  const s = fakeServer(on, { status: 404 })
  let ui = await $.ui.mount(DESK) // 重畫時順便拿 /state.json
  await s.clock.advance(100)
  await ui.unmount()
  ui = await $.ui.mount(DESK)
  expect(await texts(ui)).toContain('伺服器版本太舊')
  const n = s.calls.length
  for (let i = 0; i < 3; i++) { await s.clock.advance(15_000); await ui.unmount(); ui = await $.ui.mount(DESK); await s.clock.advance(100) }
  expect(s.calls.length).toBe(n)
  await ui.unmount()
})

test('0.64.0 no key / not test mode: no server calls, local drawing, card says messages cannot be sent; only one test var set means real mode', async ($, on) => {
  const s = fakeServer(on, { test: false, key: false, local: true })
  await $.command.run({ command: 'office', args: 'who' } as any) // 讀本機狀態檔（測試裡沒有每秒的 refresh）
  let ui = await $.ui.mount(DESK) // 重畫時順便拿 /state.json
  await s.clock.advance(100)
  await ui.unmount()
  ui = await $.ui.mount(DESK)
  expect(await texts(ui)).not.toContain('測試模式') // 沒開伺服器（或沒金鑰）在正式模式：不常駐警告
  expect(s.calls).toHaveLength(0)
  await ui.press({ key: 'person-s-1' }) // 本機模式也能點人：只看狀態，卡上寫不能傳話
  expect(await texts(ui)).toContain('不能傳話')
  expect((await ui.findAll({ type: 'Input' } as any)).length).toBe(0)
  await ui.unmount()
})

test('0.64.0 test mode with the test server down: only the badge and an empty office, never the real roster (boss 11/26)', async ($, on) => {
  const s = fakeServer(on, { down: true, local: true }) // 測試模式＋本機有真的狀態檔＋伺服器連不上
  await $.command.run({ command: 'office', args: 'who' } as any)
  let ui = await $.ui.mount(DESK)
  await s.clock.advance(100)
  await ui.unmount()
  ui = await $.ui.mount(DESK)
  const t = await texts(ui)
  expect(t).toContain('測試模式：port 8782')
  expect(t).toContain('測試模式不顯示真資料')
  expect(await ui.find({ key: 'person-s-1' })).toBeUndefined() // 本機的人不畫、不能點
  const src = String((await ui.find({ type: 'Svg' }))!.props.source)
  expect(src).not.toContain('工程師')
  await ui.unmount()
})

test('0.64.1 stuck on approval without a nonce (e.g. handed back to the computer): red hint and read-only options, no buttons, nothing sent', async ($, on) => {
  const s = fakeServer(on, { stuck: true })
  let ui = await $.ui.mount(DESK)
  await s.clock.advance(100)
  await ui.unmount()
  ui = await $.ui.mount(DESK)
  await ui.press({ key: 'person-s-2' })
  const t = await texts(ui)
  expect(t).toContain('卡在允許（Bash）')
  expect(t).toContain('選項：允許這一次／拒絕（請到那個視窗或手機上按）')
  expect(await ui.find({ key: 'pcard-ap-0' })).toBeUndefined()
  expect(await ui.find({ key: 'pcard-esc' })).toBeUndefined()
  expect(s.calls.some(c => /\/(approve|stuck|perm)/.test(c.url))).toBe(false)
  await ui.unmount()
})

const mountReady = async ($: any, s: any) => { let ui = await $.ui.mount(DESK); await s.clock.advance(100); await ui.unmount(); ui = await $.ui.mount(DESK); return ui }
// 0.64.2（測試員審查）：人很多時 /state.json 很大，偶爾第一次重畫還沒拿到伺服器名冊；等到橫幅「自動允許中」出現（表示伺服器狀態已到）再斷言，最多重畫 8 次
const mountFresh = async ($: any, s: any) => {
  let ui = await mountReady($, s)
  for (let i = 0; i < 8 && !(await texts(ui)).includes('自動允許中'); i++) { await s.clock.advance(100); await ui.unmount(); ui = await $.ui.mount(DESK) }
  expect(await texts(ui)).toContain('自動允許中')
  return ui
}
const lastPost = (s: any, path: string) => { const c = [...s.calls].reverse().find((x: any) => x.url.endsWith(path) && x.method === 'POST'); return c ? JSON.parse(c.body) : undefined }

test('0.64.1 allow card: allow/deny buttons → a confirm card first (nothing sent) → OK sends /approve with the nonce; Cancel sends nothing', async ($, on) => {
  const s = fakeServer(on, { stuck: true })
  s.state.people[1].approvalInfo.nonce = 'nn-1'
  const ui = await mountReady($, s)
  await ui.press({ key: 'person-s-2' })
  expect(await ui.find({ key: 'pcard-ap-0' })).toBeDefined()
  await ui.press({ key: 'pcard-ap-0' }) // 允許這一次
  expect(await texts(ui)).toContain('確認：替 乙 允許這一次（Bash）')
  expect(lastPost(s, '/approve')).toBeUndefined() // 確認卡之前什麼都沒送
  await ui.press({ key: 'pcard-confirm-no' })
  expect(lastPost(s, '/approve')).toBeUndefined()
  await ui.press({ key: 'pcard-ap-1' }) // 拒絕
  await ui.press({ key: 'pcard-confirm-ok' })
  expect(lastPost(s, '/approve')).toEqual({ id: 's-2', key: 'deny', nonce: 'nn-1' })
  await ui.unmount()
})

test('0.64.1 stuck screen (tmux): each option on screen is a button; confirm → /stuck with opt and label', async ($, on) => {
  const s = fakeServer(on, { stuck: true, extra: { stuck: [{ id: 's-2', session: 'po-x', title: 'Bash command: ls', options: [{ id: 'n1', label: '1. Yes' }, { id: 'n2', label: "2. Yes, and don't ask again" }, { id: 'n3', label: '3. No' }] }] } })
  const ui = await mountReady($, s)
  await ui.press({ key: 'person-s-2' })
  await ui.press({ key: 'pcard-so-1' })
  expect(await texts(ui)).toContain("確認：替 乙 選：2. Yes, and don't ask again")
  await ui.press({ key: 'pcard-confirm-ok' })
  expect(lastPost(s, '/stuck')).toEqual({ id: 's-2', opt: 'n2', label: "2. Yes, and don't ask again" }) // 手按可以選任何一個（自動才只選一次性）
  await ui.unmount()
})

test('0.64.1 permission mode (three columns since 11/27): one button per mode, current one ticked; picking another asks first, then /perm', async ($, on) => {
  const s = fakeServer(on, { extra: { perms: [{ v: 'auto', name: '自動' }, { v: 'default', name: '手動' }], codexPerms: [] } })
  s.state.people[0].can = { perm: true }; s.state.people[0].perm = 'default'
  const ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  expect(await labels(ui)).toContain('手動 ▾') // 0.66.1：平常一顆按鈕寫目前設定，三欄收著
  expect(await ui.find({ key: 'pcard-pv-auto' } as any)).toBeFalsy()
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：模型與用量平常收成一顆按鈕
  expect(await labels(ui)).toContain('✓ 手動')
  await ui.press({ key: 'pcard-pv-auto' })
  expect(await texts(ui)).toContain('確認：把 甲 的權限從 手動 換成 自動')
  expect(lastPost(s, '/perm')).toBeUndefined()
  await ui.press({ key: 'pcard-confirm-ok' })
  expect(lastPost(s, '/perm')).toEqual({ id: 's-1', perm: 'auto' })
  await ui.unmount()
})

test('0.64.1 auto allow: toggle asks first → /auto-allow; banner, ⚡ on the nameplate, "turn all off", and a toast naming the source when someone (even Bash) changes it', async ($, on) => {
  const s = fakeServer(on, { extra: { autoAllow: { all: false, ids: [] }, autoChanges: [] } })
  let ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-auto' })
  expect(await texts(ui)).toContain('確認：打開 甲 的自動允許')
  await ui.press({ key: 'pcard-confirm-ok' })
  expect(lastPost(s, '/auto-allow')).toEqual({ id: 's-1', on: true })
  // 伺服器說甲開著，而且剛剛有人用金鑰（bash）開的
  s.state.autoAllow = { all: false, ids: ['s-1'] }
  s.state.autoChanges = [{ at: 3_000_500, target: 's-1', on: true, by: { via: 'key', exe: '/bin/bash', parent: '/usr/bin/curl' } }]
  await s.clock.advance(2500); await ui.unmount(); ui = await $.ui.mount(DESK); await s.clock.advance(100); await ui.unmount(); ui = await $.ui.mount(DESK)
  const t = await texts(ui)
  expect(t).toContain('⚡ 自動允許中：甲')
  expect(t).toContain('甲的自動允許被開啟（來源：金鑰 bash（curl））')
  expect(String((await ui.find({ type: 'Svg' }))!.props.source)).toContain('⚡甲')
  expect(s.toasts.some(x => x.includes('來源：金鑰 bash'))).toBe(true)
  await ui.press({ key: 'po-auto-off' })
  expect(lastPost(s, '/auto-allow')).toEqual({ all: true, on: false })
  await ui.unmount()
})

test('0.65.0 agy: Gemini App plate gets ・App, agy running automatically gets ⚡ (0.66.1: no banner; the note is the first line under the card\'s ⚙ settings header, no off button); its card has no office auto-allow toggle; "turn all off" says agy is not affected', async ($, on) => {
  const s = fakeServer(on, { extra: { autoAllow: { all: false, ids: ['s-1'] }, autoChanges: [] } })
  s.state.people.push({ id: 'agy-7f3a', plate: 'g7f3', name: 'g7f3', title: 'Gemini App', kind: 'agy', host: 'agy', surface: 'app', agyAuto: true, agyOld: true, agyPyGone: true, mode: 'idle', modeText: '閒著', role: 'staff', seat: 'o3', caps: { interrupt: false } })
  let ui = await mountReady($, s)
  const t = await texts(ui)
  expect(t).toContain('⚡ 自動允許中：甲') // 辦公室的自動允許：照舊一行
  expect(t).not.toContain('本身自動：') // 0.66.1：不放橫幅（使用者 11/29）
  expect(t).not.toContain(AGY_AUTO_NOTE)
  expect(t).not.toContain('自動允許中：甲、g7f3')
  expect(String((await ui.find({ type: 'Svg' }))!.props.source)).toContain('⚡g7f3・App')
  await ui.press({ key: 'person-agy-7f3a' })
  const c = await texts(ui)
  expect(c).toContain('在 Gemini App 裡，不能打斷或解雇；傳話會在下一輪收到')
  // 0.66.1：說明在「⚙ 設定」標題下第一行，狀態卡上面的說明不再重複
  expect(c.split('這位 agy 本身設定為自動執行').length).toBe(2)
  expect(c).toContain(`⚙ 設定　模型與用量\n　模型與用量\n${AGY_AUTO_NOTE}`) // 標題下第一行
  expect(c).toContain('agy 外掛是舊版')
  expect(c).toContain('agy 外掛用的 Python 不見了') // 0.65.1：install 寫進外掛的 python 不在了
  expect(await ui.find({ key: 'pcard-auto' } as any)).toBeFalsy()
  expect(await ui.find({ key: 'pcard-esc' } as any)).toBeFalsy()
  await ui.press({ key: 'po-auto-off' })
  expect(lastPost(s, '/auto-allow')).toEqual({ all: true, on: false })
  expect(s.toasts).toContain('已關閉辦公室的自動允許。agy 的自動執行不受這顆按鈕影響，要改請到 agy 設定。')
  await ui.unmount()
})

test('0.65.1 old plugin: four cases — no version / same: nothing; older: gray 舊版 note; known problem: ⚠ on the plate and a red note with the reason and the fix', async ($, on) => {
  const s = fakeServer(on)
  const base = { kind: undefined, mode: 'idle', modeText: '閒著', role: 'staff', caps: { interrupt: true } }
  s.state.people.push(
    { ...base, id: 'v-none', plate: '沒版', name: '沒版', seat: 'o3' },
    { ...base, id: 'v-old', plate: '舊的', name: '舊的', seat: 'o4', verWarn: { level: 'old', ver: '0.64.3', text: '外掛 0.64.3 比辦公室的 0.65.1 舊（方便時在那個視窗 /reload-plugins）' } },
    { ...base, id: 'v-bad', plate: '壞的', name: '壞的', seat: 'o5', verWarn: { level: 'bad', ver: '0.63.54', text: '外掛 0.63.54 傳話收不到（送進對話了卻記不成收到，後面的話排著不送），請在那個視窗 /reload-plugins' } },
    { ...base, id: 'v-junk', plate: '亂的', name: '亂的', seat: 'o6', verWarn: { level: 'weird', ver: 1, text: 2 } },
  )
  let ui = await mountReady($, s)
  const svg = String((await ui.find({ type: 'Svg' }))!.props.source)
  expect(svg).toContain('⚠壞的')
  expect(svg).not.toContain('⚠舊的')
  expect(svg).not.toContain('⚠沒版')
  expect(svg).not.toContain('⚠亂的')
  const notes = async (id: string) => { await ui.press({ key: `person-${id}` }); const t = await texts(ui); return t }
  const none = await notes('v-none')
  expect(none).not.toContain('舊版')
  expect(none).not.toContain('/reload-plugins')
  await ui.unmount(); ui = await mountReady($, s)
  const old = await notes('v-old')
  expect(old).toContain('舊版：外掛 0.64.3 比辦公室的 0.65.1 舊')
  const noteOf = async (start: string) => (await ui.findAll({ type: 'Text' } as any)).find((t: any) => String(t.text).startsWith(start))
  expect((await noteOf('舊版：'))?.props.color).not.toBe('red') // 灰字
  await ui.unmount(); ui = await mountReady($, s)
  const bad = await notes('v-bad')
  expect(bad).toContain('🔴 外掛 0.63.54 傳話收不到')
  expect(bad).toContain('請在那個視窗 /reload-plugins')
  expect((await noteOf('🔴 外掛 0.63.54'))?.props.color).toBe('red')
  await ui.unmount(); ui = await mountReady($, s)
  expect(await notes('v-junk')).not.toContain('舊版')
  await ui.unmount()
})

test('0.64.1 log alerts and recent allows: an alert has "知道了" → /alerts-ack; the recent list fetches /approve-recent', async ($, on) => {
  const s = fakeServer(on, { extra: { alerts: [{ id: 'a1', at: 1, text: 'approve-log 被截短（500 → 10 bytes）' }] } })
  let ui = await mountReady($, s)
  expect(await texts(ui)).toContain('⚠ approve-log 被截短')
  await ui.press({ key: 'po-alert-ok-a1' })
  expect(lastPost(s, '/alerts-ack')).toEqual({ id: 'a1' })
  await ui.press({ key: 'po-recent' })
  await s.clock.advance(2500); await ui.unmount(); ui = await $.ui.mount(DESK); await s.clock.advance(100); await ui.unmount(); ui = await $.ui.mount(DESK)
  expect(s.calls.some(c => c.url.endsWith('/approve-recent'))).toBe(true)
  expect(await texts(ui)).toContain('丁 Bash（auto）ls')
  await ui.unmount()
})

// 顧問條件 5：最大情況的字數。外掛文件：一棵樹畫出的文字（Text、Button／Input 標籤、Markdown、Code、alt）超過 100,000 字會被截掉；Svg 的 source 另有 131,072 上限
const MAX_TEXT = 100_000, SVG_MAX = 131_072
async function treeText(ui: any) {
  let n = 0, svg = 0
  for (const x of await ui.findAll({} as any)) {
    if (x.type === 'Svg') { svg = String(x.props?.source ?? '').length; n += String(x.props?.alt ?? '').length; continue }
    if (x.type === 'Text' || x.type === 'Markdown' || x.type === 'Code') n += String(x.text ?? x.props?.text ?? x.props?.source ?? '').length
    if (x.type === 'Button' || x.type === 'Input') n += String(x.props?.label ?? x.label ?? '').length + String(x.props?.placeholder ?? '').length
  }
  return { n, svg }
}
test('0.64.0 render size (advisor condition 5): 48 people + the biggest status card stays under 100,000 text and the Svg limit; the chat pane at its worst stays under 100,000', async ($, on) => {
  const s = fakeServer(on, { crowd: 46, bigChat: true })
  let ui = await $.ui.mount(DESK)
  await s.clock.advance(100)
  await ui.unmount()
  ui = await $.ui.mount(DESK)
  await ui.press({ key: 'person-c-0' }) // 最大的卡：600 字回覆＋卡在允許＋8 個長選項
  const main = await treeText(ui)
  expect(main.svg).toBeGreaterThan(0)
  expect(main.svg).toBeLessThanOrEqual(SVG_MAX)
  expect(main.n).toBeLessThan(MAX_TEXT)
  await ui.press({ key: 'pcard-chat' })
  const chat = await $.ui.mount(CHAT) // 200 則、每則 6 萬字的對話：只畫預算內的
  const c = await treeText(chat)
  expect(c.n).toBeLessThan(MAX_TEXT)
  expect(c.n).toBeGreaterThan(30_000) // 真的有畫東西
  console.log(`render size: main text ${main.n}, svg ${main.svg}; chat text ${c.n}`)
  await chat.unmount()
  await ui.unmount()
})

test('0.64.2: 80 people on the real panel (server mode, every nameplate ⚡) keep the v2 picture at or under 117,964 characters (90% of the limit); people stay clickable, no "too many people" line', async ($, on) => {
  const s = fakeServer(on, { crowd: 79, extra: { autoAllow: { all: true, ids: [] }, autoChanges: [] } })
  const ui = await mountFresh($, s)
  const svg = String((await ui.find({ type: 'Svg' }))!.props.source)
  expect(svg).toContain('⚡')
  expect(svg.length).toBeLessThanOrEqual(LITE_AT)
  expect(await ui.find({ key: 'person-c-0' })).toBeDefined()
  expect(await texts(ui)).not.toContain('人數太多')
  const t = await treeText(ui)
  expect(t.n).toBeLessThan(MAX_TEXT)
  console.log(`80 people: svg ${svg.length}, text ${t.n}`)
  await ui.unmount()
})

test('0.64.2 (advisor), 0.65.10 numbers: 125 people on the real panel (all ⚡; this test data first needs the third level at about 125 since 0.65.10 (110 before), the demo office at 100, see v2panel.test.ts) turn on the third lighter level but keep the v2 picture; typing and the ring stop, the waiting colour and the card still say "waiting" / "typing"', async ($, on) => {
  const s = fakeServer(on, { crowd: 124, extra: { autoAllow: { all: true, ids: [] }, autoChanges: [] } }) // 0.65.10：素材表變小，110 人不再需要第三級，改 125 人
  const ui = await mountFresh($, s)
  const svg = String((await ui.find({ type: 'Svg' }))!.props.source)
  console.log(`125 people: panel drew ${svg.length}`)
  expect(svg.length).toBeLessThanOrEqual(SVG_MAX)
  expect(svg).toContain('⚡') // 還是 v2，不是簡易畫面
  expect(svg).not.toContain('@keyframes') // 第 3 級：打字、閃圈停住
  expect(svg).not.toMatch(/class="(a0|a1|b0|b1|w)"/)
  expect(svg).toContain('fill="#ff9a3c"') // 等你回覆的橘色名牌照樣在
  expect(svg).toContain('stroke="#ff9a3c"') // 閃圈停住但還在
  expect(await texts(ui)).not.toContain('人數太多')
  await ui.press({ key: 'person-c-0' }) // c-0 等你回覆（卡在允許）：點得到人，狀態卡照樣寫
  expect(await texts(ui)).toContain('卡在允許（Bash）')
  await ui.press({ key: 'person-c-1' }) // c-1 正在打字
  const t1 = await texts(ui)
  expect(t1).toContain('同事1號很長的名牌　一個很長很長的職稱')
  expect(t1).toContain('正在寫・Edit')
  await ui.unmount()
})

test('0.64.1 (advisor), 0.65.10 numbers: 180 people overflow the full v2 picture even after the three lighter levels, so the panel falls back to the old picture. No error, and whatever is drawn stays under 131,072', async ($, on) => {
  const s = fakeServer(on, { crowd: 179, /* 0.65.10：素材表變小，170 人剛好放得下（130,982），改 180 人才退回簡化畫面 */ extra: { autoAllow: { all: true, ids: [] }, autoChanges: [] } })
  // 先單獨算：完整版超過上限，省略後變短
  const people = s.state.people.map((p: any) => ({ ...p, plate: `⚡${p.plate}` }))
  const full = v2PanelSvg(people, [], { frame: 0, pxWidth: 1120, pxHeight: 920 } as any)
  const ui = await mountFresh($, s)
  const svg = String((await ui.find({ type: 'Svg' }))!.props.source)
  expect(svg.length).toBeLessThanOrEqual(SVG_MAX) // 不管走哪一級或退回舊圖，都在上限內
  expect(full.svg.length).toBeGreaterThan(SVG_MAX) // 170 人：三級省略後還是超過 → 面板退回舊的 2dPig 圖（0.64.2 縮減後 80 人以內不會）
  expect(svg.includes('⚡')).toBe(false) // 退回的舊圖沒有 v2 的名牌記號、也不能點人
  expect(await ui.find({ key: 'person-c-0' })).toBeUndefined()
  expect(await ui.find({ type: 'Svg' })).toBeDefined() // 沒有報錯、照樣畫得出來
  console.log(`180 people: v2PanelSvg (after its own lite levels) ${full.svg.length}; panel drew ${svg.length} (${svg.includes('⚡') ? 'v2' : 'fallback'})`)
  await ui.unmount()
})

test('0.64.1 (advisor release condition), 0.65.10 numbers: with 180 people the panel falls back to the simple picture, says so on top, and the safety displays still show: auto-allow banner, "turn all off", change toast, log alerts', async ($, on) => {
  const s = fakeServer(on, { crowd: 179, /* 0.65.10：素材表變小，170 人剛好放得下（130,982），改 180 人才退回簡化畫面 */ extra: { autoAllow: { all: false, ids: ['c-3'] }, autoChanges: [], alerts: [{ id: 'a9', at: 1, text: 'access-log 被截短（900 → 12 bytes）' }] } })
  let ui = await mountFresh($, s)
  let t = await texts(ui)
  expect(t).toContain('人數太多（180 人），改用簡易畫面；點人和狀態卡暫時不能用。')
  expect(t).toContain('⚡ 自動允許中：同事3號很長的名牌')
  expect(await ui.find({ key: 'po-auto-off' })).toBeDefined()
  expect(t).toContain('⚠ access-log 被截短')
  expect(await ui.find({ key: 'po-alert-ok-a9' })).toBeDefined()
  expect(await ui.find({ key: 'person-c-0' })).toBeUndefined() // 簡易畫面點不到人
  // 有人用金鑰改了設定 → toast 照樣跳、最近變更照樣寫
  s.state.autoChanges = [{ at: 3_000_700, target: 'c-3', on: true, by: { via: 'key', exe: '/bin/zsh', parent: '/usr/bin/curl' } }]
  await s.clock.advance(2500); await ui.unmount(); ui = await $.ui.mount(DESK); await s.clock.advance(100); await ui.unmount(); ui = await $.ui.mount(DESK)
  t = await texts(ui)
  expect(s.toasts.some(x => x.includes('同事3號很長的名牌的自動允許被開啟（來源：金鑰 zsh（curl））'))).toBe(true)
  expect(t).toContain('最近變更：同事3號很長的名牌的自動允許被開啟')
  await ui.press({ key: 'po-auto-off' })
  expect(lastPost(s, '/auto-allow')).toEqual({ all: true, on: false })
  await ui.press({ key: 'po-alert-ok-a9' })
  expect(lastPost(s, '/alerts-ack')).toEqual({ id: 'a9' })
  await ui.unmount()
})

test('0.64.1: with few people there is no "too many people" line', async ($, on) => {
  const s = fakeServer(on)
  const ui = await mountReady($, s)
  expect(await texts(ui)).not.toContain('人數太多')
  await ui.unmount()
})

// ---------- 0.64.3 過渡期 srvCall：舊伺服器回 404／403 只把那個功能當沒有（新規矩） ----------
const stateCalls = (s: any) => s.calls.filter((c: any) => c.url.endsWith('/state.json')).length
/** 等 2.5 秒、重畫兩次：面板該再拿一次 /state.json */
const nextTick = async ($: any, s: any, ui: any) => { await s.clock.advance(2500); await ui.unmount(); ui = await $.ui.mount(DESK); await s.clock.advance(100); await ui.unmount(); return $.ui.mount(DESK) }
/** 等待端：tool.check 記一筆詢問，接著 PermissionRequest（測試裡沒有終端機，底層回 { fell: 1 }＝照常詢問） */
const waitingAsk = async ($: any, on: any) => {
  on('tool.check', () => ({ decision: 'ask' }) as any)
  on('classic.PermissionRequest', () => ({ fell: 1 }) as any)
  await $.tool.check({ tool: 'Bash', input: { command: 'ls' }, tool_use_id: 'toolu_1' })
  return $.classic.PermissionRequest({ tool_name: 'Bash', tool_input: { command: 'ls' }, permission_mode: 'default', permission_suggestions: [] })
}

test('0.64.3 waiting side: /auto-allow answers 404 (old server) → still asks as usual, even if the 404 body says on:true', async ($, on) => {
  const s = fakeServer(on, { statusOf: { '/auto-allow': 404 } })
  s.state.on = true // 舊伺服器的 404 頁面就算剛好有 on:true 也不算
  const got = await waitingAsk($ as any, on)
  expect(s.calls.some(c => c.url.includes('/auto-allow?id='))).toBe(true)
  expect(got).toEqual({ fell: 1 }) // 交回終端機照常詢問，沒有自動放行
})

test('0.64.3 waiting side: after /auto-allow got 404 the panel keeps polling /state.json and does not say the server is too old', async ($, on) => {
  const s = fakeServer(on, { statusOf: { '/auto-allow': 404 } })
  await waitingAsk($ as any, on)
  let ui = await mountReady($, s)
  const n = stateCalls(s)
  expect(n).toBeGreaterThan(0)
  ui = await nextTick($, s, ui)
  expect(stateCalls(s)).toBeGreaterThan(n)
  expect(await texts(ui)).not.toContain('伺服器版本太舊')
  expect(await ui.find({ key: 'person-s-1' })).toBeDefined() // 人還是照伺服器名冊畫
  await ui.unmount()
})

test('0.64.3 pressing ⚡ on an old server (404): the card says the feature is not there yet, the panel stays in server mode and keeps polling', async ($, on) => {
  const s = fakeServer(on, { statusOf: { '/auto-allow': 404 }, extra: { autoAllow: { all: false, ids: [] }, autoChanges: [] } })
  let ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-auto' })
  await ui.press({ key: 'pcard-confirm-ok' })
  expect(lastPost(s, '/auto-allow')).toEqual({ id: 's-1', on: true })
  expect(await texts(ui)).toContain('✗ 手機版伺服器還沒更新，這個功能還不能用')
  expect(s.toasts).toContain('手機版伺服器還沒更新，這個功能還不能用')
  const n = stateCalls(s)
  ui = await nextTick($, s, ui)
  expect(stateCalls(s)).toBeGreaterThan(n)
  const t = await texts(ui)
  expect(t).not.toContain('伺服器版本太舊')
  expect(t).toContain('測試模式：port 8782')
  expect(await ui.find({ key: 'person-s-1' })).toBeDefined()
  await ui.unmount()
})

test('0.64.3 an action answered 403 does not stop polling: /state.json is fetched again on the next tick', async ($, on) => {
  const s = fakeServer(on, { stuck: true, statusOf: { '/approve': 403 } })
  s.state.people[1].approvalInfo.nonce = 'nn-1'
  let ui = await mountReady($, s)
  await ui.press({ key: 'person-s-2' })
  await ui.press({ key: 'pcard-ap-0' })
  await ui.press({ key: 'pcard-confirm-ok' })
  expect(lastPost(s, '/approve')).toEqual({ id: 's-2', key: 'allow', nonce: 'nn-1' })
  const n = stateCalls(s)
  ui = await nextTick($, s, ui)
  expect(stateCalls(s)).toBeGreaterThan(n)
  expect(await ui.find({ key: 'person-s-2' })).toBeDefined()
  await ui.unmount()
})

test('0.65.1 agy python gone: the panel top shows the same line as the phone (only a yes/no from the server, never the interpreter path); gone when the server stops saying so', async ($, on) => {
  const s = fakeServer(on, { extra: { agyPyGone: true } })
  let ui = await mountReady($, s)
  const t = await texts(ui)
  expect(t).toContain('⚠ agy 外掛用的 Python 不見了（升級或移除過 Python），它的狀態不會再更新：請在電腦上重跑一次 python3 …/agy/agy_office.py install')
  expect(t).not.toContain('/Library/') // 面板只照布林畫固定的一句
  s.state.agyPyGone = 'yes' // 不是 true 的都不算
  await s.clock.advance(2500); await ui.unmount(); ui = await $.ui.mount(DESK); await s.clock.advance(100); await ui.unmount(); ui = await $.ui.mount(DESK)
  expect(await texts(ui)).not.toContain('Python 不見了')
  await ui.unmount()
})

// ---------- 0.65.2 🪑 桌子 pane ----------
const TABLE = { ...DESK, requestId: 'po-table', props: { ...DESK.props, title: '🪑 桌一' } } as any
const NOTE_SECRET = 'NOTE-SECRET-筆記內容', ASK_SECRET = 'ASK-SECRET-使用者交代'
const tableServer = (on: any, o: { statusOf?: Record<string, number>; noBoss?: boolean; sizes?: number[]; table?: Record<string, unknown>; posts?: Record<string, (b: any) => unknown> } = {}) => {
  const posted: { path: string; body: any }[] = []
  const post = (path: string, f: (b: any) => unknown) => (b: any) => { posted.push({ path, body: b }); return f(b) }
  const s = fakeServer(on, {
    statusOf: o.statusOf,
    extra: { tableSizes: o.sizes ?? [4, 8], tables: [{ id: 1, name: '桌一', size: 8, teamName: '甲團隊', status: '2 人', members: ['t-a', 't-b', 't-c'], collab: '~/work', ...(o.table ?? {}) }] },
    posts: {
      '/tables': post('/tables', b => b.op === 'edit' && b.size === 4 && !b.force ? { ok: false, confirm: true, moving: ['丙', '丁'], text: '改成 4 人座，丙、丁 會移出這桌（改坐別處）。再按一次確定' } : { ok: true, text: b.op === 'delete' ? '刪掉了「桌一」' : '改好了：桌一' }),
      '/table-say': post('/table-say', () => ({ ok: true, text: '送給 3 位' })),
      '/table-boss': post('/table-boss', () => ({ ok: true, text: '乙 升主管了' })),
      '/table-reply': post('/table-reply', b => ({ ok: true, text: `回給 ${b.ids.length} 位了`, sent: b.ids })),
      '/table-note': post('/table-note', () => ({ ok: true, text: '記進交代、傳給 甲甲 了' })),
      '/table-notes.json': post('/table-notes.json', () => ({ ok: true, id: 1, label: '桌一', dir: '~/work/.claude/office', hasBoss: true,
        decide: [{ text: `要不要含運費 ${NOTE_SECRET}`, where: 'collab.md' }], asks: [`11-27 09:30 ${ASK_SECRET}`],
        tasks: { active: [{ title: '報價單', progress: '1／3 完成', parts: [{ n: 1, who: '乙乙', what: '查價', stateZh: '完成' }, { n: 2, who: '丙丙', what: '寫報價', stateZh: '進行中' }] }], done: [{}] },
        auto: [{ plate: '甲甲', doing: '閒著' }], progress: [{ plate: '乙乙', head: '11-27 10:00 乙乙', text: '- 做完：初稿' }],
        bossPart: { scope: '報價與合約', parts: [{ title: '目標', text: '週五前交報價' }] } })),
      '/table-team': post('/table-team', b => b.op === 'preview' ? { ok: true, text: '', ver: 'v1', boss: '甲甲', team: '甲甲', members: ['乙乙', '丙丙'], dir: '~/work/.claude/office', notify: 3, again: false } : { ok: true, text: '設成一組了：登記 3 位、通知 3 位' }),
      ...(o.posts ?? {}),
    },
  })
  const boss = o.noBoss ? 'staff' : 'manager'
  s.state.people.push(
    { id: 't-a', plate: '甲甲', name: 'a', mode: 'idle', modeText: '閒著', role: boss, seat: 't1.0', caps: { interrupt: true } },
    { id: 't-b', plate: '乙乙', name: 'b', mode: 'typing', modeText: '正在寫', role: 'staff', seat: 't1.1', caps: { interrupt: true } },
    { id: 't-c', plate: '丙丙', name: 'c', mode: 'idle', modeText: '閒著', role: 'staff', seat: 't1.2', kind: 'codex', caps: { interrupt: true } },
  )
  return { ...s, posted }
}
const openTable = async ($: any, s: any) => {
  const ui = await mountReady($, s)
  await ui.press({ key: 'table-1' })
  await s.clock.advance(50)
  expect(s.opened).toContain('po-table')
  return ui
}
const labels = async (ui: any) => (await ui.findAll({ type: 'Button' } as any)).map((b: any) => b.props?.label ?? '')

test('0.65.2 table pane: pressing the table plate opens a pane (server on); members, the size buttons come from the server tableSizes — only 4 and 8 even when an old server still sends 2, 6, 10, 12 (tables are 4 or 8 only), table chat section', async ($, on) => {
  const s = tableServer(on, { sizes: [2, 4, 6, 8, 10, 12] })
  const ui = await openTable($, s)
  const tp = await $.ui.mount(TABLE)
  const t = await texts(tp)
  expect(t).toContain('桌一')
  expect(t).toContain('團隊：甲團隊')
  expect(t).toContain('同桌名單（3／8）')
  expect(t).toContain('💬 聊天室')
  const b = await labels(tp)
  expect(b).toContain('★ 甲甲　閒著')
  expect(b).toContain('4 人')
  expect(b).toContain('● 8 人')
  for (const n of [2, 6, 10, 12]) expect(b.some((l: string) => l.includes(`${n} 人`))).toBe(false) // 舊伺服器還送 2、6：選單只列 4、8
  expect(b).not.toContain('升主管') // 有主管的桌不給升
  await tp.unmount(); await ui.unmount()
})

test('0.65.2 table pane, shrink is two-step: the first press never sends force and shows who would move; only a second press of the same size sends force; another size cancels it', async ($, on) => {
  const s = tableServer(on)
  const ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  await tp.press({ key: 'tp-size-4' })
  expect(s.posted.at(-1)).toEqual({ path: '/tables', body: { op: 'edit', id: 1, size: 4 } }) // 第一次一定不帶 force
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  expect(await labels(tp)).toContain('再按一次確定改成 4 人（會移出：丙、丁）')
  expect(await texts(tp)).toContain('⚠ 改成 4 人座，丙、丁 會移出這桌')
  expect((await tp.findAll({ type: 'Text' } as any)).find((x: any) => String(x.text).startsWith('⚠ 改成'))?.props.color).toBe('yellow') // 是問題，不是錯誤
  // 按別的人數：確認作廢，也不帶 force
  await tp.press({ key: 'tp-size-8' })
  expect(s.posted.at(-1)!.body).toEqual({ op: 'edit', id: 1, size: 8 })
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  expect((await labels(tp)).some((l: string) => l.startsWith('再按一次確定改成'))).toBe(false)
  // 再來一次：第一次不帶、第二次帶 force
  await tp.press({ key: 'tp-size-4' })
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  await tp.press({ key: 'tp-size-4' })
  expect(s.posted.filter(p => p.path === '/tables').map(p => p.body.force ?? false)).toEqual([false, false, false, true])
  await tp.unmount(); await ui.unmount()
})

test('0.65.2 table pane: delete is two-step and names the table; promote is two-step; table message, rename and collab go to the existing endpoints', async ($, on) => {
  const s = tableServer(on, { noBoss: true })
  const ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  // 升主管：Codex 不能升
  expect(await texts(tp)).toContain('主管只能是 Claude')
  await tp.press({ key: 'tp-boss-t-b' })
  expect(s.posted.some(p => p.path === '/table-boss')).toBe(false)
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  expect(await labels(tp)).toContain('確定升 乙乙？')
  await tp.press({ key: 'tp-boss-t-b' })
  expect(s.posted.at(-1)).toEqual({ path: '/table-boss', body: { table: 1, id: 't-b' } })
  // 整桌傳話
  await tp.input({ key: 'tp-say-0', text: '大家回報進度' } as any)
  expect(s.posted.at(-1)).toEqual({ path: '/table-say', body: { table: 1, text: '大家回報進度' } })
  // 改名、協作資料夾
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  await tp.input({ key: 'tp-name-1', text: '新名字' } as any)
  expect(s.posted.at(-1)).toEqual({ path: '/tables', body: { op: 'edit', id: 1, name: '新名字' } })
  await tp.input({ key: 'tp-collab-1', text: '' } as any)
  expect(s.posted.at(-1)).toEqual({ path: '/tables', body: { op: 'edit', id: 1, collab: '' } })
  // 刪除：第一次只換字（寫出桌名），第二次才送；同時只留一個待確認（先按改小，再按刪除 → 改小的確認作廢）
  await tp.press({ key: 'tp-size-4' })
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  const n = s.posted.length
  await tp.press({ key: 'tp-del' })
  expect(s.posted.length).toBe(n)
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  expect(await labels(tp)).toContain('再按一次確定刪除「桌一」（坐在這裡的人會改坐別處）')
  expect((await labels(tp)).some((l: string) => l.startsWith('再按一次確定改成'))).toBe(false)
  await tp.press({ key: 'tp-del' })
  expect(s.posted.at(-1)).toEqual({ path: '/tables', body: { op: 'delete', id: 1, force: true } })
  for (const x of [...s.toasts, ...s.logs]) expect(x).not.toContain('SECRET-REPLY')
  await tp.unmount(); await ui.unmount()
})

test('0.65.2 table pane: an old server (404) turns only that section off; closing the pane stops its polling', async ($, on) => {
  const s = tableServer(on, { statusOf: { '/table-say': 404 } })
  let ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  await tp.input({ key: 'tp-say-0', text: 'hi' } as any)
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  const t = await texts(tp)
  expect(t).toContain('這個功能還不能用')
  expect(await tp.find({ key: 'tp-say-0' } as any)).toBeFalsy() // 這一節當成沒有
  expect((await labels(tp)).some((l: string) => l === '刪除這張桌子')).toBe(true) // 其他節照舊
  expect(t).not.toContain('伺服器版本太舊') // 不改全域連線狀態
  await tp.press({ key: 'tp-close' })
  await tp.unmount(); await ui.unmount()
  // 面板也關了：桌子 pane 關掉後不再拿 /state.json
  const before = s.calls.filter(c => c.url.includes('/state.json')).length
  await s.clock.advance(10_000)
  expect(s.calls.filter(c => c.url.includes('/state.json')).length).toBe(before)
})

// ---------- 0.65.3 桌子 pane 後半 ----------
const getsOf = (s: any, path: string) => s.calls.filter((c: any) => c.url.includes(path) && c.method !== 'POST')
const remount = async ($: any, tp: any) => { await tp.unmount(); return $.ui.mount(TABLE) }
/** 面板的 2 秒 tick：測試裡 clock.every 沒有接上，靠主面板重畫補拿（register 的 lastTickAt），等 2.1 秒重畫一次＝一次 tick */
const tick = async ($: any, s: any, ui: any) => { await s.clock.advance(2100); await ui.unmount(); const u = await $.ui.mount(DESK); await s.clock.advance(10); return u }

test('0.65.3 shrink with expect: the second press carries the ids from the first confirm; a new confirm (someone sat down in between) swaps the label and is not taken as success; the third press carries the new ids', async ($, on) => {
  let n = 0
  const s = tableServer(on, { posts: { '/tables': (b: any) => {
    s.posted.push({ path: '/tables', body: b }); n += 1
    if (n === 1) return { ok: false, confirm: true, moving: ['丙丙'], movingIds: ['t-c'], text: '改成 4 人座，丙丙 會移出這桌（改坐別處）。再按一次確定' }
    if (n === 2) return { ok: false, confirm: true, moving: ['乙乙', '丙丙'], movingIds: ['t-b', 't-c'], text: '名單變了：改成 4 人座，乙乙、丙丙 會移出這桌（改坐別處）。再按一次確定' }
    return { ok: true, text: '改好了：桌一（4 人）；乙乙、丙丙 已移出，會改坐別處' }
  } } })
  const ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  await tp.press({ key: 'tp-size-4' })
  expect(s.posted.at(-1)!.body).toEqual({ op: 'edit', id: 1, size: 4 })
  tp = await remount($, tp)
  await tp.press({ key: 'tp-size-4' })
  expect(s.posted.at(-1)!.body).toEqual({ op: 'edit', id: 1, size: 4, force: true, expect: ['t-c'] })
  tp = await remount($, tp)
  expect(await labels(tp)).toContain('再按一次確定改成 4 人（會移出：乙乙、丙丙）')
  expect(await texts(tp)).toContain('⚠ 名單變了：改成 4 人座')
  expect(await texts(tp)).not.toContain('✓')
  await tp.press({ key: 'tp-size-4' })
  expect(s.posted.at(-1)!.body).toEqual({ op: 'edit', id: 1, size: 4, force: true, expect: ['t-b', 't-c'] })
  tp = await remount($, tp)
  expect(await texts(tp)).toContain('✓ 改好了：桌一（4 人）')
  expect((await labels(tp)).some((l: string) => l.startsWith('再按一次確定改成'))).toBe(false)
  await tp.unmount(); await ui.unmount()
})

test('0.65.3 no boss: a red warning on top when the server says noBoss; none otherwise; team-up is greyed with the reason', async ($, on) => {
  const s = tableServer(on, { noBoss: true, table: { noBoss: true } })
  const ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  const w = (await tp.findAll({ type: 'Text' } as any)).find((x: any) => String(x.text).startsWith('⚠ 缺主管'))
  expect(w?.text).toBe('⚠ 缺主管：這桌 3 人沒有主管。請挑一位升主管，同桌其他人會掛到他底下。')
  expect(w?.props.color).toBe('red')
  expect(await texts(tp)).toContain('設成一組：先指定主管（同桌名單按「升主管」）')
  expect(await tp.find({ key: 'tp-team' } as any)).toBeFalsy()
  delete s.state.tables[0].noBoss
  await s.clock.advance(2500); await ui.unmount(); const ui2 = await mountReady($, s)
  tp = await remount($, tp)
  expect(await texts(tp)).not.toContain('缺主管')
  // 兩位主管：也灰掉，寫原因
  s.state.people.find((p: any) => p.id === 't-a').role = 'manager'; s.state.people.find((p: any) => p.id === 't-b').role = 'manager'
  await s.clock.advance(2500); await ui2.unmount(); const ui3 = await mountReady($, s)
  tp = await remount($, tp)
  expect(await texts(tp)).toContain('設成一組：這桌有 2 位主管，先降一位')
  await tp.unmount(); await ui3.unmount()
})

test('0.65.3 waiting for you: one card each (longest wait first, last words 3 lines then expand), reply box and the two phone quick buttons; replied go to the bottom as 已回; someone stuck on an approval gets only a hint, no quick buttons; nothing of what they said reaches toast or log', async ($, on) => {
  const s = tableServer(on)
  const b = s.state.people.find((p: any) => p.id === 't-b'), c = s.state.people.find((p: any) => p.id === 't-c'), a = s.state.people.find((p: any) => p.id === 't-a')
  Object.assign(b, { mode: 'waiting', since: 3_000_000 - 5 * 60e3, reply: { text: `第一行\n第二行\n第三行\n第四行 ${SECRET}` } })
  Object.assign(a, { mode: 'waiting', since: 3_000_000 - 9 * 60e3, reply: { text: '要繼續嗎' } })
  Object.assign(c, { mode: 'waiting', since: 3_000_000 - 2 * 60e3, approval: 'Bash' })
  const ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  expect(await texts(tp)).toContain('⏰ 回覆等你的人（3）')
  const L = await labels(tp)
  const ia = L.findIndex((l: string) => l.startsWith('甲甲　等了')), ib = L.findIndex((l: string) => l.startsWith('乙乙　等了'))
  expect(ia).toBeGreaterThanOrEqual(0); expect(ib).toBeGreaterThan(ia) // 等最久的在上
  expect(L).toContain('甲甲　等了 9 分鐘')
  expect(L).toContain('第一行\n第二行\n第三行 ▸ 展開')
  expect(L.filter((l: string) => l === '繼續').length).toBe(2)
  expect(L.filter((l: string) => l === '照你建議的').length).toBe(2)
  expect(L.some((l: string) => l.startsWith('⚠ 丙丙・Bash：卡在允許，到他的狀態卡看'))).toBe(true)
  expect(await tp.find({ key: 'tp-rq-t-c-0' } as any)).toBeFalsy() // 卡在允許：沒有快捷鍵
  expect(await tp.find({ key: 'tp-r-t-c-0' } as any)).toBeFalsy()
  // 展開全文
  await tp.press({ key: 'tp-ws-t-b' })
  tp = await remount($, tp)
  expect((await labels(tp)).some((l: string) => l.includes(SECRET))).toBe(true)
  // 快捷鍵：送固定的字，只給這一位
  await tp.press({ key: 'tp-rq-t-a-1' })
  expect(s.posted.at(-1)).toEqual({ path: '/table-reply', body: { table: 1, ids: ['t-a'], text: '照你建議的' } })
  tp = await remount($, tp)
  expect(await texts(tp)).toContain('甲甲　已回')
  expect(await tp.find({ key: 'tp-rq-t-a-0' } as any)).toBeFalsy()
  // 輸入框送出
  expect(await tp.find({ key: 'tp-r-t-b-0' } as any)).toBeTruthy() // 回甲甲不換乙乙的框（打到一半的字不清）
  await tp.input({ key: 'tp-r-t-b-0', text: `REPLY-SECRET 就照這樣做` } as any)
  expect(s.posted.at(-1)).toEqual({ path: '/table-reply', body: { table: 1, ids: ['t-b'], text: 'REPLY-SECRET 就照這樣做' } })
  tp = await remount($, tp)
  expect(await texts(tp)).toContain('乙乙　已回')
  for (const x of [...s.toasts, ...s.logs]) { expect(x).not.toContain('REPLY-SECRET'); expect(x).not.toContain(SECRET); expect(x).not.toContain('照你建議的'); expect(x).not.toContain('要繼續嗎') }
  await tp.unmount(); await ui.unmount()
})

test('0.65.3 shared notes: fetched only after pressing; decide first with its count; refreshed every other panel tick while open, never remounting the ask box; stops when closed; 交代 goes to /table-note; notes never reach toast or log', async ($, on) => {
  const s = tableServer(on, { table: { decide: 1, tasks: 1 } })
  let ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  expect(getsOf(s, '/table-notes.json').length).toBe(0)
  expect(await labels(tp)).toContain('▸ 📒 共用筆記（待你決定 1）・進行中的任務 1 件')
  await tp.press({ key: 'tp-notes' })
  expect(getsOf(s, '/table-notes.json').map((c: any) => new URL(c.url).search)).toEqual(['?table=1'])
  tp = await remount($, tp)
  const t = await texts(tp)
  expect(t.indexOf('待你決定（1）')).toBeLessThan(t.indexOf('使用者交代'))
  expect(t).toContain(`⚠ 要不要含運費 ${NOTE_SECRET}（細節：collab.md）`)
  expect(t).toContain(ASK_SECRET)
  expect(t).toContain('■ 報價單　1／3 完成\n  1. 乙乙：查價（完成）')
  expect(t).toContain('已完成 1 件')
  expect(t).toContain('範圍：報價與合約')
  expect(await tp.find({ key: 'tp-ask-0' } as any)).toBeTruthy()
  // 開著：panelTick（2 秒）隔一次拿一次
  const g0 = getsOf(s, '/table-notes.json').length
  for (let i = 0; i < 4; i++) ui = await tick($, s, ui)
  const g1 = getsOf(s, '/table-notes.json').length
  expect(g1 - g0).toBe(2)
  tp = await remount($, tp)
  expect(await tp.find({ key: 'tp-ask-0' } as any)).toBeTruthy() // 更新不換輸入框（不蓋掉正在打的字）
  // 交代
  await tp.input({ key: 'tp-ask-0', text: 'ASK-NEW-SECRET 先做報價' } as any)
  expect(s.posted.filter(p => p.path === '/table-note').at(-1)!.body).toEqual({ table: 1, text: 'ASK-NEW-SECRET 先做報價' })
  tp = await remount($, tp)
  expect(await tp.find({ key: 'tp-ask-1' } as any)).toBeTruthy() // 送成功才清空
  // 收起來：不再拿
  await tp.press({ key: 'tp-notes' })
  const g2 = getsOf(s, '/table-notes.json').length
  for (let i = 0; i < 4; i++) ui = await tick($, s, ui)
  expect(getsOf(s, '/table-notes.json').length).toBe(g2)
  for (const x of [...s.toasts, ...s.logs]) for (const k of [NOTE_SECRET, ASK_SECRET, 'ASK-NEW-SECRET', '週五前交報價', '初稿']) expect(x).not.toContain(k)
  // pane 關了也停
  await tp.press({ key: 'tp-notes' })
  await tp.press({ key: 'tp-close' })
  const g3 = getsOf(s, '/table-notes.json').length
  for (let i = 0; i < 4; i++) ui = await tick($, s, ui)
  expect(getsOf(s, '/table-notes.json').length).toBe(g3)
  await tp.unmount(); await ui.unmount()
})

test('0.65.3 team-up: preview first (confirm card, nothing applied), OK sends go with the preview ver, a stale ver fetches the preview again; cancel sends nothing; the four phone wordings', async ($, on) => {
  let goes = 0
  const s = tableServer(on, { posts: { '/table-team': (b: any) => {
    s.posted.push({ path: '/table-team', body: b })
    if (b.op === 'preview') return { ok: true, text: '', ver: `v${s.posted.filter(p => p.path === '/table-team' && p.body.op === 'preview').length}`, boss: '甲甲', members: ['乙乙', '丙丙'], dir: '~/work/.claude/office', notify: 3, again: false }
    goes += 1
    return goes === 1 ? { ok: false, text: '桌上有變動（人、主管或協作資料夾），請重看確認卡' } : { ok: true, text: '設成一組了' }
  } } })
  let ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  expect(await labels(tp)).toContain('設成一組（主管 甲甲、成員 2 位：登記身分、建協作紀錄、通知每個人）')
  await tp.press({ key: 'tp-team' })
  expect(s.posted.at(-1)!.body).toEqual({ table: 1, op: 'preview' })
  tp = await remount($, tp)
  let t = await texts(tp)
  expect(t).toContain('1. 登記身分：甲甲 登記成主管；乙乙、丙丙 掛到他底下')
  expect(t).toContain('2. 協作紀錄：~/work/.claude/office/collab.md')
  expect(t).toContain('3. 通知：傳訊息給 3 位')
  // 取消：什麼都不送
  const n = s.posted.length
  await tp.press({ key: 'tp-team-no2' })
  expect(s.posted.length).toBe(n)
  tp = await remount($, tp)
  expect(await texts(tp)).not.toContain('會做這三件事')
  // 再來：確定 → go 帶 ver；ver 過期 → 自動重拿 preview，卡片換新 ver
  await tp.press({ key: 'tp-team' })
  tp = await remount($, tp)
  await tp.press({ key: 'tp-team-go' })
  expect(s.posted.filter(p => p.path === '/table-team').map(p => [p.body.op, p.body.ver ?? null])).toEqual([['preview', null], ['preview', null], ['go', 'v2'], ['preview', null]])
  tp = await remount($, tp)
  t = await texts(tp)
  expect(t).toContain('會做這三件事')
  expect(t).toContain('請重看確認卡')
  await tp.press({ key: 'tp-team-go' })
  expect(s.posted.at(-1)!.body).toEqual({ table: 1, op: 'go', ver: 'v3' })
  tp = await remount($, tp)
  expect(await texts(tp)).toContain('✓ 設成一組了')
  expect(await texts(tp)).not.toContain('會做這三件事')
  // 四種字
  for (const [extra, want] of [[{ grouped: true }, '已成組（再按會重新登記，已通知過的不再通知）'], [{ grouped: true, groupUnreg: 1, groupUnnotified: 2 }, '已成組・1 位未登記・2 位未通知（按這裡補登記、補通知）'], [{ groupPartial: true, groupUnnotified: 1 }, '設成一組（上次沒做完：1 位未通知；再做一次，已完成的不重複）']] as const) {
    Object.assign(s.state.tables[0], { grouped: undefined, groupPartial: undefined, groupUnreg: undefined, groupUnnotified: undefined }, extra)
    ui = await tick($, s, ui)
    tp = await remount($, tp)
    expect(await labels(tp)).toContain(want)
  }
  await tp.unmount(); await ui.unmount()
})

test('0.65.3 old server: /table-notes.json, /table-reply and /table-team answering 404 turn off only their own section', async ($, on) => {
  const s = tableServer(on, { statusOf: { '/table-notes.json': 404, '/table-reply': 404, '/table-team': 404 } })
  Object.assign(s.state.people.find((p: any) => p.id === 't-b'), { mode: 'waiting', since: 2_900_000, reply: { text: 'hi' } })
  const ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  await tp.press({ key: 'tp-notes' })
  await tp.press({ key: 'tp-rq-t-b-0' })
  await tp.press({ key: 'tp-team' })
  tp = await remount($, tp)
  expect(await tp.find({ key: 'tp-notes' } as any)).toBeFalsy()
  expect(await tp.find({ key: 'tp-rq-t-b-0' } as any)).toBeFalsy()
  expect(await tp.find({ key: 'tp-team' } as any)).toBeFalsy()
  expect((await texts(tp)).split('這個功能還不能用').length - 1).toBeGreaterThanOrEqual(3)
  expect(await labels(tp)).toContain('刪除這張桌子') // 其他節照舊
  expect(await texts(tp)).not.toContain('伺服器版本太舊')
  await tp.unmount(); await ui.unmount()
})

// ---------- 2026-11-27 開會拿掉 ----------
test('meeting removed: even if an old server still sends meeting on a table or a person, the panel plate never says 開會中 and no bubble is drawn', async ($, on) => {
  const s = tableServer(on, { table: { meeting: '舊伺服器的會', meetingId: 'm1' } })
  s.state.people.find((p: any) => p.id === 't-a').meeting = true
  const ui = await mountReady($, s)
  const svg = String(((await ui.find({ type: 'Svg' } as any)) as any)?.props?.source ?? '')
  expect(svg.length).toBeGreaterThan(1000)
  expect(svg).not.toContain('開會中')
  expect(svg).not.toContain('舊伺服器的會')
  await ui.unmount()
})

// ---------- 重畫清單第 4 項：設定同一頁（電腦這版只重排權限、自動允許） ----------
test('settings on one page (desktop): the card shows the same section titles as the phone, in order — ⚙ 設定, 模型與用量 (智力與模式 before 0.66.1) above the permission Select, 自動允許 above the ⚡ toggle', async ($, on) => {
  const s = fakeServer(on, { extra: { perms: [{ v: 'auto', name: '自動' }, { v: 'default', name: '手動' }], codexPerms: [], autoAllow: { all: false, ids: [] }, autoChanges: [] } })
  s.state.people[0].can = { perm: true }; s.state.people[0].perm = 'default'
  const ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  const t = await texts(ui)
  const at = (x: string) => t.indexOf(x)
  expect(at('⚙ 設定')).toBeGreaterThan(-1)
  expect(at('⚙ 設定')).toBeLessThan(at('模型與用量'))
  expect(at('模型與用量')).toBeLessThan(at('自動允許（電腦版才有'))
  expect(t).not.toContain('智力與模式')
  expect(await ui.find({ key: 'pcard-cfgsum' } as any)).toBeTruthy()
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：模型與用量平常收成一顆按鈕
  expect(await ui.find({ key: 'pcard-pv-auto' } as any)).toBeTruthy()
  expect(await ui.find({ key: 'pcard-auto' } as any)).toBeTruthy()
  for (const x of ['整理記憶', '清空重來', '解雇']) expect(t).not.toContain(x) // 這版不補功能（顧問裁示 1）
  await ui.unmount()
})

test('settings three columns (user sketch 11/27, desktop card): 模型｜投入｜模式 side by side; each model has its tier label (國小生…博士後⚠); efforts highest first; modes 自動 first and 手動 last; only the mode column is pressable when the server says model and effort cannot change', async ($, on) => {
  const s = fakeServer(on, { extra: {
    perms: [{ v: 'auto', name: '自動' }, { v: 'default', name: '手動' }, { v: 'acceptEdits', name: '接受編輯' }, { v: 'plan', name: '規劃' }], codexPerms: [],
    models: { fable: 'Fable 5.2', opus: 'Opus 5.5', sonnet: 'Sonnet 5.5', haiku: 'Haiku 5.5' },
    efforts: [{ v: 'low', name: '低' }, { v: 'medium', name: '中' }, { v: 'high', name: '高' }, { v: 'xhigh', name: '很高' }, { v: 'max', name: '最高' }],
    autoAllow: { all: false, ids: [] }, autoChanges: [] } })
  Object.assign(s.state.people[0], { can: { perm: true }, perm: 'plan', model: 'Opus 5.5', effort: 'high' })
  const ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  // 0.66.1：收著時只有一顆按鈕寫目前設定（使用者例：「Opus 5.5・高・手動 ▾」），沒有三欄
  expect(await labels(ui)).toContain('Opus 5.5・高・規劃 ▾')
  expect(await ui.find({ key: 'pcard-c3m-b' } as any)).toBeFalsy()
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：模型與用量平常收成一顆按鈕
  expect(await labels(ui)).toContain('Opus 5.5・高・規劃 ▴')
  const t = await texts(ui)
  const order = (xs: string[]) => xs.map(x => t.indexOf(x))
  const inc = (a: number[]) => a.every((v, i) => v > -1 && (i === 0 || v > a[i - 1]))
  expect(inc(order(['  Fable 5.2', '✓ Opus 5.5', '  Sonnet 5.5', '  Haiku 5.5']))).toBe(true)
  expect(inc(order(['｜博士後⚠', '｜大學生', '｜高中生', '｜國小生']))).toBe(true) // 程度標籤另一欄：分隔線上下一直線（使用者 11/27 回饋）
  const heights = await Promise.all(['pcard-c3m-b', 'pcard-c3t-b', 'pcard-c3e-b', 'pcard-c3p-b'].map(async k => (await ui.find({ key: k } as any))?.props?.height))
  expect(new Set(heights)).toEqual(new Set([5])) // 三欄同高（投入 5 格最多）
  expect(inc(order(['  最高', '  很高', '✓ 高', '  中', '  低']))).toBe(true)
  expect(t).not.toContain('請到手機換') // pc-model-effort：拿掉；不能換時寫原因（這裡 can 沒有 model、effort）
  expect(t).toContain('這位現在不能從電腦換')
  expect((await labels(ui)).filter((l: string) => ['自動', '接受編輯', '✓ 規劃', '手動'].includes(l))).toEqual(['自動', '接受編輯', '✓ 規劃', '手動'])
  for (const v of ['fable', 'opus', 'high']) expect((await ui.findAll({ type: 'Button' } as any)).some((b: any) => String(b.key ?? '').includes(v))).toBe(false) // 模型、投入不是按鈕
  await ui.unmount()
})

test('0.66.1 (tester point 1): closing the card folds 模型與用量 again — reopening the same person shows only the button, not the three columns', async ($, on) => {
  const s = fakeServer(on, { extra: { perms: [{ v: 'auto', name: '自動' }, { v: 'default', name: '手動' }], codexPerms: [] } })
  s.state.people[0].can = { perm: true }; s.state.people[0].perm = 'default'
  const ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-cfgsum' })
  expect(await ui.find({ key: 'pcard-pv-auto' } as any)).toBeTruthy()
  await ui.press({ key: 'pcard-close' })
  await ui.press({ key: 'person-s-1' })
  expect(await ui.find({ key: 'pcard-cfgsum' } as any)).toBeTruthy()
  expect(await ui.find({ key: 'pcard-pv-auto' } as any)).toBeFalsy()
  expect(await labels(ui)).toContain('手動 ▾')
  await ui.unmount()
})

// ---------- pc-model-effort：電腦狀態卡換模型、投入程度（顧問裁示 2026-11-27） ----------
const CFG_EXTRA = {
  perms: [{ v: 'auto', name: '自動' }, { v: 'default', name: '手動' }], codexPerms: [{ v: 'auto', name: '自動' }],
  models: { fable: 'Fable 5.2', opus: 'Opus 5.5', sonnet: 'Sonnet 5.5', haiku: 'Haiku 5.5' },
  efforts: [{ v: 'low', name: '低' }, { v: 'medium', name: '中' }, { v: 'high', name: '高' }, { v: 'xhigh', name: '很高' }, { v: 'max', name: '最高' }],
  codexModels: [{ slug: 'gpt-a', name: 'GPT-A' }], codexEfforts: [{ v: 'minimal', name: '最少' }, { v: 'low', name: '低' }, { v: 'high', name: '高' }],
  autoAllow: { all: false, ids: [] }, autoChanges: [] }
const cfgServer = (on: any, o: { hang?: string[]; statusOf?: Record<string, number> } = {}) => {
  const s = fakeServer(on, { extra: CFG_EXTRA, hang: o.hang, statusOf: o.statusOf, posts: { '/model': () => ({ ok: true, text: '換好了：Fable' }), '/effort': () => ({ ok: true, text: '投入程度換好了' }) } })
  Object.assign(s.state.people[0], { can: { model: true, effort: true, perm: true }, perm: 'default', model: 'Opus 5.5', effort: 'high' })
  return s
}
const refreshCard = async ($: any, s: any, ui: any) => { await s.clock.advance(2500); await ui.unmount(); ui = await $.ui.mount(DESK); await s.clock.advance(100); await ui.unmount(); return await $.ui.mount(DESK) }

test('pc-model-effort: a Claude who can switch has model and effort buttons; Fable asks first with ⚠ 最貴; nothing is sent before 確定; then /model and /effort with only id and the value, carrying the key; no 請到手機換', async ($, on) => {
  const s = cfgServer(on)
  const ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：模型與用量平常收成一顆按鈕
  expect(await texts(ui)).not.toContain('請到手機換')
  expect(await ui.find({ key: 'pcard-mv-opus' } as any)).toBeFalsy() // 目前的那個不是按鈕
  await ui.press({ key: 'pcard-mv-fable' })
  const t = await texts(ui)
  expect(t).toContain('確認：把 甲 的模型從 Opus 5.5 換成 Fable 5.2')
  expect(t).toContain('⚠ 最貴')
  expect(lastPost(s, '/model')).toBeUndefined()
  await ui.press({ key: 'pcard-confirm-ok' })
  await s.clock.advance(10)
  expect(lastPost(s, '/model')).toEqual({ id: 's-1', model: 'fable' })
  expect([...s.calls].reverse().find(c => c.url.endsWith('/model'))!.key).toBe(KEY)
  expect(await ui.find({ key: 'pcard-ev-max' } as any)).toBeFalsy() // 0.66.1：伺服器回了就收起選單
  await ui.press({ key: 'pcard-cfgsum' })
  await ui.press({ key: 'pcard-ev-max' })
  expect(await texts(ui)).toContain('確認：把 甲 的投入程度從 高 換成 最高')
  expect(await texts(ui)).not.toContain('⚠ 最貴')
  await ui.press({ key: 'pcard-confirm-ok' })
  await s.clock.advance(10)
  expect(lastPost(s, '/effort')).toEqual({ id: 's-1', effort: 'max' })
  expect(s.toasts).toContain('換好了：Fable') // toast 只放伺服器回的短句
  expect(s.toasts).toContain('投入程度換好了')
  for (const x of [...s.toasts, ...s.logs]) expect(x).not.toContain('SECRET-REPLY')
  await ui.unmount()
})

test('pc-model-effort: while one is being confirmed every button in the three columns is off and 確認中… shows; after 30 s with no answer they come back with 沒有回應，請看狀態再試', async ($, on) => {
  const s = cfgServer(on, { hang: ['/model'] })
  let ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：模型與用量平常收成一顆按鈕
  await ui.press({ key: 'pcard-mv-sonnet' })
  await ui.press({ key: 'pcard-confirm-ok' })
  await s.clock.advance(10); await ui.unmount(); ui = await $.ui.mount(DESK)
  expect(await texts(ui)).toContain('確認中…')
  const keys = (await ui.findAll({ type: 'Button' } as any)).map((b: any) => String(b.key ?? ''))
  expect(keys.some(k => /^pcard-(mv|ev|pv)-/.test(k))).toBe(false)
  for (let i = 0; i < 29; i++) { await s.clock.advance(1_000); await ui.unmount(); ui = await $.ui.mount(DESK) } // 測試裡 clock.every 沒接：靠重畫拿名冊，卡片才不會因名冊過期收起
  expect(await texts(ui)).toContain('確認中…')
  await s.clock.advance(1_100); await ui.unmount(); ui = await $.ui.mount(DESK); await s.clock.advance(10); await ui.unmount(); ui = await $.ui.mount(DESK)
  const t = await texts(ui)
  expect(t).not.toContain('確認中…')
  expect(t).toContain('沒有回應，請看狀態再試')
  expect(s.toasts).toContain('沒有回應，請看狀態再試')
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：逾時也收起，再按一次展開
  expect(await ui.find({ key: 'pcard-mv-sonnet' } as any)).toBeTruthy()
  await ui.unmount()
})

test('pc-model-effort: the confirm card is only on screen — if the server says he can no longer switch, or a switch is under way, 確定 sends nothing and says why', async ($, on) => {
  const s = cfgServer(on)
  let ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：模型與用量平常收成一顆按鈕
  await ui.press({ key: 'pcard-mv-haiku' })
  Object.assign(s.state.people[0], { can: { model: false, effort: true, perm: true }, why: { model: '要先 /reload-plugins' } })
  ui = await refreshCard($, s, ui)
  await ui.press({ key: 'pcard-confirm-ok' })
  expect(lastPost(s, '/model')).toBeUndefined()
  expect(await texts(ui)).toContain('要先 /reload-plugins')
  await ui.press({ key: 'pcard-ev-low' })
  Object.assign(s.state.people[0], { effortSwitching: 'max' })
  ui = await refreshCard($, s, ui)
  expect((await labels(ui)).some((l: string) => l.startsWith('投入程度切換中 → 最高'))).toBe(true) // 0.66.1：切換中寫在那顆按鈕上
  await ui.press({ key: 'pcard-confirm-ok' })
  expect(lastPost(s, '/effort')).toBeUndefined()
  expect(await texts(ui)).toContain('還在切換中，等切好再試')
  await ui.unmount()
})

test('pc-model-effort: who cannot switch is greyed with the server reason — agy, a Codex in the App, an old server without can (no guessing); a tmux Codex lists codexModels and only its own effort levels', async ($, on) => {
  const s = cfgServer(on)
  Object.assign(s.state.people[0], { kind: 'agy', can: { model: false, effort: false, perm: false, key: false, fire: false }, why: { model: 'agy 的智力要在 agy 裡換', effort: 'agy 不能從手機換' } })
  let ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：模型與用量平常收成一顆按鈕
  let t = await texts(ui)
  expect(t).toContain('agy 的智力要在 agy 裡換')
  expect(t).toContain('agy 不能從手機換')
  let keys = (await ui.findAll({ type: 'Button' } as any)).map((b: any) => String(b.key ?? ''))
  expect(keys.some(k => /^pcard-(mv|ev)-/.test(k))).toBe(false)
  // App 裡的 Codex：why.all
  Object.assign(s.state.people[0], { kind: 'codex', can: { model: false, effort: false, perm: false, key: false, fire: false }, why: { all: 'App 裡開的 Codex 要到 App 裡操作' }, model: 'gpt-a' })
  ui = await refreshCard($, s, ui)
  t = await texts(ui)
  expect(t.split('App 裡開的 Codex 要到 App 裡操作').length).toBe(2) // 同一句只寫一次
  // 舊伺服器沒有 can：一律灰掉
  delete s.state.people[0].can; delete s.state.people[0].why; s.state.people[0].kind = undefined; s.state.people[0].model = 'Opus 5.5'
  ui = await refreshCard($, s, ui)
  t = await texts(ui)
  expect(t).toContain('伺服器沒給能不能換（可能太舊），先不能從電腦換')
  keys = (await ui.findAll({ type: 'Button' } as any)).map((b: any) => String(b.key ?? ''))
  expect(keys.some(k => /^pcard-(mv|ev)-/.test(k))).toBe(false)
  // tmux 的 Codex：模型用 codexModels，投入只列它支援的
  Object.assign(s.state.people[0], { kind: 'codex', can: { model: true, effort: true, perm: true }, model: 'gpt-a', effort: 'low', efforts: ['low', 'high'] })
  ui = await refreshCard($, s, ui)
  t = await texts(ui)
  expect(t).toContain('GPT-A')
  expect(t).not.toContain('Fable 5.2')
  expect(t).not.toContain('最少')
  expect(await ui.find({ key: 'pcard-ev-high' } as any)).toBeTruthy()
  await ui.press({ key: 'pcard-ev-high' })
  await ui.press({ key: 'pcard-confirm-ok' })
  await s.clock.advance(10)
  expect(lastPost(s, '/effort')).toEqual({ id: 's-1', effort: 'high' })
  await ui.unmount()
})

test('pc-model-effort: a 404 from an older server says 這個功能還不能用 on the card only, without changing the link state', async ($, on) => {
  const s = cfgServer(on, { statusOf: { '/model': 404 } })
  let ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：模型與用量平常收成一顆按鈕
  await ui.press({ key: 'pcard-mv-sonnet' })
  await ui.press({ key: 'pcard-confirm-ok' })
  await s.clock.advance(10); await ui.unmount(); ui = await $.ui.mount(DESK)
  const t = await texts(ui)
  expect(t).toContain('這個功能還不能用')
  expect(t).toContain('測試模式：port 8782') // 連線狀態沒變
  expect(await ui.find({ key: 'pcard-input-0' } as any) ?? (await ui.findAll({ type: 'Button' } as any)).length).toBeTruthy()
  await ui.unmount()
})

test('pc-model-effort: only one thing waits for 確定 — a model confirm clears the table menu 再按一次確定, and the table menu clears the card confirm', async ($, on) => {
  const s = tableServer(on)
  Object.assign(s.state, { ...CFG_EXTRA, tables: s.state.tables, tableSizes: s.state.tableSizes })
  Object.assign(s.state.people[0], { can: { model: true, effort: true, perm: true }, perm: 'default', model: 'Opus 5.5', effort: 'high' })
  let ui = await openTable($, s)
  let tp = await $.ui.mount(TABLE)
  await tp.press({ key: 'tp-del' })
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  expect((await labels(tp)).some((l: string) => l.startsWith('再按一次確定刪除'))).toBe(true)
  await ui.unmount(); ui = await $.ui.mount(DESK)
  await ui.press({ key: 'person-s-1' })
  await ui.press({ key: 'pcard-cfgsum' }) // 0.66.1：模型與用量平常收成一顆按鈕
  await ui.press({ key: 'pcard-mv-sonnet' })
  expect(await texts(ui)).toContain('確認：把 甲 的模型從 Opus 5.5 換成 Sonnet 5.5')
  await tp.unmount(); tp = await $.ui.mount(TABLE)
  expect((await labels(tp)).some((l: string) => l.startsWith('再按一次確定刪除'))).toBe(false)
  await tp.press({ key: 'tp-del' })
  await ui.unmount(); ui = await $.ui.mount(DESK)
  expect(await texts(ui)).not.toContain('確認：把 甲 的模型')
  await tp.unmount(); await ui.unmount()
})

// ---------- 0.67.0 問題卡（office_ask） ----------
test('0.67.0 question card on the desktop status card: 他在問你, summary, question and one button per option (recommended first with ▶); a press sends the label with the question and the ask id, then hides the buttons; the last reply is folded behind ▾', async ($, on) => {
  const s = fakeServer(on)
  Object.assign(s.state.people[0], { mode: 'idle', modeText: '在問你', asking: true, ask: { askId: 'k1', summary: '跑到第 3 份找不到模型。', question: '要改回 SSD 再重跑嗎？', options: ['改回並重跑', '先不要動'], at: 2_990_000 } })
  const ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  const t = await texts(ui)
  expect(t).toContain('他在問你\n跑到第 3 份找不到模型。\n要改回 SSD 再重跑嗎？')
  expect(t).not.toContain('最後說的話') // 收起來
  const l = await labels(ui)
  expect(l).toContain('▶ 改回並重跑')
  expect(l).toContain('先不要動')
  expect(l).toContain('▾ 他最後說的話')
  await ui.press({ key: 'pcard-qa-0' })
  await s.clock.advance(10)
  expect(lastPost(s, '/command')).toEqual({ id: 's-1', text: '回覆你的問題「要改回 SSD 再重跑嗎？」：改回並重跑', ask: 'k1', label: '改回並重跑' })
  expect(await ui.find({ key: 'pcard-qa-1' } as any)).toBeFalsy() // 送過了：同一張卡不再給按
  await ui.press({ key: 'pcard-replyt' })
  expect(await texts(ui)).toContain('最後說的話')
  await ui.unmount()
})

test('0.67.0 an answered card shows 你回了 and no buttons; no card keeps the old status card (最後說的話, no 他在問你)', async ($, on) => {
  const s = fakeServer(on)
  Object.assign(s.state.people[0], { mode: 'idle', ask: { askId: 'k1', summary: '', question: '要改回嗎？', options: ['改回並重跑', '先不要動'], at: 2_990_000, answered: { text: '先不要動', at: 2_995_000 } } })
  let ui = await mountReady($, s)
  await ui.press({ key: 'person-s-1' })
  expect(await texts(ui)).toContain('他問過你・你回了「先不要動」')
  expect(await ui.find({ key: 'pcard-qa-0' } as any)).toBeFalsy()
  expect(await texts(ui)).toContain('選項：改回並重跑／先不要動')
  delete s.state.people[0].ask
  await s.clock.advance(2500); await ui.unmount(); ui = await $.ui.mount(DESK)
  const t = await texts(ui)
  expect(t).not.toContain('他在問你')
  expect(t).toContain('最後說的話')
  await ui.unmount()
})

test('0.67.0 table pane: someone idle with an unanswered card is listed under 回覆等你的人 with the question and its buttons instead of the two quick buttons; the summary leads the last words; a press sends /table-reply (recorded in the table chat) with the ask id', async ($, on) => {
  const s = tableServer(on)
  const a = s.state.people.find((p: any) => p.id === 't-a'), b = s.state.people.find((p: any) => p.id === 't-b')
  Object.assign(a, { mode: 'idle', asking: true, since: 3_000_000 - 60e3, reply: { text: '我停在這裡' }, ask: { askId: 'q7', summary: '模型找不到', question: '要改回 SSD 嗎？', options: ['改回', '不要'], at: 3_000_000 - 4 * 60e3 } })
  Object.assign(b, { mode: 'waiting', since: 3_000_000 - 2 * 60e3, reply: { text: '要繼續嗎' } })
  const ui = await openTable($, s)
  const tp = await $.ui.mount(TABLE)
  expect(await texts(tp)).toContain('⏰ 回覆等你的人（2）')
  expect(await texts(tp)).toContain('要改回 SSD 嗎？')
  const L = await labels(tp)
  expect(L.findIndex((l: string) => l.startsWith('甲甲　等了 4 分鐘'))).toBeLessThan(L.findIndex((l: string) => l.startsWith('乙乙　等了'))) // 照問的時間排
  expect(L).toContain('▶ 改回')
  expect(L).toContain('模型找不到\n我停在這裡')
  expect(await tp.find({ key: 'tp-rq-t-a-0' } as any)).toBeFalsy() // 有問題卡：不放「繼續」「照你建議的」
  expect(await tp.find({ key: 'tp-rq-t-b-0' } as any)).toBeTruthy()
  await tp.press({ key: 'tp-qa-t-a-1' })
  await s.clock.advance(10)
  expect(lastPost(s, '/table-reply')).toMatchObject({ ids: ['t-a'], text: '回覆你的問題「要改回 SSD 嗎？」：不要', ask: 'q7', label: '不要' }) // 協作桌裡回：走整桌回覆（記進這桌聊天室），帶 ask 記「你回了」
  await tp.unmount(); await ui.unmount()
})

// ---------- 0.67.4 office_project：本地 AI 開專案主管（走 /projects.json、/summon，帶本機金鑰） ----------
const PROJ = { ok: true, cards: [{ code: 'a1b2c3', name: '主管', desc: '帶團隊做報價', group: '報價系統' }, { code: 'd4e5f6', name: '主管', desc: '', group: '知識庫', online: '甲' }] }
test('0.67.4 office_project: list reads /projects.json with the key; open posts only kind/code/perm (manual by default) to /summon and reports the server text; online roles and bad modes send nothing', async ($, on) => {
  const s = fakeServer(on, { posts: { '/projects.json': () => PROJ, '/summon': (b: any) => ({ ok: true, text: `📇 開了 ${b.code}` }) } })
  const call = async (x: Record<string, unknown>) => ((await $.tool.call({ tool: 'mcp__pixel-office__office_project', ...x } as any)) as any).result as string
  await mountReady($, s)
  const list = await call({ action: 'list' })
  expect(list).toContain('## 報價系統\n- 主管 (code a1b2c3): 帶團隊做報價')
  expect(list).toContain('- 主管 (code d4e5f6) — already online as 甲; message them instead of opening')
  expect([...s.calls].reverse().find((c: any) => c.url.endsWith('/projects.json'))!.key).toBe(KEY)
  expect(await call({ action: 'open', project: '報價系統', role: '主管' })).toContain('Opened 主管 (報價系統, mode default): 📇 開了 a1b2c3')
  expect(lastPost(s, '/summon')).toEqual({ kind: 'project', code: 'a1b2c3', perm: 'default' })
  const n = s.calls.filter((c: any) => c.url.endsWith('/summon')).length
  expect(await call({ action: 'open', project: '知識庫', role: '主管' })).toContain('already online as 甲')
  expect(await call({ action: 'open', code: 'a1b2c3', perm: 'bypassPermissions' })).toContain('not allowed here')
  expect(await call({ action: 'open', role: '主管' })).toContain('More than one card matches')
  expect(s.calls.filter((c: any) => c.url.endsWith('/summon')).length).toBe(n) // 上面三次都沒送
  expect(await call({ action: 'open', code: 'a1b2c3', perm: 'auto', model: 'sonnet' })).toContain('mode auto')
  expect(lastPost(s, '/summon')).toEqual({ kind: 'project', code: 'a1b2c3', perm: 'auto', model: 'sonnet' })
})

test('0.67.4 office_project: a refusal from /summon is passed on as Not opened', async ($, on) => {
  const s = fakeServer(on, { posts: { '/projects.json': () => PROJ, '/summon': () => ({ ok: false, text: '資料夾不存在：/x' }) } })
  await mountReady($, s)
  expect(((await $.tool.call({ tool: 'mcp__pixel-office__office_project', action: 'open', code: 'a1b2c3' } as any)) as any).result).toBe('Not opened (報價系統 / 主管): 資料夾不存在：/x')
})

test('0.67.4 office_project: with the server down it says nothing was opened', async ($, on) => {
  fakeServer(on, { down: true })
  expect(((await $.tool.call({ tool: 'mcp__pixel-office__office_project', action: 'list' } as any)) as any).result).toContain('did not answer')
})
