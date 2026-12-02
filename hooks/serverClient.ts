// 電腦面板＝本機伺服器（remote/server.ts）的客戶端（0.64.0，設計稿 team-v2/電腦版-0.64.0-設計-2026-11-26.md 第 2～4 節）。
// 這一支只放純函式與型別；真的打伺服器（$.http.fetch）在 register.tsx，這裡給它組網址、標頭、判斷結果。
// 原則：伺服器開著時人和座位以 /state.json 為準（不自己跑 assign，0.63.58 審查 N-1 一起解）；伺服器沒開、金鑰讀不到、太舊 → 退回本機畫法＋提示，不報錯、不一直重試。
// 別人的對話只畫在 UI：這裡的資料不進 $.ui.log、toast 全文、MCP 工具的輸出（顧問條件 3）。
import type { V2Person, V2Table } from './v2panel'

// ---------- 連到哪台伺服器 ----------

/** 測試用（顧問條件 2）：PO_PANEL_PORT 和 PO_PANEL_KEYFILE 兩個都設了才生效，port 只接受 8781／8782；生效時面板右上角一定顯示測試模式 */
export const TEST_PORTS = new Set([8781, 8782])
export type PanelTarget = { port: number; keyFile: string; test: boolean }
export function panelTarget(o: { remoteJson?: string; base: string; envPort?: string; envKeyFile?: string }): PanelTarget {
  const tp = Number(o.envPort)
  if (o.envPort && o.envKeyFile && TEST_PORTS.has(tp)) return { port: tp, keyFile: o.envKeyFile, test: true }
  let port = 8767
  try { port = Number(JSON.parse(String(o.remoteJson)).port) || 8767 } catch {}
  return { port, keyFile: `${o.base}/local-key`, test: false }
}
export const KEY_RE = /^[0-9a-f]{64}$/
export const keyOf = (text: unknown): string | undefined => {
  const k = typeof text === 'string' ? text.trim() : ''
  return KEY_RE.test(k) ? k : undefined
}
export const urlOf = (t: PanelTarget, path: string) => `http://127.0.0.1:${t.port}${path}`

// ---------- 連線狀態：失敗退避、太舊不重試 ----------

export type Link = { state: 'unknown' | 'ok' | 'down' | 'nokey' | 'old'; why?: string; at: number; retryAt: number }
export const LINK0: Link = { state: 'unknown', at: 0, retryAt: 0 }
export const BACKOFF_MS = 10_000
/** HTTP 結果 → 連線狀態。404（0.63.60 以前沒有的端點）＝伺服器太舊：不再重試，等下次面板打開（顧問條件 6） */
export function linkAfter(prev: Link, r: { status?: number; error?: string; hasKey: boolean }, now: number): Link {
  if (!r.hasKey) return { state: 'nokey', why: '沒有本機金鑰', at: now, retryAt: now + BACKOFF_MS }
  if (r.error !== undefined || r.status === undefined) return { state: 'down', why: '伺服器沒開', at: now, retryAt: now + BACKOFF_MS }
  if (r.status === 404) return { state: 'old', why: '伺服器版本太舊', at: now, retryAt: Infinity }
  if (r.status === 401 || r.status === 403) return { state: 'nokey', why: `伺服器拒絕（${r.status}）`, at: now, retryAt: now + BACKOFF_MS }
  if (r.status >= 200 && r.status < 300) return { state: 'ok', at: now, retryAt: 0 }
  return { state: 'down', why: `伺服器錯誤（${r.status}）`, at: now, retryAt: now + BACKOFF_MS }
}
export const mayCall = (l: Link, now: number) => l.state === 'ok' || l.state === 'unknown' || now >= l.retryAt
/** 面板右上角的小標：測試模式一定顯示；伺服器太舊也顯示。沒開伺服器、沒有金鑰（很多人本來就不開手機版）不常駐警告，改在狀態卡上說不能傳話 */
export function linkBadge(l: Link, t: PanelTarget): string | undefined {
  const parts: string[] = []
  if (t.test) parts.push(`測試模式：port ${t.port}`)
  if (t.test && (l.state === 'down' || l.state === 'nokey')) parts.push(`${l.why}：測試模式不顯示真資料`) // 主管 11/26：測試模式不退回真 HOME 的名冊
  if (l.state === 'old') parts.push('伺服器版本太舊：請更新手機版伺服器')
  return parts.length ? parts.join('　') : undefined
}

