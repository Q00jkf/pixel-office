// 叫醒閒著的 agy（顧問裁示 叫醒agy-裁示-2026-11-27.md；提案 叫醒agy-做法提案-2026-11-27.md）
// 伺服器每 2 秒看 agy/inbox/*.jsonl 的大小（不讀內容）：有新的一行、對得上名冊上 tmux 的 agy、而且它真的閒著，就在它的輸入框打一句固定的話＋Enter，
// 讓 agy 的 hook 在同一輪把收件夾的內容塞進對話（主管 11/27 19:5x 實測成立）。
// 「不替其他 session 打字」的唯一例外（skills/team/SKILL.md）：只打給辦公室招的 tmux agy、只打 WAKE_LINE、只在收件夾有新訊息、條件全成立才打。

/** 叫醒時打的那一句：程式寫死，傳話的人沒辦法透過叫醒在別人的視窗打任意字（裁示第 3 點） */
export const WAKE_LINE = '（辦公室）收件夾有新訊息，請照收件夾的內容處理'
export const WAKE_EVERY_MS = 2000 // 看收件夾的間隔
export const WAKE_GAP_MS = 60_000 // 同一位 agy 60 秒內最多叫一次
export const HOOK_QUIET_MS = 3000 // 最後一次 hook 要超過 3 秒（不是剛結束、下一輪馬上要開始）
export const TYPING_MS = 10_000 // 10 秒內有人在那個 tmux 視窗按鍵就不叫

export type SkipWhy = 'readonly' | 'busy' | 'just-ended' | 'copy-mode' | 'typing' | 'no-screen' | 'confirm' | 'busy-screen' | 'not-idle-screen' | 'composer' | 'not-matched' | 'send-failed' | 'recent'
/** 狀態卡、access-log 用的原因（短句，不含內容） */
export const SKIP_TEXT: Record<SkipWhy, string> = {
  readonly: '有人用唯讀方式連著 tmux，先不叫',
  busy: 'agy 正在忙，這一輪結束就會讀到',
  'just-ended': 'agy 剛做完一輪，先不叫',
  'copy-mode': '它的視窗在複製或捲動模式，先不叫',
  typing: '有人正在它的視窗打字，先不叫；它下一個動作才看得到',
  'no-screen': '看不到它的畫面，先不叫',
  confirm: '它停在確認畫面，先到電腦上處理',
  'busy-screen': 'agy 正在忙，這一輪結束就會讀到',
  'not-idle-screen': '它的畫面不像在等輸入，先不叫',
  composer: '它的輸入框裡有字，先不叫',
  'not-matched': '叫醒那句沒有完整進到輸入框，沒有送出',
  'send-failed': '按鍵送不過去',
  recent: '60 秒內叫過了，等它讀完',
}
export type WakeResult = { result: 'woke' } | { result: 'skip'; why: SkipWhy }
export type WakeTarget = { id: string; cid: string; pane: string; session?: string; mode?: string; hookAt?: number }
type Run = (...args: string[]) => { exitCode: number | null; stdout: { toString(): string } }
export type WakeIO = { tmux: Run; sleep: (ms: number) => Promise<void>; now: () => number; readonly: () => boolean; confirmScreen: (screen: string) => boolean }

const SEP = /^\s*─{10,}\s*$/
/**
 * agy 的畫面（11/27 實測，只看結構）：
 *   [輸入框上一行：在忙時是點字轉圈（U+2800–28FF）＋說明]
 *   ────────（分隔線）
 *   > [輸入框]
 *   ────────
 *   最下面一行：閒著＝「? for shortcuts …」，在忙＝「esc to cancel …」
 * 回輸入框的字（去掉開頭的 >）、最下面一行、輸入框上一行有沒有轉圈；找不到兩條分隔線回 undefined
 */
