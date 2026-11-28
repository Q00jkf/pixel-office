// 自動允許的純規則（0.64.1）：排除清單、只選一次性允許。伺服器（remote/autoAllow.ts）和外掛的等待端（register.tsx）共用，不 import 任何 node 模組

// ---------- 排除清單（3.4）：這些指令自動允許不放行，照常詢問 ----------

export type ExcludeWhy = 'log' | 'auto-allow' | 'log-guard' | 'local-key' | 'others'
const WRITE_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])
/**
 * text＝approvalText（工具參數的正規化全文）。字串比對就好，寧可多問：
 * 1. 兩個紀錄檔（access-log、approve-log）：Bash 只要提到就算（連 cat、tail 也問），寫入類工具的路徑提到也算
 * 2. 自動允許設定（auto-allow 檔名或端點）
 * 3. 紀錄檔保護（chflags）
 * 4. 本機金鑰（local-key）
 * 5. 操作別人的權限：/perm、/stuck、/approve 端點，decisions/、approvals/ 路徑（顧問條件 2）
 */
export function autoExcluded(tool: string, text: string): ExcludeWhy | undefined {
  const t = text.toLowerCase()
  const shellish = !WRITE_TOOLS.has(tool) // Bash、Codex 的 exec、其他未知工具都當成會執行
  if (/access-log|approve-log/.test(t) && (shellish || WRITE_TOOLS.has(tool))) return 'log'
  if (/auto-allow/.test(t)) return 'auto-allow'
  if (/\bchflags\b|uappnd/.test(t)) return 'log-guard'
  if (/local-key/.test(t)) return 'local-key'
  if (/\/(perm|stuck|approve)(\b|\?|$)|\/approve-result/.test(t) || /(^|[\/\s'"])(decisions|approvals)\//.test(t)) return 'others'
  return undefined
}

// ---------- 自動按 /stuck（3.2）：白名單，只選認得的一次性允許 ----------

export type StuckLike = { id: string; label: string }
/**
 * 白名單（顧問 11/27 補充）：畫面要是認得的「工具權限詢問」、選項要是認得的「允許這一次」才選；其他一律不選、等人按。
 * 新的、沒見過的畫面（信任資料夾、啟用 MCP 伺服器、登入、Hooks need review、第一次設定…）都不在名單，不用一條條排除。
 * 標題＝hr.ts stuckTitle 給的標題（STUCK_PATTERNS 的第二欄）；新增權限畫面要兩邊一起加，並補 autoAllow.spec 的表格。
 */
export const PERMISSION_TITLES: ReadonlySet<string> = new Set([
  '權限確認', // Claude「Do you want to proceed / make this edit」、Codex「Would you like to run the following command」、agy「Allow calling this tool?」
  'Allow this read outside the working directories?', // Claude 讀工作資料夾外的檔
])
/**
 * 認得的工具（白名單，顧問 11/27）：權限畫面上要看得到下面其中一種工具的標頭，才算「認得的工具權限詢問」；
 * 標題是「權限確認」但畫面上是沒見過的工具，照樣不選。給伺服器送鍵前對重抓的整個畫面用（autoKnownTool）。
 * Claude：Bash command／Edit file／Create file／Read file／Fetch／Web Search／Tool use（MCP）／Edit notebook；Codex：run the following command／make the following edits；agy：Allow calling this tool?
 */
const KNOWN_TOOL = /^\s*[│┃║]?\s*(Bash command|Edit file|Create file|Read file|Fetch|Web Search|Tool use|Edit notebook)\b|Would you like to (run the following command|make the following edits)\?|Allow calling this tool\?|Allow this read outside/im
export const autoKnownTool = (screen: string): boolean => KNOWN_TOOL.test(screen)
/** 認得的「允許這一次」：Claude「Yes」、Codex「Yes, proceed」（可能帶快捷鍵 (y)）、agy「Yes, allow tool call」（spike 4.9 真畫面）；(y/n) 的 y */
const ONCE = /^(\d+\.\s*)?(yes|yes, proceed|yes, allow tool call)(\s*\((y|enter)\))?$/i
/** 多一道保險：就算文字像，帶長期效果字樣的也不選（顧問 11/26；agy 的 approve all、turbo、persist、elevate） */
const PERSIST = /always|don['’]?t ask|do not ask|never ask|ask again|for (this|the) (session|project|directory|folder)|all (commands|edits|tools)|allow all|approve all|turbo|persist|elevat|remember|trust|mcp server|all future|enable|永久|不再(詢)?問|不要再問|一律|總是|以後都|全部允許|這個(資料夾|專案)都/i
/** 從畫面的選項挑「允許這一次」；不是認得的權限畫面、或沒有認得的一次性允許，回 undefined（不自動按，等使用者） */
export function autoPick(options: StuckLike[], title = ''): StuckLike | undefined {
  if (!PERMISSION_TITLES.has(title)) return undefined
  for (const o of options) {
    const l = o.label.trim()
    if (PERSIST.test(l)) continue
    if (ONCE.test(l) || (o.id === 'y' && l === '是（y）')) return o
  }
  return undefined
}