// ---------- /state.json → 面板要畫的人與桌 ----------

/** office_ask 的問題卡（0.67.0，伺服器 askOf 給的）：摘要、一個問題、1～3 個選項（第一個是建議）；answered＝已經按過按鈕 */
export type AskCard = { askId: string; summary: string; question: string; options: string[]; at: number; answered?: { text: string; at: number } }
export function askFrom(a: unknown): AskCard | undefined {
  const x = a as any
  if (!x || typeof x.askId !== 'string' || typeof x.question !== 'string' || typeof x.at !== 'number' || !Array.isArray(x.options)) return undefined
  const options = x.options.filter((o: unknown): o is string => typeof o === 'string' && o.trim() !== '').map((o: string) => o.trim().slice(0, 20)).slice(0, 3)
  if (!options.length) return undefined
  return { askId: x.askId.slice(0, 40), summary: typeof x.summary === 'string' ? x.summary.slice(0, 300) : '', question: x.question.slice(0, 120), options, at: x.at,
    ...(x.answered && typeof x.answered.text === 'string' && typeof x.answered.at === 'number' ? { answered: { text: x.answered.text.slice(0, 200), at: x.answered.at } } : {}) }
}
/** 按問題卡的按鈕送出的字（跟手機一樣）：前面帶問題，他收到時可能在做別的事 */
export const askReplyText = (a: AskCard, label: string) => `回覆你的問題「${a.question.length > 40 ? `${a.question.slice(0, 40)}…` : a.question}」：${label}`
/** 等你回覆：卡在允許、開著選擇框（mode＝waiting），或有問題卡還沒回（0.67.0） */
export const waitsForYou = (p: { mode?: string; asking?: boolean }) => p.mode === 'waiting' || !!p.asking
export type StatePerson = V2Person & { ask?: AskCard; model?: string; effort?: string; name?: string; title?: string; modeText?: string; tool?: string; since?: number; reply?: string; caps?: { key?: boolean }; host?: string; perm?: string; canPerm?: boolean; canModel?: boolean; canEffort?: boolean; hasCan?: boolean; whyModel?: string; whyEffort?: string; switching?: string; effortSwitching?: string; efforts?: string[]; surface?: 'app' | 'cli'; agyAuto?: boolean; agyOld?: boolean; agyPyGone?: boolean; autoByPC?: boolean; verWarn?: { level: 'old' | 'bad'; ver: string; text: string }; approvalInfo?: { tool?: string; desc?: string; nonce?: string; kind?: string; options?: { key: string; label: string }[] } }
export type StuckEntry = { id: string; title: string; options: { id: string; label: string }[] }
export type PermOpt = { v: string; name: string }
export type AutoChange = { at: number; target: string; on: boolean; by: { via: string; email?: string; exe?: string; parent?: string } }
export type PanelState = { people: StatePerson[]; tables: V2Table[]; oneshots: number; at: number
  // 0.64.1：卡住的確認畫面、權限選項、自動允許、設定變更、紀錄檔告警
  stuck: StuckEntry[]; perms: PermOpt[]; codexPerms: PermOpt[]; auto: { all: boolean; ids: string[] }; autoChanges: AutoChange[]; alerts: { id: string; at: number; text: string }[]
  // 0.65.1：agy 外掛用的 Python 不見了（只帶布林，不帶路徑）
  agyPyGone?: boolean
  // 0.65.2：協作桌人數選項（伺服器從 V2_TABLES 讀）；舊伺服器沒有就是空的
  tableSizes: number[]
  // 設定三欄（使用者 11/27 手繪）：模型、投入程度選項（電腦這版只顯示目前的，不能換）
  models: PermOpt[]; efforts: PermOpt[]; codexModels: PermOpt[]; codexEfforts: PermOpt[] }