export function agyScreen(screen: string): { composer: string; bottom: string; spinner: boolean } | undefined {
  const lines = screen.split('\n')
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
  const seps = lines.map((l, i) => (SEP.test(l) ? i : -1)).filter(i => i >= 0)
  if (seps.length < 2) return
  const b = seps[seps.length - 1], a = seps[seps.length - 2]
  if (b - a < 2) return
  const box = lines.slice(a + 1, b).map(l => l.trim())
  box[0] = box[0].replace(/^>\s?/, '')
  const above = a > 0 ? lines[a - 1] : ''
  return { composer: box.join('').trim(), bottom: (lines.slice(b + 1).filter(l => l.trim()).pop() ?? '').trim(), spinner: /[⠀-⣿]/.test(above) }
}
/** 畫面上看得出閒著嗎（裁示補記：三件都要成立——最下面一行是 ? for shortcuts、不是 esc to cancel；輸入框空；輸入框上一行沒有轉圈） */
export function agyIdleWhy(screen: string): SkipWhy | undefined {
  const s = agyScreen(screen)
  if (!s) return 'not-idle-screen'
  if (/^esc to cancel/i.test(s.bottom) || s.spinner) return 'busy-screen'
  if (!s.bottom.startsWith('? for shortcuts')) return 'not-idle-screen'
  if (s.composer) return 'composer'
  return undefined
}

/** 叫醒一位（呼叫端包在 withPane 裡）：條件全成立才打 WAKE_LINE，輸入框整行對上才按 Enter；對不上只清自己打的字 */
export async function wakeAgy(t: WakeTarget, io: WakeIO): Promise<WakeResult> {
  const skip = (why: SkipWhy): WakeResult => ({ result: 'skip', why })
  const now = io.now()
  if (io.readonly()) return skip('readonly')
  if (t.mode !== 'idle' && t.mode !== 'done') return skip('busy')
  if (!t.hookAt || now - t.hookAt <= HOOK_QUIET_MS) return skip('just-ended')
  const mode = io.tmux('display-message', '-p', '-t', t.pane, '#{pane_in_mode}')
  if (mode.exitCode !== 0) return skip('no-screen')
  if (mode.stdout.toString().trim() !== '0') return skip('copy-mode')
  if (t.session) {
    const cl = io.tmux('list-clients', '-t', t.session, '-F', '#{client_activity}')
    if (cl.exitCode !== 0) return skip('no-screen')
    const acts = cl.stdout.toString().split('\n').map(x => Number(x.trim())).filter(x => x > 0)
    if (acts.some(s => now - s * 1000 < TYPING_MS)) return skip('typing')
  }
  const cap = io.tmux('capture-pane', '-p', '-t', t.pane)
  if (cap.exitCode !== 0) return skip('no-screen')
  const screen = cap.stdout.toString()
  // 先認在忙（esc to cancel／轉圈）：confirmScreen 也會把「Esc to cancel」當確認畫面，先判在忙，狀態卡的原因才對
  const why = agyIdleWhy(screen)
  if (why === 'busy-screen') return skip(why)
  if (io.confirmScreen(screen)) return skip('confirm')
  // 上次打的那句晚到（2 秒後才出現在輸入框、當時沒清到）：輸入框整行剛好是那句，就當成自己留下的，清掉；這次不叫，下一輪再看（測試員 agy-wake 審查）
  if (why === 'composer' && agyScreen(screen)?.composer === WAKE_LINE) { io.tmux('send-keys', '-t', t.pane, 'C-u'); return skip('composer') }
  if (why) return skip(why)
  if (io.tmux('send-keys', '-t', t.pane, '-l', WAKE_LINE).exitCode !== 0) return skip(io.readonly() ? 'readonly' : 'send-failed')
  let box = ''
  for (let i = 0; i < 10; i++) { // 最多等 2 秒
    await io.sleep(200)
    box = agyScreen(io.tmux('capture-pane', '-p', '-t', t.pane).stdout.toString())?.composer ?? ''
    if (box === WAKE_LINE) break
  }
  if (box !== WAKE_LINE) {
    // 2 秒內沒對上：再等一下、再讀一次（字可能晚到）。只有輸入框裡全是我們打的字（那句或它的前半段）才清掉；有別的字就不動
    await io.sleep(500)
    box = agyScreen(io.tmux('capture-pane', '-p', '-t', t.pane).stdout.toString())?.composer ?? ''
    if (box && WAKE_LINE.startsWith(box)) io.tmux('send-keys', '-t', t.pane, 'C-u')
    return skip('not-matched')
  }
  if (io.tmux('send-keys', '-t', t.pane, 'Enter').exitCode !== 0) return skip(io.readonly() ? 'readonly' : 'send-failed')
  return { result: 'woke' }
}

