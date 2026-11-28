export type OfficeMode = 'idle' | 'thinking' | 'typing' | 'reading' | 'error' | 'done' | 'waiting' | 'blocked'

export type Role = 'manager' | 'staff'

/** 對外動作的種類：mail＝寄信（影印機）、file＝上傳文件（檔案櫃）、push＝推 git（郵筒） */
export type ErrandKind = 'mail' | 'file' | 'push'

/** 辦公室裡走來走去的那一隻：貓、小寶寶或銀喉長尾山雀（/office pet 切換，存在 $.store） */
export type Pet = 'cat' | 'baby' | 'bird'

/** 辦公室裡的一位同事 = 一個 Claude Code session */
export type Coworker = {
  id: string
  name: string
  mode: OfficeMode
  tool: string
  isMe: boolean
  role: Role
  /** 職稱（自由填寫，例如 IT、查證）；不畫在像素圖上，可用中文 */
  title?: string
  /** title 是辦公室自動帶的（session 名稱或使用者指令前 16 字），不是模型／使用者手動設的；名單標「(自動)」 */
  titleAuto?: boolean
  /** title 最後一次設定的時間（ms）：自動帶的放超過 30 分鐘、又來新指令才換 */
  titleAt?: number
  /** 最新一則使用者指令：前 16 字與時間（ms）；手動 title 過期時名單附在「目前」欄 */
  prompt?: { text: string; at: number }
  /** 目前 mode 從什麼時候開始（ms）：名單算「等核准 N 秒」 */
  since?: number
  /** 最後一次出錯：摘要（一行、最多 80 字）與時間（ms） */
  lastError?: { text: string; at: number }
  /** 這個視窗開著辦公室面板 */
  office?: boolean
  /** 開著面板且核准開啟（/office approve on）：有這樣的視窗在，等核准的 session 才把單送來辦公室 */
  approve?: boolean
  /** 正在等辦公室裡有人核准：工具名、送單時間與截止時間（ms，過了就交回終端機）；畫面上他拿著紙去櫃台排隊 */
  approval?: { tool: string; at: number; deadline: number }
  /** 回信位址（uds:<CLAUDE_CODE_MESSAGING_SOCKET>）：沒有 ListAgents 名稱時，SendMessage 的 to 填它也送得到 */
  addr?: string
  /** 自己宣告的權限模式：true＝auto（ask 交給分類器，不等人），不會舉手等核准 */
  auto?: boolean
  /** 被 auto 模式分類器擋下、等使用者在這個視窗說「放行」：工具名與時間（ms）；使用者下一次輸入時清除 */
  blocked?: { tool: string; at: number }
  /** 歸屬：主管的 ListAgents 名稱（例如 user-30）；符合在線主管的就是他的 peer，坐右邊那一區 */
  team?: string
  /** 最近一次對外動作（寄信／上傳文件／推 git）：各視窗據此播放走去影印機／檔案櫃／郵筒的動畫 */
  errand?: { kind: ErrandKind; at: number }
  /** ListAgents 上的名稱（SendMessage 的收件者就是它），不顯示，只用來找人 */
  agent?: string
  /** ListAgents 名稱後面那組 [ref]（例如 180a9b）：兩個 session 同名時，SendMessage 要靠它分辨 */
  ref?: string
  /** 最近一次送出訊息：收件者名稱與時間（ms） */
  sentTo?: string
  sentAt?: number
  /** 最近一次收到別的 session 的訊息（ms） */
  gotAt?: number
  /** 非互動的一次性對話（claude -p、SDK）：不畫成員工，在走廊收成一個「⚙ <前綴> ×N」徽章 */
  oneshot?: boolean
  /** 這個 session 行程的 CLAUDE_CONFIG_DIR（沒設就沒有）；AI 改不了自己的環境變數，可拿來分辨 session 屬於哪一套設定 */
  configDir?: string
  /** 同一個 session 編號另有一個視窗在跑（--resume 接到同一段對話）：兩邊輪流蓋同一個狀態檔，名單只看得到一列 */
  dup?: boolean
  /** 目前 context 佔比（0-100，最近一次回應；剛開或剛壓縮完還沒有回應時沒有）與這個 session 被壓縮過幾次；名單的 ctx 欄 */
  ctxPct?: number
  compacts?: number
  /** 這個 session 累計用掉的新 token（未快取輸入＋寫入快取＋輸出；不含快取讀取），從對話檔加總；名單的 new tok 欄，找最花的人 */
  newTokens?: number
  /** 啟動時的 --name（classic SessionStart 的 session_title）：一次性對話靠它的前綴分組 */
  label?: string
  /** 不是 Claude Code：agy＝Antigravity CLI（agy/agy_office.py 寫的狀態檔），SendMessage 送不到，改用 office_send 工具（0.64.3） */
  kind?: 'agy' | 'codex'
  /** agy 才有（0.65.0）：app＝Gemini App 裡的對話（沒有工作區）、cli＝終端機的 agy */
  surface?: 'app' | 'cli'
  /** agy 才有：它載入的 agy 外掛版號（agy/plugin.json 的 version；install 複製的那份） */
  agyVer?: string
  /** 這位的外掛載入的版號（0.63.25；Claude 的外掛寫，Codex／agy 沒有） */
  ver?: string
}

/** 個人按鈕（~/.claude/pixel-office/buttons.json）：prompt 送給這個視窗，url 用瀏覽器開 */
/** 個人按鈕：沒有 object 的畫成面板底下一排；有 object 的取代那件家具的預設選單（object 見 FURNITURE） */
export type CustomButton = { label: string; prompt?: string; url?: string; object?: string }

declare module 'claude-code' {
  interface PluginState {
    'pixel-office': { crew: Coworker[]; night: boolean; buttons: CustomButton[]; instance: string; pet: Pet }
  }
}