/** 伺服器的名冊轉成面板吃的格式；欄位不對的人丟掉，不讓一筆壞資料拖垮整張圖 */
export function fromState(j: unknown, now: number): PanelState | undefined {
  const o = j as any
  if (!o || !Array.isArray(o.people) || !Array.isArray(o.tables)) return undefined
  const people: StatePerson[] = []
  for (const p of o.people) {
    if (!p || typeof p.id !== 'string' || typeof p.plate !== 'string') continue
    people.push({
      id: p.id, plate: p.plate, mode: String(p.mode ?? 'idle'),
      ...(typeof p.role === 'string' ? { role: p.role } : {}),
      ...(typeof p.kind === 'string' ? { kind: p.kind } : {}),
      ...(typeof p.species === 'string' ? { species: p.species } : {}),
      ...(typeof p.seat === 'string' ? { seat: p.seat } : {}),
      ...(typeof p.approval === 'string' ? { approval: p.approval } : {}),
      ...(typeof p.name === 'string' ? { name: p.name } : {}),
      ...(typeof p.title === 'string' ? { title: p.title } : {}),
      ...(typeof p.modeText === 'string' ? { modeText: p.modeText } : {}),
      ...(typeof p.tool === 'string' ? { tool: p.tool } : {}),
      ...(typeof p.since === 'number' ? { since: p.since } : {}),
      ...((a => (a ? { ask: a } : {}))(askFrom(p.ask))), // 0.67.0 問題卡
      ...(p.asking === true ? { asking: true } : {}),
      // 伺服器的 reply 是 { text, at, ask }（lastReply）；舊的字串也認
      ...(typeof p.reply === 'string' ? { reply: p.reply } : p.reply && typeof p.reply.text === 'string' ? { reply: p.reply.text } : {}),
      // 伺服器的 caps（capsOf）：interrupt＝能打斷（tmux 有 pane、或外掛 HR 接得上）；舊欄位 key 也認
      ...(p.caps && typeof p.caps === 'object' ? { caps: { key: p.caps.interrupt === true || p.caps.key === true } } : {}),
      ...(typeof p.perm === 'string' ? { perm: p.perm } : {}),
      ...(typeof p.model === 'string' ? { model: p.model.slice(0, 60) } : {}),
      ...(typeof p.effort === 'string' ? { effort: p.effort.slice(0, 20) } : {}),
      ...(p.can && p.can.perm === true ? { canPerm: true } : {}),
      // pc-model-effort（顧問裁示）：電腦狀態卡換模型、投入程度照伺服器的 can／why，不自己猜；只收字串或布林
      ...(p.can && typeof p.can === 'object' ? { hasCan: true } : {}),
      ...(p.can && p.can.model === true ? { canModel: true } : {}),
      ...(p.can && p.can.effort === true ? { canEffort: true } : {}),
      ...(p.why && typeof p.why === 'object' && typeof (p.why.model ?? p.why.all) === 'string' ? { whyModel: String(p.why.model ?? p.why.all).slice(0, 120) } : {}),
      ...(p.why && typeof p.why === 'object' && typeof (p.why.effort ?? p.why.all) === 'string' ? { whyEffort: String(p.why.effort ?? p.why.all).slice(0, 120) } : {}),
      ...(typeof p.switching === 'string' && p.switching ? { switching: p.switching.slice(0, 40) } : {}),
      ...(typeof p.effortSwitching === 'string' && p.effortSwitching ? { effortSwitching: p.effortSwitching.slice(0, 20) } : {}),
      ...(Array.isArray(p.efforts) && p.efforts.every((x: unknown) => typeof x === 'string') ? { efforts: p.efforts.slice(0, 10).map((x: string) => x.slice(0, 20)) } : {}),
      // agy（0.65.0）：Gemini App 的對話、agy 本身自動執行（只是布林）、agy 外掛舊版
      ...(p.kind === 'agy' && (p.surface === 'app' || p.surface === 'cli') ? { surface: p.surface } : {}),
      ...(p.kind === 'agy' && p.agyAuto === true ? { agyAuto: true } : {}),
      ...(p.kind === 'agy' && p.agyOld === true ? { agyOld: true } : {}),
      ...(p.kind === 'agy' && p.agyPyGone === true ? { agyPyGone: true } : {}),
      // 0.65.1：外掛太舊（伺服器比對：old＝比伺服器舊、bad＝已知有問題）
      ...(p.verWarn && (p.verWarn.level === 'old' || p.verWarn.level === 'bad') && typeof p.verWarn.text === 'string' && typeof p.verWarn.ver === 'string' ? { verWarn: { level: p.verWarn.level, ver: p.verWarn.ver.slice(0, 20), text: p.verWarn.text.slice(0, 200) } } : {}),
      ...(p.approvalInfo && typeof p.approvalInfo === 'object' ? { approvalInfo: { tool: p.approvalInfo.tool, desc: typeof p.approvalInfo.desc === 'string' ? p.approvalInfo.desc.slice(0, 2000) : undefined, nonce: typeof p.approvalInfo.nonce === 'string' ? p.approvalInfo.nonce : undefined, kind: typeof p.approvalInfo.kind === 'string' ? p.approvalInfo.kind : undefined, options: Array.isArray(p.approvalInfo.options) ? p.approvalInfo.options.filter((x: any) => x && typeof x.label === 'string') : [] } } : {}),
    })
  }
  const tables = (o.tables as any[]).filter(t => t && typeof t.id === 'number' && typeof t.name === 'string' && typeof t.size === 'number') as V2Table[]
  const arr = (v: unknown) => (Array.isArray(v) ? v : [])
  const perm = (v: unknown) => arr(v).filter((x: any) => x && typeof x.v === 'string' && typeof x.name === 'string').map((x: any) => ({ v: x.v, name: x.name }))
  return {
    people, tables, oneshots: typeof o.oneshots === 'number' ? o.oneshots : 0, at: now,
    stuck: arr(o.stuck).filter((x: any) => x && typeof x.id === 'string' && Array.isArray(x.options)).map((x: any) => ({ id: x.id, title: String(x.title ?? '').slice(0, 300), options: x.options.filter((y: any) => y && typeof y.id === 'string' && typeof y.label === 'string').map((y: any) => ({ id: y.id, label: y.label.slice(0, 120) })) })),
    perms: perm(o.perms), codexPerms: perm(o.codexPerms),
    auto: { all: o.autoAllow?.all === true, ids: arr(o.autoAllow?.ids).filter((x: unknown): x is string => typeof x === 'string') },
    autoChanges: arr(o.autoChanges).filter((c: any) => c && typeof c.at === 'number' && typeof c.target === 'string' && typeof c.on === 'boolean').map((c: any) => ({ at: c.at, target: c.target, on: c.on, by: c.by && typeof c.by === 'object' ? c.by : { via: '?' } })),
    alerts: arr(o.alerts).filter((a: any) => a && typeof a.id === 'string' && typeof a.text === 'string').map((a: any) => ({ id: a.id, at: Number(a.at) || 0, text: a.text.slice(0, 200) })),
    ...(o.agyPyGone === true ? { agyPyGone: true } : {}),
    tableSizes: arr(o.tableSizes).filter((n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) < 100),
    models: o.models && typeof o.models === 'object' && !Array.isArray(o.models) ? Object.entries(o.models).filter(([, v]) => typeof v === 'string').map(([v, name]) => ({ v, name: String(name) })) : [],
    efforts: perm(o.efforts), codexEfforts: perm(o.codexEfforts),
    codexModels: arr(o.codexModels).filter((x: any) => x && typeof x.slug === 'string' && typeof x.name === 'string').map((x: any) => ({ v: x.slug, name: x.name })),
  }
}
/** 伺服器模式能不能用：最近一次成功、而且不超過 6 秒 */
export const FRESH_MS = 6000
export const fresh = (s: PanelState | undefined, now: number) => !!s && now - s.at <= FRESH_MS