export type WakeLog = { path: 'agy-wake'; via: 'server'; target: string; result: 'woke' | 'skip'; why?: SkipWhy; at: number }
export type WakeSeen = { at: number; ok: boolean; why?: string }
/**
 * 收件夾監看：只看檔案大小（不讀內容）。啟動時每個檔現在的大小當起點（舊的行不叫，不另外存位置檔）；
 * 變大＝有新的一行；變小或不見＝agy 的 hook 已經拿走（它讀的時候會把檔改名拿走）。
 * 檔名（對話 id）對得上名冊上 tmux 的 agy 才處理，其他的檔一律不碰。
 * access-log：woke 每次記；skip 同一批只記一次（批＝從上次讀走或叫醒之後到現在的新行）。
 */
export class AgyInboxWatch {
  private base = new Map<string, number>()
  private batchLogged = new Set<string>()
  private lastWoke = new Map<string, number>()
  private seen = new Map<string, WakeSeen>()
  private running = false
  constructor(private o: {
    list: () => { cid: string; size: number }[]
    targets: () => Map<string, WakeTarget>
    wake: (t: WakeTarget) => Promise<WakeResult>
    log: (e: WakeLog) => void
    now: () => number
  }) {}
  start() { for (const f of this.o.list()) this.base.set(f.cid, f.size) }
  /** 狀態卡那一行：上次叫醒的時間、成功或沒叫的原因（不放內容） */
  lastOf(cid: string): WakeSeen | undefined { return this.seen.get(cid) }
  async tick(): Promise<void> {
    if (this.running) return
    this.running = true
    try {
      const files = this.o.list(), have = new Set(files.map(f => f.cid))
      for (const cid of [...this.base.keys()]) if (!have.has(cid)) { this.base.delete(cid); this.clearBatch(cid) }
      let targets: Map<string, WakeTarget> | undefined
      for (const f of files) {
        const b = this.base.get(f.cid) ?? 0
        if (f.size < b || (f.size === b && !this.base.has(f.cid))) { this.base.set(f.cid, f.size); this.clearBatch(f.cid); continue }
        if (f.size === b) continue
        targets ??= this.o.targets()
        const t = targets.get(f.cid)
        if (!t) continue // 不在名冊上、或不是 tmux 裡的 agy：不碰
        const now = this.o.now(), batch = `${f.cid}@${b}`
        const r: WakeResult = now - (this.lastWoke.get(f.cid) ?? -Infinity) < WAKE_GAP_MS ? { result: 'skip', why: 'recent' } : await this.o.wake(t)
        if (r.result === 'woke') {
          this.base.set(f.cid, f.size); this.lastWoke.set(f.cid, now); this.clearBatch(f.cid)
          this.seen.set(f.cid, { at: now, ok: true })
          this.o.log({ path: 'agy-wake', via: 'server', target: t.id, result: 'woke', at: now })
        } else {
          this.seen.set(f.cid, { at: now, ok: false, why: SKIP_TEXT[r.why] })
          if (!this.batchLogged.has(batch)) { this.batchLogged.add(batch); this.o.log({ path: 'agy-wake', via: 'server', target: t.id, result: 'skip', why: r.why, at: now }) }
        }
      }
    } finally { this.running = false }
  }
  private clearBatch(cid: string) { for (const k of [...this.batchLogged]) if (k.startsWith(cid + '@')) this.batchLogged.delete(k) }
}