// ---------- 狀態卡 ----------

export const REPLY_MAX = 600 // 顧問條件 5：真面板量了超過再降到 300
/** agy 狀態卡的說明（0.65.0）：Gemini App、外掛舊版（0.66.1：本身自動改放設定段最上面，見 AGY_AUTO_NOTE） */
/** 0.65.6：電腦（本機金鑰）招的、招聘時和現在都是自動模式（伺服器算好 autoByPC；agy 伺服器一律不給）。名牌不加記號，只在狀態卡寫一行 */
export const PC_AUTO_NOTE = '電腦招的・自動模式'
export function pcNotes(p: StatePerson): string[] {
  return p.autoByPC === true && p.kind !== 'agy' ? [PC_AUTO_NOTE] : []
}
export function agyNotes(p: StatePerson): string[] {
  if (p.kind !== 'agy') return []
  return [
    p.surface === 'app' ? '在 Gemini App 裡，不能打斷或解雇；傳話會在下一輪收到' : '',
    p.agyOld ? 'agy 外掛是舊版：請在電腦上重跑一次 python3 …/agy/agy_office.py install' : '',
    p.agyPyGone ? AGY_PY_GONE : '',
  ].filter(Boolean)
}
/** 外掛太舊的說明（0.65.1）：已知有問題的開頭是 🔴（面板畫紅字）；比伺服器舊的是「舊版：」灰字 */
export function verNotes(p: StatePerson): string[] {
  return !p.verWarn ? [] : [p.verWarn.level === 'bad' ? `🔴 ${p.verWarn.text}` : `舊版：${p.verWarn.text}`]
}
/** 畫面上的名牌：開著辦公室自動允許、或 agy 本身自動 → 前面加 ⚡；外掛已知有問題 → 前面加 ⚠；Gemini App 的對話後面加小標「App」 */
export function plateShown(p: StatePerson, s: PanelState | undefined): string {
  return `${p.verWarn?.level === 'bad' ? '⚠' : ''}${autoOnFor(s, p.id) || p.agyAuto ? '⚡' : ''}${p.plate}${p.kind === 'agy' && p.surface === 'app' ? '・App' : ''}`
}
export function cardLines(p: StatePerson, now: number): { head: string; status: string; reply?: string; stuck?: { text: string; options: string[] }; notes: string[] } {
  const ago = typeof p.since === 'number' ? agoText(now - p.since) : ''
  const r = p.reply?.trim()
  return {
    head: [p.plate, p.title && p.title !== p.plate ? p.title : undefined].filter(Boolean).join('　'), // 名牌就是職稱時（沒取中文名，用職稱當名牌）不重複
    status: [p.modeText ?? p.mode, p.tool ? `・${p.tool}` : '', ago ? `　${ago}` : ''].join(''),
    ...(r ? { reply: r.length > REPLY_MAX ? `${r.slice(0, REPLY_MAX)}…` : r } : {}),
    ...(p.approval ? { stuck: { text: `卡在允許（${p.approval}）`, options: (p.approvalInfo?.options ?? []).map(o => o.label).slice(0, 8) } } : {}),
    notes: [...verNotes(p), ...agyNotes(p), ...pcNotes(p)],
  }
}
export function agoText(ms: number): string {
  if (!(ms >= 0)) return ''
  const s = Math.floor(ms / 1000)
  if (s < 60) return `${s} 秒前`
  if (s < 3600) return `${Math.floor(s / 60)} 分前`
  return `${Math.floor(s / 3600)} 小時前`
}

// ---------- 完整對話 pane ----------

export type ChatItem = { k: 'user' | 'ai' | 'tool' | 'result' | 'note'; at?: number; text?: string; id?: string; name?: string; desc?: string; input?: string; err?: boolean; img?: number }
export const CHAT_BUDGET = 60_000
export const ITEM_MAX: Record<ChatItem['k'], number> = { ai: 4000, user: 2000, tool: 1500, result: 1500, note: 400 }
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}\n…（全文 ${s.length} 字，太長只顯示前面）` : s)
/** 每則裁到上限，從最新往回累加，超過總預算就停（較舊的收在「載入更早」後面）；回傳裁好的、以及被收起來幾則 */
export function chatBudget(items: ChatItem[], budget = CHAT_BUDGET): { shown: ChatItem[]; hidden: number } {
  const out: ChatItem[] = []
  let used = 0
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i]
    const max = ITEM_MAX[it.k] ?? 400
    const c: ChatItem = { ...it, ...(it.text !== undefined ? { text: cut(it.text, max) } : {}), ...(it.input !== undefined ? { input: cut(it.input, max) } : {}) }
    const size = (c.text?.length ?? 0) + (c.input?.length ?? 0) + (c.desc?.length ?? 0) + 40
    if (used + size > budget && out.length) return { shown: out.reverse(), hidden: i + 1 }
    used += size
    out.push(c)
  }
  return { shown: out.reverse(), hidden: 0 }
}
/** 合併新拿到的（after）或更早的（before）；同一頁重複拿到不重複加 */
export function mergeChat(cur: { items: ChatItem[]; start: number; end: number }, page: { items?: ChatItem[]; start?: number; end?: number }, dir: 'after' | 'before' | 'first') {
  const items = Array.isArray(page.items) ? page.items : []
  if (dir === 'first') return { items, start: page.start ?? 0, end: page.end ?? 0 }
  if (dir === 'after') return { items: items.length ? [...cur.items, ...items] : cur.items, start: cur.start, end: page.end ?? cur.end }
  return { items: [...items, ...cur.items], start: page.start ?? cur.start, end: cur.end }
}

// ---------- 0.64.1：自動允許的顯示、設定變更的通知 ----------

export const autoOnFor = (s: PanelState | undefined, id: string) => !!s && (s.auto.all || s.auto.ids.includes(id))
/** 橫幅的字：「⚡ 自動允許中：甲、乙」或「⚡ 自動允許中：全部」；沒開回 undefined */
/** agy 外掛用的 Python 不見了（0.65.1）：狀態卡與頂端同一句；不帶直譯器路徑（顧問條件 ②） */
export const AGY_PY_GONE = 'agy 外掛用的 Python 不見了（升級或移除過 Python），它的狀態不會再更新：請在電腦上重跑一次 python3 …/agy/agy_office.py install'
export function autoBanner(s: PanelState | undefined): string | undefined {
  if (!s || (!s.auto.all && !s.auto.ids.length)) return undefined
  if (s.auto.all) return '⚡ 自動允許中：全部'
  const names = s.auto.ids.map(id => s.people.find(p => p.id === id)?.plate ?? id.slice(0, 8))
  return `⚡ 自動允許中：${names.slice(0, 6).join('、')}${names.length > 6 ? ` 等 ${names.length} 位` : ''}`
}
/**
 * agy 本身設定為自動執行（全機 permissionPreset）的說明：0.66.1 起不放橫幅（使用者 11/29「標示在agy的設定的最上面就好」），
 * 放在那位 agy 狀態卡「⚙ 設定」標題下第一行（手機是設定頁最上面）；不放關閉鈕，辦公室改不了
 */
export const AGY_AUTO_NOTE = '⚡ 這位 agy 本身設定為自動執行：大部分動作不會停下來問；有詢問時辦公室看不到也按不到，要到 agy 視窗按。'
/** 有沒有 agy 本身自動、又不在辦公室自動允許名單上的（「全部關閉」後的 toast 要不要補一句 AGY_OFF_NOTE） */
export function agyAutoAny(s: PanelState | undefined): boolean {
  return (s?.people ?? []).some(p => p.kind === 'agy' && p.agyAuto && !autoOnFor(s, p.id))
}
export const AGY_OFF_NOTE = '已關閉辦公室的自動允許。agy 的自動執行不受這顆按鈕影響，要改請到 agy 設定。'
/** 設定變更的一句（toast 和橫幅用）：誰被開／關、來源（面板、手機 email、金鑰 exe／parent）；Bash 改的也看得到 */
export function changeText(c: AutoChange, s?: PanelState): string {
  const who = c.target === '*' ? '全部' : s?.people.find(p => p.id === c.target)?.plate ?? c.target.slice(0, 8)
  const base = (x?: string) => String(x ?? '').split('/').pop()
  const src = c.by.via === 'jwt' ? `手機${c.by.email ? ' ' + c.by.email : ''}` : c.by.via === 'panel' ? '面板' : `金鑰 ${base(c.by.exe) || '?'}${c.by.parent ? `（${base(c.by.parent)}）` : ''}`
  return `${who}的自動允許被${c.on ? '開啟' : '關閉'}（來源：${src}）`.slice(0, 100)
}
/** 新出現的設定變更（比上次看過的時間新）：回傳要通知的，和新的「看過到哪」 */
export function newChanges(list: AutoChange[], seenAt: number): { fresh: AutoChange[]; seen: number } {
  const fresh = list.filter(c => c.at > seenAt)
  return { fresh, seen: fresh.reduce((m, c) => Math.max(m, c.at), seenAt) }
}

// ---------- 桌子 pane（0.65.2）：畫面要的資料，全部從 /state.json 來 ----------

export type TableMember = { id: string; plate: string; role?: string; mode?: string; modeText?: string; kind?: string; agent?: string
  // 0.65.3：等你回覆用（等了多久、最後說的話、卡在允許的工具名）
  since?: number; reply?: string; approval?: string
  // 0.67.0：問題卡（office_ask）
  ask?: AskCard; asking?: boolean }
export type TableInfo = { id: number; name: string; size: number; teamName?: string; status?: string; collab?: string; auto?: boolean; members: TableMember[]; noMgr: boolean; sizes: number[]
  // 0.65.3：伺服器算的（缺主管、設成一組的四種狀態、待你決定幾件、進行中任務幾件）
  noBoss: boolean; grouped: boolean; groupPartial: boolean; groupUnreg: number; groupUnnotified: number; decide: number; tasks: number
  // 0.65.15：分桌（主桌 id、主桌名）
  splitOf?: number; mainName?: string }
/** 舊伺服器沒帶 tableSizes：只給 4、8（協作桌只能 4 或 8 人，使用者 11/28；舊伺服器也收這兩種） */
export const SIZES_FALLBACK = [4, 8]
export function tableInfo(s: PanelState | undefined, id: number): TableInfo | undefined {
  const t = s?.tables.find(x => x.id === id) as (V2Table & { members?: unknown; collab?: unknown; auto?: unknown }) | undefined
  if (!s || !t) return undefined
  const ids = Array.isArray(t.members) ? t.members.filter((x): x is string => typeof x === 'string') : []
  const members = ids.map(m => s.people.find(p => p.id === m)).filter((p): p is StatePerson => !!p)
    .map(p => ({ id: p.id, plate: p.plate, role: p.role, mode: p.mode, modeText: p.modeText, ...(p.kind ? { kind: p.kind } : {}), ...((p as any).agent ? { agent: String((p as any).agent) } : {}),
      ...(typeof p.since === 'number' ? { since: p.since } : {}), ...(typeof p.reply === 'string' ? { reply: p.reply } : {}), ...(typeof p.approval === 'string' ? { approval: p.approval } : {}),
      ...(p.ask ? { ask: p.ask } : {}), ...(p.asking ? { asking: true } : {}) }))
  const x = t as any, cnt = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)
  return {
    id: t.id, name: t.name, size: t.size, teamName: t.teamName, status: t.status,
    ...(typeof t.collab === 'string' ? { collab: t.collab } : {}), ...(t.auto === true ? { auto: true } : {}),
    members, noMgr: x.splitOf === undefined && members.length > 0 && !members.some(m => m.role === 'manager'), // 分桌不升主管（0.65.15）
    ...(typeof x.splitOf === 'number' ? { splitOf: x.splitOf, mainName: String(x.mainName ?? '') } : {}),
    sizes: (s.tableSizes.filter(n => SIZES_FALLBACK.includes(n)).length ? s.tableSizes.filter(n => SIZES_FALLBACK.includes(n)) : SIZES_FALLBACK), // 舊伺服器還送 2、6：選單只列 4、8
    noBoss: x.noBoss === true, grouped: x.grouped === true, groupPartial: x.groupPartial === true,
    groupUnreg: cnt(x.groupUnreg), groupUnnotified: cnt(x.groupUnnotified), decide: cnt(x.decide), tasks: cnt(x.tasks),
  }
}
