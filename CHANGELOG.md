# CHANGELOG

> **「某一版出了什麼」的正本。** 一版一段、最新在上。每段四件事：**改了什麼／為什麼／commit／issue**；0.60.0 起加第五件 **升級要做的**：已裝的人更新後要自己動手的（舊角色卡要改的欄位、要重裝的 Codex／agy、抄出去的設定），沒有寫「無」。外掛升版後第一則指令會叫模型讀這一欄。
> 🔴 **bump `.claude-plugin/plugin.json` 的那個 commit 要同時寫這裡**，不要事後補。
> 「為什麼」只寫 commit 內文或使用者裁示裡有的；查不到寫「待補」，不推測。
> 0.1.0～0.30.4 在 [llm-wiki-plugin](https://github.com/Q00jkf/llm-wiki-plugin) 開發（當時路徑 `plugins/pixel-office/`），2026-10-29 連同歷史搬來；那段的 commit 欄寫的是舊 repo 的 hash。

---

## 0.67.4 — 2026-12-02 — 員工總覽拿掉「開專案」；新工具 office_project 給本地 AI 開專案主管

- **改了什麼**：
  - 手機「員工總覽」拿掉標題列的「開專案」鈕和「長按空白開專案」；人事室首頁、桌子選單的開專案照舊。
  - 新 MCP 工具 `office_project`（Claude 外掛）：`action=list` 照專案列出主管卡（名字、代號、說明；已在線的寫是誰）；`action=open` 給專案＋角色或代號，開那位主管。找不到或不只一張、已經在線都不開。`perm` 沒給是手動，只收 default／plan／read-only／auto。走伺服器的 `GET /projects.json`、`POST /summon`，帶本機金鑰。
  - `/projects.json` 每張卡多一個 `online`；`/summon` 開成功也記招聘紀錄（跟 `/hire` 一樣，狀態卡會寫「電腦招的・自動模式」）。
  - team skill 補 `office_project` 和 `/projects.json`、`/summon` 的呼叫方式。
- **為什麼**：「開專案」放在員工總覽容易誤會；改成工具，讓本地 AI 也能開專案主管。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）；Claude 視窗 `/reload-plugins` 或重開，才看得到 `office_project`。

## 0.67.3 — 2026-11-30 — 員工總覽：每位主管可以收合底下的人

- **改了什麼**：員工總覽裡底下有人的那列右邊一顆 ▶／▼，預設收起，展開狀態記在這支手機上；收著時寫「底下 N 人・幾位等你・卡在允許・卡住」。「沒掛主管」那組也能收合。
- **為什麼**：人多時整頁太長，先看各主管底下的狀況就好。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）。

## 0.67.2 — 2026-11-30 — 手機頂端「員工總覽｜人事室」；關係圖改名員工總覽；拿掉底部分頁列

- **改了什麼**：
  - 頂端右上改成兩顆「員工總覽｜人事室」；窄螢幕（320 寬）人數縮寫成「8 在線・3 等你」，再放不下只寫「8 在線」。
  - 「員工總覽」就是原本的關係圖；開著時按 × 或再按一次回辦公室。
  - 人事室拿掉「員工」頁（協作桌、排班、薪水單、開專案、在 App 裡的 Codex 照舊在人事室首頁）。
  - 底部「辦公室｜關係」分頁列拿掉。
  - Codex 看守版本升到 3：開著的舊看守會被 hook 換成 0.67.1 修過心跳的新版。
- **為什麼**：員工頁和關係圖重複；入口放在頂端、少一排分頁。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）。Mac 不用重裝 Codex 整合（看守由 hook 自己換）。

## 0.67.1 — 2026-11-30 — 排班收件人與操作結果

- **改了什麼**：
  - 排班遇到同名的人會保留原收件人並回報失敗；只有成功交付才更新收件人。手動執行也回傳實際結果。
  - 只有解雇路徑能結束對話；示意操作、存取紀錄和操作處理共用同一份已限制大小的請求內容。
  - Claude 的模型和投入程度只透過對話裡的外掛設定，不再在 tmux 打 `/model`、`/effort`（那會改到其他對話共用的預設值）；外掛不在線時回原因。
  - Codex 的心跳會略過欄位異常的成員紀錄，其他成員繼續更新。
- **為什麼**：避免排班送錯人、避免改到共用設定、讓解雇的路由單純。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）；舊的 Claude 對話重載外掛後才能從手機換模型與投入程度；Codex 整合更新後才會套用心跳修正。

## 0.67.0 — 2026-11-30 — 問題卡 office_ask：「摘要＋一個問題＋按鈕」

- **改了什麼**：
  - 新工具 `office_ask`（Claude 外掛、Codex、agy 三邊同名同參數）：一輪做完要使用者決定時，交「摘要（300 字內）＋一個問題（120 字內）＋1～3 個選項（每個 20 字內，第一個是建議）」。寫在辦公室資料夾的 `asks/`。
  - 手機：完整對話下面、員工卡、人事室「等你回覆」、整桌回覆都畫成問題卡；按了就把按鈕上的字當成回覆傳給他（只是文字，不能替權限詢問按允許），不跳確認。有問題卡、閒著的人狀態寫「在問你」，算進「等你」。
  - 電腦面板：狀態卡和協作桌「回覆等你的人」也畫問題卡。
  - 清卡：Claude 在使用者送出下一句話時；Codex 在下一個 UserPromptSubmit；agy 在一輪結束後的下一個 PreInvocation。
  - 系統提示和 team skill 加「要使用者決定時呼叫 `office_ask`」。
- **為什麼**：比照 Claude Desktop 的「下一步」框，讓使用者在手機上按一下就能回答。
- **已知**：Codex 收到同事的 `office_send` 也會清卡；真的 Codex、agy 只做過 hook 層實測。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）；電腦面板和 Claude 視窗 `/reload-plugins` 或重開，才看得到 `office_ask`；Codex 視窗重開（Windows 的 codex-win 會自動跑新版）；agy 要關掉所有 agy 視窗後重跑 `python <外掛資料夾>/agy/agy_office.py install`。

## 0.66.5 — 2026-11-30 — 辦公室招的人預設不開 Remote Control

- **改了什麼**：手機、面板招聘和叫角色原本固定加 `--remote-control`，現在預設不加；`remote.json` 寫 `"hireRemoteControl": true` 才加。新招的人不會出現在 Claude App 的 Remote Control 清單，要用辦公室的手機頁或電腦面板跟他講話。
- **為什麼**：多數人不需要每位員工都掛在 Remote Control 上。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）。已經開著的人照舊，新招的才生效。

## 0.66.4 — 2026-11-30 — 卡住畫面的選項按鈕更保守

- **改了什麼**（手機替新員工按確認畫面的選項）：
  - 從畫面最下面往上找游標；選項的文字要跟游標那行同一欄起頭；結尾是「:」「?」的行當標題，不當選項；清單上邊界不確定、或超過 9 項時只留「取消」。
  - 要移方向鍵的選項，移完先重抓畫面，游標停在要選的那項才按 Enter，對不上就不按。
- **為什麼**：把說明文字誤認成選項時，往上可能繞到清單最下面選錯；寧可少一顆按鈕、請人到電腦上按。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）。

## 0.66.3 — 2026-11-30 — 新員工「信任資料夾」畫面：手機的「確認」會選到 No, exit

- **改了什麼**：Claude Code 2.1.332 的信任畫面改成沒有編號的清單（游標一開始停在「No, exit」），原本手機只給一顆「確認（Enter）」，按了等於選 No。現在每個選項有自己的按鈕（Yes 是 Down＋Enter）；畫面上有游標清單時不再給單獨的 Enter。
- **為什麼**：新員工按確認就直接被關掉。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）。偵測只在招聘後 60 秒內跑，已經卡住的要到電腦上按。

> **0.66.3～0.67.4 都只在 Mac 上驗過。** Windows 那半：招聘、叫角色、`office_project` 開主管走 `open_role.py` 開視窗，預設一樣不加 `--remote-control`；Windows 招聘的卡住提醒卡本來就沒有選項按鈕，所以 0.66.3、0.66.4 的按鍵修正在 Windows 上不會用到；`office_project` 開的專案資料夾若還沒信任過，會回「先信任資料夾」的說明而不開（手機招聘可以帶確認再開，工具沒有）。`office_ask` 的 Codex、agy 部分在 Windows 走同一支 `codex_office.py`、`agy_office.py`，沒有在 Windows 實機跑過，請 Windows 使用者升級後回報。

## 0.66.2 — 2026-11-29 — 招聘站姿與 Q 版圖重畫（Claude 換長裙版）；人事室頭像改 Q 版小圖

- **改了什麼**：
  - **招聘站姿** `kv_stand_<角色>`：四張換成重畫的全身圖，Claude 換成長裙版。圖框高度不變，只露出頭頂到大腿上段（跟舊的半身範圍差不多），底部照舊淡出；窄螢幕（≤360 寬）縮的是框，不縮圖。
  - **Q 版中圖** `kv_chibi_<角色>`（員工卡、完整對話標題）：四張換新。
  - **人事室頭像**：改用新的 Q 版小圖 `chibi_<角色>_24／32／48／144`，照顯示尺寸（最大 44px）乘螢幕倍率挑夠大的最小一張：2、3 倍螢幕用 144，1 倍用 48；某個尺寸沒有就用有的最大一張，都沒有退回 `face_`。關係圖、同桌名單、「等你回覆」小窗照舊用 `face_`。
  - 新圖都拿掉了 PNG 的 eXIf 區塊（像素不變）。
  - 招聘站姿每張約 310–400 KB（舊的約 170–200 KB），只有開招聘才抓；首頁第一次載入不變。
- **為什麼**：原本畫好的大中小去背圖沒有用上；換上後依使用者意見，招聘圖只顯示上半身、人事室用小圖；3 倍螢幕上 48px 圖撐到 132px 會糊，所以補 144。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）；手機重新整理（圖帶內容雜湊，會自己抓新的）。

## 0.66.1 — 2026-11-29 — 「⚡ agy：本身自動」改標在設定頁最上面；「智力與模式」改名「模型與用量」，收成一顆按鈕

- **改了什麼**：
  - **拿掉橫幅**：手機頂端、電腦面板頂端的「⚡ agy：本身自動」橫幅拿掉；名牌前的 ⚡ 照舊。
  - **改標在設定頁**：agy 本身設定為自動執行的那位，設定標題下第一行是醒目說明「⚡ 這位 agy 本身設定為自動執行：大部分動作不會停下來問；有詢問時辦公室看不到也按不到，要到 agy 視窗按。」，沒有關閉鈕（那是 agy 的全機設定，辦公室改不了）。狀態卡不再重複這句。
  - 按「全部關閉」辦公室自動允許時，照舊補一句「agy 的自動執行不受這顆按鈕影響」。
  - **「模型與用量」**：設定第一段「智力與模式」改名「模型與用量」。平常只有一顆按鈕寫目前的設定（例如「Opus 5.5・高・自動 ▾」，切換中寫「模型切換中 → …」），按一下才彈出原本的三欄（模型｜投入｜模式）。
    - 手機：三欄在按鈕下面彈出、蓋在後面段落上，不推開版面；點外面收起；選一格送出、回應後收起；切到「手動」時選單先收起，警告卡出現在按鈕下面。
    - 電腦面板：往下展開三欄；有回應或 30 秒逾時就收起；關掉卡片再開是收著的。
  - 測試：面板、e2e 跟著改；e2e「只能傳話的人」那則原本偶發失敗（等 300ms 才量，輪詢會蓋回資料），改成同一次設好畫完就量。
- **為什麼**：使用者覺得頂端橫幅太顯眼，說明放在 agy 的設定最上面就好；設定第一段改成按一下才展開的下拉選單。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）；Claude 視窗 `/reload-plugins` 或重開。

## 0.66.0 — 2026-11-28 — 合併 Mac 線：電腦面板、Mac 上的 agy、新桌椅與工作動畫、手機設定同一頁、團隊分桌

這版把一直在 Mac 上開發、沒有公開過的那條線（內部版號 0.64.0～0.65.20）跟公開版 0.64.10 合在一起。版號跳到 0.66.0，兩邊的人都收得到升版提醒。

- **改了什麼**（Mac 線帶進來的，照功能列）：
  - **電腦面板 v2**：在 Claude Desktop 的面板點人開狀態卡，可以傳話、打斷、看完整對話；按允許、選項、換模式、換模型與投入程度；自動允許（每個人可開關，頂端紅條一鍵全關）。面板跟手機頁讀同一台伺服器，用本機金鑰。
  - **本機金鑰只收本機連線**：用金鑰按允許、選項、換模式、自動允許、換模型、投入程度時，請求一定要從 127.0.0.1／::1 進來。
  - **紀錄檔保護**：approve-log、access-log 設成只能附加（macOS `uappnd`），換檔照「解除→改名→新檔設回」，任何一步失敗都告警。
  - **傳話給 Codex／agy**：MCP 工具 `office_send(to, text)`；名單上 Codex、agy 那欄寫的就是 `office_send to=<名牌>`。
  - **agy 在 Mac 上**：hook、Gemini App 的對話、從辦公室招 agy 進 tmux（`po-agp-…`）；agy 閒著時伺服器打固定一句叫醒它看收件夾。
  - **手機**：圖文一起送（最多 4 張）；外掛版本太舊的標示；設定改成同一頁四段（智力與模式三欄、對話、人事、危險）。
  - **桌子選單重做**：人數從素材表讀、改小先確認、缺主管、回覆等你的人、共用筆記、設成一組。協作桌只有 4 人和 8 人；一隊超過 8 人自動開「某某團隊（2）」分桌。
  - **畫面**：新桌椅與工作圖（坐下來在桌上工作、狀態燈；思考中也播），走道收窄、照腳的高度排前後，坐下和站著一樣大；舊人物圖、舊椅子素材刪掉，清單頭像用 `face_<角色>`。
  - **拿掉開會**：`/table-meet`、`/meeting.json`、`office_meeting` 都沒了；舊的 `meetings-<port>.json` 啟動時改名保留，不刪。
  - **電腦招聘可選自動模式**：帶本機金鑰的 `/hire` 可以指定 `"perm": "auto"`；沒指定照舊是手動。
- **兩邊合在一起時選了哪一邊**：
  - 自動開桌的人數：用 Mac 線的 4／8 桌與分桌；公開版 0.64.7 的「部門主管坐回自己那桌」照留。
  - 招聘 agy、Codex：兩套都留，用 `process.platform` 分。Windows 照 0.64.5／0.64.6 開成視窗、可選模型與模式；Mac／Linux 開在 tmux，agy 照它自己的設定。
  - 手機按鈕用 0.64.4 的木頭風新圖；桌子選單有「叫角色到這桌」「開一般 session 到這桌」「開主管到這桌」（分桌不放）；設定頁人事段有「叫他的團隊成員」，危險段的「關掉（之後可以接回來）」跟解雇分開，`hookBlocked` 的說明放在「智力與模式」最上面。
  - 清單頭像照 0.64.9 的 `faceOf`。
- **🔒 瀏覽器登入（0.64.1）收緊**：
  - `po_b` cookie 只有「網址是 127.0.0.1／localhost＋本機連線」才算；按允許、選項、換模式、自動允許、換模型、投入程度一律不給瀏覽器（回 403，請在手機頁或電腦面板按）。
  - cookie 名字帶埠（`po_b_<埠>`），不同埠的辦公室不會互相登出；登入 12 小時到期，最多同時 20 個。
  - `/hire`、`/summon` 用瀏覽器登入時跟沒帶金鑰一樣，只能手動類模式。
  - 每次都記一筆的高風險端點：`/perm /stuck /hire /summon /helper /approve /auto-allow /model /effort /login-link`。登入連結、session 值不寫進任何紀錄。
- **🔒 已知事項**：本機金鑰存在 `~/.claude/pixel-office/local-key`（只有你自己能讀）。這台電腦上能跑指令的程式，包括能用 Bash 的 AI 對話，都讀得到它，也就能替自己按允許（從 0.64.x 的 Mac 線起就是這樣）。這是設計上的取捨：防線是「只收本機連線＋每一次都記在 access-log、標 risk high」。介意的話，定期看 access-log 裡 `via:"key"` 的 `/approve`。
- **只在 Mac 驗過**：這版的測試都在 macOS 上跑；Windows 那半（開視窗招聘、`codex-win/`、`spawnSyncW`、agy 視窗）沒有在 Windows 實機重跑，請 Windows 使用者升級後回報。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）；Claude 視窗 `/reload-plugins` 或重開；Codex、agy 外掛照 0.64.5／0.64.6 重裝（Windows）。Mac 上第一次開 agy 照 `docs/使用說明.md`「Antigravity CLI」裝 hook。

## 0.64.10 — 2026-11-28 — 設主管只能掛在線主管（Claude、Codex、agy）；關係圖也認名牌

- **改了什麼**：
  - 三邊的 `office_profile` 設 team 時先比對在線主管：ListAgents 名稱、名牌、名字完全相同 → 存成他的 ListAgents 名稱；只有一位在線主管的 ListAgents 名稱或名字包含它（「GUANGUAN」→「接手GUANGUAN主管位置」）→ 也認他；其他（打錯、不在線、員工、對到好幾位）一律報錯、不存，回覆列出在線主管。Claude：`hooks/register.tsx` 的 `resolveTeam`；agy、Codex：`agy/agy_office.py`、`codex/codex_office.py` 的 `resolve_team`。
  - 只檢查 AI 自己呼叫的 `office_profile` 工具。系統寫的不檢查：招聘、叫角色事先登記（`PO_PRESET`、`open_role.py --team`）、手機人事令、主管改名後跟著改；使用者自己打的 `/office team` 也照寫。
  - `remote/v2/scene.js` 的 `relTree`：team 寫主管的名牌或名字也認（跟排座位的 `teamsOf` 一致）。
  - 測試：`hooks/office.test.tsx`「0.64.10」、`remote/agyhire.spec.ts`「resolve_team」（agy、Codex 各跑一次）、`remote/reltree.spec.ts`「0.64.10」。
- **為什麼**：jacky 11-28「我有開一個AGY 我開在GUANGUAN 下面 但是關係圖卻是在無主管那邊」。手機招聘時 team 登記的是「接手GUANGUAN主管位置」，agy（GG）進來後自己呼叫 office_profile 改成「GUANGUAN」，對不到任何在線主管：座位是招聘時釘的，照樣坐那桌，關係圖照 team 找主管，放到「沒掛主管」。三邊的 office_profile 原本都不檢查名字。jacky 裁示「只能用當前存在的主管」：主管暫時不在線也不能掛。
- **代價**：主管暫時關視窗時，底下的人（含部門主管）不能用 office_profile 掛過去，要等主管上線；原本「先掛著、等主管回來」的用法沒了（排座位、信箱那邊的處理照舊，只是 office_profile 不再寫入這種 team）。部分名字對到一位就自動認，回覆的 team 會是完整的 ListAgents 名稱。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）。Claude 視窗 `/reload-plugins` 或重開；Codex 視窗重開（Windows 的 codex-win 自動跑新版）；agy 要重裝外掛：關掉所有 agy 視窗，跑 `python <plugin>/agy/agy_office.py install`。

## 0.64.9 — 2026-11-28 — 手機清單頭像跟座位上的人同一張臉（共用一支 faceOf）

- **改了什麼**：`remote/v2/scene.js` 的 `faceOf`：清單頭像（關係圖、人事室、桌子成員、開會名單、等你回覆）照實際用的 AI（`species`；Codex 是 ChatGPT），跟辦公室座位上畫的一樣；拿掉照 id 輪四張臉。座位上、走動的全身圖、清單頭像改成都走 `faceOf`（桌上 AI 商標照舊照 AI 種類）：jacky「之後可能會出其他種的同AI換皮腳色」，換皮只改 `faceOf` 一處，兩邊不會再不一樣。
- **為什麼**：jacky 11-28「為什麼關係圖上面頭貼與實際不同呢」→「改成跟座位相同的頭貼」。0.63.60（美術 A #15）讓 Claude 員工在清單上照 id 輪 Claude／ChatGPT／Gemini／DeepSeek 四張臉，好分辨誰是誰；但臉同時代表用哪個 AI，現在 Windows 能招 agy、Codex 了，Claude 員工頂著 Gemini／ChatGPT 的臉會被當成別的 AI。
- **代價**：清單上的 Claude 員工又都是同一張 Claude 臉，分辨人要看名牌（推翻美術 A #15）。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767），手機頁重新整理。

## 0.64.8 — 2026-11-27 — 修：Windows 有 Codex 在線時手機頁斷線

- **改了什麼**：`remote/hr.ts` 的 `sharedPid` 在 Windows 不叫 `ps`，照 Codex 狀態檔的 `shared`；`sharedPid`、`psUnix` 叫不起來 `ps` 時不丟例外。測試 `remote/agyhire.spec.ts`「sharedPid」。
- **為什麼**：jacky 11-27「office斷線了為什麼」。0.64.6 起 Windows 的 Codex 進得了辦公室，`/state.json` 算 Codex 狀態時叫 `ps`；8767 是從 PowerShell 啟動的，PATH 裡沒有 `ps`，`Bun.spawnSync` 丟「Executable not found in $PATH: "ps"」，整個 `/state.json` 回 500，手機頁顯示斷線。從 Git Bash 啟動的伺服器有 `ps`，所以測試伺服器重現不出來。
- **代價**：Windows 上分不出 Codex 是不是共用的常駐程式開的，照狀態檔記的（Windows 招聘一律 `--no-daemon`，本來就不是）。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）。

## 0.64.7 — 2026-11-27 — 部門主管坐回自己那桌；自動開的桌照人數加大

- **改了什麼**：`hooks/officeV2.ts` 的 `teamsOf`：部門主管（自己底下有人、team 掛上一層主管）只算自己那一隊，不再同時算上一層主管的組員。`assign`：自動開的桌（`auto`）組員比桌子多時照人數加大（2／4／6／8，最多 8），使用者建的桌不動、不縮小。測試 `hooks/office.test.tsx`「0.64.7」。
- **為什麼**：willy設計 11-27 轉 jacky 的回報：部門主管 willy設計 坐在 willy主管 那桌，自己的「willy設計團隊」桌 0 號空著，組員 willy實作 沒桌（Table 欄「—」）。根因：部門主管被算進兩隊，`assign` 的 ② 照 agent 名排，先排到 willy主管 那隊就把他放進那桌；輪到自己那隊時他已經有座位，0 號不坐，組員只能從 1 號起坐，自動開的桌只有 2 個位子，第二位組員坐不下、改坐辦公區。跟 `scene.ts` 的 `isDeptLead`（底下有人才自成一隊）不一致。自動開的桌只照開桌當下的人數定大小，之後加組員坐不下：jacky 11-27 選「自動開的桌依人數自己加大，最多 8 人」。willy實作「壓縮後重新登記沒帶上桌」的推測不對：它的 team 是對的，是桌子坐不下。
- **代價**：部門主管底下有人時，上一層主管那桌少他一個人；上一層主管只帶著部門主管、沒有其他組員時，上一層那桌不再算團隊（主管被拖過的照舊坐原位）。自動開的桌只長不縮（組員離開後桌子照舊大，整隊都不在線時照舊收掉）；超過 8 人的照舊坐辦公區；使用者建的桌照舊不自動加大（0.63.58 顧問裁示）。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）；開著的視窗下次 `/reload-plugins` 或重開後名單的 Table 欄才會變。

## 0.64.6 — 2026-11-27 — Windows 的 Codex 外掛修好；手機可以招聘 Codex、用 Codex 叫角色（Windows）

- **改了什麼**：
  - 新增 `codex-win/`（Windows 的 Codex 外掛，五個檔永遠不改）：`po_launch_win.py` 跑 Claude 外掛 cache 最新版的 `codex/codex_office.py`，之後升版不用重裝、不用再按 Trust all。`remote/codex-win.spec.ts` 釘 sha256；`.gitattributes` 讓 `codex-win/` 不轉換換行。
  - `codex/codex_office.py`：hook 開場讀 `PO_PRESET`（職稱、主管、角色、檢查點檔、名牌、agent、launch），存好狀態才刪；`install` 在 Windows 印 codex-win 的安裝指令。
  - `scripts/open_role.py` 加 `--agent codex`（`codex --no-daemon … -C <資料夾> -- <開場句>`）、`--agent-arg`、`--cp-file`；暫代 id `cxw-<8 碼>`。
  - `remote/hr.ts`：`hireWindows` 碰到 Codex 改走 `hireCodexWin`（模型、投入程度、權限照 Mac 版驗；檢查點、開場句同 `codexBrief`）；`summonRole` 可以用 Codex 開角色；`agyByLaunch` 也找 Codex；新增 `codexInstalled`、`LAUNCH_PREFIX`。`CODEX_WIN_TEXT` 只剩生圖幫手用。
  - `remote/server.ts`：Windows 的 `/hire` 帶 Codex 改走 `hireAt`；狀態多 `hireWin`、`codexSummon`，`noCodexHire` 只在沒裝 codex 時出現；暫代座位對位也認 `cxw-`。
  - `remote/v2/scene.js`：Windows 上招聘選 Codex 的說明改成「電腦上開一個 Codex 視窗」；角色卡清單的「誰來開」多 Codex。
- **為什麼**：jacky 11-27「為什麼不能開codex 呢」→「你做好我到codex 上面按即可」。查到兩個原因：① 0.63.60 把 Codex 外掛的設定檔搬到 `codex-stub/`（只給 Mac／Linux），Codex 設定還指著 `codex/`，`codex plugin list` 直接報錯，Windows 的 Codex 進不了辦公室；② Windows 招聘 Codex 原本就延後（Codex 那套靠 tmux）。
- **代價**：Codex 只能當員工或行政；手機不能替它按允許、換模型、按鍵、交給 App，只能傳話；生圖幫手在 Windows 照舊不行；會花 ChatGPT 的用量。`codex-win` 不做 Mac 那套逐層權限檢查，信任範圍是使用者自己的 Claude 外掛 cache。`remote/codex-stub.spec.ts` 在 Windows 有 4 個失敗，是 Mac／Linux 專用的測試，本來就這樣（沒改 codex-stub）。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：Windows 用 Codex 的：跑 `python <plugin>/codex/codex_office.py install` 照印出的四行重裝 Codex 外掛，開 Codex 選一次 **Trust all**（之後升版不用再按）。重開辦公室伺服器（8767）。

## 0.64.5 — 2026-11-27 — 手機可以招聘 agy、用 agy 叫角色（Windows）

- **改了什麼**：
  - `scripts/open_role.py` 加 `--agent agy`：視窗跑 `agy`（開場句用 `-i`，`--model`、`--effort`、`--add-dir` 照帶，模式只轉 auto／acceptEdits／plan，其他照 agy 預設）。預先登記寫 `presets/agp-<8 碼>.json`，用環境變數 `PO_PRESET` 交給 agy；印出的 sid 是這個暫代 id。
  - `agy/agy_office.py`：hook 開場時讀 `PO_PRESET`，套用名牌、職稱、主管、角色、`agent`、`launch`，存好狀態檔才刪登記檔。
  - `remote/hr.ts`：`hireWindows` 碰到 `agent=agy` 改走 `hireAgyWin`；`summonRole` 帶 `agent=agy` 用 agy 開角色。新增 `agyModeArgs`、`agyInstalled`、`agyModels`（背景跑 `agy models` 一次）、`agyByLaunch`、`AGY_PERMS`。90 秒沒進辦公室的提醒也認 agy。
  - `remote/server.ts`：狀態多 `agyHire`、`agyModels`、`agyPerms`；新增 `resolveAgyPins`：座位先釘暫代 id，agy 上線後換到 `agy-<對話 id>`，30 分鐘沒來放掉。
  - `remote/v2/scene.js`：招聘的「誰來做」多 agy（造型、模型清單、投入程度、模式跟著換，不能選主管）；「從角色卡挑」清單多「誰來開」（Claude／agy）。
- **為什麼**：jacky 11-27「為什麼不能開codex 呢……還有 AGY也是」→ 看完提案說「先做 agy」。原因是 Windows 招聘只做了 Claude，Codex 那套靠 tmux 另議，agy 從來沒接。
- **代價**：agy 只能當員工或行政；手機不能替它按允許、換模型、打斷，只能傳話；會花 Google 的用量。沒交代工作的 agy 要等使用者在視窗打字才進辦公室。只有 Windows。實測（8782）：招聘一位 agy 坐協作桌，名牌、職稱、主管、座位都對上；第一次因為重裝外掛後 hook 跑了 12 秒被 agy 砍掉（逾時 10 秒），登記先被刪了，所以改成存好才刪。叫角色那條只跑了單元測試，沒有實際開。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重裝 agy 外掛：關掉所有 agy 視窗，跑 `python <plugin>/agy/agy_office.py install`；重開辦公室伺服器（8767）。

## 0.64.4 — 2026-11-27 — 手機頁按鈕統一成像素木頭風；招聘畫面可以從角色卡挑

- **改了什麼**：
  - 新增 `remote/build_ui_buttons.py`：重畫 `remote/v2/assets/` 的 `ui_btn_*`（primary／secondary／danger／danger_solid 與各自的 _down）、`ui_card*`、`ui_chip*`：深木色粗外框、切角、上緣亮線、下緣厚陰影，按下＝陰影跑到上緣。尺寸與九宮格切法不變，用到它們的按鈕不用改 CSS 就一起換。
  - `remote/v2/scene.css`：人事室的入口列（員工、協作桌、開專案…）、快捷鈕原本是藍綠圓角框，改用同一套邊框圖。
  - 招聘新員工（點空椅子、人事室＋招聘）最上面加「從角色卡挑」：照當下選的「坐哪」，有 Claude 主管的桌＝叫角色到這桌（含其他專案）、沒主管的桌＝開主管到這桌、辦公區＝開專案。
- **為什麼**：jacky 11-27「現在的 app 的按鈕看起來很醜」→「按鈕照像素木頭風改」。原因是同一畫面混了四種按鈕：人事室頂端的木頭厚邊、細金線扁平、藍綠圓角框、深藍實心。jacky 11-27「為什麼按椅子進到招聘新員工時沒有看到 role 的選擇」：招聘畫面原本只有自己取名，角色卡只接在叫團隊成員、開專案、點協作桌。
- **代價**：顏色寫死在產生器的 STYLES，要改就改那裡重跑；人事室頂端「←」「＋招聘」是畫在頂端圖裡的，沒動。實測只在電腦瀏覽器的示意資料看過（主畫面、人事室、對話），手機上還沒看。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）；手機若還是舊按鈕，重新整理一次（圖片快取）。

## 0.64.3 — 2026-11-27 — 自己換新版不再在遠端連線的對話裡一直送 /reload-plugins

- **改了什麼**：
  - `hooks/selfreload.ts`：同一個版號只試 1 次（`RELOAD_TRIES` 3 → 1）；新增 `reloadRefused()` 認「not available over a remote connection」；`shouldReload` 多收 `blocked`。
  - `hooks/register.tsx` 的 `selfReload`：送完看 `/reload-plugins` 回的字（或丟出的錯），是「遠端連線不能用」就在這個對話記 `reload-blocked:<session>`，之後的新版也不再自己送。不事先排除 Remote Control 開的對話（`CLAUDE_CODE_ENVIRONMENT_KIND=bridge`），看到失敗才停。
- **為什麼**：jacky 11-27（主管轉）：GUANGUAN 主管（Desktop、手機遠端連著）升 0.64.1 後收到至少兩次 /reload-plugins，每次都回「isn't available over a remote connection」，使用者以為是主管在跑。根因：0.63.25 起每個新版最多試 3 次、隔 10 分鐘，送出去就算一次、不看結果；每發一版又重算。jacky 裁示「照提案做」。
- **代價**：遠端連線的對話第一次還是會看到一次那句錯誤（外掛查不到 Desktop 有沒有連遠端）；記成不能重載的對話之後遠端斷了也不會自己換版，要重開對話或自己打 /reload-plugins；一般對話重載剛好失敗也不再重試。遠端那條沒有實測（本機沒有遠端連線的對話可以重現），等下次升版看 GUANGUAN 那邊。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：無（開著的對話載入 0.64.3 後才照新規則）。

## 0.64.2 — 2026-11-27 — 叫團隊成員可以跨專案；點協作桌就能叫主管、叫角色

- **改了什麼**：
  - 手機頁（和電腦瀏覽器）點人 → 人事 →「叫他的團隊成員」，清單最下面多一段收起的「其他專案」：列整台電腦其他專案的第 1 層角色卡（含主管卡），按專案分組。叫出來一樣掛在被點的人底下，開在那張卡自己的專案（卡上的啟動位置 → 退路 → 專案資料夾），不是被點的人的資料夾。
  - `scripts/cards.py`：`roster` 多回 `others`；找專案的那段抽成 `project_dirs()`，「開專案」（`projects`）共用，結果不變（重構前後對照過）。
  - `remote/server.ts`：`memberCards` 加「其他專案・<名>」分組（`other: true`），`summonAt` 依它決定開在哪；`remote/v2/scene.js` 的選單把這幾組收進 `<details>`。
  - 點協作桌叫人：有一位 Claude 主管的桌，選單最上面多「叫角色到這桌」（角色卡清單，含其他專案）、「開一般 session 到這桌」（招聘，預先選好這桌）；沒主管的桌多「開主管到這桌」；**沒人坐的空桌點桌牌直接跳主管選單**，底下附「招聘一般 session 當主管」「桌子設定」。`/summon` 多收 `table`：坐哪、掛誰、沒主管的桌補主管全照招聘的 `hireAt`，只把開對話換成照卡開（`summonRole`）。
  - 設計檔 `docs/designs/windows-hire.md` 第 4 節補兩條。
- **為什麼**：jacky 11-27「有時候我需要跨專案叫人，在當下的主管下面，所以擴充一下」；「按沒有主管的桌子會直接跳出主管選擇，如果有主管了它裡面就可以選擇要找哪一個 role 或者開一個一般的 session」。
- **代價**：團隊裡的人可能分在不同專案，協作紀錄（collab.md）各在各的專案，主管要自己看；清單變長，所以預設收起。團隊視窗的關係圖（`team-window/`）還是只列本專案。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）才生效。

## 0.64.1 — 2026-11-27 — 這台電腦的瀏覽器也能開辦公室（不用 Cloudflare）

- **改了什麼**：
  - 新增 `scripts/open_office.py`：讀本機金鑰，`POST /login-link` 要一條一次性登入連結（60 秒、用一次），用預設瀏覽器打開；`GET /login?t=` 只收本機網址（127.0.0.1／localhost＋埠），換成 cookie `po_b`（HttpOnly、SameSite=Strict）後轉回首頁。之後這個瀏覽器直接開 `127.0.0.1:8767` 就行。
  - `remote/gate.ts`：多一種身分 `browser`（`BrowserLogin`：連結與 cookie 都只在伺服器記憶體，重開全部作廢），權限同本機金鑰：`/approve`、`/stuck`、`/perm` 照舊只認 JWT；cookie 只在本機網址算數，跨來源寫入照舊被 `sameOrigin(req)` 擋；`/login-link` 只給金鑰或 JWT，cookie 不能再要連結。
  - 沒登入的 401 文字改成說怎麼登入；手機頁（`remote/page.html`）收到 401 直接把這段顯示在頂端，不再只寫「還沒連上過」。
  - 文件：`docs/使用說明.md` 手機版一節、`skills/team/SKILL.md` 本機呼叫一節。
- **為什麼**：jacky 11-27：0.63.56 起本機瀏覽器開 `127.0.0.1:8767` 拿不到資料（畫面出來但一直沒連上），「讓沒有 cloudflare 的人能夠使用瀏覽器去看」。不退回「本機不驗證」：那是 0.63.56 刻意補的洞（本機任何程式都能當擁有者）。
- **代價**：同帳號能讀金鑰檔的程式也能自己要連結（跟 0.63.56 一樣，不更鬆）；cookie 不分埠，同一台電腦別的埠上的伺服器會收到它（本機程式，信任等級同上）；瀏覽器擴充功能看得到頁面。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：重開辦公室伺服器（8767）才生效。要用電腦瀏覽器看的人跑一次 `python <plugin>/scripts/open_office.py`。

## 0.64.0 — 2026-11-27 — Windows 上從手機開人（招聘、交接、幫手、解雇）＋手機叫角色、團隊、開專案、關係圖

- **改了什麼**（設計 `docs/designs/windows-hire.md`；分支 `feat/windows-hire` 合併）：
  - **Windows 招聘**（`remote/hr.ts` 的 `hire()` Windows 分支、`scripts/open_role.py`）：原本靠 tmux，Windows 一律不能開。改成呼叫 `open_role.py --json` 開一個獨立 PowerShell 視窗；`open_role.py` 補 `--session-id/--model/--permission-mode/--effort/--add-dir/--task-file/--role-type/--name-only/--json/--chrome/--remote-control`。開之前查資料夾信任（`~/.claude.json`，判斷停在 git 根目錄，跟 Claude 一樣），沒信任過手機先問；90 秒沒進辦公室發提醒卡（附資料夾路徑、「標題可能顯示 claude」）。交接、幫手沿用同一個 `hire()`。Mac／Linux 不變。
  - **PowerShell 引號**（`open_role.py` 的 `q()`）：`‘ ’ ‚ ‛` PowerShell 也當單引號，iPhone 智慧標點會打出 `’` 讓字串提早結束、後面被當指令執行；五種一起重複一次。
  - **Windows 解雇**：連開窗的 PowerShell 一起關（`hr/win-launch.json` 記 host pid）。
  - **「關掉」與「解雇」分開**：關掉＝收視窗、保留對話與名牌，之後可以接回來；解雇＝刪除。
  - **Codex 生圖幫手在 Windows**（`remote/helpers.ts`）：開之前就回「Windows 上還不能從手機招聘 Codex…」，不建交件夾、協作資料夾。
  - **手機叫角色**：`scripts/cards.py`（從 `team_window.py` 抽出，兩邊共用）；`/cards.json`、`/projects.json`、`/summon`（高風險端點）；手機「叫他的團隊成員」「開專案」（像素圖示）、「辦公室｜關係」分頁（關係樹，在線主管列在專案標題）。
  - **核准被擋時講清楚**（`remote/approve.ts` 的 `phoneOffCard`）：名冊 `hookBlocked`（組織要求的安全外掛讓 pixel-office 的權限掛點不跑）時，狀態卡與允許卡都寫「電腦的安全設定擋住，請到電腦上按」，不給允許／拒絕按鈕。
  - **Windows 上 bun 閒置後第一次 `spawnSync` 被假逾時砍掉**（bun 1.3.11）：共用 `spawnSyncW`，沒輸出又沒到逾時就重試一次；open_role、查程序、cards.py、git rev-parse 都改用它。open_role 失敗時回訊號、毫秒、stderr 最後幾行。
  - 🔴 **交接換主管（共用邏輯，Mac／Linux 也受影響）**（`remote/hr.ts` 的 `swapOrders`）：舊主管沒有上層時，新主管 `team` 清空，不再跟舊主管互相掛（原本會互指，關係圖成環）。
  - **`skills/team/roles.md` §5**：拿掉 Desktop `start_session` 那段，一律用 `open_role.py` 開獨立視窗（不重編號）。
  - 測試：`remote/winhire.spec.ts`、`summon.spec.ts`、`reltree.spec.ts` 新增；`server.spec.ts` 的 fakeHome 在 Windows 認得真家目錄（原本會把測試的桌子寫進真的 `office-<port>.json`）。
- **為什麼**：jacky 2026-11-26「好幫我改版讓window 可以開腳色 原本mac linux 的部分不要改道」、「然後開出製作 測試的session 最後你做確認 確保實際操作沒問題」；另議三項（關掉／解雇分開、核准被擋講清楚、roles.md §5）同日裁示。
- **實測**：2026-11-26～27 在 Windows 用測試伺服器 8782 逐條驗驗收準則 M1、M2、W1～W12 全過（W4 幫手、W10 Codex 生圖幫手 11-27 補驗）；報告在 repo 外的測試資料夾。手機核准本身在這台驗不到（組織安全外掛擋掛點），以單元測試涵蓋。
- **commit**：9a78cc3…aafecd0（16 個），合併 66ed1f8
- **升級要做的**：重開手機伺服器 8767（`remote/server.ts` 不經外掛安裝，舊程序跑的是舊碼）；開著的團隊視窗重開（`team_window.py` 改 import `scripts/cards.py`）；在用 team skill 的視窗重開或 `/reload-plugins`（roles.md §5 改了）。

## 0.63.62 — 2026-11-26 — Windows 實測後的一批修正：手機核准、Desktop 分頁、/clear 身分、手機傳話的狀態、頁面小修

- **改了什麼**：
  - **手機核准在 Windows 出不來**（`hooks/waiter.ts` 的 `SERVER_CHECK_PY`）：送單前確認 8767 上是辦公室伺服器，原本只用 `/usr/sbin/lsof`、`/bin/ps`，Windows 一律判斷「不是」→ 單不送。Windows 改用 `netstat -ano` 找監聽的 pid、PowerShell 看指令列（`\` 換成 `/` 再比 `remote/server.ts`），不開黑窗。Mac／Linux 不變。
  - **Windows 版 Claude Desktop 的分頁**（`remote/hr.ts`）：entrypoint 是 `claude-desktop`（Mac 是 `sdk-cli`），原本被當成終端機。現在算 App：手機上來源寫 App、關掉 App 分頁 10 分鐘後自動解雇（`remote/apptabs.ts`）也適用。查父程序、啟動時間的 `ps` 在 Windows 改成一次撈整張程序表（PowerShell，留 10 秒）。Windows 版 Desktop 沒有 bridge，解雇時提醒「Claude app 裡那個分頁要自己關或封存」。
  - **/clear 後主管掉了**（`hooks/register.tsx` 的 `followSession`）：換到沒存過身分的新編號時，沿用原本的名牌、角色、主管、職稱並存起來（原本全部重設）。
  - **手機傳話後一直顯示閒著**（`hooks/register.tsx` 的 `takeCommand`）：外掛自己送進對話的話，自己的 prompt.submit 掛點聽不到，狀態從沒變成工作中，做完才跳「剛做完」。送出的 promise resolve（＝那句的回合開始）時設成工作中。
  - **員工檔案開在完整對話後面**（`remote/page.html`、`remote/v2/scene.css`）：從對話頁的 ⚙ → 人事 → 員工檔案，底部選單與暗幕改疊在對話頁上面（`overchat`）。
  - **「最近交代的事」列出壓縮摘要**（`remote/hr.ts`）：`isCompactSummary` 的那行不算交代。
  - **調部門選單同名主管列兩次**（`remote/page.html`）：主管照 ListAgents 名稱認，同名的幾位合成一項並寫明「（甲、乙 同名）」。
  - **電腦瀏覽器按 Enter 不送出**（`remote/page.html`）：滑鼠／觸控板的裝置上 Enter 送出、Shift+Enter 換行；輸入法選字中的 Enter 不算；手機照舊換行。
  - **協作桌開場句的檢查點路徑 `\` `/` 混用**（`remote/server.ts`）：改用跟 cpFile 同一份路徑。
  - `skills/team/SKILL.md`：本機呼叫伺服器補 Windows 寫法（Git Bash 的 curl 讀不到 `<(…)`，改 Python，金鑰不上指令列、輸出 UTF-8）。
  - 測試：Windows 上本來就紅的改成只在 Mac／Linux 驗 600 權限（`remote/server.spec.ts`、`remote/waiter.spec.ts`），路徑比對接受 `\`；新增 /clear 沿用身分、手機傳話後狀態是工作中。
- **為什麼**：jacky 2026-11-26：「你應該先把全部可以測試的項目都列出來測試過後再統一修整問題」「照你建議的順序修吧」。手機頁在 Windows 全面實測（受試 session 用團隊視窗開）找出上述問題。
- **實測**（2026-11-26，Windows）：伺服器端的（Desktop 認成 App、員工檔案疊在對話上、同名合併、Enter 送出、交代的事不含壓縮摘要）已在手機頁驗過；外掛端的（手機核准、/clear 身分、傳話後的狀態）只有單元測試，要裝上新版外掛才能實測。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：Windows 重開辦公室伺服器（8767）；開著的 session `/reload-plugins` 或重開，手機核准、/clear 身分、傳話狀態才生效。Mac／Linux：重開在用的 session 即可。
- **已知事項**：招聘（含 Codex、交接、新人卡確認畫面、Codex 交接）在 Windows 仍不支援（靠 tmux），排在跟手機「叫角色」一起做。多個 remote 測試檔一起跑時有 3 個會互相干擾（共用測試埠的資料），單獨跑會過，改版前就這樣。

## 0.63.61 — 2026-11-26 — Windows 上本機金鑰被丟掉（關聯圖叫不出角色）、手機人事功能全灰

- **改了什麼**：
  - `remote/gate.ts` 的 `loadLocalKey` 在 Windows（`process.platform === 'win32'`）不檢查金鑰檔的 POSIX 權限；其他檢查照舊（不是連結、是一般檔、64 位 hex）。Mac／Linux 照舊要 600、要是自己的檔。測試：`remote/gate.spec.ts` 加 Windows 情境；原本驗 600 的兩處只在 Mac／Linux 驗（Windows 上從 0.63.56 起就是紅的）。
  - `remote/hr.ts` 的 `procOf`：Windows 的 addr 是 named pipe（`\\.\pipe\LOCAL\cc-msg-…`），抓不到 pid，手機人事（換智力、投入程度、整理記憶、清空、解雇）全部灰掉、來源寫「還判斷不出開在哪」。改從 `<configDir>/sessions/<pid>.json` 用 sessionId 找活著的 pid（新函式 `pidBySession`，測試 `remote/winproc.spec.ts`）。Mac／Linux 照舊讀 `cc-socks/<pid>.sock`。
  - 實測（2026-11-26，Windows，用團隊視窗開的受試 session、手機頁經 Cloudflare）：傳話、完整對話、照片、換智力、投入程度、整理記憶、清空、員工檔案、升主管／改回、調部門、解雇都成功；招聘照舊回「只支援 Mac／Linux」。
- **為什麼**：jacky 2026-11-26：「我怎麼沒有看到解雇的按鈕呢」「看起來 window 有些功能用不了」（人事全灰同一類：只照 Mac／Linux 寫）。關聯圖：jacky 2026-11-26：「之前的 pixel office 可以在關聯圖上面叫出 session，但是新版本這一個功能 window 不能使用了」。根因：Windows 沒有 POSIX 權限，bun 的 `lstat` 對一般檔一律回 666，`st.mode & 0o077` 永遠成立 → 伺服器丟掉金鑰 → 本機帶金鑰的請求全部 401。關聯圖、團隊視窗抓 `/state.json` 被拒，圖上沒有人可右鍵；`hooks/waiter.ts` 拿手機核准結果也帶金鑰，同一個原因（沒實測）。手機頁走 Cloudflare JWT，不受影響。實測：直接帶金鑰打 8767 的 `/state.json` 回 401；用新的 `loadLocalKey` 讀同一份金鑰檔讀得到。
- **commit**：見本版 commit
- **issue**：無
- **升級要做的**：Windows 要重開辦公室伺服器（8767），新的金鑰檢查才會生效；金鑰檔不用動。Mac／Linux 無。

## 0.63.60 — 2026-11-26 — 伺服器準備：存取紀錄分類去重換檔、刪桌留一份、configDirs 的 ~ 展開、名冊快取、核准紀錄

- **改了什麼**：
  - **存取紀錄**（`remote/gate.ts` 的 `accessShouldLog`、`highRisk`、`rotateLog`；`remote/server.ts` 的 `logAccess`）：
    - 寫入（GET、HEAD 以外）一律記，不管帶的是本機金鑰還是 JWT。
    - 讀（GET、HEAD）同一組 (via, exe, parent, path) 10 分鐘內只記第一筆，去重表放在記憶體。
    - `/tables` 的 `delete`、`edit` 算高風險，記一筆 `risk:"high"`，另外記 `op`、桌號、桌名（改之前的），其他內容不記。
    - 紀錄檔超過 5 MB 換新檔：`access-log.jsonl` → `.1` → `.2`，最多 3 份。
    - 測試埠沒帶驗證的請求（via dev）不記。
  - **刪桌留一份**：`POST /tables {op:'delete'}` 刪成功前，先把那張桌連同指到它的釘選、釘選來源、座位寫一行到 `~/.claude/pixel-office/office-<port>.deleted.jsonl`（0600，只增不改）。示意模式和刪失敗的不寫。
  - **手機二次確認寫出桌名**：「再按一次確定刪除「<桌名>」（坐在這裡的人會改坐別處）」。
  - **configDirs 的 `~`**：remote.json 的 `configDirs` 可以寫 `~/…` 或 `~`，會展開成家目錄（`configDirOf`）。
  - **名冊 1 秒快取**：`/state.json` 的 `roster()` 結果 1 秒內共用（`rosterForState`），好幾個面板一起讀時不每次重算。任何寫入請求處理前後都讓快取失效；其他端點照舊直接算。
  - **核准紀錄**：等待端（每個 session 自己的外掛，`askOffice`）每採用一個決定，就附加一筆到 `~/.claude/pixel-office/approve-log.jsonl`：時間、`kind: adopted`、session、名牌、工具、指令前 200 字、`allow`／`deny`、來源（`panel-file`＝decisions 檔，`phone`＝手機經伺服器）。用 python 以 O_APPEND 附加（`hooks/waiter.ts` 的 `APPROVE_LOG_PY`），新檔 0600；寫失敗不影響核准本身。
  - 補測試：存取紀錄的去重、高風險分類、換檔；刪桌留檔；`~` 展開；configDirs 在端點層的效果；名冊快取在寫入後失效；核准紀錄的欄位與附加；照 approvals 檔寫出的正確 allow 會被採用（使用者接受的行為，要改先問使用者）。
- **為什麼**：電腦版面板會開始打伺服器，紀錄要看得出誰在讀對話、又不能暴增；手機刪桌原本不留紀錄、也沒辦法還原。電腦面板核准不加在場驗證，所以改成事後查得到。
- **升級要做的**：重開 8767，重開前先備份 `office-8767.json`。開著的 session 要 `/reload-plugins` 或重開，等待端才會開始記核准紀錄。`configDirs` 寫完整路徑的不用改。
- **已知事項**：
  - 🔒 沒有在場驗證：任何能跑 Bash 的對話都能寫 decisions 檔替自己核准。這是已知、接受的取捨；approve-log 只記被採用的決定，終端機自己答的不經過這裡、不會記；自動允許還沒記（排在之後的版本）。
  - 測試埠（8781／8782）開 `PO_DEV=1` 時，沒帶驗證的讀不記，所以測試埠開在真資料上時看不到誰讀了。
  - 金鑰的讀要先查出是哪個程式（lsof、ps）才能去重，每次請求還是會查一次。
  - 還原刪掉的桌要手動：從 `.deleted.jsonl` 那一行取 `table` 放回 `office-<port>.json` 的 `tables`，`pins`、`pinBy` 放回原欄位。要先停伺服器再改檔。

## 0.63.59 — 2026-11-26 — 手機版看得到預設 ~/.claude 的對話（桌面 app）

- **改了什麼**：
  - 伺服器的 `visibleKind`：remote.json 有 `configDirs` 時，狀態檔沒有 `configDir` 的 Claude 對話改當成預設的 `~/.claude` 來比對。`configDirs` 有 `~/.claude` 就顯示，沒有就照舊不顯示。Codex、agy 不受限。
  - 人事室的 `procOf`（`remote/hr.ts`）：沒有 `configDir` 時，改去預設的 `~/.claude/sessions/<pid>.json` 找程序，完整對話、員工檔案、換模型、打斷這類功能也找得到桌面 app 的對話。
  - 外掛不動：沒設 `CLAUDE_CONFIG_DIR` 照舊不寫 `configDir`。
  - 補測試：`visibleKind` 的各種組合、`crew()` 的顯示、人事室找得到沒有 `configDir` 的對話。
- **為什麼**：Claude 桌面 app 的 session 用預設的 `~/.claude`，狀態檔沒有 `configDir`，設了 `configDirs` 之後手機上看不到它們。
- **升級要做的**：重開 8767。remote.json 的 `configDirs` 要有 `~/.claude` 的完整路徑（0.63.60 起也可以寫 `~/.claude`）。

## 0.63.58 — 2026-11-26 — 釘選記來源、team 改了才拉回團隊桌、以桌為主認主管

- **改了什麼**：
  - **桌子歸屬先修**：認桌搬到排座位的最前面，整組都被釘住時，桌子的 team 也會改成現在的主管。
  - **以桌為主一次認主管**（`claimTables`，取代 0.63.57 的 `healTable`）。每張桌照這個順序：
    1. 交接紀錄：`handovers-<port>.json` 裡這張桌最新一筆已換好的紀錄。新主管在線、是主管，而且桌子的 team 還是交接前的舊主管、已經是他、或對不到在線主管，桌就歸他。桌子之後改給別位在線主管，紀錄就不算數。紀錄套用過一次記進 `handApplied`，之後不再用；換好超過 7 天的紀錄不用。
    2. 名字：team 對不到任何在線主管的桌，先看別名（主管的名牌或 name），再看基本名稱（去掉最後的括號後綴）。同一個基本名稱有好幾位在線主管時，給最新登記的（`bossAt`）；同時登記的，帶團隊的、名字有後綴的優先。
    3. 主管座：帶團隊的主管被釘在、或上次坐在這桌 0 號。
    - team 是在線主管的桌一律不搶（交接紀錄除外）。一位主管只接一張；多出來的自動桌收掉。
  - **主管座讓位**：桌子的主人在線、沒被釘到別處時，0 號上釘著的別人讓位：組員改坐同桌最近的空位，其他人改坐辦公區。
  - **桌子滿了**：8 人是上限，不自動加大。主人的組員沒位子時，不是組員、也不是使用者拖過去的人讓位回辦公區。
  - **釘選記來源**（`pinBy`；`pins` 格式不改，舊檔照讀）：招聘、開新桌、交接、系統替人換位記 `hire`；使用者拖的記 `drag`。
  - **team 改了才拉回團隊桌**（`joined`）：第一次看到一個人只記基準；team 真的改了、新團隊在線成形，才清他在辦公區的釘選改坐團隊桌。`drag` 只有拖的時間早於這次改變才清。
  - **死掉的釘選清掉**：id 已經不在座位表的釘選刪掉；招聘一小時內、替交給 App 的人保留的不刪。
  - 補測試：上面每一項，加上新舊主管同時在線、交接紀錄不搶回在線主管的桌、讓位與桌滿。
- **為什麼**：0.63.57 上線後，整組都被釘住的桌沒有自己修好；舊主管還在線、名字只差後綴時，桌子會先被舊主管拿走。第一次跑不清釘選，避免升級時把使用者故意放在辦公區的人拉回桌。
- **升級要做的**：
  1. 🔴 上線後第一次排座位會改寫 `~/.claude/pixel-office/office-<port>.json`（桌子歸屬、讓位、清死掉的釘選、加新欄位）。重開前先備份：`cp -p ~/.claude/pixel-office/office-8767.json ~/.claude/pixel-office/office-8767.json.bak-0.63.58`。
  2. 重開 8767，確認聽 8767 的是新版的 `remote/server.ts`。
  3. tmux 開的 Claude 視窗打 `/reload-plugins`。
- **已知事項**：
  - 讓位的人會坐辦公區新的位子，不會回到以前的位子。
  - 外掛面板也用 assign 但不存檔，第一次跑的基準要等伺服器存過一次才一致。
  - team 在上線前就已經改好的人，第一次跑會把新 team 當基準、不會被拉回桌，要在手機上拖一次。

## 0.63.57 — 2026-11-26 — 換主管後協作桌跟著換

- **改了什麼**：
  - 交接完成時，桌子的 team 和發給組員的人事令改用新主管在名冊上的 agent（ListAgents 名）；查不到才用招聘時的名字（`newBossHandle`）。
  - 排座位會自己修好舊桌（`healTable`）：某組找不到自己的桌時，先找 team 寫成主管名牌或 name 的桌，再找主管被釘在、或上次坐在 0 號的桌。team 是在線主管的桌不搶。
  - 桌子的 team 真的被改掉時，舊主管設的「成組」一起清掉（`retarget`）。
  - 補測試：Codex 組員一樣排進桌。
- **為什麼**：換主管後，新主管的組員坐不進原本的協作桌：桌子的 team 還是舊主管的名字，用新主管的 agent 找不到。
- **升級要做的**：🔴 上線後第一次排座位會改寫 `office-<port>.json`，重開 8767 前先備份（`cp -p ~/.claude/pixel-office/office-8767.json ~/.claude/pixel-office/office-8767.json.bak-0.63.57`），再重開 8767、`/reload-plugins`。改到的桌如果原本「已成組」，請新主管重新設一次。
- **已知事項**：主管從沒坐過舊桌、也沒釘在那裡時不會自動修，要在手機上把他拖到那桌 0 號，或用協作桌編輯指定主管。

## 0.63.56 — 2026-11-26 — 傳話送達確認、允許卡交回電腦說明、Codex 啟動失敗回報、端點驗證

- **改了什麼**：
  - **傳話送達確認**：外掛用 `$.prompt.submit` 送進對話，promise 一 resolve（那句進了對話）就記 done，佇列接著送下一句。還沒 resolve 不重送；被拒才隔 15 秒重送，最多 3 次。拿掉「附在下一個工具結果的 context」那條補救路徑。
  - **允許卡交回電腦也有說明**：這個 Claude 在等允許、但手機已經沒有單時，給一張不能按的卡：「這個詢問已交回電腦，請到電腦按」。
  - **允許卡倒數**：卡上寫「還有 m:ss，過了交回電腦」，每秒往下數；用伺服器時間（`state.json` 的 `now`）對時，不靠手機自己的時鐘。
  - **招聘 Codex 一開就結束要回失敗**：看 4 秒，期間內 Codex 結束了就讀畫面最後幾行和結束碼，收掉視窗、回失敗原因。
  - **主畫面頂端木紋**改用 border-image 九宮格，窄螢幕斷成三行時不再多一條木紋線。
  - **端點驗證**（`remote/gate.ts`）：
    - 只認 JWT（經 Cloudflare Access 登入的手機頁）：`/approve`、`/stuck`、`/perm`。
    - JWT 或本機金鑰：其他所有 POST，以及讀到名單與對話的 GET。
    - 不用驗證：頁面本身、程式與樣式、素材圖、icon、manifest。
    - **本機金鑰**：`~/.claude/pixel-office/local-key`，伺服器第一次用到時獨占建立（32 bytes 亂數 hex，0600）；不是自己的一般檔、權限太寬、格式不對就不用。請求帶標頭 `X-PO-Key`。
    - **存取紀錄**：`~/.claude/pixel-office/access-log.jsonl`（0600），記時間、方法、端點、身分、來源程序（不記參數），不記內容。
    - **PO_DEV=1** 只在 8781／8782 生效，而且只放行讀；示意請求另外放行。
    - **Host 檢查**：本機只收 `127.0.0.1:<埠>`、`localhost:<埠>`；其他主機名只收 `remote.json` 的 `publicHosts`，或帶了驗過的 Access JWT。擋 DNS rebinding。
    - **打字＋Enter 一律先看畫面**：送 `/compact`、`/clear`、`/model`、`/effort` 和 Codex 傳話前先抓畫面，停在允許詢問等確認畫面就不打字、不按 Enter。
    - **不走代理**：本機程式連辦公室伺服器不走 http_proxy，金鑰不會送到代理。
    - **招聘的模式**：不是手機頁招的只准不會略過允許的模式；要自動模式請在手機上招。
    - **tailscale**：`remote.json` 設 `"tailscale": true` 時，沒帶驗證的請求只能讀；預設關。
    - 外掛的等待程式、Windows 團隊視窗的轉送都會帶金鑰；`skills/team/SKILL.md` 新增「本機呼叫辦公室伺服器」。
- **為什麼**：送達確認從 0.62.23 起沒成功過，第二句傳話要等第一句過期才到；允許卡交回電腦後手機上什麼都沒有；Codex 設定檔壞掉時招聘卻回成功；本機任何程式都能直接打 8767 當成擁有者。
- **升級要做的**（手機版伺服器跑的是外掛快取裡的那份，所以要先更新外掛、再重開伺服器）：
  1. 更新外掛：`claude plugin marketplace update pixel-office`、`claude plugin update pixel-office@pixel-office --scope user`（用 `CLAUDE_CONFIG_DIR` 的話一樣帶上）。
  2. `~/.claude/pixel-office/remote.json` 加對外網址：`"publicHosts": ["office.example.com"]`。
  3. 重開 8767，確認聽 8767 的是新版：`ps -o command= -p $(lsof -nP -iTCP:8767 -sTCP:LISTEN -t)`。如果是舊的看門狗迴圈搶到了，先關掉它再重開。
  4. 確認金鑰檔是 `-rw-------`：`ls -l ~/.claude/pixel-office/local-key`。不要打開、貼出或改權限。
  5. tmux 開的 Claude 視窗打 `/reload-plugins`；App 分頁閒置時會自己重載。
  6. 手機一律用 Cloudflare 網址開；Mac 上直接開 `http://127.0.0.1:8767` 看不到名單和對話。
  7. 自己用 curl、腳本打辦公室的，照 `skills/team/SKILL.md` 帶金鑰；`/approve`、`/stuck`、`/perm` 只能在手機上按。
  8. 用 tailscale serve 連的：`remote.json` 加 `"tailscale": true`，並把網址加進 `publicHosts`，只能看。
- **已知事項**：
  - 🔒 同帳號能任意執行程式的話，讀得到金鑰檔，也就能帶金鑰；這版擋的是「本機隨便一支程式直接打 8767」，不是同帳號的完整隔離。`/approve`、`/stuck`、`/perm` 不受影響（只認 JWT）。
  - 🔒 測試埠（8781／8782）開 `PO_DEV=1` 又讀真的辦公室資料夾時，本機程式不帶金鑰就讀得到全部名單與對話（只能讀）；`tailscale: true` 時也一樣。寫入類的測試要用假 HOME。
  - 🔒 第二間辦公室（另一個埠、本機客製伺服器包裝）不經這支伺服器的 `handle()`，沒有端點驗證。
  - 🔒 舊版看門狗開的伺服器沒有端點驗證，重開的空檔可能搶到 8767。
  - Windows：檔案權限讀出來一律是 666，金鑰檔會被判「權限太寬」不用，團隊視窗這版會全部 401；團隊視窗的轉送改動沒在 Windows 實測；cookie 不分埠。
  - 金鑰只在伺服器第一次用到時讀一次：換掉金鑰檔要重開伺服器。
  - 被拒的嘗試不記存取紀錄。
  - `/effort` 打字和 Enter 之間隔 200 毫秒，剛好跳出允許詢問的話 Enter 會落在詢問上（機率很低）。
  - 幫手開出來的 Claude 是 auto 模式：帶金鑰只能答應外掛已經寫好的請求，任務不能自己指定。

## 0.63.55 — 2026-11-26（本機，分支 v2-integration）— 手機主畫面頂端改木頭招牌風

- **改了什麼**（像素工程師）：手機辦公室主畫面最上面那條（「N 人在線 ｜ ≡ 人事室」）從深藍改成木紋橫條，人數放在米白名牌上，跟完整對話頁的標題列、人事室頁頂的木頭橫樑同一套；iPhone 狀態列那一圈（`theme-color`、manifest 的 `theme_color`）從深藍 `#29366f` 改成深咖啡 `#3b2412`。沿用現有的 `ui_title_bar.png`、`ui_title_plate.png`，沒有新圖。人事室、完整對話頁、電腦版不動。
- **為什麼**：使用者 2026-11-26 07:52 說頂端深藍太醜，選「木頭招牌風」、狀態列一圈改深咖啡。
- **已知事項**：
  - D-1：320 寬、斷線、排成三行時，中間會多一條木紋裝飾線。
- **commit**：818c844、92948b5（分支 wood-sign；合併 0de36bd；升版 24a69ec）
- **issue**：無
- **升級要做的**：重開 8767（手機面板伺服器）；加到主畫面的捷徑要刪掉重加，狀態列顏色才會換（manifest 有快取）。

## 0.63.54 — 2026-11-26（本機，分支 v2-integration）— 辦公室裡按允許（＋前端審查小修）

- **改了什麼**（像素工程師B）：等你按允許的詢問，手機上也能按「允許這一次」或「拒絕」（可附原因），電腦／App 上的詢問照常同時出現，誰先按算誰的。
  - **Claude**（tmux、App 分頁、一般終端機都一樣）：外掛在 PermissionRequest 照原本寫單（`approvals/<session>.json`，跟電腦面板代按同一張）。外掛先問本機伺服器 `GET /phone-live`：手機（JWT 驗過）最近 60 秒有在看，才用 `$.process.run` 跑等待程式等手機，不吃 hook 的 10 秒預算（實測 25、150 秒都有效）；預設等 2 分鐘，`remote.json` 的 `approveWaitMs` 可調（10 秒～9 分鐘），時間到就放手，詢問一直在電腦上。等待程式每 0.4 秒問伺服器 `GET /approve-result`（只回伺服器自己從 JWT 驗過的手機請求記下的決定，放記憶體），拿到的決定還要 session、toolUseId、nonce、指令全文的 hash 都跟這張單一樣才採用；拒絕的原因轉給 Claude。手機這條不讀 `decisions` 檔。電腦上先按（允許、No、Esc）或送了新的一句：外掛把單改成墓碑，等待程式立刻停，手機卡消失。電腦面板代按照舊（`decisions` 檔、預設關）。
  - **手機身分**：只認 Cloudflare Access 簽的 JWT（`Cf-Access-Jwt-Assertion`）：RS256、kid 對得到 team 公開的金鑰（`https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`，快取 1 小時）、iss 是那個 team、aud 含設定的 AUD、沒過期、email 在 owners 名單。不信 `cf-ray`、`cf-access-authenticated-user-email` 這些本機也能帶的標頭。`remote.json` 要加 `"access": { "team": "<team 名>", "aud": "<Access 應用的 AUD tag>" }`；沒設就一律不通過，手機核准不開。`phoneApprove: false` 可強制關。
  - **Codex**（只限開在電腦背景 tmux 的）：讀畫面，只抓可視範圍，確認畫面必須在最底下（底下只能是「Press enter to confirm or esc to cancel」或空行）。只認「Would you like to run the following command?」，而且選項 1 必須完全是「Yes, proceed (y)」、要有「(esc)」那一項；允許只送熱鍵 y、拒絕送 Esc（有原因再當下一句話送給它）。按前重抓畫面、還是同一張（nonce＝格子＋指令的 hash）而且 tmux socket 是主伺服器才送，送完再抓確認畫面離開。改檔案等其他確認畫面只給「到電腦上看」。在 Codex App 裡的照舊寫「先接回後台」。
  - **手機核准沒開時**：這個請求不是 JWT 驗過的手機頁、remote.json 沒設 access、或 phoneApprove:false 時，每張允許卡都不給按鈕，寫「手機核准還沒開，請到電腦按（原因）」；外掛沒送單但正在等允許的 Claude（mode waiting＋tool）也給一張這樣的卡，不會什麼都沒有。示意模式（本機）也照這樣。
  - **介面**：state.json 每人有卡時多 `approvalInfo`（kind、tool、desc＝完整指令、reason、nonce、at、deadline、options、where、why），`caps.approve`＝有可按的選項；`POST /approve { id, key:'allow'|'deny', nonce, reason? }` 回 `{ ok, text }`。示意模式第二位有一張示範卡。外掛用的 `GET /phone-live`、`GET /approve-result`。
  - **安全**：完整指令；允許鍵在卡出現 1 秒後才收（伺服器也擋）；不給「以後都允許」；只有 Access JWT 驗過的手機頁能按，本機直連和偽造標頭都回 403；每次允許／拒絕記一筆：完整內容只進 `approve-log.jsonl`（0600），坐在協作桌的另在那桌聊天室寫一行「手機允許／拒絕了 誰 的 工具」（不帶指令）。
- **為什麼**：使用者 11-26 定案「辦公室裡按允許」；顧問核准 B 的查證結果 (a) 兩邊都能按、誰先按算誰的 (b) 一個詢問一張卡、不另做複雜防護 (c) 跟電腦面板代按合成一套。測試員安全審（`team-v2/review-approve-2026-11-26.md`）第一版判不可上線（本機帶偽造的 cf-ray＋owner email 就能替任何 session 按允許、心跳可偽造、決定檔誰都能寫），照 A-1（只認 JWT）、A-2（手機在看只記在伺服器）、A-3（手機決定只經伺服器）、C-1（Codex 只認最底下的確認畫面）、D-1（桌聊不帶指令、紀錄 0600）修。
- **實測**：第一版用試驗 session（haiku）＋8782 測過手機允許、電腦先按 1、手機拒絕附原因、電腦按 No 四種情境（當時用模擬的 Access 標頭；改成只認 JWT 之後，真的手機要等 remote.json 設好 access 才測得到）；JWT 驗證用自己產的 RSA 金鑰測每一種不通過；真的 handler 上偽造標頭按 /approve 回 403、讀 state.json 不會讓「手機在看」成立；等待程式用 python 真跑（伺服器的決定、手寫的 decisions 檔不採用、伺服器關著只會等到期）；Codex 的按鍵在 tmux-iso 上用假的確認畫面實跑（y、Esc、畫面換了不送、socket 驗不過不送），假確認畫面（在捲動紀錄裡、指令輸出印出來的）不出卡。
- **已知事項**：
  - 要先在 `remote.json` 設好 `access`（team、aud）才會開；沒有 Access 的開法（tailscale 等）這版不開放手機核准。
  - 要新外掛才有：tmux 開的 Claude 照舊用 reload 換版；App 分頁靠閒置時自動 reload，還沒換到的照舊只能在 App 按（不為了換版重開主管的 tmux 對話或關 App 分頁）。
  - 手機頁沒開時，外掛照原本只看電腦面板（預設關），詢問只在電腦上。
  - Codex 只做「執行指令」；改檔案、其他確認畫面只給「到電腦上看」。Codex 改版畫面文字一變就不給允許（不會誤按）。
  - 有人用 `tmux attach -r` 唯讀看著時，tmux 不讓外面送鍵，Codex 的允許、拒絕會回原因。
  - 等待程式要 `/usr/bin/python3`；跑不起來就不等手機、交回電腦。外掛只問 `127.0.0.1:8767`（寫死，不從 remote.json 讀），而且先用 lsof、ps 確認監聽的是 `remote/server.ts`；查不到（例如 Windows 沒有 lsof、第二間辦公室的其他埠）就不開手機核准。
  - 殘留風險（安全複審 (a)）：本機能以使用者身分執行任意程式的話，仍可先佔住 8767、用名叫 remote/server.ts 的程式假冒伺服器，回假的決定。這版的檢查只擋隨便一支程式；同帳號的完整隔離做不到。
  - 其他會寫的端點（招聘、解雇、換座、傳話…）本機直連仍當成擁有者，下一版照顧問的分類改（JWT only／JWT 或本機密鑰）。
- **commit**：6160a70、ff13d41（安全審修正）、29483b0（複審 F-1 與 (a)）、2ba63ab（手機核准沒開時的卡）（分支 phone-approve；合併 c078956）
- **issue**：無
- **升級要做的**：在 `remote.json` 加 `access`（team、aud，從 Cloudflare Zero Trust 的 Access 應用找），重開 8767（手機面板）。外掛要換到新版：tmux 開的 Claude 用 /reload-plugins，App 分頁閒置時會自己換。Codex、agy 不用動。

### 同版：前端審查小修 K-1、K-2、H-3（分支 chat-fix-k）

- **改了什麼**（像素工程師）：
  - **K-1**：允許卡整塊重畫前（冷卻結束、送出失敗、卡片內容更新），先記下拒絕原因的字、焦點和游標位置，畫完放回。原本冷卻那 1 秒內打的字會被清空。
  - **K-1b**：按下送出後，處理中那版不放輸入框，所以 /approve 失敗重畫時原因會不見。現在原因照這張卡的 nonce 另外記在 chat 狀態裡（打字時、按下時都記），失敗後放回。實測：拒絕原因打「先不要刪」，攔下 /approve 回失敗，重畫後字還在。（測試員審查 team-v2/review-chatfixk-2026-11-26.md）
  - **K-2**：在線的 App Codex（唯讀，而且 caps.cfg 是 false）的 ⚙ 收起，跟灰卡一致；進不了設定，就不會看到可以按的設定。
  - **H-3**：320 寬人事室第一層也一頁看完（`@media (max-width: 360px)`）：
    - 入口的名稱和數字擠成一行（數字靠右），每個入口仍有 44px 高。
    - 等你回覆的列：頭像 34px，字縮小；職稱不顯示，名字和等多久留著。
    - 間距縮小。
    - 390 寬不變。
- **為什麼**：測試員審查 team-v2/review-chat2-2026-11-26.md K-1、K-2，以及 review-hr2-2026-11-26.md H-3；顧問補充 K-2「至少不能有任何可按的設定，最好照 caps.cfg 直接收起」。
- **實測**：
  - 人事室第一層（demo=46／48）：320×568 是 492＝492、360×640 是 555＝555、390×844 是 752＝752，三種都不捲、字不截、沒有橫捲。
  - K-1（示意資料，在測試瀏覽器裡改 state.json）：冷卻中在拒絕原因打「先不要推」，2.5 秒後允許鍵解鎖，字和焦點都還在。
  - K-2：在線 App Codex 的 ⚙ 收起，輸入框收起，頂端有「接回後台」。
  - e2e 170 過、0 失敗；bun test remote 196 過、0 失敗；plugin 242 過、2 失敗（Mac 上已知的那兩項）。
- **commit**：`2b337c7`、`3769212`（K-1b）（分支 chat-fix-k；合併 0031be9）
- **升級要做的**：無

## 0.63.53 — 2026-11-26（本機，分支 v2-integration）— 完整對話第二階段：接伺服器介面

- **改了什麼**（像素工程師）：只動手機版，接 0.63.51 的伺服器介面。
  - **B1 正在寫的半段**：開著的那一頁，在思考、正在寫、正在讀時每秒問一次 `/live.json`。
    - 有半段文字就顯示在輸入框上方：等寬字、最高 28vh、捲到最後。
    - 沒有 tmux pane 的人（writing 是 null）照舊只寫「正在寫…」。
    - 閒著、等你的人不問。
  - **B③ 灰卡唯讀看對話**：點灰卡（畫面下方灰卡、座位上的「在 App 裡」名牌、人事室「在 App 裡的 Codex」）改成直接進完整對話，不再開接回選單。
    - 只能看：輸入框、照片、⚙ 都收起，底下寫「只能看」。
    - 頂端「🖥 接回後台」：照 codexAway 的 resumable 判斷；不能接時停用，點了說原因。可以接時按了送 POST /codex-handoff {to:'tmux'}，接回後同一頁就變成一般在線的人。
    - `/chat.json` 回 readOnly，或 `caps.send` 是 false（App 裡的 Codex），也一樣只能看。
  - **B4 第一頁 limit=20**：開頁只拿 20 則，往上翻照舊一頁 60 則。
  - **caps**：
    - 打斷鍵照 `caps.interrupt`；只能看的判斷照 `caps.send`。
    - 沒有 caps 的舊伺服器照舊推論。
  - **B5 允許卡片**（照伺服器工程師B phone-approve 定的 approvalInfo）：
    - 照 `options` 出按鈕。一定有「到電腦上看」，只說明、不送。不做「以後都允許」。
    - 允許鍵從卡出現（at）和這張第一次畫到頁上，取晚的那個算，1 秒後才能按。
    - 拒絕可以附原因（選填，300 字）。
    - POST /approve 帶 `{ id, key, nonce, reason? }`，回傳的 text 直接顯示。
    - 按下後鎖成「處理中…」，等卡片消失或 nonce 換了才解鎖；5 秒還在就說「還沒處理到，請到電腦上看」並解鎖。
    - desc 太長時收合，可以展開。Codex 的 reason、Claude 的 deadline（「等到 幾點，過了交回電腦」）有就顯示。
    - why 有值就顯示；options 是空的時候，附「請到 … 按」。
    - 示意模式的 /approve 改成照樣送出（伺服器回示意文字）。
- **為什麼**：顧問 11-26 定案 B1、B4、B5 與 B③（使用者定的），伺服器那一半在 0.63.51（chat-server）和 phone-approve；主管派工。
- **實測**（390 寬）：
  - 示意資料，在測試瀏覽器裡改 state.json，並攔下 /approve、/live.json：
    - 灰卡進對話：只能看，頂端停用的「接回後台」。
    - Claude 允許卡：開頁 0.2 秒時允許鍵停用、1.3 秒後可按；按了送出 `{id, key:'allow', nonce:'n1'}`，顯示「處理中…」，卡片消失後收起。
    - Codex 改檔案（options 是空的）：寫原因和「請到 ChatGPT／Codex App 按」。
    - 半段文字顯示在輸入框上方。
    - 沒有 JS 錯誤。
  - 真資料只讀：第一頁請求帶 limit=20，19ms 出現第一則；之後只用 after 輪詢；沒有送出任何東西。
  - rebase 到 0.63.52（人事室兩層）後重跑：人事室第二層「在 App 裡的 Codex」點人也走 awayGo，進唯讀對話，關掉後回到那一頁。
  - e2e 170 過、0 失敗（灰卡、人事室 App Codex 改成驗唯讀對話）；bun test remote 196 過、0 失敗；plugin 242 過、2 失敗（Mac 上已知的那兩項）。
- **還沒驗**：真的允許（手機頁、Cloudflare Access）要等 phone-approve 上線；實機步驟由伺服器工程師B 寫給主管轉使用者。
- **已知事項**（跟 0.63.54 一起修）：
  - K-1：允許卡剛出現、允許鍵還在 1 秒冷卻時打的拒絕原因，會在冷卻結束重畫時被清空。
  - K-2：在線的 App Codex 唯讀頁，右上的 ⚙ 還在。
- **commit**：`6be131b`（rebase 到 0.63.52 e0395d4 後的 hash）（分支 chat-stage2；合併 0f5c4f0）
- **issue**：無
- **升級要做的**：重開 8767（手機面板），讀到新的 page.html 就生效。外掛、Codex、agy 不用動。
## 0.63.52 — 2026-11-26（本機，分支 v2-integration）— 人事室兩層

- **改了什麼**（像素工程師）：只動手機版人事室。
  - **第一層總覽**：390×844、46 人也是一頁看完，不用捲。
    - 最上面「等你回覆」列前 3 位，超過的寫「還有 N 位 ›」，點了進全部。點人直接進完整對話；等核准的照舊，代按要等第二階段。
    - 下面一排入口，每個都有圖示、數字、›：
      - 👥 員工：N 位在線・M 位卡住。
      - 協作桌：N 桌・缺主管 K 桌。
      - 📱 在 App 裡的 Codex：N 位，含灰卡；0 位時不顯示。
      - 排班：今天還有 N 次。
      - 薪水單：今天寫出多少。
    - 右上招聘不變。
  - **第二層**：從右邊滑進來，左上「‹ 返回」，用的是人物卡二級同一組動畫（po-slide-in／po-slide-back）。
    - 員工頁：
      - 搜尋框在這頁。
      - 名單按位置分組：每張協作桌一組（桌名＋人數，主管排第一），其他人一組「辦公區」。
      - 每組可以收合，收合狀態存在本機（localStorage `po-hr-fold`）。搜尋時不管收合，直接列結果。
    - 全部等你回覆、在 App 裡的 Codex 也是第二層頁面。
    - 協作桌、排班、薪水單沿用原本的選單（內容不變），改從第一層的入口進。
  - **員工名單、等你回覆點人**：直接進完整對話，不開人物卡（定案 A）。
  - 人事室開著時，辦公室通知列（z 50、top 56px）收起，原本會蓋到第二層的「‹ 返回」。
- **為什麼**：顧問 11-26 定案 C（使用者定的），主管派工。
- **實測**（demo=46，390×844；rebase 到 c196058 後重跑三套：e2e 167 過、0 失敗）：
  - 第一層 scrollHeight 等於 clientHeight（752），不捲，字不截，沒有橫捲。
  - 員工頁 46 人，分 6 組（5 桌＋辦公區）。
  - 收合後少 4 列，重開人事室還記得。
  - 搜「報價」列 4 位、不分組。
  - 點人進完整對話，關掉回到員工頁。
  - 協作桌、排班、薪水單、全部等你回覆（15 位）、App 裡的 Codex（2 位）都進得去、返回回得來，沒有 JS 錯誤。
  - e2e 164 過、0 失敗；bun test remote 184 過、0 失敗；plugin 242 過、2 失敗（Mac 上已知的那兩項）。
- **已知事項**（測試員審查 `team-v2/review-hr2-2026-11-26.md`）：
  - H-1（既有）：人事室上面開著選單時按 Esc，會連後面的人事室一起關掉。
  - H-2：從第二層按 Esc 回到第一層時，鍵盤焦點會掉。
  - H-3：320 寬時第一層要捲動才看得到全部入口（下一批修）。
- **commit**：`6f90b87`（分支 hr-two-layer；合併 05a55cb）
- **issue**：無
- **升級要做的**：重開 8767（手機面板），讀到新的 scene.css、scene.js 就生效。外掛、Codex、agy 不用動。

## 0.63.51 — 2026-11-26（本機，分支 v2-integration）

- **改了什麼**（像素工程師B）：「點人物直接進完整對話」新版手機頁要用的伺服器介面（前端由像素工程師做，分支 chat-first）。
  - `GET /live.json?id=`：回 `{ ok, state, writing, at }`。state＝approval（等按允許）／waiting（等你回覆）／tool（正在用工具）／writing（正在寫）／idle。writing＝從那位的 tmux pane 擷取（capture-pane，只讀、不送鍵）這一輪正在寫的內容：最後一句使用者輸入之後到輸入框之前，去掉框線、輸入框、狀態列、轉圈與提示行，最多 2000 字（留最後面的）。同一位 0.7 秒內只擷取一次（多人、多分頁共用）；只在 writing／tool／approval 時擷取；沒有 tmux pane 的（App 分頁、App 的 Codex、agy、一般終端機）writing 一律 null。
  - `/chat.json`：加 `limit`（1～200，前端第一頁用 20；改成一行一行往前讀，剛好給 limit 則，start 落在第一則那行的位置，往前翻頁接得上）；`after` 等於檔案大小時只 fstat、不讀檔（每秒輪詢多半是這樣）。不在線的 Codex 若在「在 App 裡的 Codex」清單（灰卡）上，用 thread 找紀錄檔唯讀回傳，帶 `readOnly: true`；不在清單上的照舊回「不在線」。
  - `state.json` 每人加 `caps`：`{ send, photo, interrupt, cfg, keys, approve, handoff }`，由原本的 src、can 推（handoff：Codex 在電腦背景＝toApp、在 App 裡且放了鎖＝toBg，其他 null；approve 在「辦公室裡按允許」做好之前一律 false）。示意模式也有。
  - 在 Codex App 裡的 Codex 手機只能看（測試員審查 S-1，主管裁示 a）：`caps.send`、`caps.photo` 是 false，`/chat.json` 帶 `readOnly: true`，POST /command 與傳照片回「在 Codex App 裡，先接回後台才能傳話」；同事間的 `codex_office send`、整桌傳話不受影響。
  - 灰卡對話用的 CODEX_HOME 要在家目錄底下才讀（S-2，同接回後台）。
  - 傳話給 Codex 失敗時，回手機的錯誤只留最後一行、路徑縮成檔名（S-4）。
- **為什麼**：使用者 11-26 定案新規格：手機點人物直接進完整對話，取代人物卡；主管派 B 做伺服器介面。前端第一階段已先單獨發 0.63.50，這段改號 0.63.51。測試員代審 `team-v2/review-chat-server-2026-11-26.md` 可上線，S-1、S-2、S-4 照主管裁示修。
- **已知事項**：
  - S-3（未實證）：「正在寫」用頂格的 `❯ ` 或 `> ` 判斷使用者輸入；回覆裡若有頂格的 Markdown 引用行（`> 引用`），正在寫的段落會從那行之後才開始。實際 Claude 畫面的回覆會縮排兩格，很少見。
  - S-4a：傳話失敗的錯誤裡，路徑若含空格（例如雲端同步資料夾的「Mobile Documents」），只縮得到空格前那段，後半段路徑仍會顯示。
  - S-4b：Codex 的 stderr 全是空白時，手機只顯示「Codex 沒收下：」，後面沒有原因。
- **commit**：48b3e11、0150bc0（審查修正）（分支 chat-server；合併 b3f9313）
- **issue**：無
- **升級要做的**：重開 8767（手機面板）。外掛、Codex、agy 不用動。

## 0.63.50 — 2026-11-26（本機，分支 v2-integration）— 點人物直接進完整對話（第一階段：前端）

- **改了什麼**（像素工程師）：只動手機版，電腦面板不動。
  - **A 流程**：點辦公室裡的人物、名牌（含走動中的），直接進完整對話，取代人物卡第一層。
    - 右上「⚙」進設定頁，裡面列「智力與模式／人事／對話」三頁（內容沿用）。
    - 三頁返回到設定，設定返回回到完整對話，× 關掉回到辦公室。
    - 人事室名單點人照舊開人物卡，改法在第 C 項。
  - **頂端狀態列（B3）**：
    - 第一行是狀態（正在寫／思考中／等你／卡在允許／卡住了）和按鈕。⏸ 打斷：Claude、背景 Codex 有；App 裡的 Codex、agy 不顯示。Codex 的「交給 App／接回後台」也放在這裡，要打斷時按第二次確認。
    - 第二行沿用人物卡那一行：模型・投入程度・模式・記憶。
  - **Q 版大頭（D）**：
    - 放在狀態列左側，100px 高，頭探進標題列。
    - 名牌和狀態列左邊讓到小人的實際寬度；⚙、× 在右上，都不擋名牌。
    - 原本 card-chibi-big 分支的做法改套到這裡，那個分支不送審。
  - **工具收成一行（B2）**：
    - 單一工具寫成一行，例如「執行 git status」「讀了 page.html」。
    - 同一種工具連續好幾個，收成一組「讀了 3 個檔」；點開是每一個工具，每個再點開看完整輸入、輸出。
  - **底部輸入框（B4）**：
    - 輸入框固定在底部。往上捲時新訊息進來不會跳，改浮出「↓ 新訊息」。
    - 上一則送達狀態照舊顯示。
    - App 裡的 Codex 只能看：輸入框收起，底下寫「先按上面的『接回後台』」。
  - **即時（B1，第一階段）**：開著的那一頁每 1 秒抓新訊息（原本 2 秒）。正在寫、思考時，輸入框上方顯示「正在寫…」。半段文字要等伺服器的 /live.json。
  - **允許（B5，留位置）**：
    - 卡在允許時，在輸入框上方顯示「等你允許」卡片。
    - 開在 App 的寫「請到 … App 按」。
    - 背景的照伺服器給的 `approvalInfo.options` 出按鈕（POST /approve）；伺服器還沒給選項之前，允許／拒絕是停用的，點了說明原因。
  - 完整對話整頁時，辦公室通知列（z 50）收起，不蓋到狀態列。
- **為什麼**：顧問 11-26 定案（使用者定的）A＋B＋D，主管派工；順序在人事室兩層（C）之前。
- **還沒做（等伺服器工程師B）**：
  - 正在寫的半段文字（/live.json）。
  - 允許的選項與代按（approvalInfo、/approve）。
  - 灰卡和 App 裡的 Codex 用 thread 讀完整對話（/chat.json 現在只給在線的人）。
  - 第一頁的 limit。
- **實測**：
  - 390 寬，三種人都沒有橫捲：Claude（卡在允許）、背景 Codex（打斷＋交給 App）、App 裡的 Codex（只能看＋接回後台）。
  - 開頁到第一則出現（在頁面裡量）：示意資料 12～45ms，真資料 Claude 12～39ms（13～89 則），量測時沒送出任何東西。
  - e2e 154 過、0 失敗：點人、點名牌改成直接進完整對話，加上設定三頁來回、狀態列、通知列收起。
  - bun test remote 184 過、0 失敗。
  - plugin 242 過、2 失敗，是 Mac 上已知的那兩項。
- **測試員審查修正**（team-v2/review-chat1-2026-11-26.md）：
  - C-1：「⏸ 打斷」只在思考、正在寫、正在讀、等你時顯示。原因：閒著時送 Esc，可能清掉電腦輸入框打到一半的字。
  - C-2：⚙、×、打斷的點擊範圍撐到 44px 高，外觀不變（透明的 ::after 往外撐）。
  - C-3：狀態列（#chmode）和送達狀態（#chsent）加 role=status、aria-live=polite；文字有變才更新，同樣的字每秒重設的話，報讀器會一直唸。
- **已知事項**：
  - C-4（既有）：伺服器找不到某位的對話紀錄時（例如沒有 addr、查不到程序），送達狀態那行寫「這位已經不在線」，但頂端仍顯示他在線、閒著，兩處說法不一致。
  - C-5：每次 /chat.json 都跑一次完整的 crew()（讀全部狀態檔）。20 支手機同開 CPU 1.7%，目前沒問題；人數或手機再多時，可以給 crew 加 1 秒快取。
- **commit**：`225e219`（第一階段）、`9d0feb4`（審查修正）（分支 chat-first；合併 c85b5ad）
- **issue**：無
- **升級要做的**：重開 8767（手機面板），讀到新的 page.html 就生效。外掛、Codex、agy 不用動。

## 0.63.49 — 2026-11-26（本機，分支 v2-integration）

- **改了什麼**（像素工程師B）：「接回後台」設啟動標記改用 `markLaunch`：只用 session ID 設與讀回（不再用名稱繞回去找 ID），期限內最多試 3 次（間隔 200 毫秒，每個 tmux 指令最多 3 秒或剩下的時間，非同步、不卡伺服器）。失敗時手機寫出是哪一步（session ID 不對／設定失敗／讀回失敗／讀回不符）、tmux 的 stderr 或「逾時」、試了幾次、花了幾毫秒。
- **為什麼**：使用者 0.63.48 實機對 App 新開的 Codex「行程助理」按「接回後台」，手機回「接回的視窗開了但標記設不上，已經收掉」，看不出三個條件哪一個失敗；顧問手動試 set-option 正常、沒有唯讀 client。主伺服器 46 個 session 時實測 list-sessions／show-options 約 17 毫秒；隔離 tmux 壓力測試（40 個 session、一半不停輸出）連設 20 次全成功，最慢 90 毫秒。所以原因還沒找到：這版先讓下次失敗時看得到原因，並以重試擋掉偶發的失敗。
- **已知事項**：
  - 失敗的真正原因未定，等下次實機的訊息。
  - 測試員代審（`team-v2/review-marker-2026-11-26.md`）建議之後補：N-1 失敗時另記一行到伺服器 log（時間、步驟、stderr、tmux 伺服器 pid、session_created）；N-2 讀回前或失敗時確認 pane 還在這個 `$N`、tmux 伺服器 pid 沒變（排除兩步之間伺服器換掉，機率極低）；N-3 手機訊息裡的 `/private/tmp/tmux-<uid>/…` 縮成「tmux socket」；N-4 第 2、3 次重試間隔拉長（200 → 400／800 毫秒）。
- **commit**：a8ebcbd（分支 cxr-marker；合併 285a25d）
- **issue**：無
- **升級要做的**：重開 8767（手機面板）。外掛、Codex、agy 不用動。

## 0.63.48 — 2026-11-25（本機，分支 v2-integration）

- **改了什麼**（像素工程師B）：在 Codex App 裡開的 Codex，關掉 App 後手機上找得到、認得出，可以直接「接回後台」（乙案）。
  - 灰卡：在 App 裡關掉（或交給 App）、沒有座位的 Codex，在畫面最下面一條灰色虛線卡片，24 小時內都在（伺服器只給一天內的），不佔座位；選單、狀態卡、人事室蓋在它上面。卡上寫名字和「在 App 裡關了・時間」，點了開原本的「接回後台」選單（App 還開著時按鈕停用、寫原因，跟原本一樣）。有釘住座位的照舊在座位上畫半透明名牌。
  - 名字：在線時卡片上的名字（名牌＋同名編號，例如「行程助理②」）記在 `hr/plates.json`（伺服器重開也在，7 天沒在線就刪），灰卡和人事室「在 App 裡的 Codex」清單都用它；沒記到的照卡片的命名規則。人事室清單另外寫關掉的時間。
  - 清殘影：對話紀錄已經不在（丟垃圾桶、解雇搬走）的不列。同名的都列（可能是不同、都還接得回的對話），新的在前，用關掉時間區分；同名又同一分鐘關掉的，時間加秒。
- **為什麼**：使用者實機（0.63.47）：Codex App 新開對話、手機出現「行程助理②」，Cmd+Q 關 App 後卡片馬上消失，找不到「接回後台」。其實人事室清單裡一直有（0.63.28 起），但名字是 plate（codexa1b2）、還混著已丟垃圾桶的試驗對話。B 評估甲（App 開著就能按、等關 App）乙（關後留灰卡）兩案，主管採乙、甲暫不做；原本同名只留最新，主管改裁示同名都列。
- **已知事項**：
  - 名牌記憶從這版開始記，之前已經離線的照命名規則顯示（不帶編號）。
  - A-1（測試員代審）：窄螢幕（390 寬以下）灰卡多時，那一條佔滿畫面最下面 44px；現在只蓋到裝飾，之後最下面若放可點的東西會被擋（可加只在有灰卡時的底部留白）。
  - A-2：同名又同一秒關掉的（例如一次關掉多個 App 視窗），兩張卡看起來一樣（可再加 thread 前幾碼）。
  - A-3：兩台伺服器共用同一個 pixel-office 資料夾（8767＋第二間辦公室）時，`hr/plates.json` 各自快取、整份覆寫，可能蓋掉對方剛記的名牌；兩邊看到的 Codex 相同，下一輪就補回，影響很小。
  - A-4：灰卡和人事室寫「在 App 新開的」，但在 App 關掉的也可能原本在辦公室、後來在 App 打開；字面待斟酌，不影響功能。
- **commit**：59d3c33、c0a07de（同名都列）（分支 codex-away-card；合併 b82326e）
- **issue**：無
- **升級要做的**：重開 8767（手機面板）。外掛、Codex、agy 不用動。

## 0.63.47 — 2026-11-25（本機，分支 v2-integration）

> 這一版併了兩段：角色主視覺放進手機辦公室（分支 key-visual，第一部分）、tmux 探針期限修正 BUG-13（分支 tmux-stop-timeout，第二部分）。另含已在 v2-integration 的測試 tmux 隔離（tmux-test-guard，合併 1404d59，只改測試）。

### 第一部分：角色主視覺放進手機辦公室（像素工程師）

- **改了什麼**：
  - 首次載入畫面：每次開頁隨機一位角色的主視覺小圖（`kv_splash_<角色>_sm.webp`，720 寬約 60 KB）。原本四張輪播，審查實測（冷快取、220 KB/s）會讓場景慢約 2.6 秒，主管核准改成每次一張、不輪播。這張圖開頁就以低優先載入，用場景前段等來回時空著的頻寬。實測（冷快取、80 ms、220 KB/s、390 寬）場景就緒比擋掉這張慢約 0.25 秒；改成等首批場景圖請求發出才載反而慢 0.38 秒。載不到就換下一位角色，都不行只剩字。場景第一次畫好（`po:scene-ready`）淡出移除，最多顯示 20 秒，不擋點擊。「載入中」用 role=status 讓讀屏讀得到；計時器和事件會清掉，不留全域參照。
  - 招聘表單：名字欄下面顯示大站姿（原本放在「誰來做」下面，320 寬會把名字欄擠出第一屏；360 寬以下縮到 140px），站姿載不到整塊收起，Claude 顯示 Claude，Codex 顯示 ChatGPT（`kv_stand_<角色>.png`）。站姿原稿下緣是硬切，底部 28% 用 CSS 遮罩淡出。
  - 員工卡：標題列左邊顯示 Q 版小人；有小人時標題列左右各留 70px，320 寬長名字加徽章不會壓到小人，小人載不到就收起。照 species（agy 顯示 Gemini，跟場景一致）（`kv_chibi_<角色>.png`）。
  - 伺服器：`v2/assets/` 開放 `.webp`。首頁 HTML 傳出前替頁面寫到的四張 splash 補 `?v=` 內容雜湊，可長期快取。只逐檔查這四張（`assetVer`），不掃全部素材。
  - 素材缺檔時（例如之後新增角色還沒交圖），站姿和小人退回場景的 `<角色>_front.png`。電腦版面板和場景本身不放。
- **為什麼**：使用者 11-25 決定。招聘不改邏輯（甲案），Gemini／DeepSeek 站姿只用在載入輪播（主管裁示）。
- **素材**：由 Codex 美編交件（縮小版），ef72d86（kv_stand／kv_chibi）、d53e1b6（720 寬載入小圖）跟程式分開 commit。
- **commit**：b6ce46b（程式）、ef72d86（素材）、9109ea3（審查修正）、d53e1b6（載入小圖素材）、b5d0dcb（載入時機）、44778e1（測試員 §13 修正）、97d85e1（分支 key-visual；合併 fe86e64）

### 第二部分：tmux 探針期限到就回逾時（BUG-13，像素工程師B）

- **改了什麼**：接回後台、招聘令判斷用的 tmux 探針（列 session、pane 程序、畫面、持鎖、回收的每個 tmux 指令）期限到了就立刻回「逾時」，不再等管子關掉。
  - 新的 `spawnBounded`：讀輸出和計時器用 `Promise.race`，時間到 SIGKILL 並直接回逾時；`runAsync`、`tmuxSessionState`、回收用的指令都改用它。逾時照舊當成「查不到」（不當成不在、不算收掉）；逾時時也取消還在讀的輸出（代審 N-1）。
- **為什麼**：測試員 BUG-13（test-report §12）：tmux 伺服器被暫停（SIGSTOP）時，計時器殺了 tmux client，程式卻還在等 stdout 結束，期限失效 60～90 秒才回；0.63.31 起就有。主管裁示另開分支修；測試員代審 `team-v2/review-bug13-2026-11-25.md` 可上線。測試：獨立 tmux 伺服器暫停時，列 session、pane 程序、畫面在 1.5 秒內、回收在 2 秒內回來（舊版會卡到測試逾時）。
- **commit**：99b974a、52b1365（代審修正）（分支 tmux-stop-timeout；合併 55bc15f）

### 整版

- **已知事項**：
  - KV-3（既有）：360 寬以下，長名字左右兩頭被裁掉，沒有省略號。
  - KV-4：Q 版小人載不到時，員工卡標題列仍左右各讓出 70px。
  - O-22（測試員代審，這版不修）：tmux 伺服器停住時按「接回後台」，`new-session` 逾時回「開不起來：null」；伺服器恢復後那個 po-cxr 視窗仍會建出來，但 `.launch` 沒記到 pane，之後再按都回「沒能確定收掉」，要到電腦上手動處理那個 tmux。
- **issue**：無
- **升級要做的**：重開 8767（手機面板）。外掛、Codex、agy 不用動。

## 0.63.46 — 2026-11-25（本機，分支 codex-resume-err）

- **改了什麼**（像素工程師B）：Codex「接回後台」時，codex 一開就結束的話，手機顯示 codex 自己的錯誤。
  - 接回時用 `sh -c` 包一層：codex 的 stderr 直接 append 到這次嘗試自己的紀錄檔，再 exec 成 codex 本身（pane 的程序還是 codex，持鎖比對、畫面照舊）。不用 FIFO、不用背景讀取者（第二輪複驗：只留前 4 KB 會漏掉最後的錯誤，讀取者故障會讓啟動阻塞或 SIGPIPE）。紀錄路徑的環境變數在 exec 前拿掉，不外洩給 codex。紀錄檔已經不在或是連結：不接 stderr、照常開，也不會重建。
  - codex 自己結束了（tmux 列表讀成功而沒有這個 session，或 tmux 回 `no server running`）＝啟動就結束：回「codex 啟動就結束：<錯誤一兩行>」（只讀紀錄檔最後 4 KB、去掉控制碼、連省略號最多 300 字），不回收、不說「標記設不上」。設標記前（伺服器剛啟動的第一次，列表可能還沒更新：最多再看 1.5 秒）、等接手的 15 秒內（session 不見就提早停）、逾時那一刻結束的都一樣。tmux 逾時或其他錯誤讀不出來時當作還在，不亂報。先印一大堆警告、最後才印錯誤的，拿到的是最後的錯誤。
  - 還在的才回收，原因照舊（逾時「沒有接成」、App 搶先、停在確認畫面）；先判斷有沒有自己結束、再回收，伺服器自己關掉前的警告不會被說成 codex 自行退出。標記真的設不上、session 還在：照原句。
  - 期限：從開 tmux 起共用一個 15 秒期限，每個探針各自重算剩下的時間；等接手最多到期限前 2.5 秒，最後一次「是不是自己結束了」最多用剩下時間的一半，其餘留給回收。回收改成非同步（不卡其他請求），每個 tmux 指令前重算剩下的時間，用完就回「期限內沒能確認接回的視窗收掉了沒」。
  - 紀錄檔：`hr/launch/`（0700；是連結就不用）底下每次嘗試獨占建立一個新的 0600 檔（不跟隨既有連結；建不起來就照舊接，只是拿不到錯誤）；截斷處對齊 UTF-8 字元。每條結束路徑都刪檔；下次嘗試前、接成功時、續接失敗時再依 id 清掉以前留下的（停在確認畫面、沒能確定收掉的那幾次），別人的超過一天才清。清理前每次都驗 `hr/launch` 本身（不是連結、是自己的資料夾，否則整個略過），只刪 `<id>-<uuid>.log` 格式的一般檔。只有 stderr，不含畫面與對話內容（實測：真的 codex 正常開起來是 0 位元組）。
  - 顯示：去掉色碼、OSC、字集切換（`ESC ( B` 這類）與控制字元；300 字（含省略號）優先給最後一行，有剩才放前一行的結尾。
  - 回收確認：關掉的是最後一個 tmux session、伺服器跟著結束（`no server running`）時算確定收掉了。
  - 測試：`launch-error`、`codex-owner`、`server.spec` 的真 tmux 測試都改用獨立的 tmux 伺服器（`-S` 暫存 socket 或 `TMUX_TMPDIR`），跑完刪掉，不碰使用者預設的伺服器、不在 `/tmp/tmux-<uid>/` 留空殼。
- **已知事項**：
  - 接成功後 codex 的 stderr 照樣寫進已刪的紀錄檔，沒有上限，codex 結束才釋放空間（正常執行時是 0 位元組）。
  - 15 秒期限從開 tmux 起算；開之前的檢查、`new-session`、設標記、讀回標記仍是同步的 tmux 指令，用各自的逾時，不受剩餘期限限制（設標記和讀回標記花掉的時間會吃到期限）。
  - 包裝的 sh 先檢查紀錄檔是一般檔、再用 `2>>` 開：兩步之間若剛好被刪掉，會以 0600 重建；若剛好被換成連結，會跟著寫進連結目標。sh 做不到「不建檔、不跟隨連結、同一個 fd 驗證」的開法，`hr/launch` 是 0700 的私有資料夾，只有本人能在裡面換檔。
  - 測試員 BUG-13（0.63.31 起既有，這版不擋）：tmux 伺服器被 SIGSTOP（暫停）時，探針的計時器殺了 tmux client，卻還在等 stdout 結束，期限失效 60～90 秒才回。0.63.47 修。
- **為什麼**：使用者實機對 mg1（Codex App 新開的 Codex）按「接回後台」多次失敗，手機只回「標記設不上，晚點再試」。查到：Codex 自己的紀錄裡那幾次都沒走到接續對話＝啟動就結束；事後用同樣參數重放（測試 thread 與 mg1 本人，App 已關）都成功，重現不出來。先讓手機顯示真正的錯誤，使用者再按一次就知道原因（之後再決定要不要加別的處理）。主管核准 A＋B。Codex 審查 `team-v2/codex-review-2026-11-25-resume.md` 判不可上線（設標記後自己結束時先回收已消失的 pane、讀不到錯誤；期限、紀錄檔權限），已修；測試員實測（test-report §10）BUG-9、BUG-10 與觀察 O-15～O-19 一起修（測試改用獨立的 tmux socket）。第二輪複驗 `team-v2/codex-review-2026-11-25-resume2.md` 判不可上線（FIFO 只留前 4 KB、讀取者故障與清理競態），照主管裁示拿掉 FIFO 改直寫；測試員複測（test-report §11）BUG-11、BUG-12、O-20 一起修。第三輪複驗 `team-v2/codex-review-2026-11-25-resume3.md` 判不可上線（清舊檔會跟隨 `hr/launch` 的資料夾連結），已修。
- **commit**：59f99b6、6857b4f（審查與實測修正）、865a189（測試改用獨立 tmux）、a6828d5（第二輪修正）、47862d0（第三輪修正）（分支 codex-resume-err；合併 7a81d3a）
- **issue**：無
- **升級要做的**：重開 8767（手機面板）。外掛、Codex、agy 不用動。

## 0.63.45 — 2026-11-25（本機，分支 v2-integration）

> 這一版併了兩段：協作桌「一鍵設成一組」（分支 table-team，第一部分），以及原本「未發行」的招聘 Codex 的令保留規則（分支 codex-order，第二部分）。
> 合併：table-team 併進 v2-integration＝a694339。

### 第一部分：協作桌「一鍵設成一組」（分支 table-team）

- **改了什麼**（像素工程師B）：協作桌「一鍵設成一組」。
  - 手機桌子選單「共用筆記」下面多一列「設成一組」，按了先出確認卡（會登記誰、協作紀錄寫在哪、通知幾位），按「確定」才做三件事。確認卡與執行綁定：卡上帶版本（桌號＋主管 id、ListAgents 名稱、要寫的上層＋成員＋協作資料夾），按確定時桌上有變動就不做、請你重看確認卡。順序是先寫協作紀錄（寫不進去就不送人事令、不通知，並清掉這次新建的 .gitignore 與空資料夾、說明清了什麼），再登記，再通知。
    1. **正式登記身分**：桌上的主管登記 role=manager（主管的上層若還指向這桌的人或上一任主管，清成 off），其餘在線的人登記 team=<主管的 ListAgents 名稱>。Claude、Codex 走人事令（外掛／看守直接改，不經模型）；agy 不另送指令，改在通知裡請它自己設。之後換桌、離桌不會自動撤銷。主管沒有 ListAgents 名稱、或同名主管已掛在別張桌（開始前、最後記錄前各查一次；兩張桌同時用同一位主管，第二張直接回），就不做並說明原因。
    2. **協作紀錄**：在這桌的協作資料夾（桌子設的 → 主管工作資料夾的協作目錄 → 辦公室 `notes/<port>-t<桌號>/`）寫 `collab.md`（skills/team lead.md §2 的六段骨架、主管列、成員列）＋ `.gitignore`。已有就不覆蓋，只補沒有的主管列、成員列（段在但沒表頭先補表頭）；換了主管也不動舊主管列（手填的範圍、上層、日期留著），只補新主管一列。主管人事令寫好後才在新主管列的範圍欄標「（現任，像素辦公室設成一組時標）」，並把先前標在別列的這幾個字拿掉（其他字不動）；主管令沒寫成就不標，而且這次不登記成員、不送通知、不記成組（主管不是主管，掛在他底下沒意義），回應照實說。只補標了現任時回應寫「已標現任」。暫存檔用隨機名獨占建立，寫完驗大小（寫入不完整就不換上去、清掉暫存、回失敗）。原子寫入；目的檔是連結就不寫。名字裡的 `| ` < > &` 可逆跳脫。`.gitignore` 已有不動。
    3. **通知**：只通知登記成功的人。每位成員一則（主管是誰、同桌有誰、有事用 SendMessage 回報主管、collab.md 在哪）；主管一則：成員照實分三類列出（辦公室已登記、請他自己設定（agy）、沒登記成＋原因）＋collab.md 位置。送不到的 Claude 存辦公室信箱：信標明只能用 ListAgents 名稱領（`match: agent`，外掛收信時不再用職稱比對）。Codex、agy 送不到就回報，再按會補送。「不確定有沒有送到」不算通知過，回報待確認（agy 的也歸待確認，不算沒登記成）。
  - 桌上沒有主管：這列變灰，寫「先指定主管」；兩位以上主管：變灰，寫「先降一位」。主管只能是 Claude。
  - 重按冪等：桌子記 `group`（主管、已通知的人、主管已知道的成員、三步是否都做完）。重按只通知還沒通知到的人；主管只在有「已通知到、但主管還不知道」的成員時才收「新加入」（成員一直送不到時不會每按一次就收一則）。換了主管、主管改了 ListAgents 名稱、或協作資料夾換了＝新的一組，全部重新通知（大家要知道新的聯絡名稱、新位置）。確認卡預估的通知人數跟執行用同一組條件。人事令每次重寫（欄位都是「設成」，沒副作用）。同一張桌同時按兩次，第二次直接回「正在設成一組」。
  - 設成一組後桌子記在主管名下、不再是自動開的桌（跟「升主管」同一做法）。
  - 沒主管的桌，同桌名單每位都有「升主管」（原本 4 人以上才有）。
  - 桌牌第二行寫「已成組・…」（手機與 Desktop 面板；面板不加按鈕）：三步都做完、記的主管還坐著而且是桌上唯一的主管才算。選單把「未登記」「未通知」分開寫；沒做完的寫「上次沒做完」。
  - 部分失敗照實回報：回應只說做成的步驟，登記（已登記／請他自己設定／沒登記成＋原因）、協作紀錄、通知分開列；協作紀錄寫不進去時列出完整資料夾與原因；人事令寫不進去的原因也一樣，錯誤原因最多保留 600 字。桌子狀態存進去了才說「已成組」。
  - 確認卡：長路徑折行，320 寬不溢出；取消／確定鍵至少 44px 高。過期的回應（已換到別頁）不蓋畫面。
  - `/table-team` 只收 op=preview／go、桌號要是 JSON 正整數（`true`、`[1]`、`"1"` 都不收），其他回 400。
  - **已知事項（複驗列為非阻礙，這版不做）**：
    - 還沒換新版的外掛收信時照舊用職稱比對，成組信可能被職稱同字的人領走；8767 開這功能前，請確認各對話的外掛已換到 0.63.45（會自己換）。
    - 執行中有人刪桌、換主管或主管換座：最後記錄前用只讀的名冊（在線名單＋辦公室檔座位表的複本，不呼叫會寫檔的完整名冊）重查一次，再查同名主管別桌（桌不在、主管 id 不同或不在這桌就不記成這組，照實回報），但已寫的人事令、已送的通知不會撤回。
    - collab.md 的表頭判斷：段裡任何 `|` 開頭的行都當作表格；外部同時改 collab.md 時，後寫的整檔蓋掉先寫的（沒有跨程序的鎖）。
    - 桌牌「已成組」是上次做完的狀態；之後新坐下的人另外寫「未登記／未通知」。
    - 協作資料夾本身是連結（例如放在雲端同步資料夾）照寫；只拒絕 collab.md、.gitignore 本身是連結。
    - 只讀名冊跟完整名冊共用同一個排座人員欄位的函式（seatList／seatPerson），差別只有：不套還沒對上的 Codex 暫代釘選（完整名冊會套，會寫檔）。剛招聘、還沒對上的 Codex 在最後一查可能算在別的座位，可能影響主管檢查（例如把桌上主管擠到別處，回「主管剛剛換了」而不記成組；再按一次即可）。一次成組只叫一次完整名冊（開頭），跟手機每次讀畫面一樣會分配座位、存辦公室檔。
    - 「現任」標記拆格時只把單一反斜線跳脫的直線（`\|`）當成不是分隔；偶數個反斜線後面的直線（`\\|`）會被誤判。
    - 人事令全部沒寫成時，collab.md 已經先補了列（只補不改），回應的「協作紀錄」一項會寫出來。
- **為什麼**：使用者親自提：建桌、指派主管、員工坐同一桌後，一鍵把這桌設成正式的一組。介面細節主管 2026-11-25 裁示（手機確認卡；面板只顯示狀態、不做按鈕；沒主管不限人數可升主管；重按只通知新成員）。像素測試員先讀程式提的疑點（併發重按、信箱收件人、collab.md 去重、例外處理）一起修了。Codex 審查 `team-v2/codex-review-2026-11-25-teamup.md`、複驗 `codex-review-2026-11-25-teamup2.md`、`teamup3.md`、`teamup4.md`、`teamup5.md`、`teamup6.md` 判不可上線（確認卡沒綁執行、信箱可能被職稱同名的人領走、部分失敗回報不實），主管裁示 1～8 項全修；測試員實測報告 `team-v2/test-report-2026-11-25.md` 第二節 BUG-2～6、第四節 BUG-7、O-9，第五節 O-11，第六節 BUG-8、O-13、O-14 一起修。
- **commit**：329f009、53cc4a1（審查修正）、9a6f5af（複驗修正）、21238b9（第三輪複驗修正）、fdb94e6（第四輪複驗修正）、8a4977b（第五輪複驗修正）、766aefa（第六輪複驗修正）（分支 table-team）
- **issue**：無
- **升級要做的**：重開 8767（手機面板）；Desktop 面板與各對話的外掛會自己換新版（信箱收信的新規則在外掛）。Codex、agy 不用動。

### 第二部分：招聘 Codex 的令保留規則（分支 codex-order）

- **改了什麼**（只改手機伺服器 `remote/`，Codex 外掛沒動）：從手機招聘、還沒進辦公室的 Codex，招聘令（`orders/cxp-xxxxxxxx.json`）的去留：
  - 24 小時內一律保留，不查 tmux。
  - 超過 7 天一律刪，tmux 還在也刪，也不再去找人。
  - 中間看 tmux `po-cxp-xxxxxxxx`：
    - 剛查到它在：保留、可以合併。
    - 這一輪剛查、tmux 有回應的名單上沒有它：刪。
    - 快取名單上沒有、連不上、逾時、出錯：先不刪、也不合併，下一輪再查。
  - 合併前也照這個規則判斷，過期的令直接刪、不合併。
  - tmux 名單一次列出全部，60 秒最多查一次，查不到也照樣快取。
  - 令的年齡看令裡的 `at`，沒有才退回檔案修改時間。
  - 招聘令的處理整段包住例外，tmux 出錯不會讓名冊請求失敗。
- **為什麼**：
  - 原本招聘令兩小時就刪。codex-x1 卡在「Hooks need review」一整晚，進辦公室時令已經沒了，預先登記的職稱沒套上（已用人事令補）。
  - 第一版另外讓 Codex 的 hook 自己用 tmux 名稱套令，審查判不可上線，已拿掉：沒綁啟動身分會套到別人、會蓋掉較新的人事欄位。
  - 實測 BUG-1：macOS 清掉 tmux socket 檔、伺服器還活著時，原本當成「沒有 tmux」誤刪令；現在連不上一律不刪。
  - 審查三輪：`team-v2/codex-review-2026-11-25-order.md`、`-order2.md`、`-order3.md`（可上線）；實測見 `team-v2/test-report-2026-11-25.md`。
- **commit**：5a2af89、c7853e6、6084232（像素工程師，分支 codex-order）；合併 ea79527。
- **issue**：無
- **已知事項**（order3 非阻礙，這次不修）：
  - 令裡的 `at` 不擋未來時間：機器時鐘異常時，期限會被拉長。
  - `resolveCodexOrders` 的測試用 `deps` 只換了資料夾、名單、找人；合併那條路的 `pendingOrder`、`writeOrder` 仍走正式的辦公室資料夾。要測合併前，得先把這兩個也注入。
  - 招聘令對人照舊是「tmux 名稱相同的第一位」，沒有綁定 pane、啟動標記或 thread（原本就有的限制）。
  - tmux 真的全關時，24 小時到 7 天的令要等到 7 天才刪（主管裁示可接受）。
- **升級要做的**：無（手機伺服器重開就生效）

## 未發行：Codex 重裝外掛後的 Trust all 注意事項（只改文件，併進下一版）

- **改了什麼**：只加說明，程式沒動。
- **為什麼**：2026-11-25 有一個 Codex 程序比外掛重裝（換成 codex-stub）還早開，卡在「Hooks need review」。
  - 在原程序按 Trust all 後，hook 回「plugin contents changed; hook approval required」（Codex 自己擋的），office_profile 失敗。
  - 重開（resume）後又問一次 Trust all。
  - 調查：舊程序用記憶體裡的舊外掛內容算雜湊，寫進 `~/.codex/config.toml` 的 `[hooks.state]`，把正確的信任蓋掉（見像素工程師給主管的調查回報）。
  - 這是換成 codex-stub 時才會碰到的一次性情況；stub 之後升級本來就不用重按。
- **commit**：（見 git log）
- **issue**：無
- **升級要做的**：
  - 重裝 Codex 外掛前就開著的 Codex，卡在「Hooks need review」時，**不要在原程序按 Trust all**：先 `/quit`，再 `codex resume <對話 id>` 重開，在新程序按。
  - 在舊程序按了會把正確的信任蓋掉，之後新開的 Codex 也會再問一次。

## 0.63.44 — 2026-11-25（本機，分支 v2-integration）

> 這一版併了兩段原本的「未發行」：美術 B 批試點三件（分支 art-b），以及素材後處理工具 snap_pixel（分支 art-post，見下方第二部分）。程式沒動，只換素材、面板素材表，加開發用工具。
> 美術 B 批試點：審查 `team-v2/art-b-review-2026-11-25.md`，最後複驗 b2b729c 判可上線；像素顧問代使用者核可上線。

### 第一部分：美術 B 批試點三件（分支 art-b）

- **改了什麼**（像素工程師，分支 art-b：d113f1b）：三件換成清楚的像素畫。都是試驗 Codex 生圖，再經 `assets/snap_pixel.py` 預設處理（平滑、一格＝目標 1 像素）、`assets/quantize.py` 存成調色盤 PNG。尺寸是手機 390 寬、3 倍畫布上的實際顯示像素。
  - **地板 `floor_tile.png`**：512×512 → **413×413**。
    - 木紋從模糊變成清楚的像素顆粒，方向和顏色照舊；整體調亮，平均色對齊原本。
    - 用程式修成無縫拼接：上下切在板縫、左右交疊漸變；再整張往上捲到木板中間，讓上下的週期邊界落在兩列木板之間（以最終 PNG 量，平均 RGB 差：首末列 1.21、首末欄 1.28，圖內相鄰列 8.09）。
    - 板縫調淡到原本地板的對比（板縫／木板亮度 0.63 → 0.75），面板和手機上的水平條紋不再比原本重。
    - 木板 24 塊，原本 25 塊，每塊寬約 4%。
  - **跑道地毯 `runner.png`**：343×59 → **459×79**（場景兩處裡較大那處的顯示大小）。
    - 花紋照原圖，外框補一圈深色描邊。
    - 外框從米棕變成金色，顧問選 A，不改回。
  - **會議室 `meeting.png`**：310×313 → **321×324**。
    - 線條和描邊變清楚。
    - 顧問接受的小差異：桌椅略大、門略窄、吊燈暖光暈變弱。
    - Codex 生了 4 次都沒能完全照原構圖，顧問選最接近的第一張（A）。
    - `MEET` 的座位、門口比例在新圖上仍落在椅子和門口，沒改。
  - `remote/v2/assets/manifest.json` 三件的 w／h 照新尺寸改（地板的鋪磚縮放靠它）；圖片網址的 `?v=` 由 server 照內容雜湊自動換新（0.63.1）。
  - 面板素材表（`assets/office-v2-sheet.png`、`hooks/sheetV2.ts`）三件都有用到，用 `build_sheet_v2.py` 預設參數重產。base64 從 64,964 變成 65,036 字元（多 72）；60 人＋9 個通知仍在 Desktop 上限內（預算測試通過）。
  - 同批的其他項：
    - #4 辦公桌：重畫試過，改善不足，維持原圖。
    - #3 近側椅子縫：5 倍重拍看不到縫，結案。
    - #13 ChatGPT 打字三格：幅度不比 Claude 小，結案。
    - #15：不做。A 批（0.63.41）已照名字雜湊輪四種角色頭像，顧問決定不另外畫新頭像。
    - 試點只做這三件，不擴大（wall_tile 不做）。
- **為什麼**：使用者 roadmap 第 6 件美術重畫的試點。原本這三件在手機上最糊、跟 plant／copier／vending 落差最大：地毯和會議室的原圖比顯示尺寸還小，被放大；地板只有模糊木紋。參考圖、前後截圖、測試紀錄在 `shots/art-b/結果.md`（不進 git）。
- **commit**：d113f1b、b2b729c（地板接縫修正：上下週期接縫、板縫對比）；CHANGELOG：7eb528a、0395092（像素工程師，分支 art-b）；合併：189209f
- **issue**：無
- **升級要做的**（整版）：
  - 重開手機面板伺服器（8767），會換成三張新素材。圖片網址跟著內容換新，不用清 Cloudflare 快取。（使用者還沒重開 0.63.41／0.63.43，重開一次就直接是 0.63.44。）
  - 各 Claude 對話會在閒著時自己換到 0.63.44（0.63.27 起）。Desktop 面板的素材表在外掛裡，換版後就會換。
  - Codex、agy 外掛不用動。
  - snap_pixel 是開發用工具，不用做什麼。

### 第二部分：素材後處理工具 snap_pixel（分支 art-post）

> 只新增開發用工具 `assets/snap_pixel.py`、`assets/test_snap_pixel.py`，不影響執行中的辦公室（v2-integration af68a0c 合進來時沒升版，這版併進來）。

- **改了什麼**（像素工程師，分支 art-post：4eee8b5、be25fdc、b3e3289、96921c2、553554e、f73410e）：Codex 生的像素風插圖（約 1254 px）→ 可用素材。
  - **來源格**：自動偵測格寬與偏移，每格取中位色，變成真正的低解析像素圖。偵測不到明顯的格就停下來，請人用 `--cell` 指定，不猜。
  - **目標**：大小照場景寬（`--units` 格）× 參考素材的密度（px／格，從 `--like` 那幾張推）；配色照參考素材抽的調色盤。
  - **預設**（顧問 2026-11-25 定）：
    - `--cell target`：一格＝目標 1 像素（原圖寬 ÷ 目標寬）。
    - 主要輸出是**平滑版**（跟現有素材質感一致、細的描邊不會被蓋掉）。
    - 要銳利版（最近鄰整數倍放大）加 `--crisp`；要對齊原圖的像素格用 `--cell auto`（偵測）或 `--cell N`。
  - **用法**：
    ```
    python assets/snap_pixel.py 輸入.png --name 素材名 --units 26 --like plant,copier [--colors 48]
                                [--out 資料夾] [--preview 預覽檔名] [--crisp] [--cell target|auto|N]
    ```
    - `--like`：參考的現有素材名（`remote/v2/assets/<名>.png`，要在程式的 UNITS 表裡）。
    - `--colors`：調色盤幾色，預設 48。
    - `--out`：輸出資料夾，預設 `shots/art-post/`；確認過才放進 `remote/v2/assets/`。
    - `--preview`：對照圖檔名（原圖縮小／對格銳利／平滑三欄，旁邊放參考素材同比例）。
    - 限制：`--name`、`--preview` 只收英數字和 `_ . -`，輸出都在 `--out` 底下、不跟隨符號連結；`--units` 0～200、`--cell` 0.5～256、`--colors` 2～256；輸出上限 4096×4096。
    - 輸出 `<out>/<name>.png`（256 色以內的調色盤 PNG），印出格寬、格數、輸出尺寸、用了幾色。
  - **依賴**：pillow、imagequant、numpy。裝法照 `assets/quantize.py` 檔頭建一個 venv，多裝 numpy：`python3 -m venv <資料夾> && <資料夾>/bin/pip install pillow imagequant numpy`。
- **為什麼**：第 5 件②（生圖幫手交件後的後處理）；審查 `team-v2/art-post-review-2026-11-25.md`，最後複驗 f73410e 判可上線。
- **commit**：4eee8b5、be25fdc、b3e3289、96921c2、553554e、f73410e；合併：af68a0c
- **issue**：無
- **測試**：`python assets/test_snap_pixel.py` 20 項全過（裝好上面三個套件的 venv）。

## 0.63.43 上線版（合併）— 2026-11-25（本機，分支 v2-integration）

> 上線用的總覽：把 codex-art 的 0.63.37～0.63.42（工程師B，Codex 生圖幫手，第 5 件）合進 v2-integration，接在 0.63.41（美術 A 批）之後。各版細節看下面各段（0.63.41 夾在中間，是因為 codex-art 審查期間美術 A 批先上線）。
> 驗證工程師最後複驗（`team-v2/codex-review-2026-11-25-art.md`「複驗 b74e259」）判可上線；像素顧問代使用者核可上線。

- **這次上線有什麼**：`office_helper` 可以開 Codex 生圖幫手（`kind: 'codex-art'`）。
  - 主管提出，手機寫明「想加一位 Codex 生圖幫手」，使用者按「加」才開。
  - 用 Codex 內建的 image_gen 畫，交到 `art-inbox/<日期>-<幫手>-<批名>/`，附交件說明，每批最多 8 張，畫完用 office_send 回報主管（寄給主管 ID、帶幫手 ID 和完整路徑）。
  - 跟 Claude 幫手共用一桌 2 位上限，閒置 25 分鐘通知、30 分鐘自動關。
  - 自動關只收這次開的那一格 tmux，先驗身分，對話紀錄保留。
  - 還沒登記進名冊的一律不自動關：30 分鐘沒登記、或視窗一直查不到，手機和主管都會提醒人工確認。
  - 畫面：scene.js 的生圖請求字樣、人工確認卡（`.hcheck`），和 0.63.41 美術 A 批的通知列改動都保留。
- **已知限制**（各段的已知限制照舊，另加）：
  - 人工確認卡沒有「留著」按鈕：已登記、閒置 30 分鐘但自動關不掉的，只能「知道了」，或手動解雇；不能從卡上延後。
- **升級要做的**（照順序）：
  1. 上線資料夾 `~/.claude/pixel-office/release` checkout 這一版（tag `release-0.63.43`）。
  2. Claude 外掛 marketplace update＋plugin update：各對話會在閒著時自己換到 0.63.43。
  3. 重開手機面板伺服器（8767）。
  - **Codex 外掛不用重裝**：這幾版沒改 `codex/codex_office.py`，也沒改 `codex-stub/`。（0.63.36 起，`codex_office.py` 改了也只要更新上線資料夾，Codex 的下一個 hook 就用新的，不用重裝、不用再按 Trust all。）
  - agy 不用動。
- **commit**：（合併 commit，見 git log）
- **issue**：無

## 0.63.42 — 2026-11-25（本機，分支 codex-art）

> 0.63.41 已經是 v2-integration 上的美術 A 批上線版，這裡跳過，免得重號。

- **改了什麼**：修複驗 b520f0e（人工確認提醒按事件去重）。
  - **伺服器**：每一件要人工確認的狀況都記開始時間（`checkAt`，當事件 key）。
    - 原因一樣、狀況沒解除：同一件，開始時間不變、只提醒一次。
    - 原因換了（例如「沒進名冊」變成「視窗一直查不到」），或解除後再發生：新的一件，新的開始時間，「已提醒」（`heldAt`）清掉、再提醒一次。
    - 狀況解除（登記了、pane 不在、探針又查得到）：開始時間、已提醒都清掉。
    - 回到名冊（綁定，或已綁定的又在線）就清掉「一直查不到」的起算時間，不會因為舊的起算提前提醒。
  - **手機**：
    - 人工確認卡的 key 改成「幫手 ID＋開始時間」。按「知道了」只收這一件；伺服器不再列的就清掉舊的收起紀錄，之後再發生會再出現。
    - 人工確認期間不顯示「閒置快 30 分鐘、將自動關閉」的倒數卡。
    - 已登記、閒置 30 分鐘的 Codex 幫手自動關不掉時，卡上寫「這次自動關閉沒成功，下一輪會再試」，給主管的話也一樣；沒有 launch 紀錄的舊幫手照舊寫「不會自動關」。
  - 示意的人工確認卡帶開始時間。e2e 補三項：解除後同原因再發生會再顯示、自動關閉失敗寫「下一輪會再試」、示意那件回來後再收一次。
- **為什麼**：複驗 b520f0e：手機用「幫手 ID＋原因」永久藏起來，同原因解除後再發生時，新卡會被壓掉；伺服器端的已提醒、查不到起算也要按事件記。
- **commit**：b74e259
- **issue**：無
- **升級要做的**：同 0.63.37：重開 8767；各 Claude 對話會自己換版；Codex、agy 外掛不用重裝。
- **測試**：
  - `bun test remote` 110 全過：同一件不重複提醒、原因換了是新的一件、解除時全部清掉；自動關閉失敗時倒數卡藏起來、寫「下一輪會再試」、下一輪再試成功。
  - 外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 136 全過。

## 0.63.41 — 2026-11-25（本機，分支 v2-integration）

> 版號跳過 0.63.37～0.63.40：那幾版是還在審查的 Codex 生圖幫手（分支 codex-art）用掉的，免得重號。codex-art 之後合進來時再升一版。

- **改了什麼**：第 6 件美術 A 批（像素工程師，分支 art-a：5e8e87c、e1f1559、3674b77），只改程式、素材表，不改素材圖本身。
  - **#1 桌牌**（手機 scene.js、Claude Desktop 面板 v2panel.ts）：第一行只寫「桌名（N 人）」，狀態放第二行；放不下先縮字、再拆兩行，只在第二行桌名太長才省略。面板列距照該排有沒有換行多留一行。
  - **#2 桌牌位置**：放在近側名牌下面，再空約 2 格。名牌、桌牌高度照當下縮放換算（手機字有 9px 下限），列距和「辦公區」標籤位置跟著算。極端長的桌名：手機照字寬估每排桌牌要幾行，列距多留。
  - **#3** 椅背、遠側椅子的座標取整到實際螢幕像素。
  - **#6** 場景畫布倍率上限從 2.5 提到 3（iPhone 3 倍螢幕 1:1，不再被瀏覽器多放大）；另加總面積 1600 萬像素上限。
  - **#7 面板素材表**：
    - 分開倍率：人物 ×1.45（約 1.74 px／格）、桌子 ×0.7、其他家具 1.2（build_sheet_v2.py 加 CHAR_K、TABLE_K，重產 sheetV2.ts 與素材表）。
    - 60 人＋9 則通知的面板 127,730 字元。超過 SVG_MAX 時 v2PanelSvg 分級省略（1＝不能點的裝飾、2＝紙飛機與信封），維持 v2 畫面，不退回舊畫面。
  - **#11 休息角補高**：桌牌兩行多用的格數加進場景最小高度，人少時休息角跟 0.63.36 一樣（12 人示意的沙發、白板、飲水機回來）。
  - **#12** 寬螢幕放大會碰到 3.2 倍上限時，辦公桌一排多放幾張讓場景變寬（1440 寬填滿）。
  - **#14 短代號共用規則**：名字以 `!` 或 `/` 開頭的（斜線指令被當成名字），名牌改顯示短代號 `s-<id 前 4 碼>`。
    - hooks/scene.ts 的 `isCommandName`／`shortCode`／`shownName` 一條規則：伺服器名冊、Claude Desktop 面板（v2 與舊畫面）、啟動名是指令時的預設名牌都用它。
    - **外掛行為變了**：`launchPlate` 不採用這種名字；晚到的啟動名是指令時也走同一條規則。
    - 只有名牌套短代號，座位、團隊、主管對應照原名（不然掛在名字是指令的主管底下的人會離開協作桌）。
  - **#15 清單頭像**：外型沒指定的（claude）照 id 雜湊輪四種角色；Codex 固定 ChatGPT。
  - **#5、#8、#9、#10、#13**：現況已符合，不改。
  - 前後對照截圖：`v2-integrated/shots/art-a/`（before、after、compare、結果.md）。
- **為什麼**：顧問排程第 6 件；審查 `team-v2/art-a-review-2026-11-25.md` 兩輪，最後複驗 3674b77 判可上線；像素顧問代使用者核可上線。
- **commit**：5e8e87c、e1f1559、3674b77（像素工程師，分支 art-a）；合併：22f58ca
- **issue**：無
- **升級要做的**：
  - 重開 8767（使用者還沒跑前幾版的 kickstart，跑一次就直接是 0.63.41）。
  - 各 Claude 對話會在閒著時自己換到 0.63.41（0.63.27 起），名牌規則跟著換。
  - Codex、agy 外掛不用動。
## 0.63.40 — 2026-11-25（本機，分支 codex-art）

- **改了什麼**：複驗 8fa12d9 還剩一件，主管裁定走最保守的做法。
  - **還沒登記的 Codex 幫手一律不自動關**：hook 沒登記，不代表它沒在做第一件任務。0.63.39 的「零候選、同世代就收」拿掉了，自動流程不再呼叫不帶 id 的 `closeCodexHelper`。
    - 那條路徑還留在 hr.ts，只驗世代、只收那一格，留給以後手動用；目前沒有任何地方自動呼叫。
  - **改成提醒人工確認**：開了 30 分鐘還沒進辦公室名冊，或視窗探針一直查不到滿 30 分鐘，就：
    - **手機**：通知列一張卡「幫手 X 一直沒進辦公室名冊／的視窗一直查不到狀態」，寫明 `tmux <session 名>`、辦公室不會自動關、要關就手動解雇。有權限就跳系統通知、震動；按「知道了」收掉，原因變了會再出現。
    - **主管**：送一則同樣內容的話。確定送到（`sendCommand` 回成功）才記「已提醒」，沒送到下一輪再送；同一段狀況只提醒一次，狀況解除（登記了、pane 不在、探針又查得到）就清掉，下次再發生會再提醒。
    - 照樣占名額，直到 pane 確定不在。
  - 已登記、閒置 30 分鐘的自動關照舊（驗身分、只收那一格）。關不掉時也走同一套人工確認提醒。
  - 示意 state 多一張人工確認卡；e2e 補兩項（卡上的字、按「知道了」收掉）。
  - **畫面**：scene.js 加了人工確認卡（`.hcheck`）。
- **為什麼**：複驗 8fa12d9 判未登記、零候選、同世代時仍可能關掉正在做第一件任務的 Codex。主管裁定不自動關，只提醒。
- **commit**：b520f0e
- **issue**：無
- **升級要做的**：
  - 同 0.63.37：重開 8767；各 Claude 對話會自己換版；Codex、agy 外掛不用重裝。
  - **升級前就開著的幫手**：0.63.37～0.63.39 沒上線過，正式辦公室不會有 Codex 生圖幫手的舊紀錄。萬一有沒有 launch 紀錄的，不自動關，走人工確認提醒。Claude 幫手照舊。
- **測試**：
  - `bun test remote` 108 全過：
    - 沒登記的從不自動關，30 分鐘時手機和主管都提醒；送到只提醒一次；照樣占名額；pane 不在就拿掉、提醒消失。
    - 沒送到不記已提醒，下一輪再送。
    - 探針一直查不到滿 30 分鐘也提醒；登記後提醒和查不到的起算時間都清掉。
  - 外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 134 全過。

## 0.63.39 — 2026-11-25（本機，分支 codex-art）

- **改了什麼**：修複驗 3a26a7a（`team-v2/codex-review-2026-11-25-art.md` 的「複驗 3a26a7a」段）。
  - **① 還沒登記的 30 分鐘回收（阻礙）**：原本用迴圈開始時的名冊，`launchState` 是 alive 就不帶 id 收，略過了程序身分。現在：
    - 招聘時多記這格的程序（`pane_pid`）和它的啟動時間，當「世代」。
    - 收之前重讀這一筆和名冊，看在線的 Codex 有沒有跑在這格：
      - **剛好一位**：不收，綁定它（下一輪）。
      - **好幾位都對得上**、**查不到**：不收、不綁，通知主管到電腦上確認（同一位只通知一次）。
      - **一位都沒有**：交給 `closeCodexHelper(undefined)`，它要證實格裡還是招聘時那支程序（`pane_pid` 一樣、啟動時間一樣）才收。換了程序、pid 被重用、查不到啟動時間都不收，改通知主管。
    - 閒置滿 30 分鐘的 Codex 幫手關不掉時，也通知主管。
  - **② `launchState` 的錯誤分類**：只有確定不存在才算 gone（沒有 tmux 伺服器、列舉成功但沒有這格、`can't find session`／`no such session`）；`error connecting`、逾時等暫時錯誤一律算查不到（unknown）。
  - **順手**：
    - `PO_ART_INBOX` 先驗已經存在的最近一層在辦公室資料夾底下，才建資料夾（在外面的一層都不建）。
    - 0.63.37 開的 Codex 幫手（名單上沒有 launch 紀錄）不會被自動關：沒有身分可驗，也不會走 Claude 的 fire，改通知主管。
- **為什麼**：複驗判未登記的回收可能關掉剛登記、多候選或已換程序的在職員工。
- **commit**：8fa12d9
- **issue**：無
- **升級要做的**：
  - 同 0.63.37：重開 8767；各 Claude 對話會自己換版；Codex、agy 外掛不用重裝。
  - **升級前就開著的幫手**：
    - Claude 幫手照舊。
    - 0.63.37／0.63.38 沒上線過，正式辦公室（8767）不會有 Codex 生圖幫手的舊紀錄。萬一有（名單上 kind=codex-art 但沒有 launch），不自動關，由主管或使用者用手機解雇。
    - 0.63.38 開的（有 launch、沒有世代紀錄）：已登記的照常用身分關；沒登記的不帶 id 回收會因為「證實不了是當初那支程序」不收，改通知主管。
- **測試**：
  - `bun test remote` 107 全過：
    - helpers：未登記回收的五種情況（一位：綁定不收；多位：不收、只通知一次；查不到：不收；沒有候選但世代不對：不收、通知；世代對：收）；舊版沒有 launch 的不走 fire；交件夾在外面一層都不建。
    - hr：`launchState` 錯誤分類（no server running、can't find session 算 gone；error connecting 算 unknown）；不帶 id 的關閉要世代對（沒紀錄、換 pid、pid 重用、查不到啟動時間、tmux 錯誤都不收）；真的 tmux 驗世代 same／changed、不帶 id 只收那一格。
  - 外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 132 全過。
  - 實測：
    - 真的 hireCodex 開「世代試驗」，記下 `$582`／`%588`、pid 1292 和啟動時間；登記後世代是 same。
    - 用假的啟動時間呼叫不帶 id 的關閉 → 拒絕（「不是當初開的那支程序」）；用真的 → 只收 `%588`，Codex 結束。
    - 試驗對話依 thread id 丟到垃圾桶，試驗的人事令、控制檔刪掉；辦公室的 codex_office.py 前後 sha256 一樣。

## 0.63.38 — 2026-11-25（本機，分支 codex-art）

- **改了什麼**：修 0.63.37 審查（`team-v2/codex-review-2026-11-25-art.md`，判不可上線）。
  - **① 第 6 項（阻礙）Codex 幫手的自動關閉**：
    - 正式接線改了：Claude 幫手照舊走 `fire`；Codex 生圖幫手走新的 `closeCodexHelper`（hr.ts）。不用 `codexFire`，它會 SIGTERM、按名稱關整個 session、搬走對話。
    - `closeCodexHelper` 先驗身分：這位 Codex 的程序還跑在當初開的 pane 裡，而且 pane 在原 session（`$N`）、`@po_launch` 標記對得上。驗過才用 0.63.33 的 `reapOwn` 只收那一格；對話紀錄保留、不搬。
    - 關之前重讀名單（有人按「留著」就不關）、重讀最新狀態（又在做事、閒置不滿 30 分鐘就不關）。
    - `tickHelpers` 中間有 await，結束時重讀名單、以不變的 `hid` 合併這一輪的變化，不再整份覆寫。同時發生的新招聘、「留著」不會被蓋掉。
    - 伺服器的幫手接線匯出成 `helperDeps`，測試直接驗它接的是哪支函式。
  - **② 第 4 項（阻礙）暫代 id 的綁定**：
    - `hireCodex` 多一個 `launch` 選項：new-session 取回 `$N`、`%N`，設 `@po_launch` 標記並讀回確認。設不上就只收這一格、回失敗。
    - 綁定（`cxp-…` → `codex-<thread>`）只在剛好一位在線的 Codex 跑在那個 pane、標記對時才做；兩位以上、查不到都不綁。綁過不再換，關之前再驗一次。
    - 綁定後告訴主管它的傳話 ID。
  - **③ 第 1 項 同意時重驗、名額**：
    - 按「加」時重驗：提出者現在還是主管、他坐的那桌還在。
    - 名額照幫手現在的座位算（在線的照現在座位，不在線的照招聘時）。
    - 還沒登記的 Codex 幫手照樣追蹤、算名額：pane 確認不在才拿掉，查不到就留著；30 分鐘都沒登記就只收它那一格，並告訴主管。
  - **④ 第 2 項 交件夾**：
    - `PO_ART_INBOX` 要是絕對路徑。建好後取真實路徑，要是資料夾、可寫、在辦公室資料夾（`~/.claude/pixel-office`）底下；經符號連結指出去的也擋。
    - 協作資料夾也先建、驗可寫。
    - 失敗回手機並告訴主管，不吞錯。
  - **⑤ 第 3 項 第一句**：
    - 固定交件規則在前（6 條）。
    - 後面是資料欄位：幫手 ID、主管 ID、交件根目錄、批資料夾開頭、需求原文。需求包在 `<<<`、`>>>` 之間，講明不能改變規則；需求裡的 `<<<`、`>>>` 會被拆開。
    - 批資料夾開頭由伺服器產生（日期＋幫手名只留字母、數字、連字號）；批名、檔名規定英文小寫、數字、連字號。
    - 回報用 `office_send` 寄給主管 ID（不用名字），內容帶幫手 ID 和批資料夾完整路徑。
    - 通知主管也用幫手 ID 和實際路徑。
  - **第 5 項**：示意的 Codex 生圖請求按「加」，提示寫「會開一位 Codex 生圖幫手」；e2e 改測這個。
- **為什麼**：生圖幫手審查判不可上線：正式接線無法自動關閉 Codex 幫手，暫代 id 的對應也不足以安全授權關閉。
- **commit**：3a26a7a
- **issue**：無
- **升級要做的**：同 0.63.37：
  - 重開 8767。
  - 各 Claude 對話會自己換版。
  - Codex、agy 外掛不用重裝（沒動 `codex/`、`codex-stub/`、`agy/`）。
- **測試**：
  - `bun test remote` 104 全過：
    - helpers：交件規則與資料欄位的順序、需求關不掉資料區、交件夾的四種擋法、重驗主管與桌、名額（Codex 未登記也算、照現在座位）、唯一綁定、未登記的追蹤與 30 分鐘收掉、閒置關閉走 Codex 專用路徑而不是 fire、關之前最新狀態優先、跨 await 以 id 合併。
    - hr／接線：`helperDeps` 接的是 `closeCodexHelper`／`launchOwner`／`launchState`；假 tmux 驗只關那一格、身分不對或查不到不關、關了還在不算；真的 tmux 驗只關那一格、使用者分割的那格還在。
  - 外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 132 全過。
  - 實測（8782 與真的 tmux、真的 Codex）：
    - 8782 上按「加」，因為我是員工，被「已經不是主管」擋下（③ 實測）。
    - 改用腳本走同一套 helpers.ts（真的 hireCodex、launchOwner、launchState、closeCodexHelper，只把我當主管）：
      - 開的試驗 Codex「畫圖試驗二」記下 `$570`／`%575`＋標記，登記後唯一綁到 `codex-00000000…`，主管收到傳話 ID。
      - 照新格式交到 `art-inbox/2026-11-25-畫圖試驗二-trial2/`，回報寄到主管 ID、帶幫手 ID 和完整路徑。
      - 關閉：用錯的 id 呼叫會拒絕（「不在當初開的視窗裡」）；用對的 id 只收 `%575`，Codex 程序結束，對話紀錄還在；下一輪 tick 確認 pane 不在、從名單拿掉。
    - 測完：試驗對話紀錄依 thread id 丟到垃圾桶，試驗資料夾、檢查點、腳本用的名單檔刪掉。辦公室的 codex_office.py 前後 sha256 一樣。
- **已知限制**：
  - 批資料夾名、每批張數仍靠第一句交代，交件端沒有程式強制檢查（後處理工具接手時可加）。
  - 同意時只能重驗主管「現在」坐的桌還在；請求檔沒記提出時的桌號。
  - 交件夾只允許在 `~/.claude/pixel-office` 底下。

## 0.63.37 — 2026-11-25（本機，分支 codex-art，從 v2-integration 166b847 開）

- **改了什麼**：`office_helper` 加 Codex 生圖幫手（顧問排程第 5 件；評估報告 `team-v2/eval-13-chatgpt-art-2026-11-25.md` 第 2 節）。
  - **工具**：`office_helper` 多一個選填欄位 `kind: 'codex-art'`（其他值擋下）。task 寫要畫的零件和參考圖路徑。
  - **手機通知**：寫明「想加一位 **Codex 生圖**幫手」（系統通知也一樣）。照第 13 項，使用者按「加／不要」。
  - **按「加」**：用 `hireCodex` 開（tmux、招聘預設權限 `--approve-for-me`）。
    - 工作資料夾：主管的工作資料夾。
    - `--add-dir`：那桌的協作資料夾＋交件夾 `~/.claude/pixel-office/v2-integrated/art-inbox/`（`PO_ART_INBOX` 可改）。
    - 名字預設「<主管名牌>生圖」。
  - **第一句固定加交件規則**：
    - 圖用內建 image_gen 生；有參考圖就先 view_image 看，再當參考輸入。
    - 每批一個資料夾 `art-inbox/<日期>-<幫手>-<批名>/`，檔名寫零件名；`~/.codex/generated_images/` 的原圖不要刪。
    - 附「交件說明.md」：每張一行，寫對應哪個零件、用了哪些參考圖。
    - 每批最多 8 張（評估報告第 4 節的建議；使用者定案每天不設上限）；額度快用完先停下回報。
    - 畫完用 office_send 回報主管。
  - **名額、閒置**：跟 Claude 幫手共用一桌最多 2 位；閒置 25 分鐘通知、30 分鐘自動關，規則一樣。
    - Codex 剛開時的 id 是暫代的（`cxp-…`），登記成 `codex-<thread>` 後，幫手名單用它的 tmux session 對回真的 id（`resolveHelpers`）。不然過了 5 分鐘開機寬限，會被當成沒開成、從名單拿掉，也就不會被自動關。
  - **兩位平行**：主管各派不同零件、附同一組參考圖。檢查由 Claude 端看圖做，不另開 Codex 檢查（寫在工具說明與通知主管的那句話）。
  - **示意 state**：多一則 Codex 生圖幫手請求；e2e 補兩項（通知字樣、按「不要」）。
  - **畫面**：只改了 scene.js 的兩處字樣（通知卡標題、系統通知）。
- **為什麼**：顧問排程第 5 件，使用者定案「做、每天不設張數上限」。
- **commit**：a07cc14
- **issue**：無
- **升級要做的**：
  - 重開 8767。
  - 各 Claude 對話閒著時會自己換到 0.63.37（`office_helper` 的工具說明換了，主管換版後才看得到 kind）。
  - Codex、agy 外掛不用重裝（沒動 `codex/`、`codex-stub/`、`agy/`）。
- **測試**：
  - 單元測試：
    - 開的是 Codex 不是 Claude，帶交件規則和交件夾。
    - 不認得的 kind 當一般幫手。
    - 跟 Claude 幫手共用上限，第 3 位擋下。
    - 登記後用 tmux 對回真的 id；25 分鐘通知、30 分鐘自動關。
    - 批資料夾名稱安全、有日期。
    - 外掛：kind 只收 codex-art。
  - `bun test remote` 94 全過；外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 132 全過。第一次跑時機器負載很高（56），有 3 項逾時，負載降下來後重跑全過。
  - 8782 實測：
    - 開了一位試驗 Codex「畫圖試驗」，畫 1 張 64×64 紅蘋果，1 分半交到 `art-inbox/2026-11-25-畫圖試驗-trial/`，有 red-apple.png 和交件說明。
    - 用 office_send 回報主管（這次是我）收到了。
    - 幫手名單從 `cxp-14de0fd4` 對回 `codex-01a2100d…`。
    - 試驗前備份了辦公室的 codex_office.py，前後 sha256 一樣。
    - 測完解雇、對話紀錄進垃圾桶、tmux 收掉，試驗資料夾、檢查點刪掉。
- **已知限制**：
  - `~/.codex/generated_images/` 的原圖照評估報告不處理，越積越多（動 `~/.codex` 要先問）。
  - 交件夾路徑寫死在 v2-integrated 底下（照派工），換資料夾要設 `PO_ART_INBOX`。

## 0.63.36 — 2026-11-25（本機，分支 v2-integration）

- **改了什麼**（像素工程師，2db24a0）：
  - **Codex 外掛改成 `codex-stub/`**：五個檔，一次定死、之後不改。
    - 檔案：`.agents/plugins/marketplace.json`、`.codex-plugin/plugin.json`（版號固定 1.0.0）、`hooks/hooks.json`、`.mcp.json`、`po_launch.py`。
    - hook 和 MCP 都經 `po_launch.py` 跑上線資料夾的 `~/.claude/pixel-office/release/codex/codex_office.py`。
  - **`po_launch.py` 的防線**（審查後改寫）：
    - 主目錄用帳號資料（`pwd.getpwuid`），不吃 `$HOME`；macOS／Linux 上沒有環境變數入口（MCP 只照 Codex 自己的 `CODEX_HOME` 找已安裝的 1.0.0 轉接程式）。
    - 從 `/` 逐層用 O_NOFOLLOW 開到程式檔，每層都要是 root 或自己的、群組和其他人不能寫；程式檔要是自己的一般檔。
    - 對同一個開著的檔 fstat、讀內容，再用那份內容執行（驗的和跑的是同一個物件）。
    - 程式檔用 O_NONBLOCK 開再查類型（FIFO 卡不住）。
    - 不在、不安全、任何例外（含 SystemExit）：安靜 exit 0，Codex 照常用（只是不進辦公室）。
    - hook 模式：程式在子程序跑，父程序 9 秒到就砍掉（硬期限）。
    - hook 與 MCP 都用 `python -I -B`。MCP 綁固定的 `1.0.0/po_launch.py`，不掃 cache 猜版號。
  - **`codex/` 只剩 `codex_office.py`**：原本的外掛設定檔用 git mv 搬進 `codex-stub/`。
  - **`remote/codex-stub.spec.ts`**：釘住 `codex-stub/` 的檔案清單與每個檔的 sha256，改了就測試失敗並說明原因。
  - **hook 端驗世代（handoff 審查第 9 項，0.63.29 起的已知限制）**：
    - hr.ts 接回後台會寫 `owner: tmux:<session>@<marker>`。
    - `codex_office.py` 的 hook 判斷三態：
      - 有效：owner 的 tmux 還在、標記對得上，而這個 hook 不是從那裡跑的 → 不寫狀態。舊 App 程序晚到的 SessionEnd 不能再把新狀態標成 ended。
      - 已失效：確認 session 不在或標記換了 → 清掉 owner，照常處理。
      - 未知：tmux 找不到、逾時或其他錯誤 → 保留 owner、不寫。
    - 共用的狀態檔鎖：狀態檔旁的 `<檔名>.flock`，用核心的 flock，程序結束就自動放，不用清「留下來的鎖」，也不會刪到別人的鎖。
      - Codex hook、看守程式、MCP 工具寫狀態都先拿鎖，在鎖裡重讀，owner 換了（或看守讀完後別人寫過）就不寫。
      - hr.ts 接回後台寫 owner：Bun 沒有 flock，改呼叫一小段 Python，在同一把鎖裡重讀、合併、原子寫入。
    - MCP 工具拿不到鎖時：office_profile 回「狀態檔忙，沒存下，請再試一次」；office_takeover 確認接成了才註明「接手已完成，只是提醒沒記下，不要重接」，沒接成（STOP）照原指示、只補一句提醒沒記下。
    - 看守套人事令：狀態真的寫進去了才標已收。
    - 測試：`remote/codex-owner.spec.ts`（舊程序、owner 本人、探針故障、鎖內交錯寫入、人事令、hr.ts 的鎖）。
- **為什麼**：顧問排程第 4 件。實測 Codex 的 hook 信任綁兩個雜湊，見 `docs/designs/codex.md`：
  - `trusted_hash`＝hook 定義。
  - `trusted_content_hash`＝整個外掛資料夾的內容。
  - 原本 `codex_office.py` 在外掛資料夾裡，每次升版都要重裝、重新按 Trust all。
- **commit**：2db24a0、b2e0cfa、e11ca33、8e00103、9df5b1f（像素工程師，分支 codex-trust）；合併：4949312
- **審查**：`team-v2/codex-review-2026-11-25-trust.md`，四輪修正，最後複驗 9df5b1f 判可上線；像素顧問代使用者核可上線。
- **issue**：無
- **升級要做的**：
  - **只限 macOS／Linux。Windows 不適用，維持舊外掛，不要照下面做**（轉接程式在 Windows 上什麼都不做）。
  - 這是**最後一次**要重裝 Codex 外掛、按 Trust all。
  - 先知道：這次按的 Trust all 會涵蓋之後上線資料夾（release）更新的程式。Codex 只看得到外掛（codex-stub）沒變，不會再提示「內容變了」。上線資料夾只有你自己能寫，這是信任的前提。
  - 照抄、一次一行：
    ```
    codex plugin marketplace remove pixel-office-codex
    codex plugin marketplace add ~/.claude/pixel-office/release/codex-stub
    codex plugin remove pixel-office@pixel-office-codex
    codex plugin add pixel-office@pixel-office-codex
    ```
  - 開 Codex，跳出「Hooks need review / 5 hooks are new or changed」選 **2. Trust all and continue**。
  - 開著的 Codex 對話要重開才換。
  - **上線後確認**（舊看守不認新的狀態檔鎖，要確定換成新看守）：開一個 Codex 送一句話，讓 hook 跑一次，然後：
    ```
    shasum -a 256 ~/.claude/pixel-office/release/codex/codex_office.py ~/.claude/pixel-office/codex/codex_office.py
    cat ~/.claude/pixel-office/codex/watch.pid
    ps -o lstart= -p $(awk '{print $1}' ~/.claude/pixel-office/codex/watch.pid)
    ```
    - 兩個 sha256 要一樣（辦公室同步副本換成上線版了）。
    - 看守的啟動時間要在換版之後：同步副本一換，舊看守會自己結束，下一個 hook 開新的。不是的話，等十幾秒再看一次。
  - 之前 marketplace 指在 `~/.claude/pixel-office/v2-integrated/codex`（開發資料夾），這次改指上線資料夾。
  - **之後升版**：只要更新上線資料夾（release），Codex 的下一個 hook 就用新版，不用重裝、不用再按 Trust all。
  - **萬一要退回舊做法**：marketplace 改回舊版的 `codex/`（以 release-0.63.35 為例），重裝，再按一次 Trust all：
    ```
    git -C ~/.claude/pixel-office/release worktree add --detach ~/.claude/pixel-office/codex-old release-0.63.35
    codex plugin marketplace remove pixel-office-codex
    codex plugin marketplace add ~/.claude/pixel-office/codex-old/codex
    codex plugin remove pixel-office@pixel-office-codex
    codex plugin add pixel-office@pixel-office-codex
    ```
    然後開 Codex 選 **2. Trust all and continue**。
  - Claude 外掛：各對話閒著時自己換到 0.63.36（0.63.27 起），不用手動。agy 外掛不用動。
  - 重開 8767（使用者還沒跑前幾版的 kickstart，跑一次就直接是 0.63.36）。
  - 以上 Codex 重裝、Trust all、重開 8767 都要使用者親手做。
- **已知限制**：
  - hook 的 9 秒硬期限：讀取、編譯程式在計時之前；hook 子程序再開的程序（例如看守程式）不受這個期限管；SessionEnd 另有 Codex 那頭的 3 秒外層期限。
  - hr.ts 寫 owner 要靠電腦上有 `python3`（Codex 那半本來就要 Python）；寫的時候是非同步等鎖，不卡伺服器。
  - tmux 查不到（未知）時，那段對話的狀態先不更新，直到 tmux 答得出來。
  - 接回後台的 owner 本人結束後，那個 tmux session 如果沒被收掉、還帶著標記，同一段對話之後從 App 開的 hook 會被擋，直到 session 消失。正常流程 hr.ts 會收掉。
  - 只查擁有者與一般權限位元，沒查 macOS ACL（Python 標準庫讀不到）。
  - Windows 不在這次遷移範圍：轉接程式與 MCP 啟動指令在 Windows 上都安靜結束（沒有 `pwd`），Windows 維持舊外掛。

## 0.63.35 — 2026-11-25（本機，分支 v2-integration）

- **改了什麼**（像素工程師，4a31e56、3be4130、4113f3f）：
  - **傳照片給 Codex**：照片存辦公室暫存處 uploads/，用 codex queue 請它用 view_image 打開。
    - HEIC 用 sips 轉 JPEG；長邊超過 1600 會縮。
    - 轉檔是非同步的：最多同時 2 個、排隊 6 個、有時限。
  - **整桌傳話加 📷**：照片只存一份，同桌每人讀同一個檔。
    - 投遞前重查座位；每人分「傳給／不確定／沒送出」回報。
    - Codex 投遞改成非同步，一次最多 4 位。
  - **agy 收手機傳的話**：改寫 agy 自己的收件夾，並標成「使用者本人從手機傳來」。原本走 commands/，agy 收不到。
  - **防草稿混用**：發話視窗加送出鎖和草稿快照。
  - **POST body 大小上限**：讀的時候就限。
- **為什麼**：顧問排程第 3 件（從手機傳照片給 Codex）；審查 `team-v2/codex-review-2026-11-25-photo.md` 三輪修正，最後複驗 7313c60 判可上線，像素顧問代使用者核可上線。
- **commit**：4a31e56、3be4130、4113f3f、7313c60（像素工程師，分支 codex-photo）；合併：d2d07b9
- **issue**：無
- **升級要做的**：
  - 重開 8767（使用者還沒跑上兩版的 kickstart，跑一次就直接是 0.63.35）。
  - 各 Claude 對話會在閒著時自己換到 0.63.35（0.63.27 起），不用手動。
  - Codex 外掛不用重裝（這版沒動 `codex/`）。
  - **agy 外掛要重裝**：agy/agy_office.py 改了收件夾的讀法；沒重裝的 agy 會把手機傳來的話標成「另一個 AI」、叫它回信。這台沒裝 agy，不用做。

## 0.63.34 — 2026-11-25（本機，分支 v2-integration）

- **改了什麼**：第 2 件「兩層選單」驗收的修正（像素工程師，分支 card-perf 56c791e，只動 page.html、scene.js 與測試），加上示意資料補一項。
  - **開卡效能**：
    - fullFrames 改用索引快取。
    - 選單彈出（pop）時不強制重新排版。
    - markdown 轉換結果快取。
  - **只能傳話的人（例如 App 開的 Codex）**：選單收成一行。
  - **投入程度**：加上說明。
  - **示意 state**（`?demo=`）補頂層 `efforts`、`perms`、`codexEfforts`、`codexPerms`、`codexModels`（工程師B，像素工程師發現）：原本示意裡後台 Codex 的智力頁沒有投入程度可列。
- **為什麼**：兩層選單驗收（`team-v2/menu-accept-2026-11-25.md`），複驗 56c791e 判可上線；像素顧問代使用者核可上線。
- **commit**：a2cb57b（合併 card-perf 56c791e）
- **issue**：無
- **升級要做的**：
  - 重開 8767。使用者還沒跑上一版的 kickstart，跑一次就直接是 0.63.34。
  - 各 Claude 對話會在閒著時自己換到 0.63.34（0.63.27 起）。
  - Codex、agy 不用重裝。

## 0.63.33 上線版（合併）— 2026-11-25（本機，分支 v2-integration）

> 上線用的總覽：把 tables-batch1 的 0.63.28～0.63.33（工程師B，伺服器）和 codex-handoff-ui 的畫面（像素工程師：0eb2d9c、311efd1、c26db41、d26d0ec）合進 v2-integration。各版細節看下面各段。
> 驗證工程師最後複驗（`team-v2/codex-review-2026-11-25-handoff.md`「複驗 0.63.33」）判可上線；像素顧問（使用者授權代決）核可上線。

- **這次上線有什麼**：Codex 的「交給 App」「接回後台」。
  - **交給 App**：只有手機招聘、開在電腦背景的 Codex 可以按。
    - 他在做事會先問要不要打斷。
    - 他自己收尾結束、放掉寫入鎖之後，手機通知「可以在 App 打開某某接著聊了」。
    - 座位保留，職稱、主管不動。
  - **接回後台**：App 裡的 Codex 都可以按，包括從 App 新開的。
    - App 還開著那段對話就只提示「先在 App 關掉」，不搶。
    - 關掉後在電腦背景接同一段對話，記憶、紀錄連得上，換模型、投入程度、權限、打斷、解雇都能用。
    - 從 App 新開的照招聘預設當新人入座。
  - **畫面**：
    - 員工卡兩顆按鈕、打斷確認、通知卡。
    - 名牌「在 App 裡」，座位上的半透明名牌。
    - 人事室「在 App 裡的 Codex」。
  - **審查**：伺服器經驗證工程師四輪複驗修正，判斷與已知限制寫在 0.63.29～0.63.33 各段。
- **已知限制**：見 0.63.30、0.63.31 段；最後複驗列的三點非阻礙事項也照報告列入。
- **升級要做的**（照順序）：
  1. 上線資料夾 `~/.claude/pixel-office/release` checkout 這一版（tag `release-0.63.33`）。
  2. 外掛 marketplace update＋plugin update：各對話的外掛 0.63.27 起會在閒著時自己換到 0.63.33。
  3. 重開手機面板伺服器（8767）。
  - **Codex 外掛不用重裝**：這幾版只在 `codex/codex_office.py` 加了 `locked` 指令，給伺服器查寫入鎖。伺服器用的是上線資料夾裡那份；Codex 自己跑的那份不需要它。
  - agy 沒動。
- **commit**：（合併 commit，見 git log）
- **issue**：無

## 0.63.33 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修複驗 0.63.32 的兩件（都對）。
  - **① 確認收掉的方法改了**：
    - 原本把 `has-session` 的所有非零結果都當成「已經不在」，連逾時、被終止（exitCode null）也算，會誤刪啟動標記。
    - 現在改成列出所有 pane（指令要成功），清單裡沒有它才算收掉。逾時、列舉失敗一律當成沒確認，保留標記。
    - 實測：tmux 對已經不在的 pane 下 `display` 不會報錯（exit 0、空字串），所以不能靠它。
  - **② 只關這次建立的那一格**：
    - new-session 時一起取回 `#{pane_id}`，和啟動標記一起記在 `hr/<id>.launch`。
    - 回收用 `kill-pane -t <這個 pane>`，不再 `kill-session`。列舉之後使用者才分割出來的 pane 也不會被關掉；session 剩空會自己結束。
    - 回收前還要確認這個 pane 還在這次的 session（`$N`）裡。
  - **③** 0.63.31 段已知限制第 13 項改寫：檢查點只以名稱規則篩選，沒做 realpath。
- **為什麼**：Codex 驗證工程師複驗 0.63.32，判「不可上線」的阻礙項。
- **commit**：027200f；畫面（像素工程師，codex-handoff-ui）：0eb2d9c、311efd1、c26db41、d26d0ec
- **e2e 修正**（像素工程師，v2-integration 5c0f32c）：示意 state 的 codexHandoffs、codexAway 原本每次輪詢給新的 at，畫面用 id＋at 認通知，通知列一直重畫、擋住點擊；改成伺服器啟動時固定的時間（只有示意資料，真資料不受影響），e2e 補兩項。
- **issue**：無
- **升級要做的**：同 0.63.28：
  - 重開 8767。
  - 外掛 reload。
  - 跟畫面一起上線。
  - Codex 外掛不用重裝。
- **測試**：
  - 單元測試（假的 tmux）：只關自己那格、不碰 `kill-session`；pane 不在這次的 session、標記不對、列舉逾時、關了還在，都不算收掉。
  - 真的 tmux：自己的 pane 關掉，使用者分割出來的那格還在。
  - 8782 試驗 Codex：交給 App → 接回成功、名冊回來，試驗對話已解雇。
  - `bun test remote` 66 全過；外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 117 全過。

## 0.63.32 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修針對性複驗（「複驗 0.63.31」）指出的回收問題。
  - **① 回收只關自己的、單一 pane 的 session（`reapOwn`）**：要 session ID 對得上（`$N`）、標記驗過、列得出 pane 而且只有一個，才關整個 session。其他情況一律不關（不會把同一個 session 裡別人加開的 pane 一起關掉）。0.63.31 沒接成時直接 `kill-session $N`，跳過了單一 pane 檢查。
  - **② 期限用完不蓋掉已經讀到的畫面**：探針逾時回空字串時，保留上一次讀到的畫面。卡在確認畫面的情況要留給使用者處理，不進清理。
  - **③ 關了要確認真的不在**：`kill-session` 之後檢查 session 已經不存在，才回「已經收掉」、才刪標記檔；new-session 的 ID 解析不了，也不能宣告收掉。收不掉就回「請到電腦上看 tmux <名稱>」，保留現場。
  - **④** 0.63.31 段的已知限制照複驗改寫三句：多行草稿、13 的允許根範圍、15 秒期限只管接管輪詢。
- **為什麼**：Codex 驗證工程師針對性複驗 0.63.31，判「不可上線」的阻礙項。
- **commit**：3449586
- **issue**：無
- **升級要做的**：同 0.63.28：
  - 重開 8767。
  - 外掛 reload。
  - 跟畫面一起上線。
  - Codex 外掛不用重裝。
- **測試**：
  - 單元測試（假的 tmux）：兩個 pane 不關、標記不對不關、ID 解析不了不動作、關了還在不算成功。
  - 8782 試驗 Codex：交給 App → 接回，名冊回來；試驗對話已解雇、丟垃圾桶。
  - `bun test remote` 66 全過；外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 117 全過。

## 0.63.31 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：交接審查最後一小輪（「複驗 0.63.30」）。
  - **① 接回的 tmux 用不可變的 session ID**：
    - `new-session -P -F '#{session_id}'` 取回 `$N`，之後設標記、讀畫面、找程序、回收都用它。
    - 標記（`@po_launch`）要確認設進去、讀得回來才進接管輪詢；設不上就依這次的 session ID 收掉，不留佔鎖的對話。
    - 依名稱找 session 改成「名稱完全相同」的那個的 ID（`sessionIdOf`）：`show-options` 不認 `=名稱`，實測回「no such session」。
  - **② 接回的整體期限 15 秒（含所有探針）**：
    - 讀畫面、找程序、`lsof` 改成非同步、限剩下的時間（`runAsync`），不卡住其他手機請求。
    - 沒接成只依這次的 session ID 回收。
  - **順手**：卡在確認畫面的偵測（`watchHire`）也用完整名稱比對（`=名稱`、`=名稱:`）。
- **已知限制**（補進，主管決定這次不修）：
  - 新問題 2：輸入框只取最後一個含「›」的行，忽略續行；逾時清掉自己打的字（C-u）時，若使用者的字在續行裡，可能被一起清掉。
  - 5：「交接中」只在解雇前重新評估，沒有背景收斂。
  - 6：`lsof` 核對的是開著鎖檔的程序，不是 flock 的真正持有者。
  - 13：只有 CODEX_HOME 限在家目錄底下；上班地點、加掛的資料夾沒有做允許根檢查（只查存在、真實路徑、不含「..」）；檢查點只以名稱規則篩選，沒做 realpath。
  - 15 秒期限只管接管輪詢，不含前面的 tmux、寫檔等步驟。
  - 另見 0.63.30 段。
- **為什麼**：Codex 驗證工程師第二輪複驗，主管 2026-11-25 列為上線前最後一小輪。
- **commit**：216e6b9
- **issue**：無
- **升級要做的**：同 0.63.28：
  - 重開 8767。
  - 外掛 reload。
  - 跟畫面一起上線。
  - Codex 外掛不用重裝。
- **測試**：
  - 8782 試驗 Codex：交給 App 後接回，4 秒回應成功。tmux session 帶這次的標記，標記檔用完清掉，名冊回來（同職稱、o11、員工）。
  - 第一次因為 `show-options` 不認 `=名稱`，標記檢查失敗、整個收掉，沒留佔鎖的對話。修好後重跑成功。
  - 試驗對話已解雇、丟垃圾桶。
  - `bun test remote` 65 全過；外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 117 全過。

## 0.63.30 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修交接審查的第二輪（「複驗 0.63.29」）必修 7 件。
  - **① 新問題 1（接回可能認錯、關錯別的 Codex）**：
    - 接回的 tmux 名稱改用完整 UUID（`po-cxr-<完整 thread>`）。原本用前八碼，本機就有三組不同對話撞前八碼。
    - tmux 目標一律用完整名稱比對（`=名稱`）。
    - 每次接回帶一個啟動標記（session 選項 `@po_launch`，也記在 `hr/<id>.launch`）；續接、關掉都只認這個標記。名稱一樣但不是這次開的，不碰。
  - **② 新問題 2（逾時會刪掉使用者打的字）**：指令沒完整進輸入框時，只有框裡全是我們打的字（指令的前半段）才清掉；有別的字就保留、回錯。
  - **③ 第 6 項（核對持鎖者）**：接回要用 `lsof` 確認開著那段對話寫入鎖的就是這個 pane 的程序，才算接手成功。原本只看「有人持鎖」，App 剛好搶到鎖也會被當成成功。
  - **④ 第 3 項**：
    - 等放鎖時，探針只用剩下的時間。
    - 列不出 tmux 的 pane 就不關。
  - **⑤ 新問題 3＋第 4 項（座位保留）**：
    - 保留的座位跟交接記錄同一個有效期（一天），過期一起收掉。
    - 移位 API 不能把別人搬進保留的座位。
    - 自動桌把保留的座位算成有人，不會被收掉。
  - **⑥ 第 5 項（交接中卡住）**：
    - 交接沒成而且他還開著，就撤掉「交接中」。
    - 解雇前先重新評估（`settlePending`）：超過 1 分鐘還是交接中、人還在 tmux 就撤掉；已經結束的改成可以接回。不會卡住解雇。
  - **⑦ 第 9 項**：狀態檔寫不進去不算接回成功，tmux 留著，再按一次用同一個標記續接。「hook 驗世代」要動 `codex/` 才能做（要重裝 Codex 外掛、使用者按 Trust all），照主管指示先不做，回報評估。
  - **13（順手）**：上班地點、可寫資料夾用真實路徑（realpath）檢查；CODEX_HOME 要在家目錄底下，照路徑段比，不合法就拒絕接回。
  - **測試中另外修的**：tmux 的 pane 目標要寫成 `=名稱:`（只寫 `=名稱` 會「can't find pane」，接手時讀畫面會讀到空的，看不到「open in another app」和確認畫面）。
  - **測試修正**：佇列鎖的測試把「別人拿著的鎖」時間設在未來，機器很忙時不會被誤當成留下來的舊鎖。
- **已知限制**（主管決定這次不修）：
  - 2：交接前確認回合只看 hook 的狀態快照，沒有綁定引擎端的回合。
  - 7：「手動」仍可寫工作資料夾，代表不了自訂、未知的唯讀範圍；交出去時記的權限優先於在 App 期間的變更。
  - 11：`/status` 以最後一行回顯為錨點，沒有證明是這次的。
  - 9 的 hook 端世代檢查：見上，待評估。
- **為什麼**：Codex 驗證工程師複驗 0.63.29，主管 2026-11-25 列為上線前必修。
- **commit**：5493b0f
- **issue**：無
- **升級要做的**：同 0.63.28：
  - 重開 8767。
  - 外掛 reload。
  - 跟像素工程師的畫面一起上線。
  - Codex 外掛不用重裝。
- **測試**（8782，試驗 Codex，扮 App 的 app-server；兩段試驗對話都解雇、丟垃圾桶）：
  - 交給 App → 扮的 App 接手打字（LEMON）時按接回：只提示 → App 關掉後接回：tmux 名稱是完整 UUID，名冊回來（同職稱、o11、員工），問它記了什麼回 LEMON。
  - App 新開的接回：入座 o15、員工、沒有主管。
  - `bun test remote` 65 全過；外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 117 全過。

## 0.63.29 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修 0.63.28「交給 App／接回後台」的審查（`team-v2/codex-review-2026-11-25-handoff.md`）伺服器半第 2～13 項，加上第 14 項伺服器那頭。
  - **6（接回後等真的接手才算）**：開 tmux 跑 `codex resume` 之後，要看到 tmux 的程序活著、寫入鎖握在手上、畫面沒有「open in another app」（最多 15 秒），才改名冊、套人事令、清交接記錄。沒接成就關掉自己開的 tmux、記錄留著，可以再按一次；停在確認畫面則保留 tmux，提示處理後再按。
  - **9（看守、世代、原子寫入）**：狀態檔改成原子寫入，記下接手的世代（`owner: tmux:<session>@<時間>`），接回後喚起 Codex 看守（它可能已經因為沒人在線而結束）。
  - **10（長指令沒完整就不送）**：輸入框「整欄」要等於這串指令才按 Enter（`composerText`）；3 秒內沒對上就清掉自己打的字、回失敗，不按 Enter。
  - **2（交接前重查）**：打斷後等狀態真的不是做事中才往下（最多 8 秒）；送 `/quit` 前再看一次，又開始做事就回「又開始做事了，要打斷嗎？」。
  - **3（期限與 tmux）**：等放鎖有明確的 20 秒期限，鎖「看不出來」不算放了；只關這個功能開的、而且只有一個 pane 的 tmux session。
  - **5（先落記錄）**：送 `/quit` 前先原子寫一筆「交接中」（`state: 'pending'`），確認放鎖才改成 `ready`、才發通知。失敗時這筆留著，接回後台照樣找得到。交接中不能解雇。
  - **12（交接與解雇互斥）**：Codex 的解雇也排進同一位的佇列（`withPane`）；交接中回「等交接完再處理」。
  - **13（邊界）**：
    - `to` 只收 app／tmux，其他回錯。
    - Codex id 要完整的 UUID。
    - `resume` 的 thread 前加 `--`。
    - 上班地點、可寫資料夾只收存在的資料夾、不含「..」；CODEX_HOME 要在家目錄底下。
  - **7（權限保留）**：接回時照交出去時記的權限，沒記就讀對話紀錄的實際設定；不在三個選項裡或讀不到，交過去的用比較嚴的「手動」，App 新開的才用招聘預設「自動」。
  - **8（App 新開入座）**：人事令多帶 `team: off`，清掉舊主管；不在線時用釘住的座位找那桌的協作資料夾。
  - **4（座位保留）**：座位表多一個 `reserved`。交給 App 時保留他的座位，本人不在線時別人不能坐，本人回來照坐；只在期間沒被使用者移過時才改釘選。人回到名冊或交接記錄不在了就收掉。
  - **11（/status 框線）**：解析前先拿掉左右框線。
  - **14（伺服器端）**：在線的 App Codex，寫入鎖還握著時 `can.handoffTmux` 給 false、`why` 寫「這段對話還開在 App 裡，先在 App 關掉」。
  - **測試中另外找到並修好的**：
    - 唯讀權限時 Codex 不能帶 `--add-dir`，會直接結束（「Ignoring --add-dir … do not allow additional writable roots」）。接回後台和招聘 Codex 在唯讀時都不帶。
    - `hr.ts` 原本沒 import `rmSync`，0.63.28 接回後清交接記錄那行被 try 吞掉了，記錄一直留著。
- **為什麼**：Codex 驗證工程師審 0.63.28，主管 2026-11-25 派修。第 1、19 項審查認為對，不用動；14～18 是畫面，交像素工程師。
- **commit**：c884b86
- **issue**：無
- **升級要做的**：同 0.63.28（跟畫面一起上線）：
  - 重開 8767。
  - 外掛 reload。
  - Codex 外掛不用重裝。
- **測試**（8782，試驗 Codex，扮 App 的 app-server；測完兩段試驗對話都解雇、丟垃圾桶）：
  - `to` 亂填被拒。
  - 交給 App 後記錄是 ready、座位 o11 釘住並保留。
  - 扮的 App 接手打字（KIWI）時按接回：只提示、沒開 tmux。
  - App 關掉後接回：名冊回來（同職稱、o11、員工），交接記錄清掉、保留收掉，紀錄檔一個，問它記了什麼回 KIWI。
  - 接回後換權限、投入程度成功。
  - App 新開的接回：本來接不成（唯讀＋`--add-dir`），修好後入座 o15、員工、沒有主管，權限保留它原本的唯讀。
  - `bun test remote` 64 全過；外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 117 全過。
  - 機器負載 35～84 期間，有一項舊測試偶爾逾時，單跑會過。

## 0.63.28 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：Codex 的「交給 App」「接回後台」（伺服器這半；畫面由像素工程師做）。
  - **交給 App**（`POST /codex-handoff {id, to:'app', interrupt?}`；只有手機招聘、開在 tmux 的 Codex 能用）：
    - 他在做事、沒帶 `interrupt`，回 `need:'interrupt'`「他還在做事，要打斷嗎？」；帶了先送 Esc。
    - 照安全送法打 `/quit`，讓 Codex 自己收尾結束；等程序結束、寫入鎖放掉（最多 20 秒），不硬殺。
    - 關掉 tmux 視窗，記下上班地點、權限、協作資料夾（`hr/<id>.inapp.json`）。
    - 座位當下就釘住，職稱、主管都不動。
    - 手機通知列的資料 `state.codexHandoffs`（一小時）。
  - **接回後台**（`to:'tmux'`；App 裡的 Codex 都可以，包括從 App 新開的）：
    - App 還握著寫入鎖：回「先在 App 關掉這段對話，關好再按一次」，不搶。
    - 鎖放了：在 tmux（`po-cxr-<8 碼>`）跑 `codex resume <thread>`，權限、上班地點照交出去時的，帶那桌的協作資料夾、檢查點資料夾。
    - 從 App 新開的照招聘預設：上班地點用預設的 hireDirs（工作資料夾），寫人事令（員工、檢查點）。
  - **接回後的名冊**：Codex resume 不會馬上觸發 SessionStart（要等第一則訊息），而 App 關掉時送了 SessionEnd。所以接回時直接把狀態檔指到新的程序、清掉 left、ended，看守照寫入鎖續命、套人事令，十幾秒內回到名冊。
  - **不在名冊上、可以接回的**（交出去的、在 App 關掉的）：`state.codexAway`，每筆帶 handedOff、resumable、why、被釘住的 seat。
  - **能力**：`can.handoffApp`、`can.handoffTmux`，`why` 同名鍵。示意 state 有一位 tmux 的 Codex、一則 codexHandoffs、兩筆 codexAway。
  - **`codex_office.py locked <thread> [home]`**：伺服器用它看寫入鎖（Python 的 flock）。伺服器用的是上線資料夾裡的那份，不用重裝 Codex 外掛。
  - **順手修**（測接回後的操作時找到）：
    - 送斜線指令前，視窗不夠寬就先撐到 220 欄。
    - 新開的 Codex 視窗直接開 220×50。
    - 打完字要等輸入框真的出現整串指令才按 Enter：Codex 把快速打進來的字分批放進輸入框，太早按只會送出前半段（實測「--reasoni」、「on-req」）。
    - `/status` 讀回帶捲回的紀錄、認得「Workspace [資料夾] (…)」跨行的寫法。
- **為什麼**：使用者經像素顧問定案、「交給主管」，要 Codex 在辦公室控制（tmux）和使用者打字（App）之間交換。
- **commit**：ad184ab
- **issue**：無
- **升級要做的**：
  - 重開 8767（伺服器）。
  - 外掛 reload，版號對齊；0.63.27 起會自己換。
  - 手機畫面等像素工程師的 commit 一起合進上線版。
  - Codex 外掛不用重裝。
- **測試**（8782，試驗 Codex，用自己開的 app-server 扮 App；測完三段試驗對話都解雇或丟垃圾桶）：
  - 做事中按交給 App：先回「要打斷嗎」；帶 interrupt 後收尾、放鎖、關 tmux，座位釘在 o10，通知、codexAway 都有。
  - 交給 App → 扮的 App 接手並打字（「記住 PINEAPPLE」）→ App 握著時按接回：只提示、沒開 tmux → App 關掉 → 接回：同一段 thread、紀錄檔只有一個，問它「要記什麼字」回 PINEAPPLE；名冊回來：同職稱、同座位 o10、員工。
  - 第二次來回（MANGO）：不送任何訊息，十幾秒內回到名冊。
  - 從 App 新開的接回：入座 o11、員工、工作資料夾、檢查點有設。
  - 接回後換模型（兩次）、投入程度、權限、打斷都成功，`/status` 讀回正確。
  - 「關分頁自動解雇」不會動到 Codex（單元測試）。
  - `bun test remote` 63 全過；外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 117 過（第一次有一項「人事室返回」時間抖動，重跑全過）。
## 0.63.27 上線版（合併）— 2026-11-25（本機，分支 v2-integration）

> 上線用的總覽：把 tables-batch1 的 0.63.24～0.63.27（工程師B）合進 v2-integration。各版細節看下面各段。

- **這次上線有什麼**：
  - **關掉 Claude app 分頁就自動解雇**（0.63.24，0.63.26、0.63.27 修正）：
    - 只算 App 分頁，同一個 App＝同一個父程序。
    - 同一個 App 還有人在線、自己的程序結束、連續取樣累積滿 10 分鐘才解雇。睡眠、停機、伺服器重開都從零算。
    - 解雇＝拿掉座位、釘選、行政；他是主管的桌標「缺主管」；那桌聊天室記一行。
  - **外掛自己換新版**（0.63.25，0.63.26、0.63.27 修正）：
    - 來源資料夾版號比較新、而且對話閒著，就自己 `/reload-plugins`。閒著＝沒有回合、沒有待送佇列、沒有等核准、輸入框空的、5 分鐘沒動靜。
    - 同一個版號最多試 3 次。
    - 名冊帶 `ver`、`loadedAt`。
- **已知限制**：見 0.63.26 段。
- **升級要做的**（照順序，主管問過使用者再做）：
  1. 上線資料夾 `~/.claude/pixel-office/release` 已經 checkout 這一版（tag `release-0.63.27`）。
  2. 外掛市集改指向上線資料夾：之後各對話的外掛都從那裡讀，v2-integrated 只做整合、測試。
  3. 各個 Claude 對話 reload 一次：這次還是要從外面換，之後的版本會自己換。
  4. 重開手機面板伺服器（8767）：關分頁解雇、名冊 `ver` 要新的伺服器。
  - Codex、agy 這次沒改，不用重裝。
- **commit**：（合併 commit，見 git log）
- **issue**：無

## 0.63.27 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：快驗 0.63.26 的三件（都對）。
  1. **重載的回傳值被展平**：`reloadIfIdle` 是 async 函式，原本直接回 reload 的 Promise，會被展平成 reload 的結果（多半是 undefined）。
     - 結果：人事通道的 reload 已經叫了卻回「忙」；自己換新版不記嘗試次數，新版沒載進來時每分鐘重載，3 次上限失效。
     - 現在回明確的物件 `{ ran: false }`／`{ ran: true, done }`。
     - 自己換新版改成先記下這次嘗試再叫（重載會換掉這份程式碼，叫完之後的程式不一定跑得到），沒叫成再改回去。
  2. **關分頁解雇的取樣間隔**：正好隔 3 分鐘原本還會累積，改成 `<`。另外伺服器啟動時把所有累積歸零（`resetAppTabs`），短暫停機重開也從零算。
  3. **讀輸入框失敗**：原本當成空的，現在當成「看不出來」、不重載。Claude App、SDK 代管的對話本來就回空字串，照已知限制靠「5 分鐘沒動靜」。
- **為什麼**：驗證工程師快驗 0.63.26。
- **commit**：94768de
- **issue**：無
- **升級要做的**：同 0.63.24～0.63.26（一起上線）。
- **測試**：
  - 外掛：讀輸入框失敗不重載；回傳的是物件，不是 Promise。
  - 伺服器：正好隔 3 分鐘從零算；伺服器啟動把累積歸零。
  - `bun test remote` 61 全過；外掛 239 過，2 項沒過，是 Mac 上本來就過不了的那兩項。

## 0.63.26 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修驗證工程師審 0.63.24、0.63.25 的兩件（都對）。
  1. **關分頁自動解雇（0.63.24）**：「不見多久」原本是持久化的牆上時間，電腦睡眠、伺服器停機那段也算進 10 分鐘。醒來時同一個 App 的別的分頁先回來、這一位還在重連，第一輪就會被解雇（拿掉釘選、行政，可能標缺主管）。
     - 現在只累積連續取樣的時間：兩次取樣隔不到 3 分鐘才加進去，隔太久（睡眠、停機、伺服器重開）就從零重新算。
     - 伺服器在有人正在等的時候每分鐘取樣一次，累積滿 10 分鐘才解雇。
  2. **外掛自己重載（0.63.25）**：原本只看「沒有在跑的回合」就重載，看不到使用者打到一半的草稿；判定之後還 `await` 寫紀錄，使用者這時送出也照樣重載；人事通道的 reload 完全沒有防護。現在兩條路共用同一個判定 `reloadIfIdle`（`hooks/hr.ts`），條件是：
     - 沒有在跑的回合；
     - 沒有待送的佇列訊息；
     - 沒有等核准；
     - 輸入框是空的（`$.prompt.read`，引擎看得到的話）；
     - 最後一次活動（主對話回合開始、結束，輸入框有變動）超過 5 分鐘。
     - 讀完輸入框之後就是同步的判定與呼叫，中間沒有 `await`；同一時間只叫一次。
- **已知限制**：
  - Claude App、SDK 代管的對話，引擎讀不到輸入框（`$.prompt.read` 回空字串），輸入框變動也可能不觸發，只能靠「5 分鐘沒動靜」降低打字中被重載的機會。
  - 同一個 App 的 SDK 子程序如果不是因為關分頁而結束（例如當掉），也會被當成關分頁。
  - `/clear` 之後舊的 session id 不會自動清掉，等它自己離線。
- **為什麼**：驗證工程師審 0.63.24、0.63.25（重點是誤解雇和自動重載的時機）。
- **commit**：f40191c
- **issue**：無
- **升級要做的**：同 0.63.24、0.63.25（跟它們一起上線）：
  - 外掛 reload。
  - 重開 8767。
  - 外掛市集改指向上線資料夾，主管問過使用者再做。
- **測試**：
  - 外掛：重載判定，五個條件各自擋得住。
  - 伺服器：照每分鐘取樣，關分頁、/clear、App 重開、全部同時不見、回來，都照預期。
  - 伺服器：睡一小時醒來第一輪不解雇，從零重新累積滿 10 分鐘才解雇。
  - `bun test remote` 60 全過；外掛 238 過，2 項沒過，是 Mac 上本來就過不了的那兩項。

## 0.63.25 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：外掛自己換新版（方案 A，主管 2026-11-25 核可）。
  - 外掛每分鐘讀它來源資料夾（`$.plugin.root`）的 `plugin.json`。版號比自己載入的 `VERSION` 新，而且對話閒著，就自己叫 `/reload-plugins`（`hooks/selfreload.ts`）。閒著＝主對話沒有在跑的回合、沒有待送的佇列訊息、沒有等核准。
  - 開在 Claude App 的分頁、Remote Control 接起來的對話也適用：那些從外面送不到 `/reload-plugins`。Claude Code 2.1.331 的 `reload-plugins` 標成非互動也能跑。
  - 同一個版號最多試 3 次、每次隔 10 分鐘。重載沒生效（例如版號沒跟著變）不會一直重試。試過的紀錄存在 `$.store`，重載後還在。
  - 名冊看得到誰換了：狀態檔多帶 `ver`（載入的版號）和 `loadedAt`（這份程式碼載入的時間，每次重載會變），手機版 state 每個人多帶 `ver`。
  - 人事通道多一個 `reload` 動作（伺服器 `hrReload`），只讓某一個對話重載，驗證用，手機上沒有按鈕。
- **為什麼**：使用者要外掛更新後辦公室裡所有 Claude 都自動重新載入，包括 App 分頁和 Remote Control 接起來的對話。
- **前提**（上線時做，主管問使用者）：外掛市集改指向上線資料夾 `~/.claude/pixel-office/release`。這個 git worktree 只在上線時 checkout 上線版，tag 是 `release-0.63.23`，2026-11-25 已建好、停在 3612b0a。不改的話，來源還是整合工作區 v2-integrated，合到一半的東西也會被自動載入。
- **commit**：7df0d38
- **issue**：無
- **升級要做的**：
  - 外掛 reload（這一次還是要從外面換；之後的版本會自己換）。
  - 重開 8767（名冊的 `ver`）。
  - 外掛市集改指向上線資料夾，見上面「前提」。
- **測試**：
  - 單元測試：版號比較；閒著、版號新才重載；試滿 3 次就停、隔 10 分鐘才再試、新版號重新算。
  - 實測 (b)：tmux 開一個測試 Claude（haiku、沒給任務），用 `--plugin-dir` 載測試副本，只有 `plugin.json` 改成 0.63.99，用 `--settings` 只對這個對話停用安裝版、沒改設定檔。
    - 一分鐘內外掛自己叫了 `/reload-plugins`，畫面顯示「Reloaded: 3 plugins …」。
    - 重載後外掛照常寫狀態檔（5 秒內有更新）。
    - 版號沒變所以沒有馬上再試（一分鐘後仍只有一次）。
  - 沒實測 (a)：App／Remote Control 對話裡生效。要等 0.63.25 載進那個對話後，用 `hrReload` 只對它驗。

## 0.63.24 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub；不併進 0.63.23 那次上線）

- **改了什麼**：關掉 Claude app 分頁就自動解雇（`remote/apptabs.ts`；像素顧問定案規格，使用者確認，主管 2026-11-25 核可做法）。
  - **範圍**：只管 Claude app 開的分頁。Claude Code 的 session 紀錄 `entrypoint` 是 `sdk-cli` 的才算；Remote Control 接起來的「（接續）」對話也是。手機招聘的（tmux）、終端機開的不算。
  - **同一個 App**：同一個父程序。實測目前 15 個 App 分頁都在 Remote Control 的主程序 91371 底下。記父程序的 pid 和啟動時間，免得 pid 被重用。
  - **判定分頁關掉**：下面四條都成立，而且連續 10 分鐘。中途任一條不成立就重新算。
    1. 這位不在名冊。
    2. 它自己的程序結束了（排除 /clear 換了 session id、程序還在）。
    3. 同一個父程序還活著。
    4. 同一個 App 至少還有一人在線。
    - 一次關好幾個分頁時，只要 App 裡還有人在線，不見的人各自滿 10 分鐘就各自解雇。
    - Remote Control 整個重開、或 App 裡的人同時全部不見，只算暫時離線，不處理。
  - **解雇做的事**：
    - 拿掉座位、釘選、行政。
    - 他是那桌主管的，那桌標「缺主管」（`bossLeft`，沿用桌牌現有的缺主管提示，不論人數），有新主管就清掉。
    - 那桌聊天室記一行「某某已離開（關掉 App 分頁）」。照主管決定不寫 collab.md（那是主管的檔）。
    - 不刪紀錄、不封存。
  - **再打開**：同一個 session 回來當新人，照一般規則入座。
  - 狀態存 `app-tabs-<port>.json`。只有正式那台（remote.json 的 port）做，15 秒最多算一次；有人正在等 10 分鐘時，沒人開手機也每分鐘算一次。
- **為什麼**：使用者要「關掉 Claude app 分頁就自動解雇」，交給主管排。
- **commit**：23a0cb4
- **issue**：無
- **升級要做的**：重開 8767。
- **測試**：
  - 單元測試：同一個 App 還有人在線、自己程序結束、滿 10 分鐘才解雇，兩位同時關也各自解雇；/clear（程序還在）、App 整個重開、全部同時不見、父程序 pid 被重用、10 分鐘內回來，都不算。
  - 真資料只讀檢查：15 個 App 分頁都對到同一個 Remote Control 主程序。
- **沒實測**：使用者在 App 裡刪掉一段對話時，那個分頁的程序是不是真的結束（第 2 條的前提）。建議上線後用一個不要的 App 分頁試一次。
## 0.63.23 上線版（合併）— 2026-11-25（本機，分支 v2-integration）

> 這一段是上線用的總覽：把 tables-batch1 的 0.63.6～0.63.23（工程師B，伺服器／外掛／Codex／agy）和 v2-integration 的手機前端（像素工程師）合在一起。各版細節看下面各段。tables-batch1 的 0.63.24（關分頁自動解雇）不在這次。

- **這次上線有什麼**：
  - **Codex**：
    - 人事令：職稱、主管、檢查點由辦公室直接設，不經模型。
    - 檢查點：招聘時交代，每小時提醒，壓縮後提示重讀。
    - 傳話記進協作桌聊天室，照送達狀態標。
    - 手機能換模型、投入程度、權限；換完用 /status 讀回才算。
    - tmux 開的不再被誤判成 App 開的。
    - 設定從對話紀錄的 turn_context 讀。
  - **Claude**：
    - 投入程度：外掛換，tmux 開的也可以用 /effort 換。
    - 模式：tmux 開的用 Shift+Tab 換。
    - 招聘可以選模式、投入程度。
  - **傳給 Claude 的訊息改成佇列**：連傳不再只剩最後一則，三種寫的人共用一把鎖，滿 20 則回報。
  - **只有 Claude 能當主管**。
  - **手機每位員工帶 src／can／why**：實際開在哪、能做什麼、為什麼不能。
  - **手機前端**（像素工程師）：
    - e733cb9、a23d955：App 開的 Codex 標示、停用；Codex 不能升主管。
    - 87a0fe7、4cd44ae、54b2851：智力（模型＋投入程度）與模式選單、招聘選項、狀態卡標籤、確認中。
    - 21cdcee、54dc6da、f7cb5e0：照 src／can／why 顯示，複驗修正，「其他（不在選單裡）」。
    - 7f0502b：員工卡改兩層，投入程度照員工身上的 efforts。
  - **審查**：Codex 驗證工程師兩輪審查與最後複驗的項目都處理了，判斷寫在各版。
- **已知限制**：見 0.63.22 段。
- **升級要做的**（照這個順序）：
  1. 外掛 reload：各個在用的 Claude 視窗打 `/reload-plugins`，或重開。新的訊息佇列、投入程度要新版外掛。
  2. 重開手機面板伺服器（8767）。
  3. 重裝 Codex 外掛：`codex plugin marketplace add "<plugin>/codex"`、`codex plugin add pixel-office@pixel-office-codex`。重裝後到 Codex 的 `/hooks` 按 Trust all。舊的看守程式會在下一個 hook 自動換成新版。
  4. 重裝 agy：先關掉所有 agy 視窗，再 `python <plugin>/agy/agy_office.py install`。
  - 這四件要一起做：舊外掛只收得到佇列裡最新那則；舊的 Codex、agy 會照舊整檔蓋掉。
- **commit**：（合併 commit，見 git log）
- **issue**：無

## 0.63.23 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：聊天室的目的桌在寫檔之前就固定（最後複驗第 3 項的補充）。0.63.22 要等所有桌都寫成功才固定；兩桌只寫成一桌、或第一次寫失敗時，換桌後重試會用新座位。現在第一次看到就先固定，重試只照固定的桌重寫（同一個檔名，不會多一則）。
- **為什麼**：驗證工程師確認 0.63.22 時回報。
- **commit**：fb0d0ef
- **issue**：無
- **升級要做的**：同一批（重開 8767 即生效）。
- **測試**：第一次只寫成一桌，換桌後重試補的是原本那桌、新的桌沒有出現。

## 0.63.22 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：最後複驗的 5 件（上線前只修這些）。
  1. **傳給 Claude 的佇列還會吞話**：伺服器、Codex、agy 各自讀整隊、接一則再整檔蓋回，兩邊同時寫會互吞、都回成功。
     - 現在三邊共用一把鎖：`commands/<id>.lock` 資料夾，mkdir 搶到才寫；5 秒以上的鎖當成留下來的、清掉。
     - 佇列滿 20 則時回報「對方還有 N 則沒收」，不再靜默丟掉最舊的。
  2. **員工卡設定退回舊值**：手機記的設定原本整份只有一個時間，只換權限也把招聘時的舊模型「刷新」成比紀錄新，卡片就顯示舊模型、下次驗投入程度也照錯模型。現在每欄各記時間，各自跟對話紀錄比。
  3. **聊天室記錯桌**：給 Claude 的話原本等對方收過（最多 10 分鐘）才照那時的座位記，換桌會記到新桌、離桌整則不記。
     - 現在第一次看到就固定目的桌、先記「（送出中…）」。
     - 收過了把同一則改成正常，10 分鐘沒收改成「（沒送到）」。
  4. **同桌同名兩位 Codex 共用一個檢查點檔**：Codex 的檢查點檔名加 6 碼短碼（坐協作桌、不坐桌的都加）。
  5. **用第五款以後模型的 Codex，手機沒有投入程度可選**：`codexModels` 只列前四款。state 每位 Codex 多帶 `efforts`，是它目前模型支援的級數，前端照它列。
- **已知限制**（這次不做，主管 2026-11-25 決定）：
  - 完整對話的分頁歷史（複驗 #9）。
  - 人事令在多個程序同時寫時的原子性。
  - 狀態檔路徑的正規化範圍檢查。
  - 收件人短碼、遠端 queue 的路由。
  - 同一個 pane 換了 thread 時的跨 thread 操作。
  - 權限的核准政策讀回比對。
  - 示意模式的 Codex 選項資料。
- **為什麼**：唯讀審查的最後複驗。
- **commit**：008e307
- **issue**：無
- **升級要做的**：同一批：
  - 外掛 reload。
  - 重開 8767。
  - 重裝 Codex 外掛，到 `/hooks` 按 Trust all。
  - 重裝 agy（先關掉所有 agy 視窗）。
- **測試**：
  - 兩個程序同時各寫 8 則到同一位 Claude 的佇列，16 則都在、鎖有放掉。
  - 佇列滿了回報、不丟舊的；鎖被佔著回「正忙」，舊鎖會清掉。
  - 只換權限，模型的時間不動。
  - 等收的期間換了桌，還是記在原桌，收過只改同一則。
  - 同名兩位 Codex 的檢查點檔名不同。
  - 真資料 4 位 Codex 都有 `efforts`。
  - `bun test remote` 56 全過；外掛 236 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 117 全過。

## 0.63.21 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：複驗 B、8、9、10、12。
  - **B（三點都對）**：
    - 手機的 `ctl` 和 `can` 原本各探一次，可能一個說能、一個說不能。現在 `ctl` 直接用 `can` 的結果。
    - tmux 查詢本身失敗（不是「沒有 tmux 伺服器」）時，Codex 回 `unknown`，不當成「開在一般終端機」。
    - 打斷（Escape）送不出去時回失敗，原本照樣回成功。
  - **第 8 項（對）**：
    - `codex queue` 照收件人自己的 `CODEX_HOME` 排，Codex 端和伺服器端都改。
    - 排進去的訊息改說「它有空時處理」，不再保證「閒著就馬上回」。手機傳話逾時改成「可能稍後才收到，先確認再重送」。
    - CLI `send` 去掉收件人的「 [ref]」，只查一次收件人，聊天室待記也用同一位、標上送達狀態。
  - **第 9 項（對，上次判斷錯了）**：`/new`、fork 之後同一個 Codex 程序換了 thread，舊的那筆放了鎖、程序卻還活著，原本會一直算在線。現在同一個程序若已經有更新的 thread 在動，舊的那筆鎖放了、靜默 20 秒就標成離開。
  - **第 10 項（對）**：
    - 舊版看守沒有「腳本換了就自己結束」，第一次升級不會換掉。現在 `watch.pid` 寫「pid 版本」，新版 hook 看到沒有版本的舊看守就結束它、開新版的。
    - 新版看守自己結束時，順手開好接班的，不用等下一個 hook，閒著的 Codex 不會斷心跳。
  - **第 12 項（對）**：
    - 查表只認自己的鍵：招聘、換權限傳 `constructor` 之類，原本會拿到繼承的屬性。
    - 招聘「手動」「唯讀」明定 `approvals_reviewer="user"`：使用者設定的預設若是自動審核，原本「手動」會變成自動。
    - 換權限的指令多帶 `--approval-policy=on-request`。
- **為什麼**：唯讀審查的複驗。
- **commit**：5d28ba7
- **issue**：無
- **升級要做的**：
  - 同一批：外掛 reload、重開 8767、重裝 Codex 外掛（到 `/hooks` 按 Trust all）、重裝 agy。
  - 這一版起，Codex 外掛重裝完，舊看守會在下一個 hook 被換掉。
- **測試**（暫時的 HOME、試驗 Codex）：
  - 沒版本的舊看守被結束、換成新版；新版腳本更新後自己換班。
  - 同一程序的舊 thread 標成離開，新的不動。
  - 試驗 Codex 實測：招聘「手動」參數讀回「Ask for approval」；換權限帶 `--approval-policy` 可以用。
  - `bun test remote` 55 全過；外掛 236 過，2 項沒過，是 Mac 上本來就過不了的那兩項；e2e 117 全過。

## 0.63.20 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：複驗 C、4、7、A。
  - **C（對）**：Codex 傳話逾時不確定有沒有送到、或改放進收件夾時，聊天室原本照樣記成送到。現在待記標上送達狀態：
    - 給 Claude 的帶佇列 nonce，伺服器等它的外掛收過（done 檔有這個 nonce）才記；10 分鐘都沒收，記成「（沒送到）」。
    - 逾時的記「（可能沒送到）」。
    - 進收件夾的記「（放進收件夾，對方下次動作時才收到）」。
  - **第 4 項**：
    - 對，已改：有 id 卻找不到人時，原本退回找同名的。現在有 id 就只認 id，找不到只顯示它帶的名字、不綁到別人。
    - 不改：「照處理當下的座位歸桌」。Codex 端不知道座位，伺服器每 5 秒處理一次，誤差只有幾秒。
    - 不改：「兩邊都不坐桌時記成處理過」。這時本來就沒有要記的桌，照設計。
  - **第 7 項（對）**：共用筆記的「各人做到哪」，Codex 先看它自己綁定的 cpFile。原本先找桌上檔名同名的，可能顯示錯人的進度。
  - **A（對）**：狀態檔裡的路徑不再照單全收：
    - 完整對話、解雇要搬的紀錄檔，只信在 `sessions` 資料夾裡、檔名以這個 thread 結尾的。
    - 檢查點只讀 `checkpoints` 資料夾裡的 .md。
    - 路徑有「..」的一律不信。
    - hook 記下的路徑先於快取，複驗第 9 項的一部分。
- **為什麼**：唯讀審查的複驗。
- **commit**：eb3a1ee
- **issue**：無
- **升級要做的**：同一批：外掛 reload、重開 8767、重裝 Codex 外掛（到 `/hooks` 按 Trust all）、重裝 agy。

## 0.63.19 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：複驗第 11 項，以及前端、複驗另外回報的兩件。
  - **第 11 項（對）**：
    - 同一位一次只做一件事（`withPane`）：換智力、投入程度、模式、按鍵都排隊，手機連按不會字交錯、讀回讀到別人的結果。
    - 送 Enter 也看有沒有成功。
    - 換 Codex 的模型也用 `/status` 讀回，是那個模型才算。原本送出就回成功。
    - `/status` 只讀這次那一段：Codex 會先印一行「/status」，取最後一行「/status」之後的。
  - **示意模式的 /effort、/perm**：原本先查「在不在線」，示意的人不在真名冊，回「這位已經不在線」。示意回應改到最前面。像素工程師和複驗都回報了這件。
  - **投入程度照實際的模型驗**：
    - 換投入程度：照 Codex 現在的模型（下一條）驗。
    - 招聘：照選的模型驗，沒選就照預設模型。
    - 換模型：只收 models_cache 裡看得到的模型，名單外的不收。
  - **Codex 目前的設定改讀它對話紀錄最後一個 `turn_context`**：每一輪開始時 Codex 記下的實際模型、投入程度、權限，不用打字進它的對話。
    - 不是手機招聘的 Codex（例如審查者那位）也看得到，前端的勾選才對得上。
    - 手機剛換過、下一輪還沒跑的，用手機記的值。
    - 兩種格式都認：新版的 `active_permission_profile`，舊一點的 `sandbox_policy`；effort 是 null 就照模型預設。
- **為什麼**：唯讀審查的複驗；像素工程師真資料驗證時回報。
- **commit**：7e37b3a
- **issue**：無
- **升級要做的**：重開 8767。
- **實測**（開一個關掉 hook 的試驗 Codex）：
  - 名單外的模型被拒。
  - 換成 GPT-6.2-Astra 讀回正確。
  - 同時送「換投入程度」和「換模型」：依序做，第一件完成才做第二件。第二件回「不在線」，是測試用的暫時狀態檔被舊看守標成離開，不是這版的問題。
  - 審查者那位 Codex 讀出 gpt-6.2-sol、low、自動，跟它實際的一樣。

## 0.63.18 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：複驗第 1、2、3 項。
  - **第 1 項（對）**：判斷「App 的常駐程式」原本在 ps 整串命令列裡找 app-server／exec-server，招聘的第一句話（命令列的位置參數）出現這個詞也會誤判。現在只看子指令：第一個不是選項、也不是選項值的參數，Python、TS 兩邊一樣。本機的 App 程序判成 true，tmux 的 CLI 判成 false。
  - **第 2 項**：
    - 對，已改：招聘令原本只有人開手機（輪詢名冊）才對得到 codex-<thread>。現在伺服器有暫存的招聘令時，每 15 秒自己處理一次。
    - 對，已改：招聘令較晚才對上時，如果它登記之後已經收過比招聘還新的令（例如使用者馬上換了主管），招聘令只帶職稱、檢查點，不把 role、team 蓋回去。
    - 不改：「多程序同時寫人事令」只有伺服器會寫，而且是原子改名。只有測試伺服器和正式伺服器同時開才可能碰到，記下不改。
  - **第 3 項**：
    - 對，已改：看守套用人事令、存好最新的檔之後，原本還會用這一輪舊的內容再存一次，蓋掉 hook 剛寫的欄位。現在這一輪就不再存，下一輪重算。
    - 對，已改：`orderNonce` 和 done 檔可能對不上：看守要重套時，伺服器卻以為收過、下一道令不併。現在 10 分鐘內的令不論收過沒有都併進來。欄位都是「設成」，重套沒有副作用。
- **為什麼**：唯讀審查的複驗。
- **commit**：9e744d8
- **issue**：無
- **升級要做的**：同一批：外掛 reload、重開 8767、重裝 Codex 外掛（到 `/hooks` 按 Trust all）、重裝 agy。

## 0.63.17 — 2026-11-25（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修複驗 D：傳給 Claude 的訊息只留最後一則。
  - 原本每位 Claude 只有一個 `commands/<id>.json`，寫的人直接蓋掉。短時間連傳三則（Codex 用 office_send、手機傳話、開會通知、抄送主管）只剩第三則，而且每次都回「已送出」。今天實際掉過。
  - 現在 `commands/<id>.json` 是佇列（`items`），手機版伺服器（`enqueueCommand`）、Codex、agy 三邊同一套：
    - 寫的人先拿掉收過的（done 檔的 `nonces`）和過期的，再把新的接在後面，最多留 20 則，原子寫入。
    - 最上層的 nonce、text 是最新那則，還沒更新的舊外掛照舊看得到。
  - 外掛（`nextCommand`）一次送一則、依序，送達才記收過（`nonces` 留最近 30 個），之後再送下一則。0.62.23 的「確認進了對話才算」照舊。
  - 手機上的命令狀態（`commandState`）看最新那則有沒有在收過的清單裡。
- **為什麼**：唯讀審查的複驗 D（上次分段遺失的原因）。
- **commit**：a77a629
- **issue**：無
- **升級要做的**：
  - 外掛 reload。
  - 重開 8767。
  - 重裝 Codex 外掛，到 `/hooks` 按 Trust all（同一批只要一次）。
  - agy 也要重裝：關掉所有 agy 視窗，`python <plugin>/agy/agy_office.py install`。
  - 同一批的外掛、伺服器、Codex、agy 要一起更新：舊外掛只會收到佇列裡最新那則。
- **測試**：
  - 伺服器：連傳三則三則都在、收過的拿掉、狀態看最新那則。
  - 外掛：依序送、跳過收過的和過期的、舊格式照讀。
  - Codex：暫時的 HOME 裡連傳三則給同一位 Claude，三則都在佇列。

## 0.63.16 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：審查第 14 項的伺服器那半：state 每個人多給實際開在哪（`src`）、手機能替他做什麼（`can`）、不能做的理由（`why`）。前端（像素工程師）有 `can` 就以它為準，不再用 `!ctl` 推論「App 裡開的」。
  - `src`：`tmux`（手機招聘、開在電腦背景）、`app`（Claude／ChatGPT App 裡）、`terminal`（一般終端機視窗）、`other`（agy）、`unknown`（還判斷不出來）。
  - `can`：`{ model, effort, perm, key, fire }`，key 包含打斷、整理記憶、清空或開新對話。
    - Claude：開在 tmux 或外掛在線就能換智力、投入程度、按鍵；模式只有 tmux 的能換；解雇一律可以。
    - Codex：只有開在 tmux、不是 App 共用程序的全部可以，其他全部不行。
    - agy 全部不行。
  - `why`：每項不能做的理由（某項沒給就看 `all`），前端直接顯示。
  - Codex 的判斷快取 10 秒。
- **為什麼**：唯讀審查第 14 項（用 `!ctl` 推論會把一般終端機、偵測失敗、一時抓不到 pane 都誤標成「App 裡開的」）。欄位照像素工程師的提案。
- **commit**：a729808
- **issue**：無
- **升級要做的**：重開 8767。
- **實測**：8782 讀真資料：tmux 的 Claude 34 位全部能操作；App 的 Claude 15 位除了模式都能操作；App 的 Codex 3 位全部不行；審查者那位 tmux Codex 全部能操作。e2e 117 過。

## 0.63.15 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修審查第 6～10 項。每項先判斷審查對不對：
  - **第 6 項（壓縮提示）**：
    - 對，已改：hook 原本在算提示之後才套人事令，同一個事件帶來的 cpFile 會漏掉提示。現在人事令先套。
    - 對，已改：審查查到 SessionStart compact 的輸出官方確認會進上下文，所以拿掉下一則指令的重複提示，只提示一次。
    - 不改：「每小時提醒只在下一則指令檢查」跟 Claude 端同一個設計。
    - 不採用：改用 PreCompact／PostCompact。SessionStart compact 已經夠用。
  - **第 7 項（換桌改 cpFile、可能寫不進去）**：對。`--add-dir` 只在啟動時設，新桌的資料夾 Codex 可能寫不進去。拿掉 0.63.7 的「換桌就改 cpFile」：檢查點跟著人，放在招聘時給的、寫得進去的位置。共用筆記的「各人做到哪」另外讀坐這桌的 Codex 自己的 cpFile。
  - **第 8 項（傳話）**：
    - 對，已改：`codex queue` 逾時原本會退回收件夾，可能送兩次。現在逾時就回「可能稍後送到，先確認再重送」，不退回收件夾。
    - 不改：exit 0 的文字本來就寫「已排入」、不是「已送達」。同名時第二次是用 id 找，不會對錯人。
  - **第 9 項（完整對話、寫入鎖）**：
    - 對，已改：hook 記下 `transcript_path`，伺服器先照它讀完整對話。fork 出來的 `…_<thread>.jsonl` 原本掃資料夾找不到，現在找得到，掃資料夾時也認這種檔名。
    - 對，已改：寫入鎖照那個 Codex 自己的 `CODEX_HOME` 看。
    - 對，已改：flock 只有「被別人鎖著」才算鎖著，其他錯誤回「看不出來」。原本所有錯誤都當成鎖著。
    - 不改：「/new 後舊 thread 留在名冊」原本就有處理，舊的放掉鎖、靜默 20 秒後看守會標成離開。
  - **第 10 項（看守、招聘狀態）**：
    - 對，已改：外掛更新後，舊的看守程式會一直跑舊版。現在看守每輪檢查自己的腳本檔，被換掉就自己結束，下一個 hook 開新版的看守。
    - 不另外做：「招聘後顯示待信任」已由 0.63.3／0.63.4 的卡住通知處理。
    - 照現狀不加：「bypass-hook-trust 不要當招聘預設」，等使用者決定。
- **為什麼**：唯讀審查（`team-v2/codex-review-2026-11-24.md`）第 6～10 項。
- **commit**：79841dd
- **issue**：無
- **升級要做的**：
  - 重開 8767。
  - 重裝 Codex 外掛，到 `/hooks` 按 Trust all（同一批只要一次）。這次重裝完，舊的看守會在幾秒內自己換成新版，不用等它閒置結束。
- **測試**：
  - 暫時的 HOME 裡跑的情況：
    - 同一事件的 cpFile 會出現在壓縮提示。
    - 壓縮提示只出現一次。
    - hook 有記下 `transcript_path`、`codexHome`。
    - flock 鎖住／沒鎖住分得出來。
    - 看守的腳本被更新後 4 秒內自己結束。
  - 伺服器：加了 fork 檔名找得到的測試。

## 0.63.14 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修審查第 5 項：只有 Claude 能當主管（使用者 2026-11-24 決定），各處用同一個規則。
  - 狀態檔解析（`hooks/status.ts parseStatus`，外掛與伺服器共用）：agy、Codex 的狀態檔就算寫了 `role: manager` 也當員工，所以伺服器、外掛各處找「這桌的主管」都不會把它們算進去。
  - 桌子挑主管（`promoteAtTable`）：原本只擋 Codex，現在 agy 也擋。
  - 員工卡升主管（`staffing`）：codex-／agy- 開頭的都擋。降職照舊可以。
  - 招聘 API：Codex 當主管本來就擋，訊息改成「主管只能是 Claude」。
  - Codex 看守：`role: manager` 的人事令不收，同一道令的其他欄位照套。
- **為什麼**：唯讀審查第 5 項（對：原本只擋 Codex、agy 還能升）。
- **commit**：a13c4af
- **issue**：無
- **升級要做的**：外掛 reload；重開 8767；重裝 Codex 外掛，到 `/hooks` 按 Trust all（同一批只要重裝一次）。

## 0.63.13 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修審查第 11、12 項，以及實測時撞到的「tmux 唯讀 client」問題。
  - **第 11 項（對）**：送斜線指令給 Codex 前，先確認可以安全操作才打字（`codexReady`），不然回原因、不送，也不會把使用者打到一半的字一起送出去。
    - 要符合：輸入框是空的（只有灰色提示字：`capture-pane -e` 看得到 ESC[2m；打了字是一般顏色）、沒開選單、沒停在確認畫面。
    - 換智力、投入程度、權限、整理記憶、開新對話全部走這條。
    - 送出後字還留在輸入框（第一次 Enter 只關掉指令提示）才再按一次 Enter，不再固定按兩次。
    - 換投入程度改用 `/status` 讀回實際生效的值，不看畫面上可能是舊的「Model changed」。Claude 的 `/effort` 也改成只看最底下幾行、而且要是這一級。
  - **第 12 項（對）**：Codex 權限改用 `/permissions <profile> --reviewer=…` 直接設（實測 0.171）：
    - 唯讀＝`:read-only --reviewer=user`
    - 手動＝`:workspace --reviewer=user`
    - 自動＝`:workspace --reviewer=auto_review`
    - 不再照英文標籤在選單裡移，換完用 `/status` 讀回的值比對，才算換好。
    - 「手動」的說明改成 Codex 的 on-request 語意：「Codex 判斷需要時才停下來問你（上網、改工作資料夾外的檔）」。
  - **tmux 唯讀 client**：tmux 3.8 只要有一個 `tmux attach -r` 的唯讀視窗連著，從外面下的 `send-keys` 一律回「client is read-only」。2026-11-24 23:44 起有人用 attach -r 看主管的 tmux 對話，招聘的員工全都送不了按鍵。
    - 退路：一般文字與 Enter 改用 `load-buffer`＋`paste-buffer` 貼進去。
    - Escape、方向鍵、Shift+Tab 沒有退路（貼上的控制字元 TUI 會當成字面），回清楚的原因，請使用者關掉唯讀視窗。
    - Claude 換模式、0.63.4 的替他按確認都會受影響。
- **為什麼**：唯讀審查第 11、12 項；唯讀 client 是實測時撞到的。
- **commit**：fea464b
- **issue**：無
- **升級要做的**：重開 8767。
- **實測**（開一個關掉 hook 的試驗 Codex，當時有唯讀 client 連著）：
  - 投入程度換成 high、三種權限依序換，都用 `/status` 讀回確認。
  - 輸入框先放「half typed draft」：換權限被擋，字原封不動。
  - 試驗中有一次是我手動貼上測試，不小心把一行字當訊息送出（Codex 回了一句），留下一段試驗對話紀錄 `rollout-…01a20e3b-fb4b-…jsonl`（cwd 是我的 scratchpad）。要不要移到垃圾桶等主管問使用者。

## 0.63.12 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修審查第 4 項：Codex 傳的話記錯桌。審查說的三點都對：
  - **座位是處理當下的**：待記原本只在有人開手機（輪詢 state.json）時才處理，沒人開就一直等，等到處理時人可能已經換桌。現在伺服器每 5 秒看一次，有沒處理的就處理，座位最多是幾秒前的。Codex 那邊不知道座位，沒辦法送出時就決定。
  - **同名的取第一位**：只有名字的（Claude 用 CLI 寄給 Codex 時的 `--from`）要剛好對到一位才算，對到兩位以上不猜，只記名字、不綁人。
  - **還沒寫就記成處理過**：`logChat` 改成回報有沒有寫成功，全部寫成功才記處理過，失敗的下一輪再試。聊天室的檔名沿用待記的檔名，重試會蓋同一個檔，不會多出一則。
- **為什麼**：唯讀審查第 4 項。
- **commit**：1df4d5b
- **issue**：無
- **升級要做的**：重開 8767。
- **測試**：`bun test remote` 加了同名兩位不猜、不會記到第一位那桌的情況。

## 0.63.11 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修審查第 2、3 項：人事令被下一道蓋掉、套好的欄位被蓋回去。
  - **第 2 項（對）**：每人只有一個 `orders/<id>.json`。還沒套用時又下一道令（例如先升職、接著改主管），前一道就沒了。現在 `writeOrder` 會把還沒套用、也還沒過期的令併進來（後寫的欄位優先），換新 nonce，寫暫存檔再改名（原子寫入）。欄位都是「設成」某值，重套沒有副作用。
  - 招聘 Codex 的令：從 `cxp-` 對到 `codex-<thread>` 時，併進它名下還沒套用的令，期限從對到的這一刻重算 10 分鐘。對不到的暫存令保留兩小時（卡在信任畫面要等使用者），原本 10 分鐘就刪。
  - **第 3 項**：
    - 「套用」與「回滾」：對。hook 在開頭讀狀態檔、最後存回；中間看守套了令，hook 會用舊內容把欄位蓋回去，而令已經記成收過，不會再套。現在「套過哪一道」記在狀態檔自己的 `orderNonce`：被蓋回去時它也一起回到舊值，下一次 hook 或看守（5 秒內）就再套一次。
    - 「save 失敗還照樣記收過」：在這裡不成立。`save` 重試用完會丟例外，記收過那一步不會執行。
  - `syncCodexCheckpoints` 拿掉「有令還沒套用就先不寫」：現在會併，不會蓋掉。
- **為什麼**：唯讀審查（`team-v2/codex-review-2026-11-24.md`）第 2、3 項，主管排優先。
- **commit**：714cff4
- **issue**：無
- **升級要做的**：同 0.63.10：重開 8767，重裝 Codex 外掛，到 `/hooks` 按 Trust all。
- **測試**：伺服器端加併令測試（併、換 nonce、收過的不併、過期的不併）。看守、hook 在暫時的 HOME 裡模擬回滾（另一邊用舊內容存回），下一次 hook 有補回來。`hire with role and seat` 測試讀真的名冊：今天在線 53 人，第一次要約 7 秒，逾時放寬到 30 秒（不是這版造成的）。

## 0.63.10 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：修 Codex 驗證工程師審查第 1 項：從手機招、開在 tmux 的 Codex 被誤判成「App 開的」。
  - 原本只要執行檔路徑在 `/ChatGPT.app/` 底下，就當成 App 的共用程序（shared）。但本機 `~/.local/bin/codex` 是指向 ChatGPT.app 裡執行檔的 wrapper，tmux 開的 CLI 路徑也在那底下。結果換模型、投入程度、權限、打斷、解雇全被擋。
  - 現在改看參數：有 `app-server`、`exec-server` 子指令的才是 App 的常駐程式（`codex_office.py is_shared_cmd`）。
  - 伺服器也自己看命令列判斷（`hr.ts sharedPid`，快取 1 分鐘），不再只信狀態檔裡舊看守寫的 `shared`。
- **為什麼**：主管轉交的唯讀審查（`team-v2/codex-review-2026-11-24.md` 第 1 項）。實測確認：當時在 tmux 的審查者 Codex（pid 60571）狀態檔是 `shared: true`。
- **commit**：2a7efb3
- **issue**：無
- **升級要做的**：重開 8767（伺服器那半就生效）；重裝 Codex 外掛（看守那半），之後到 `/hooks` 按 Trust all。
- **實測**：本機兩種程序都對：tmux 的 CLI（60571）判成 false、App 的 app-server（65090）判成 true。對在線的審查者 Codex 只讀地跑 `codexProc`／`codexCtl`，結果是 `shared:false`、`ctl:true`。

## 0.63.9 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：換智力旁邊多了「投入程度」和「模式」（伺服器與 `remote/hr.ts` 這半；畫面是像素工程師的 4cd44ae）。
  - state 多給選項清單：`efforts`、`perms`、`codexEfforts`、`codexPerms`；`codexModels` 每項多給 `efforts`，是那個模型支援的投入程度，從 models_cache 來。
  - state 每個人多給：`effort`、`perm`、`permCtl`（Claude 能不能換模式）、`effortSwitching`。
  - 新增 `POST /effort {id,effort}`、`POST /perm {id,perm}`。`/hire` 可以帶 `effort`、`perm`。
  - **Claude 投入程度**（低／中／高／很高／最高）：外掛在線時，由外掛改主對話每次請求的 effort（`hooks/hr.ts` 新的 `effort` 動作），不動設定，實際送出的值寫進 alive.json 回報。外掛沒回應，或還是不認得這個動作的舊版：開在 tmux 的改打 `/effort`。`/effort` 會順手存成「新對話的預設」（settings.json 的 modelSettings），所以 5 秒後改回原值，跟 setModel 的做法一樣。
  - **Claude 模式**（自動／手動／接受編輯／規劃）：只有 tmux 開的能換。按 Shift+Tab 循環（auto → manual → accept edits → plan），讀畫面最底下那行確認換好。外掛沒有切模式的方法，App 開的回「要在 App 裡切」（`permCtl:false`）。「手動」送給 CLI 是 `manual`。
  - **招聘 Claude**：原本寫死 `--permission-mode auto`，改成照 `perm`（預設 auto），並帶 `--effort`（預設 medium）。
  - **Codex**（只限 tmux 開的）：
    - 投入程度（低～極限，照模型支援的）：打 `/model --reasoning=<級>`，只換這個對話。
    - 權限三種：唯讀（Read Only）／手動（Ask for approval）／自動（Approve for me，手機招聘的預設）。開 `/permissions` 選單照標籤選，看到「Permission selection requested」才算換好。
    - 招聘時的參數：`--approve-for-me`，或 `-s workspace-write|read-only -a on-request`；投入程度帶 `-c model_reasoning_effort=…`。
    - 換模型時，手機設過的投入程度新模型也有就一起帶上（只打 `/model <slug>` 會回到模型預設）。
    - Codex 目前的值記在 `hr/<id>.ctl.json`：招聘時的值和手機換過的值。
  - 不提供：Claude 的 bypassPermissions，Codex 的 `--dangerously-bypass-approvals-and-sandbox`。Codex 的 Full Access（danger-full-access）等主管問使用者。
- **為什麼**：像素顧問的定案規格（使用者確認過），主管 2026-11-24 派工。
- **commit**：4b68dd6
- **issue**：無
- **升級要做的**：
  - 外掛 reload：投入程度的外掛那條路要新版外掛；還沒 reload 的、開在 tmux 的，會退回打 /effort。
  - 重開 8767。
- **實測**（2026-11-24）：
  - Claude（8782 招聘一位 haiku，沒給任務）：
    - 招聘參數有帶到 `--permission-mode manual --effort high`。
    - `/perm` 依序換規劃、自動、接受編輯、手動，畫面最底下那行都對。
    - `/effort` 走 tmux 退路換成「低」：settings.json 被寫了一筆，5 秒內自動改回。
    - 測完解雇。
  - Codex：開一個關掉 hook 的試驗 Codex，用 codexEffort／codexPerm 實際操作。投入程度換成 high，三種權限都換成功，每次都用 /status 確認。

## 0.63.8 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：Codex 傳的話記進協作桌聊天室。
  - 原本只有 Claude 送的會記：它自己的外掛在 SendMessage 送達時寫。Codex 用 office_send 傳的，還有 Claude 用 `codex_office.py send` 寄給 Codex 的，都沒有記。
  - 現在 `codex_office.py` 送出成功後寫一份待記到 `chat/outbox/`。手機版伺服器（`drainChatOutbox`）照座位，記到寄件人、收件人坐的桌，跟 Claude 的同一套。
  - 每台伺服器記自己 port 的聊天室，各自記哪些處理過（`chat/outbox-seen-<port>.json`），不重記；待記放一天後刪。
  - 送失敗（找不到人、撞名）的不記。
- **為什麼**：主管 2026-11-24 派工第 3 項（「實測 Codex 用 office_send 傳話給同桌，看協作桌聊天室有沒有記；沒有就補記」）。讀程式碼確認沒有記：Codex 不知道座位，Claude 端只在自己的 SendMessage 記。
- **commit**：f1ec541
- **issue**：無
- **升級要做的**：同 0.63.6：重裝 Codex 外掛，到 `/hooks` 按 Trust all，重開 8767。
- **沒實測**：真的 Codex 傳話要等重裝外掛。目前是在暫時的 HOME 裡直接呼叫 `tool_send`，確認待記寫出、送失敗的不寫；伺服器那半有測試（記到兩邊的桌、第二次不重記）。

## 0.63.7 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：Codex 檢查點。
  - 招聘 Codex 的第一句話交代存檢查點，路徑寫明：坐協作桌的放那桌的 `checkpoints/<名字>.md`（共用筆記「各人做到哪」讀它，跟 Claude 一樣），不坐桌的放 `~/.claude/pixel-office/checkpoints/<名字>.md`。那個資料夾會帶 `--add-dir`，寫得進去。
  - 檢查點檔走人事令（新欄位 `cpFile`）交給 Codex 看守，記在狀態檔。之後沿用接手角色那套：做過事、一小時沒存，下一則指令提醒一次。
  - 對話被壓縮後（SessionStart `source=compact`）提示它先重讀檢查點最後一筆。SessionStart 的輸出不確定會不會進上下文，所以下一則指令會再附一次。
  - 之後才換到協作桌的 Codex，伺服器補一道只帶 `cpFile` 的人事令。只有正式那台（remote.json 的 port）會做，測試伺服器座位表不同，不做；還有沒套用的人事令就先不寫，免得蓋掉。
- **為什麼**：主管 2026-11-24 派工（使用者：「先完善 codex 的功能」）。Codex 原本只有「接手角色」時才有檢查點與提醒，從手機招的、坐協作桌的都沒有。
- **commit**：026e878
- **issue**：無
- **升級要做的**：
  - 同 0.63.6：重裝 Codex 外掛，重裝後到 `/hooks` 按 Trust all。
  - 重開 8767。
  - 已經在線的 Codex 不會收到第一句話的交代，坐協作桌的會由伺服器補上檢查點路徑。
- **沒實測**：只在暫時的 HOME 裡跑腳本測過看守和 hook：人事令設檢查點、壓縮提示兩次（SessionStart、下一則指令）、一小時提醒。真的 Codex 走一遍要等重裝外掛。SessionStart 的輸出會不會進 Codex 的上下文，也還沒驗證。

## 0.63.6 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：
  - **Codex 人事令**：Codex 的看守程式（`codex/codex_office.py`）也讀 `orders/<id>.json`，直接改 `sessions/codex-*.json` 的 role、team、title，不經模型。規則跟 Claude 端同一套：同一道令只套一次（`.done.json` 記 nonce），10 分鐘作廢。
    - 看守每 5 秒套一次，閒著沒有 hook 事件也會生效；hook 每個事件也會套。存好檔才記「收過」。
    - 人事令多一個 `title` 欄（Claude 端照舊只看 role、team）。
    - 走人事令的地方：手機升主管、調部門（`staffing`）、桌子挑主管（`promoteAtTable`）、新主管上任時同桌改 team（`hireAt`）、交接換主管（`swapBoss`）。原本這些對 Codex 都是送一句話請它自己用 office_profile 改。agy 照舊送話。
    - 招聘 Codex：職稱、主管寫成人事令，第一句話不再叫它自己設。人事令先記在暫代 id（`orders/cxp-<8 碼>.json`），它登記成 `codex-<thread>` 後由伺服器改名過去（`resolveCodexOrders`），10 分鐘對不到就刪掉。
  - **主管只能是 Claude**（使用者 2026-11-24 決定）：伺服器的桌子挑主管、員工卡升主管，對象是 Codex 時回「主管只能是 Claude」，不改身分。
  - 確認畫面的選項多認「esc skip」：8782 實際招 Codex 時，抓到的「Hooks need review」畫面寫的是這個。
  - 手機看對話：讀紀錄時卡片被關掉會出 TypeError（`chat.busy`），已修。e2e 偶爾會抓到。
- **為什麼**：使用者說「先完善 codex 的功能」，主管 2026-11-24 派工。Codex 的 office_profile 改不了 role，靠模型自己改又慢又不一定照做。
- **commit**：9db76c4
- **issue**：無
- **升級要做的**：
  - 要重裝 Codex 外掛（`codex_office.py` 改了，Codex 跑的是快取那份），重裝後到 Codex 的 `/hooks` 按 Trust all。
  - 重開手機面板伺服器（8767）。
  - 舊的看守程式要等它自己結束（沒有 Codex 在線 60 秒），或重開機，新版看守才會接手。
- **沒實測**：Codex 看守套用人事令只在暫時的 HOME 裡測過（腳本模擬 hook 與看守）。8782 招 Codex 停在「Hooks need review」，沒按，所以沒走完「改名→套用」那段。這段要等重裝 Codex 外掛、或主管派工的 A 項有決定後才能實測。

## 0.63.5 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：GPT 走路改自然步態：手對側擺動、裙襬垂墜、右走確實換腳，翅膀不變。四向走路 32 張（`remote/v2/assets/full_chatgpt_*_walk_*.png`），`assets/import_characters.py` 加進新的 chatgpt 來源；圖已是量化後的調色盤 PNG。
- **為什麼**：使用者 2026-11-24 說 GPT 走路像飛機跑；裁示只改手、翅膀不收，裙襬照使用者指定圖。
- **commit**：363b98e（圖）、a0df889（升版）
- **issue**：無
- **升級要做的**：重開手機面板伺服器（8767），手機重新整理就拿新圖；外掛本身只動版號。

## 0.63.4 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub；跟 0.63.3 一起上線）

- **改了什麼**：「新員工卡在確認畫面」的通知卡上，直接列出那個畫面的選項，使用者在手機上點了就由辦公室替他按。
  - 選項從畫面解析（`remote/hr.ts` 的 `stuckOptions`）：最後一段 1. 2. 3. 編號清單（游標 ❯／› 所在＝目前選的那項）；沒有編號清單時看 (y/n)、「Enter to confirm」；有「Esc to cancel／exit／go back」加「取消（Esc）」。
  - 按法：方向鍵移到那一項＋Enter（不用數字鍵，Claude 與 Codex 都吃方向鍵）；Esc、y／n 照送。
  - 送之前重抓畫面再解析一次：畫面已經離開（電腦上處理掉了）、換成別的確認、選項對不上，就不送，回報原因。送完 1.5 秒再抓一次：離開了回報「確認畫面已經離開」，接著又出現新的確認就更新卡片，畫面沒變就請使用者到電腦上看。
  - 解析不出選項的，照舊只提醒 `tmux attach`。
  - 新 POST `/stuck`（`{id, opt}`）：照其他 POST 要過 owners 與 sameOrigin；只接受目前正卡住的紀錄（只有 `watchHire` 盯的、辦公室招的 `po-*` tmux 員工會有），只送卡片上列出的選項，不能送任意字。App 開的對話不在範圍內。
- **為什麼**：使用者要在像素辦公室裡直接按確認，不用跑到電腦前 attach tmux（主管 2026-11-24 派工）。
- **commit**：99642c9
- **issue**：無
- **升級要做的**：重開手機面板伺服器（8767）；外掛本身只動版號。

## 0.63.3 — 2026-11-24（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：
  - 手機招聘的新員工（Claude、Codex 都算）開出後 60 秒內，伺服器每 3 秒看一次它的 tmux 畫面（capture-pane）。認出常見的確認畫面，就在手機通知列跳一張卡：「新員工 X 卡在電腦上的確認畫面：<畫面>，請到電腦上執行 `tmux attach -t <session>` 處理」。
    - 認得的畫面：Codex 的「Hooks need review」、信任資料夾（Claude／Codex）、「Allow this read outside the working directories?」、MCP 伺服器啟用、要登入、第一次使用的設定、權限確認（Do you want to proceed? 等）。規則在 `remote/hr.ts` 的 `STUCK_PATTERNS`。
    - 不代按，只通知。偵測到之後每 5 秒再看一次，畫面不在了（使用者在電腦上處理掉）卡片自己消失，最多留 30 分鐘；手機上按「知道了」也能收。
  - Claude 招聘多一個勾選「可以操作瀏覽器（--chrome）」，勾了開 claude 時帶 `--chrome`（Claude in Chrome）。選 Codex 時不顯示。
- **為什麼**：使用者從手機招 Codex，新開的 codex 卡在 Codex 自己的「Hooks need review」（Codex 外掛重裝後 hook 路徑變了要重新信任），手機上什麼都沒顯示，看起來像招不了。上次的 Cloudflare 管理員就是缺 `--chrome` 操作不了瀏覽器（主管 2026-11-24 派工）。
- **commit**：5d10b39
- **issue**：無
- **升級要做的**：重開手機面板伺服器（8767）才會生效；外掛本身只動版號。

## 0.63.2 — 2026-11-24（本機，分支 v2-integration，沒有發到 GitHub）

- **改了什麼**：GPT（chatgpt）角色 62 張換成更正造型：睜眼、淺笑、赤腳。手機版場景和 Desktop 面板都換了。
  - 來源分三批交件，都在 `art-inbox/2026-11-24-mg1-character-handoff/`：
    - `GPT-更正造型-01靜止姿勢-比例複驗`（6 張）
    - `GPT-更正造型-02正面動畫-送驗`（12 張）
    - `GPT-更正造型-03其餘動畫-送驗`（44 張）
  - 只動了 `assets/import_characters.py` 的 SOURCES，照原流程重跑匯入；其他三位角色和桌椅的輸出逐位元組相同，沒有變動。面板素材表重產過。
  - 驗收（像素工程師，8781 場景）：
    - 頭寬：坐、起立、站一路一致。正坐對正站差 4～5%，背坐對背站差 ±5% 內。
    - 起立、坐下：背面起立首格跟背坐在座面以下逐像素相同；坐下最後一格接坐姿。
    - 側走：每步 36 px（左 164→202→238→273.5），第 3→4 格、第 7→0 格換腳。
    - 打字：正背四格在沒被擋住的範圍都有動作。
    - alpha 只有 0 和 255 兩種。
  - 面板 SVG：12／30／60 人分別是 81217／98286／127294 字元，上限 131072。
- **為什麼**：mg1 原本那套 GPT 用錯底稿，畫成閉眼、穿鞋。正確依據是使用者指定的圖：睜眼、淺笑、赤腳（主管 2026-11-24）。
- **commit**：這一版的 commit
- **issue**：無
- **升級要做的**：重開手機面板伺服器（8767），Desktop 面板重新整理。圖片網址帶內容雜湊（0.63.1），換過的 GPT 圖重新整理就會抓新的。

## 0.63.1 — 2026-11-24（本機，分支 v2-integration，沒有發到 GitHub）

- **改了什麼**：手機面板的圖片網址帶內容雜湊（`/v2/assets/<名字>.png?v=<8 碼>`），manifest.json、scene.css 裡的選單圖也一樣。
  - server.ts 的 `assetVers()` 算每個檔的雜湊；檔案大小或修改時間沒變就不重算。傳 scene.js 時把 `'__ASSET_V__'` 換成對照表，傳 scene.css 時在 `url()` 補上 `?v=`（兩者都是 no-store）。
  - 網址帶的 v 等於現在的雜湊時，回 `public, max-age=31536000, immutable`；沒帶或對不上（舊頁面）照舊 `max-age=300`＋ETag。
  - 驗證（8781，Chrome，demo=12）：第一次打開 314 個請求都走網路；第二次打開、重新整理都 0 個走網路；換掉 floor_tile 一張後重新整理，只有那一張走網路。e2e 加 3 項，共 111 項全過。
- **為什麼**：0.63.0 上線後使用者手機看不到新圖。原因是檔名沒變、max-age=300，瀏覽器和 Cloudflare 都還拿舊圖（主管 2026-11-24）。網址跟著內容走，換過的圖重新整理就會拿新的，沒換的圖可以放心長期快取。
- **commit**：這一版的 commit
- **issue**：無
- **升級要做的**：重開手機面板伺服器（8767）。上線後網址全部換新，手機和 Cloudflare 留著的舊圖不會再被用到，不用清 Cloudflare 快取。

## 0.63.0 — 2026-11-24（本機，分支 v2-integration，沒有發到 GitHub）

- **改了什麼**：手機版場景、Desktop 面板換成四位角色新圖，加上拉椅子和遠側獨立椅子。
  - 角色：Claude、GPT、Gemini、DeepSeek 各 62 張（四方向站、正背坐、正背打字 4 格、正背起立 4 格、正背坐下 4 格、四方向走路 8 格），畫布 448×512、1 格＝12.8 px、腳底 (224, 500)。
    - 手機版 assets 存一半（224×256），量化後角色共 4.8 MB。
    - 舊的 128 張 `full_*`（158×302）刪掉。`paper`、`letter` 新批沒有，程式也還沒用到。
  - 動作：
    - 起立、坐下依進度選格；打字播 4 格、不再上下晃。
    - 走路依走過的距離換格（每 2.84 格一格），不滑腳。
    - 新圖坐著不剪，椅腳之間的裙擺、鞋交給椅背圖層遮。
  - 拉椅子：起立時人和椅子一起往後 → 原地站起 → 從椅子左邊走出 → 椅子靠回；入座倒過來。
    - 近側用椅背圖、遠側用新的獨立椅子。
    - 主管進出從主管椅的左外緣外面走。
  - 遠側獨立椅子：
    - 桌子底圖（`ctable2/4/6/8`、`office2`）拿掉遠側椅子，另畫員工椅 `far_chair` 和主管高背椅 `boss_chair_front`，每座照 mg2 量的補正對位。
    - `ctable2_over`、`office2_over` 去掉舊扶手。
    - 主管坐高背椅時，名牌、信封上移 2 格，開會泡泡移到椅背外。
    - 走路時跟著人的名牌，主管也有星號。
  - 第一次載入：第二批只載坐、站、打字，走路、起立、坐下放第三批。
  - Desktop 面板（`v2panel.ts`、`build_sheet_v2.py`）：
    - 同一套腳底對齊、遠側椅子、主管高背椅；
    - 新圖不剪；正面打字輪流 `type_0`、`type_2`（四格放不進面板字元上限）。
  - 新增 `assets/import_characters.py`：收圖、驗證、把 alpha<8 的點清成 0、縮一半、量化、更新 manifest。
- **為什麼**：
  - 使用者 2026-11-24：「入座前椅子應該往後退，起立後再靠回去；入座或起立都從椅子的左邊過去」。
  - 主管裁示：背面坐用 A（一致比例）；主管椅用高背版，坐著也要從頭兩側、頭頂露出來。
  - 主管裁示：alpha<8 的點在量化前清成 0。
  - 四位角色由三位美編對話畫，像素工程師在隔離預覽逐項複驗。
- **實測**：
  - `claude plugin test .`：234 過、2 沒過。沒過的是 collab.md、自動檢查點那兩項，HEAD 本來就沒過，跟這次無關。
  - `bun test remote`：37 過。
  - `v2_e2e.js` 對 8781：108 過。新加拉椅子 4 項、遠側椅子／腳底線／四位影格 3 項。
  - 第一次載入（Fast 3G 模擬、390 寬 3 倍螢幕、demo=12）：

    | | 看到人坐著 | 全部載完 | 傳輸量 |
    |---|---|---|---|
    | 0.62.23 | 31.0 秒 | 33.6 秒 | 5.6 MB |
    | 這版 | 17.9 秒 | 32.4 秒 | 5.4 MB |

  - 整個 assets 從 7.6 MB 變 9.2 MB。
  - 面板 SVG：12／30／60 人＝82306／99383／128400 字元，上限 131072，60 人只剩 2.7K。
- **commit**：fd56bba、6a895fc、2720348、085f2f3、2219487，以及這一版的 commit（素材、面板、載入分批、升版）。
- **升級要做的**：重開手機面板伺服器（8767）；Desktop 面板 reload（開著的對話 `/reload-plugins`）。

## 0.62.23 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：手機和同事（含 Codex 的 office_send）傳進 Claude 對話的命令（`register.tsx` takeCommand），改成確認進了對話才標 `.done.json`。
  - 送出後，外掛自己的 prompt.submit 掛點看到這段字、而且後面都收下了，才算送達（done 記 `via: submit`）。
  - 送出被拒：錯誤寫進 `commands/<session>.err.json`，隔 15 秒重送，最多 3 次。
  - 送出沒被拒、卻 15 秒沒看到（可能排在長回合後面）：不重送，免得排好幾份。
  - 還沒送到的，附在回合中下一個工具結果，或下一則進來的指令的 context，附上才算送達（`via: context`）。
- **為什麼**：主管轉達。Codex mg1 用 office_send 傳給「像素辦公室 v2 整合」（Claude app 代管的 sdk-cli 對話）兩次，`.done.json` 都對上了，對話裡卻沒有。
  - 舊流程是先寫 done 再送，送出的錯誤被 `.catch(() => undefined)` 吞掉。
  - 對話紀錄：22:01:59 寫進命令、22:02:00 標 done，那時對話閒著，紀錄裡沒有這則。
  - 這個對話以前收過外掛送的命令（10:10 那則手機副本），所以不是完全不能送。那次為什麼沒進去，看不到錯誤，現在會記在 `.err.json`。
- **限制**：送出沒被拒、只是排在長回合後面的那則，回合結束後還是會出現；如果這時已經附在工具結果送達過，對話裡會看到兩次。這是取捨：寧可重複，不要遺失。
- **commit**：d5714f3
- **升級要做的**：外掛 reload（開著的對話 `/reload-plugins`）。

## 0.62.22 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：Codex 看守每一輪重新判斷 pid 是不是共用的 App 程序（同一個 pid 一輪只查一次），不信狀態檔裡的 `shared`，判斷有變就寫回去。共用程序一律以寫入鎖為準：鎖放了、超過 20 秒沒 hook 事件就標離開。Codex 外掛版號一起升（`codex/.codex-plugin/plugin.json`）。
- **為什麼**：主管轉達 0.62.21 上線後的漏洞。使用者在 Codex App 關掉「畫角色圖」，鎖已經放了，但它的狀態檔是舊版寫的（pid＝App 的 app-server、shared=False），看守只看到 pid 活著，就一直刷新、不標離開。主管先手動標了離開。
- **commit**：2a1c47e
- **升級要做的**：
  - 重裝 Codex 外掛（同 0.62.21：`codex plugin marketplace add`、`codex plugin add pixel-office@pixel-office-codex`）。hooks 原本是 Active 就不用再按 Trust all。
  - 換新 `~/.claude/pixel-office/codex/codex_office.py`。
  - 結束舊的看守程式（watch.pid），讓它用新版重開。

## 0.62.21 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：Codex 那半（`codex/codex_office.py`）的在線判斷改成以寫入鎖為準。
  - `writer_locked` 在 Mac／Linux 也看得出鎖：用 flock 試鎖。原本只有 Windows 會判斷，Mac 一律回「看不出來」。
  - `shared_host` 在 Mac 認得出 App 的常駐程式：app-server 寫在命令列參數裡，不在執行檔路徑，原本認不出來。
  - 看守遇到「被標離開、但寫入鎖還握著」的對話會叫回來。Codex 自己送 SessionEnd 結束的不叫（新欄位 `ended`）。
- **為什麼**：主管轉達。Codex Desktop 開的 mg1、mg2 從 18:21 起沒再觸發 hook，18:31 被標離開、從辦公室消失，但 21:40 還在寫對話紀錄，寫入鎖也還鎖著。
  - 實測 flock：開著的對話（三位美編對話）是 HELD；關掉的對話鎖檔還在、但是 free。
  - 被標離開的確切原因沒查到。推測 hook 記到的 pid 是一下就結束、也叫 codex 的子程序。改成以鎖為準後，不管原因都會正確。
  - 主管問的兩把新鎖（01a2082b-142e…、01a2082b-1449…）：19:29 從手機招的測試 Codex 留下的空鎖檔，沒人握著，不是漏進辦公室的新 Codex。
- **commit**：b81ce32
- **升級要做的**：
  - 動到 `codex/`，要重裝 Codex 外掛：`codex plugin marketplace add "<repo>/codex"`、`codex plugin add pixel-office@pixel-office-codex`。之後使用者要開 Codex 打 `/hooks` 按 Trust all，重裝會重置 hook 信任。
  - `~/.claude/pixel-office/codex/codex_office.py`（給 Claude 端跑 send 的那份）一起換新。
  - 結束舊的看守程式（`~/.claude/pixel-office/codex/watch.pid` 那個 pid），下一個 Codex hook 會用新版重開。
  - 重新出現在辦公室的：Desktop 裡還開著的舊對話（例如「畫角色圖」鎖還握著）。

## 0.62.20 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：從手機招聘 Codex。
  - 招聘頁多「誰來做：Claude／Codex」。選 Codex 時，智力改成讀 ~/.codex/models_cache.json 可見的前 4 個，主管停用，並提示「會花 ChatGPT 的用量」。
  - 開法：在 tmux 開 `codex --no-daemon --approve-for-me -C <上班地點> --add-dir <桌資料夾>`，第一句話請它用 office_profile 設職稱、主管，再做任務。
  - 座位先釘暫代 id（cxp-），它登記成 codex-<thread> 後，伺服器配對 tmux 再換過去（resolveCodexPins）。
  - 開在 tmux 的 Codex 可以換智力（/model，要按兩次 Enter）、打斷、整理記憶、開新對話、解雇。解雇＝結束程序、關 tmux，紀錄檔搬到垃圾桶「像素辦公室解雇-<日期>」。開在 App 裡的照舊擋，並說明原因。
  - Codex 先只能當員工或行政。
- **為什麼**：使用者明確交代（主管轉達）；解雇方式照主管裁示（不永久刪）。
- **commit**：571a01c
- **升級要做的**：重開手機面板伺服器（8767）。Codex 外掛不用重裝。

## 0.62.19 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：手機看 Codex 的完整對話。
  - 讀 `~/.codex/sessions/YYYY/MM/DD/rollout-*-<thread id>.jsonl`（有 CODEX_HOME 就用它），找到就記住（`hr.ts` codexTranscript）。
  - 跟 Claude 的完整對話同一個畫面：你說的、它回的、工具呼叫（Codex 的 exec 只顯示裡面的 cmd）與結果、被打斷、記憶整理（codexLineItems）。開場的環境說明、AGENTS.md 規則不算你說的話。
  - 分頁跟 Claude 共用同一段程式（chatOf 抽出 pageChat）：往上滑載入更早的，開著時拿新的。
  - 找不到紀錄檔時（例如別台電腦、agy），退回原本只顯示最後一則回覆。
  - 頁面補 Codex 工具名中文：exec、exec_command＝跑指令，wait＝等結果，apply_patch＝改檔。
- **為什麼**：使用者明確交代（主管轉達）：取代只有最後一則回覆的 codexChat。
- **commit**：eda7e0e
- **升級要做的**：重開手機面板伺服器（8767）。Codex 外掛不用重裝：紀錄檔用 thread id 自己找，不靠 hook。

## 0.62.18 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：
  - 刪有人坐的協作桌要先問「再按一次確定」：改成看現在誰在線（`officeV2.ts` sittersAt；editTables、moveSeat 多收 online）。原本看 seats 的 seen 兩分鐘內，但 seen 一小時才刷新一次，幾乎都判斷成沒人坐。手機 UI 本來就會先按兩次，影響的是直接打 API 和換座位時「位子有人就對調」。
  - 刪掉有團隊的桌子後，這隊記進 `noAuto`：先坐辦公區，不馬上自動開新桌。等這隊都下線才清，下次上線照常自動開。座位表檔多一個選用欄位 `noAuto`，舊版讀不到會忽略。
  - 整桌開會資料夾名也濾全形符號（：／＼？＊＂＜＞｜）。
- **為什麼**：8767 實測（2026-11-23）的三個小發現。
  - 刪 5 號桌時 2 人在線坐著，按一次就刪了。
  - 刪桌當下自動冒出一張「測試主管團隊」桌，閃一下又收掉。
  - 資料夾名留著「週會：…」的全形冒號。
  - 主管轉達要修。
- **commit**：ea98380
- **升級要做的**：重開手機面板伺服器（8767）；外掛照常 reload。

## 0.62.17 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：
  - 合併主線美術：手感動畫 5ced0ff、通知列收成小條 9ada7a9、場景分批載入 197838e。
  - 招聘修正：
    - /fire 成功後清掉那個人的座位（pins、seats、行政標記）。原本被解雇的人會被當成「在路上的新人」一直佔位。
    - 剛招、還沒上線的主管會記 10 分鐘，這段時間招進同桌的員工、行政照樣掛在他底下。
    - 開新桌時，協作資料夾預設 `~/.claude/pixel-office/notes/<port>-t<桌號>`。原本用主管工作資料夾解析出來的，會寫進別的團隊的辦公室資料夾。
  - 整桌開會：議題.md 直接附上流程（主持人、參與者、檔案格式；`meeting.ts` MEET_FLOW），指令不再叫人去讀外掛資料夾的 meet.md。
  - 減重：`remote/v2/assets` 用 libimagequant 量化成 256 色、不抖色，25.9 MB 降到 7.6 MB。新增 `assets/quantize.py`。圖片帶 ETag，沒改的回 304。
  - 電腦面板選單：按下的按鈕先畫成壓下去、0.15 秒後才執行（`MENU_PRESS_MS`）；剛打開那次重畫放 0.2 秒滑入（steps(4)，系統減少動態效果時不播）。每秒格數不動。
  - e2e：真資料段點場景前，先收起通知列。
- **為什麼**：
  - 招聘修正、開會流程：8767 實測（2026-11-23）。
    - 解雇後 4 人桌招不進人，新主管也沒坐到主管椅。
    - 主管未上線時招的員工沒掛到主管底下。
    - 員工讀外掛資料夾的 meet.md 時，停在「Allow this read outside the working directories?」。
  - 減重、面板：手感與效能第 1 段量測。4 Mbps 下第一次載入 26.5 MB 要 54 秒，壓縮後 7.8 MB、16.5 秒；而且圖片原本沒有 ETag，5 分鐘後會整批重抓。
  - 主管裁示：assets 以量化後的版本為準，誰重產圖都要最後跑 quantize.py。
- **commit**：0c8e9d8（程式）、eb869af（升版）
- **升級要做的**：重開手機面板伺服器（8767）。誰重產或新增 `remote/v2/assets` 的圖，commit 前跑 `assets/quantize.py`（用法在檔頭）。

## 0.62.16 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：
  - 招聘坐協作桌的人（員工、行政、主管、交接新人、開新桌的主管）與自動幫手，開 claude 時帶 `--add-dir <這桌協作資料夾>`（`hr.ts` addDirArgs；資料夾不存在先建）：議題、檢查點、會議都在它底下，不會每讀一次就停下來問「Allow this read outside the working directories?」。
  - 伺服器端的同步外部指令一律限時：tmux、`git rev-parse`（officeOfDir）3 秒，`codex queue` 6 秒，逾時直接砍掉、照查不到／送不過去的退路走。officeOfDir 的結果留 10 分鐘。
- **為什麼**：8767 實測（2026-11-23）時，開新桌跑 `git -C <雲端同步資料夾裡的知識庫>` 卡在 macOS 的「允許存取」，整台 8767 停了兩分多鐘，使用者到 Mac 上按允許才恢復。新招的測試員工作地點是知識庫資料夾、協作資料夾在外面，三人都卡在讀檔詢問。主管轉達使用者選「修缺陷」。
- **限制**：已經在線的人換桌、或桌子後來改了協作資料夾，補不了 `--add-dir`（Claude Code 只在開的時候帶），要重新招聘或請使用者在那個視窗允許。
- **commit**：aadf2ea
- **升級要做的**：重開手機面板伺服器（8767）才生效；已在線、要坐協作桌的人照上面「限制」處理。

## 0.62.15 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：選單美術第三批（8645ae5）：共用筆記、桌牌選單新入口、開會設定與確認卡、散會結論、場景開會泡泡與開會中桌牌、建議加行政小標籤、招聘行政、排班；面板家具選單畫進 SVG（`v2panel.ts` menuSvg、`register.tsx` overlay 透明按鈕）。功能分支沒有改程式，只合併主線並升版
- **為什麼**：主管 2026-11-23 派工（美術第三批跟功能分支合併後一起上線）
- **commit**：f204330（本機，merge＋升版）
- **issue**：無
- **升級要做的**：無
- **實測**：合併沒有衝突；`claude plugin test .` 230 過、2 沒過（Mac 基準那兩項）；`bun test remote` 32 過；`v2_e2e.js` 對 8782 97 過、連跑兩次全過

## 0.62.14 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（只改資料，沒動畫面 HTML）：
  - 狀態文字改中文：伺服器的 `MODE_TEXT`（`/state.json` 的 `modeText`、共用筆記「分工與進度」、示意資料）改成跟手機狀態卡同一套：閒著／思考中／正在寫／正在讀／等你回覆／剛做完／卡住了；共用筆記原本另一張 `MODE_ZH` 改成同一張表。面板的唯讀筆記讀伺服器的快照，跟著變中文。給模型看的 `office_roster` 名單照舊英文
  - 全站掃過：手機與面板其他顯示狀態的地方本來就先查中文表（`ZH`、`MODE`、`MODE_HR`），`modeText` 只當備援；另外把會顯示在手機上的伺服器錯誤訊息改成中文（這位已經不在線、話是空的或太長、照片是空的或太大、不是 JPEG 照片、附照片時文字太長、目前還不能傳照片給 Codex、Codex 沒收下、這台電腦沒有 codex 指令、送出的資料不對）
- **為什麼**：主管 2026-11-23：共用筆記「分工與進度」出現英文狀態（示意筆記用了英文的 MODE_TEXT）
- **commit**：c697172（本機）
- **issue**：無
- **升級要做的**：無（手機版伺服器重開後生效）
- **實測**：`claude plugin test .` 230 過、2 沒過（Mac 基準那兩項）；`bun test remote` 32 過（新加：modeText 全是中文、示意共用筆記的狀態沒有英文；照片測試改對中文訊息）；`v2_e2e.js` 對 8782 97 過、連跑兩次全過；`/table-notes.json?demo` 實測回「正在寫／卡在等你按允許（Bash）／等你回覆」

## 0.62.13 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（roadmap 第 8 項「整桌排班」；規格已補進 roadmap）：
  - 排班對象多「整桌」（`table`）：存的是桌號，不存成員名單；到時間送給當下坐在這桌的每個人
  - 整桌的動作兩種（`action`）：各自回報（組員收到「把回報用 SendMessage 傳給主管 X」，主管收到「組員會各自回報你，收齊整理一份給使用者」；沒主管的桌各自回報使用者）／開會（到時間直接照第 9 項整桌開會，題目＝排班內容，不先問）
  - 不在線的略過：最近 7 天坐過這桌、現在不在線的人，結果寫「某某不在線」（名字讀他最後的狀態檔）
  - 日期多「每週幾」（`days: 'weekly'`＋`dow`）；`dayMatch`、`daysText`
  - 手機排班畫面換成 `scene.js` 的 `openShiftV2`（取代 page.html 的 openShift，page.html 沒改）：對象分「一個人／整桌」，選整桌才有「要做什麼」，選開會時欄位變「會議題目」，選每週幾才出現星期
  - `hr.ts` 的 HrDeps 多 `tableName`、`tableRun`（server.ts 給 `runTableShift`）
- **為什麼**：使用者 2026-11-23 定案第 8 項（主管派工）
- **commit**：9ca1ad5（本機）
- **issue**：無
- **升級要做的**：手機版伺服器重開後生效；舊的排班照舊（沒有 table、days 只有 daily／weekdays）
- **實測**：`claude plugin test .` 230 過、2 沒過（Mac 基準那兩項）；`bun test remote` 31 過（新加：每天／平日／每週幾、整桌排班經真的 /schedule 存起來不存成員、現在跑時這桌沒人照實回報、沒題目或不存在的桌不收；用測試 port，測完刪檔）；`v2_e2e.js` 對 8782 97 過、連跑 3 次全過（排班對象有整桌、要做什麼只在整桌出現、開會改題目、每週幾）。**沒實測**：真的到時間跑整桌排班（會送話給在線同事、開會會花用量）

## 0.62.12 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（roadmap 第 9 項「整桌開會」；規格已補進 roadmap）：
  - 手機桌牌選單多「🗣 開會」：題目、參與者（預設全桌勾選、主管固定在且是主持人）、即時提示「N 位參與，會花 N 份用量」，按第一次再確認一次才開；沒主管的桌這列變灰寫「先挑一位主管」；開會中這列變成「開會中：題目」，按兩次可以結束（不等結論）
  - 伺服器 `remote/meeting.ts`（`POST /table-meet`、`/table-meet-end`、`GET /meeting.json`，狀態 `meetings-<port>.json`）：在這桌的筆記資料夾（協作資料夾）建 `會議/<YYYY-MM-DD>-<題目>/` 並寫 `議題.md`（主持人＝這桌主管、參與者與職稱）；主持人收到「照 meet.md 主持人段做、寫 方案.md、結論回報使用者、要使用者決定的事寫進 collab.md 待使用者裁示」，參與者收到 meet.md 的「📋 開會」通知（標明整桌開會、不用 office_meeting）。主持人寫好 `方案.md`＝散會（每 30 秒與每次讀狀態時檢查）；參與的人都離線也算結束
  - 畫面：手機與面板的桌牌寫「開會中：題目」（聊天圖示），參與的人頭上冒對話泡泡（三個點輪流變深）；散會後手機通知列「『A 桌』開完會了」＋「看結論」（顯示 方案.md）
  - 共用筆記多「會議紀錄」段：這桌開過的會（新→舊 10 場），有結論的可展開看 方案.md
  - 面板讀 `meetings-<port>.json`（`tableMeetings`）
  - 跨桌開會（meet.md＋會議室走路）沒動
- **為什麼**：使用者 2026-11-23 定案第 9 項（主管派工）
- **commit**：0878e92（本機）
- **issue**：無
- **升級要做的**：手機版伺服器重開後生效；面板要重開或 `/reload-plugins`
- **實測**：`claude plugin test .` 230 過、2 沒過（Mac 基準那兩項）；`bun test remote` 29 過（新 `meeting.spec.ts`：沒主管不能開、議題.md 寫在這桌筆記資料夾、主持人與參與者收到的話、同桌不能同時開兩場、方案.md＝散會與看結論、使用者結束、資料夾名安全）。`v2_e2e.js` 對 8782 94 過、連跑兩次全過（開會中的桌牌、泡泡標記、預設全桌與用量提示、取消一位、送出前確認、開完會通知與看結論）；截圖看過泡泡。**沒實測**：真的整桌開會（會花參與人數份的用量）

## 0.62.11 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub；跟 0.62.10 同一批交件）

- **改了什麼**（roadmap 第 10 項「交給主管、主管分派」：不另做派工流程，照 `lead.md` §4，只補兩件；規格已補進 roadmap 第 10 項）：
  - 📎 副本：使用者從手機傳話給有主管的員工（單人傳話、傳照片、整桌回覆／回覆等你的人）時，主管同時收到一份「📎 副本：使用者傳給某某（你知道就好，不用回）：…」。直接傳給主管的、📣 傳給整桌的不送；同一次傳給同一位主管底下好幾位時合成一則（避免主管一次收好幾份）。`ccTargets`／`ccBoss`
  - 任務卡片：新 MCP 工具 `office_task`。主管 `action=create`（任務名、拆成幾份：誰〔ListAgents 名稱〕、做什麼、要等哪幾份）寫 `~/.claude/pixel-office/tasks/<id>.json`；做那份的人（或主管）`action=update`（第幾份、doing／done／stuck／waiting、一句備註）寫 `tasks/<id>.<n>.json`——一個檔只有一個人寫；`action=list` 看自己的任務。狀態：回報過照回報，沒回報過就看前面的完成沒（等前面／進行中）。共用筆記多「任務」段：一個任務一張卡（任務名、進度「進行中 2/3」「有人卡住 1/3」、每份：誰、做什麼、狀態、備註）；全部完成收進「已完成」（留 7 天，伺服器刪檔；60 天沒完成的也刪）。手機桌牌選單的共用筆記列顯示「進行中的任務 N 件」；面板的共用筆記也列出進行中的任務
  - 自動更新的接法：員工自己用 `office_task update`（主管派工時把任務 id 與第幾份寫進派工單，`lead.md` §4 加一條）；沒有從聊天室文字猜狀態（猜錯會誤導，先不做）
  - 不做：主管完成時的特別通知
- **為什麼**：使用者 2026-11-23 定案第 10 項（主管派工）
- **commit**：dcf7897（本機，merge commit；前一個 WIP 是 1b2045b）
- **issue**：無
- **升級要做的**：主管與員工要載入 0.62.11 才有 `office_task`；手機版伺服器重開才有副本、任務卡片
- **實測（0.62.10＋0.62.11 一起）**：見 0.62.10

## 0.62.10 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（roadmap 第 11 項「同桌共用筆記」＋新身分「行政」；規格已補進 roadmap 第 11 項）：
  - 共用筆記：手機桌牌選單「📒 共用筆記」（有待你決定時標紅點和數量），照段落顯示：待你決定（最上面，讀 collab.md「# 待使用者裁示」）、分工與進度（自動：誰、職稱、主管／員工／行政、正在做什麼、等你、卡住）、各人做到哪（檢查點最新一筆：`checkpoints/*.md` 依「## 時間 名字」與檔名對到人）、使用者交代（＋「📝 交代」輸入）、主管寫的（範圍＋選用段「# 目標」「# 交接紀錄」「# 重要檔案」；沒主管寫「這桌還沒有主管」）、行政整理（`行政.md`）。筆記資料夾＝這桌的協作資料夾（0.62.9），找不到時放 `~/.claude/pixel-office/notes/<port>-t<桌號>/`；桌子解散時筆記保留不刪（使用者確認「留著」）
  - 📝 交代：`POST /table-note`，伺服器直接記進 `交代.md`（「- YYYY-MM-DD HH:mm 內容」），同時傳給主管（標明已記好、不用轉寫）；沒主管只記
  - 電腦面板：點桌牌開的框上半顯示共用筆記（唯讀，待你決定紅字）、下半聊天室；資料來自伺服器每分鐘（與每次手機打開）寫的快照 `notes/<port>-t<id>.view.json`（`notesLines`）
  - 新身分「行政」：招聘身分多「行政」（員工、主管並列），要選協作桌；掛那桌主管、座位 1 號優先、職稱「行政」、桌子記 `admin`；第一句交代寫明工作（整理筆記、進度摘要、追蹤卡住、提醒期限、幫主管寫報告）與「不派工、不做決定」、整理檔 `行政.md`；智力照表單預設 sonnet。6 人以上的桌沒有在線的行政：桌牌多「・建議加行政」（不變紅、不擋），點了直接進招聘、身分預設行政
  - 招聘入座協作桌的人（員工、主管、行政、交接新人），第一句多一句「在這桌的 checkpoints/<名字>.md 存檢查點」；換主管的交接指示多「交接也寫進 collab.md 的『# 交接紀錄』」；`lead.md` §2 加選用段說明
  - `scripts/open_role.py` 讀 Claude Code sessions 改讀 `CLAUDE_CONFIG_DIR/sessions`（沒設才 `~/.claude`），跟 0.62.6、0.62.9 同一個修法
  - 示意資料：坐協作桌的主管與組員狀態固定，只有辦公區的人每 15 秒輪替（原本整桌等你回覆的 e2e 會因中途換人偶發失敗）；有主管的桌 2 件待你決定；共用筆記假段落
- **為什麼**：使用者 2026-11-23 定案第 11 項與行政；主管派工（open_role.py 同類問題、e2e 偶發失敗）
- **commit**：dcf7897（本機，merge commit；前一個 WIP 是 1b2045b）
- **issue**：無
- **升級要做的**：手機版伺服器重開後生效；開著的對話要重開或 `/reload-plugins` 面板才看得到筆記。想讓「各人做到哪」有內容，成員要在這桌協作資料夾 `checkpoints/<名字>.md` 存檢查點（新招聘的會被交代）
- **合併主線**：吸收 v2-integration 美術第二批（954f582）：scene.js 三處衝突（場景桌牌、招聘身分、桌牌選單）以美術版 HTML 為準，加回「建議加行政」「行政」身分（三格）與「共用筆記」列（`mrow ic`＋`ico pencil`）；scene.css 兩邊都是新增段，都留
- **實測**：`claude plugin test .` 229 過、2 沒過（Mac 基準那兩項）；新加 collab.md 分段、表格列、各人最新檢查點、建議加行政、面板筆記（含任務）、office_task。`bun test remote` 26 過（新加：用測試 port＋暫存協作資料夾讀共用筆記、交代寫檔帶時間、行政坐 1 號並記在桌上、副本對象、任務卡片狀態與進度）。`v2_e2e.js` 對 8782 86 過，合併主線後同一個伺服器連跑 7 次全過（新加：共用筆記按鈕紅點數量與任務數、筆記段落順序、任務卡片、交代、6 人建議加行政、點了進招聘預設行政）；同一個伺服器連跑時示意座位表會越拖越少人（之前偶發失敗的一個原因），e2e 開頭改成重設示意座位表（新的示意專用 `/tables op=reset`）

## 0.62.9 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：
  - 吸收主線（v2-integration：手機選單美術重做、0.62.7 合併 b1b9022）：`scene.css` 衝突以主線的「選單美術」段為準；整桌等你回覆已由主線套零件，招聘的身分選項改用 `ui_chip`／`ui_chip_on`（`.v2hrole`）；通知列（幫手、交接）改用通用零件 `.mcard`、`.chip`／`.chip.prim`、`× 收起` 也是 `.chip`；通知列粗體改 `<strong>`（`.mcard b` 是區塊，名字會斷行）
  - 協作桌自己記協作資料夾：協作桌多 `collab` 欄位（完整路徑，可 `~` 開頭；空白清掉），單張協作桌選單多「協作資料夾」欄；交接指示、「讀 collab.md 接手」一律用桌子的 collab，沒設才退回「主管的工作資料夾（Claude Code 自己的 session 紀錄裡的 cwd）→ git 主 repo → projects.json」。開新桌（招聘主管＋開新桌）預設用他上班地點解析出來的協作資料夾。`officeFor` 搬到 `officeV2.ts`（register.tsx 照樣匯出）；伺服器加 `officeOfDir`、`sessionCwd`、`collabOf`
  - `scripts/takeover.py` 的 `my_session` 改讀這個對話的 `CLAUDE_CONFIG_DIR/sessions`（沒設才 `~/.claude/sessions`），跟 0.62.6 同一個修法
- **為什麼**：主管 2026-11-23 裁示（合併 0.62.8 時 scene.js 衝突撤回，請功能分支吸收主線；交接讀錯協作資料夾 → 桌子自己記；takeover.py 同類問題）
- **commit**：2705ee9（本機，merge commit）
- **issue**：無
- **升級要做的**：手機版伺服器重開後，把要用的協作桌設好協作資料夾（本機：桌 2「像素辦公室 v2」設 `~/.claude/pixel-office/team-v2`）
- **實測**：`claude plugin test .` 226 過、2 沒過（Mac 基準那兩項）；`bun test remote` 23 過（新加：交接指示寫桌子的協作資料夾、沒有 repo 的資料夾解析到 `<資料夾>/.claude/office`）；`v2_e2e.js` 對 8782 79 過（新加：協作桌設協作資料夾），連跑 4 次有 1 次中途逾時、沒重現；本機 `officeOfDir` 對 v2-features、v2-integrated 都解析到 team-v2；`takeover.py` 在這個對話找得到自己（名稱「像素工程師B」）；截圖看過通知列與招聘表單

## 0.62.8 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（roadmap 第 6 項「招聘直接入座」＋換主管交接；介面樸素版）：
  - 手機招聘多兩個選項：身分（員工／主管，預設員工）、坐哪（現有的桌／開新桌／不坐桌＝辦公區）；選了會即時說明會怎樣。點協作桌的空位招聘時預選那張桌。新表單在 `scene.js` 的 `openHireV2`（取代 page.html 的 openHire，page.html 沒改表單）
  - 伺服器 `hireAt`（`POST /hire`）照組合處理，座位用 pins 先佔好：①員工＋有主管的桌：入座、team＝那桌主管 ②員工＋沒主管的桌：入座不掛（滿 4 人照第 5 項變紅）③主管＋開新桌：開一張「<名字>桌」（4 人）、坐 0 號主管椅 ④主管＋沒主管的桌：當這桌主管，同桌其他人 team 指向他（人事令；Codex／agy 送一句話）⑤主管＋已有主管的桌：先回「要讓新人取代某某當這桌主管嗎？某某會先交接。」，按好才走交接。開新桌只限主管；桌子坐滿就不招
  - `hire()` 的身分可選（原本寫死 staff）
  - 換主管交接（`remote/handover.ts`，狀態 `handovers-<port>.json`）：新人先以員工入座（team＝原主管），桌牌寫「交接中」（手機與面板）；新人上線後原主管收到交接指示（團隊、工作、待裁示、檔案位置，用 SendMessage 傳給新人），新人收到「讀完回原主管『接好了』」；這桌聊天室（第 12 項）看到原主管→新人的話、再看到新人說「接好了」（或新人最後回覆有「接好了」）就正式換：新人 role＝manager（team＝原主管原本的 team）、原主管 role＝staff 與同桌其他人 team＝新人、新人坐 0 號；手機通知「某桌主管換成某某了」。例外：原主管 5 分鐘內沒交接 → 手機問「再等 5 分鐘／直接換」；原主管離線 → 問「直接換／不換」；直接換時新人改讀 collab.md、檢查點接手；新人 10 分鐘沒進辦公室就作罷
  - `remote.json` 新欄位 `defaultHireDir`（選填，寫 hireDirs 的 name 或 path）：招聘「在哪裡上班」預設選它；沒設＝清單第一個
  - 示意資料：第一張桌交接中、一則「要等還是直接換」、一則「換好了」
- **為什麼**：roadmap 第 6 項（使用者 2026-11-23 定案，主管派工）
- **commit**：64c880b（本機）
- **issue**：無
- **升級要做的**：手機版伺服器重開才有新招聘、交接；想要預設上班地點就在 `remote.json` 加 `defaultHireDir`。交接要靠第 12 項聊天室紀錄，原主管與新人都要載入 0.62.4 以上
- **本機設定（不在 repo）**：`~/.claude/pixel-office/remote.json` 加 `"defaultHireDir": "知識庫"`（備份 `remote.json.bak-0.62.8`）；新建本組協作資料夾 `~/.claude/pixel-office/team-v2/`（collab.md 照 lead.md §2、.gitignore）；`~/.claude/office/projects.json` 把 v2-integrated、v2-features 都對應到它（備份 `projects.json.bak-0.62.8`；`takeover.py` 兩個都解析到 team-v2）
- **實測**：`claude plugin test .` 225 過、2 沒過（Mac 基準那兩項）；`bun test remote` 21 過（新 `handover.spec.ts`：新人來了才發指示、交了＋接好了才換、最後回覆說接好了也算、5 分鐘沒交接問使用者／再等／直接換帶 collab.md、原主管離線問、不換留員工；`hireAt` 用測試 port 的座位表與假的招聘：開新桌坐主管椅、員工入座佔下一個位、坐滿不招、員工不能開新桌）。`v2_e2e.js` 對 8782 78 過（交接通知與答覆、桌牌交接中、招聘表單的身分與坐哪、各組合的說明）；8782 真資料：主管＋已有主管的桌回「要讓新人取代…」且沒開任何對話。**沒實測**：真的招聘入座與真的交接（會開新的 Claude 對話、改在線同事的身分）

## 0.62.7 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（roadmap 第 7 項「整桌等你回覆」，只做手機；介面樸素版，美術之後整批換）：
  - 入口：同桌有人在等你（mode＝waiting）時，點桌牌選單最上面多「🙋 回覆等你的人（N）」
  - 畫面：每位在等你回覆的人一張卡片，等最久的在最上面；卡片寫「名字・等了 N 分鐘」、他最後講的話先顯示前三行（點了展開）、輸入框＋「送出」、快速鍵「繼續」「照你建議的」。回完的卡片收到最下面、變灰、標「已回」（這頁記著）；全部回完寫「✅ 這桌都回完了」
  - 「全部回同一句」：還沒回的有 2 位以上時在最上面，一句話傳給全部，按第一次問「要傳給 N 位嗎？再按一次送出」
  - 卡在等你按允許的人（有 approval）另列一區：寫卡在哪個動作（例 Bash）、「要到他的視窗按允許」，不放輸入框
  - 伺服器 `POST /table-reply {table, ids, text}`（`replyAtTable`）：只送給坐這桌、正在等你回覆、不是卡在按允許的人；Claude 走 commands/、Codex 走 codex queue；送到的記進這桌聊天室（「📱 使用者 → 名字」）；示意模式只回報會送給誰
  - 示意資料：每隊 2、3 號改成在等你回覆（原本只有卡在按允許的），看得到卡片
  - 新東西都在新函式（`openWaitReply`、`renderWaitReply`）與新的 CSS class（`.v2w*`，加在 scene.css 最後）；`openTable` 只多一顆入口按鈕
  - 電腦面板這版不做回覆，桌牌照舊寫幾位在等
  - 合併時一起帶進來（像素工程師）：手機 11 個選單照 Codex 參考圖重做（d9b0843）、休息角擺設（040d384）；「回覆等你的人」先套選單美術的通用零件
- **為什麼**：roadmap 第 7 項（使用者 2026-11-23 定案，主管派工）
- **commit**：ad5e8e5（本機）
- **issue**：無
- **升級要做的**：無（手機版伺服器重開後生效）
- **實測**：`claude plugin test .` 224 過、2 沒過（Mac 基準那兩項）；`bun test remote` 16 過（新加：只回給在等回覆的人、不回卡在按允許的、空話與不在這桌的不送）；`v2_e2e.js` 對 8782 71 過（新加：入口按鈕人數、卡片數與按允許區、快速鍵、回完收到下面變灰標已回、全部回同一句要確認、都回完的字）；截圖看過版面。**沒實測**：真資料送出（會真的傳話給在線的同事）

## 0.62.6 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**：
  - 重開 Remote Control 後主管的 ListAgents 名稱跑掉：外掛讀 Claude Code 自己的 session 紀錄（跟上 /rename 用）改讀這個對話的設定資料夾 `CLAUDE_CONFIG_DIR/sessions`，沒設才是 `~/.claude/sessions`（`cliSessionsDir`）。原本固定讀 `~/.claude/sessions`，設了 CLAUDE_CONFIG_DIR 的對話（例：`~/.claude-work`）讀不到自己，5 秒一次的改名追蹤從來沒作用
  - 開場自動登記（外掛自己跑 ListAgents）從只在 3 秒跑一次，改成 3 秒、30 秒、2 分鐘各一次（不花 tokens；會跳權限詢問時照舊不跑）
  - 桌牌：桌名和主管名牌互相包含時一律寫桌名（原本主管名牌較長時寫主管名牌，常是截斷的「像素辦公室 v2 整」）
- **為什麼**：主管 2026-11-23 回報：重開 Remote Control 後辦公室狀態檔 agent 變成「某個對話-d7」（對話名稱沒變），組員 team 對不上、整組被排到辦公區，手動 office_profile 才回來。查主管的對話紀錄：重開後 agent＝某個對話-d7、名牌「v2 美編整合」；這台 CLI 紀錄在 `~/.claude-work/sessions/<pid>.json`，名稱是「像素辦公室 v2 整合」。推斷：開場 3 秒登記時對話還是 Remote Control 的暫時名稱，之後本來該由改名追蹤接回，但讀錯資料夾。桌牌照主管裁示
- **commit**：f8b4b4f（本機）
- **issue**：無
- **升級要做的**：無（開著的對話重開或 `/reload-plugins` 才換新版）
- **實測**：`claude plugin test .` 224 過、2 沒過（Mac 基準那兩項）；新加 `cliSessionsDir`（有／沒有 CLAUDE_CONFIG_DIR、Windows 反斜線）、桌牌字；原本的改名追蹤測試改成明確沒設 CLAUDE_CONFIG_DIR。`bun test remote` 15 過；`v2_e2e.js` 對 8782 60 過。**沒實測**：真的重開 Remote Control（開場那幾秒 ListAgents 印的是暫時名稱是推斷，沒當場看到）

## 0.62.5 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（roadmap 第 13 項「自動多開幫手」）：
  - 新 MCP 工具 `office_helper(reason, task, name?)`：只有主管能用，且不能自己開，只寫請求 `~/.claude/pixel-office/helpers/<id>.json`（含主管的工作資料夾），回模型「等使用者回覆，不要自己開」
  - 手機：頁面上方跳通知「🧑‍💼 A 桌想加一位幫手：改程式改很久了。要加嗎？」＋「加」「不要」（瀏覽器已允許通知時另跳系統通知、震動；不另外要權限）；答過、或按「× 收起」就不再顯示
  - 按「加」：伺服器（`remote/helpers.ts`）用招聘開一位 Claude（sonnet、auto 模式、主管的工作資料夾、team＝主管、第一句話＝task），名字「<主管>幫手」撞名接 2、3…；主管收到一句話告知幫手名字。按「不要」也告訴主管。一桌最多 2 位幫手（同一位主管開的、或坐同一張桌的都算），超過就不開並告訴主管
  - 閒置：每分鐘檢查；幫手閒置滿 25 分鐘先在手機通知「約 5 分鐘後自動關掉」＋「留著」（閒置重算），滿 30 分鐘就關掉（解雇）並告訴主管；又開始做事就取消通知；開了 5 分鐘還沒進辦公室的從名單拿掉。名單 `helpers-<port>.json`
  - 請求兩小時沒答就作廢；請求資料夾各間辦公室共用，每間只顯示自己看得到的主管送的
  - `hire()` 多回傳 `sid`、可指定工作資料夾（只給幫手用）；`/state.json` 多 `helpers`（asks、notices、list）；`POST /helper`、`/helper-keep`；示意資料有一則請求、一則快被關的通知
  - 開兩個 ChatGPT 生圖：照定案，等 Codex 接好再做（這版只開 Claude）
- **為什麼**：roadmap 第 13 項（2026-11-23 定案：先問使用者、一桌最多 2 位、閒置 30 分鐘自動關、關之前先通知）
- **commit**：91d9830（本機）
- **issue**：無
- **升級要做的**：無。主管要載入 0.62.5 才有 `office_helper`；手機版伺服器重開才會跳通知、管閒置
- **實測**：`claude plugin test .` 222 過、2 沒過（Mac 基準那兩項）；新加 office_helper 只限主管、欄位檢查。`bun test remote` 15 過（新 `remote/helpers.spec.ts`：不要＝不開、加＝在主管資料夾開且一桌最多 2 位、過期作廢、25 分鐘通知／留著重算／30 分鐘關並告訴主管、忙的不通知、沒來的忘掉；暫存資料夾、假的招聘解雇）。`v2_e2e.js` 對 8782 60 過（示意通知、加、留著、收起）；8782 真資料：請求出現在 `/state.json`、答覆後請求檔刪掉（用不在線的假主管，沒開任何對話）。**沒實測**：真的開出幫手、真的閒置 30 分鐘關掉（會花用量、會動真的對話）

## 0.62.4 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（roadmap 第 12 項「桌子聊天室」）：
  - 新增傳話紀錄：`~/.claude/pixel-office/chat/<port>/t<桌號>/<時間>-<亂碼>.json`，一則一檔（多個對話同時寫不互蓋），記寄件人、收件人、時間、完整內容（上限 2 萬字）。外掛在 SendMessage 送達時記：寄件人或收件人坐協作桌就記到那桌（兩人不同桌就兩桌都記）；手機「📣 傳話給這桌」記成「📱 使用者 → 📣 整桌」
  - 保留 30 天：手機版伺服器一分鐘最多清一次，30 天前的刪掉；桌子不在了（刪除、自動開的收掉）整個資料夾刪掉，刪桌子時馬上清（使用者特別交代）。外掛不能刪檔，讀的時候跳過過期的；沒開手機版伺服器時不會清
  - 手機：點桌牌 →「💬 聊天室」，照時間排一條（最近 200 則），長訊息先顯示第一行、點了展開；伺服器 `GET /table-chat.json?table=<id>`（`?demo=N` 給示意的 3 則）
  - Desktop 面板：點桌牌開這桌的聊天室（最近 30 則，5 秒更新），長訊息點了展開，再點桌牌或「關閉」收起；面板的點擊區多 `table`（`Hit.table`）
  - `officeV2.ts` 加 `ChatEntry`、`chatDir`、`chatFile`、`parseChat`、`chatTables`、`firstLine`
- **為什麼**：roadmap 第 12 項（2026-11-23 定案）
- **commit**：4ba08a6（本機）
- **issue**：無
- **升級要做的**：無。紀錄要各對話載入 0.62.4 才開始記（舊版的對話送的話不會進聊天室）
- **實測**：`claude plugin test .` 221 過、2 沒過（Mac 基準那兩項）；新加：記到哪幾桌、第一行、過期跳過、模擬引擎裡送達的傳話寫進那桌的資料夾。`bun test remote` 10 過；`v2_e2e.js` 對 8782 56 過（示意聊天室 3 則、先顯示第一行、點了展開）；8782 真資料：讀得到新的、30 天前的不顯示，`sweepChat` 刪掉 30 天前的檔與不存在的桌子（測完刪掉測試檔）。**沒實測**：Desktop 面板的聊天室框（手上沒有 Desktop 面板可以點），真的兩個對話互傳寫進紀錄（用模擬引擎測）

## 0.62.3 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（roadmap 第 5 項「4 人桌以上一定要有主管」，使用者選 A）：
  - 判斷：同一張協作桌坐了 4 人以上、沒有一位 role＝manager＝缺主管（`officeV2.needsBoss`）；每次排座位重算，人數變動、升降層、主管離開都跟著變。不自動升主管、不擋建桌
  - 手機與 Desktop 面板：缺主管的桌牌變紅寫「桌名・⚠ 缺主管」；手機點桌牌，選單上方紅字說明，同桌每位旁邊有「⭐ 升主管」（按兩次確定）
  - 升主管真的改身分：伺服器新增 `POST /table-boss`（`promoteAtTable`）；新主管 role＝manager、同桌其他人 team＝新主管的 ListAgents 名稱（沒有就用名牌），桌子記到新主管名下（座位不會被搬到別張桌）。Claude 的對話走新的「人事令」`orders/<session>.json`：外掛每秒檢查、直接套用（等同 office_profile，不經模型，同一道令只套一次，10 分鐘沒收就作廢）；新主管另外收一句話，知道自己升了、同桌是誰。Codex／agy 送一句話請它自己用 office_profile 改
  - `office_roster`、`/office who`：缺主管那桌的 Table 欄與 Tablemates 段標「⚠ no manager (缺主管)」
- **為什麼**：roadmap 第 5 項（2026-11-23 定案：使用者選 A；「升主管要真的改身分，不能只改畫面」）
- **commit**：9fe9c66、ac4e5e7（本機）
- **issue**：無
- **升級要做的**：無。人事令要各對話載入 0.62.3 才會收（開著的對話重開或 `/reload-plugins`）；還在舊版的對話收不到 team 變更，新主管那句話裡有請它自己補設 role
- **實測**：`claude plugin test .` 219 過、2 沒過（Mac 基準那兩項）；新加：缺主管判斷、人事令解析、外掛收到人事令直接改 role／team 且同一道令只套一次（模擬引擎）。`bun test remote` 10 過；`v2_e2e.js` 對 8782 53 過（示意：拖 4 位沒主管的人上桌 → 桌牌缺主管、選單有升主管、按兩次送出）；面板 `/panel.svg` 看得到「⚠ 缺主管」。**沒實測**：真的對話收人事令（不改在線同事的身分）

## 0.62.2 — 2026-11-23（本機，分支 tables-batch1，沒有發到 GitHub）

- **改了什麼**（同桌協作規劃第一批；介面先做樸素能用的，選單美術之後整批重做）：
  - 同桌名單（第 1 項）：`office_roster`、`/office who` 有人坐協作桌時多一欄 Table，名單下面加「Tablemates」段，每桌列出坐了誰與 ListAgents 名稱，▶ 標自己那桌，並寫「使用者叫你找同桌，就傳給這些名稱」；沒人坐協作桌時名單跟以前一樣。工具說明加上 tablemates（同桌）
  - 傳話給整桌（第 2 項）：手機點桌牌，選單列出同桌的人（點了進對話）、加「📣 傳話給這桌」：一句話送給坐在這桌的每個人，開頭標「📣 手機傳給整桌「桌名」（同桌 N 位：…）」；伺服器新增 `POST /table-say`（`sayToTable`，Claude 走 commands/、Codex 走 codex queue；示意模式只回報會傳給誰）
  - 手機看得到傳話（第 3 項）：`/state.json` 每個人多 `sentToId`（收件人在伺服器對好）、`sentAt`、`gotAt`；手機畫紙飛機從寄件人飛到收件人，飛到後收件人頭上冒信封；只收到的也冒信封。第一次載入看到的舊信不飛。示意資料每隊 1 號每 20 秒傳一封給主管
  - 桌牌一眼看（第 4 項）：手機與 Desktop 面板的桌牌寫「桌名・3 人工作中・1 位等你」（另有「N 位卡住」「N 人閒著」「空桌」）；放不下先縮桌名、狀態留著；有人等你變橘、卡住變紅。`officeV2.ts` 加 `atTable`、`tableStatus`，`tablesOut(S, people, map)` 多給 `count`、`status`、`waiting`、`blocked`、`members`
- **為什麼**：roadmap 第一批（使用者 2026-11-22 與主管討論定案的順序；使用者授權主管全權決定，主管派工）
- **commit**：719f56c（本機）
- **issue**：無
- **升級要做的**：無（重裝外掛、重開 8767 後生效；開著的對話要重開或 `/reload-plugins` 名單才有同桌欄）
- **實測**：`claude plugin test .` 215 過、2 沒過（collab.md、檢查點兩項，Mac 上本來就過不了）；`bun test remote` 9 過；`remote/tests/v2_e2e.js` 對 8782 測試伺服器 49 過（新增：桌牌寫狀態、選單列同桌、示意整桌傳話、紙飛機）。真資料只看不送，沒有真的整桌傳話

## 0.62.1 — 2026-11-23（本機整合版，分支 v2-integration，沒有發到 GitHub）

- **改了什麼**（手機版與 Desktop 面板一起改）：
  - 桌牌：桌名和主管名牌一方包含另一方時只寫一次（原本「像素辦公室 v2・像素辦公室 v2 整」）；`officeV2.tablesOut()` 多給 `label`
  - 近側座位名牌和桌牌不再疊在一起：桌牌往下移（桌子下緣＋10 格），協作桌每排之間 38→42 格
  - 面板補上牆下的邊櫃，月曆擺在邊櫃上（原本面板沒有邊櫃、月曆飄在書櫃旁）；面板素材表加 `credenza`、`runner`（`build_sheet_v2.py` 重產 `office-v2-sheet.png`、`sheetV2.ts`）
  - 拿掉協作區與辦公區之間的 1.2 格分隔線（看起來像地板裂縫）
  - 名牌：自動帶的職稱是指令（`!`、`/` 開頭，例：「!cat ~/.cl」）時不拿來當名牌，改用 ListAgents 名稱或短代號
  - 近側椅子的灰線：椅子背面圖橫向放寬 1.08 倍，蓋住桌子底圖裡正面椅子的黑邊；背影的人剪到扶手上緣，衣服不再從扶手下露出來
  - 面板內容比面板高時：整張縮小放進面板、左右補牆色邊（原本辦公區會被切掉），點擊區跟著位移
  - 人少時辦公區下方的空地板鋪「休息角」（書櫃、繡球花、邊櫃、長地毯、盆栽，現有素材）；放不下一整組時只鋪地毯和兩盆；不擋去影印機、郵筒、販賣機的走道
- **為什麼**：使用者 2026-11-23「先修現有的美工」；美術盤點（`shots/art-1122/清單.md`）的程式小工，主管定案做 8 項（空位椅子、寬螢幕欄數兩項判斷有誤，拿掉）；空地板使用者裁示「不要縮短場景，鋪擺設補起來」
- **commit**：4862c9b（本機）
- **issue**：無
- **升級要做的**：無（重裝外掛、重開 8767 後生效；開著的對話要重開或 `/reload-plugins` 面板才換新版）

## 0.62.0 — 2026-11-22（本機整合版，分支 v2-integration，沒有發到 GitHub）

- **改了什麼**：
  - 手機版換成 v2 美編：`remote/page.html`＋`remote/v2/scene.js`、`scene.css`、`assets/`（上方協作區 2／4／6／8 人桌、下方辦公區、四種角色全身圖、主管椅與金名牌、Codex 也進辦公室）。點人＝完整對話、點名牌＝狀態卡、點空位＝招聘、長按拖人＝換座位、點桌牌＝改協作桌；介面直接中文；`?demo=N` 示意資料
  - 手機版人事室併進外掛（原本是使用者本機的客製伺服器）：招聘、換智力、打斷、整理記憶、清空、解雇、員工檔案、薪水單、排班、升職、調部門、完整對話（`remote/hr.ts`）
  - 座位與協作桌：`hooks/officeV2.ts`（手機與面板共用），座位表 `~/.claude/pixel-office/office-<port>.json`
  - `remote.json` 新欄位（都選填）：`owners`、`configDirs`、`hireDirs`；環境變數 `PO_CONFIG`、`PO_PORT`
  - Codex 送話走 `codex queue`；Codex 不收照片、沒有完整對話（只顯示最後回覆）
  - Desktop 面板畫 v2 版面（`hooks/v2panel.ts`），美術用縮小素材表 `hooks/sheetV2.ts`（`assets/build_sheet_v2.py` 產生，R＝1.2）；家具選單、點窗戶切夜間、紙飛機、一次性對話標示照舊；v2 沒有寵物、柯基
  - po-hr 外掛 0.1.2 併進來（`hooks/hr.ts`）：手機換模型、打斷、整理記憶、清空、封存
  - 終端機（Raster）畫面沒變
- **為什麼**：使用者 2026-11-22「把 v2 美編跟 GitHub 上的像素辦公室整合成一個東西，功能以 GitHub 那個為準」；裁示：手機版＋面板、家具寵物不要、其他客製功能併回本體、本機另做一份、v2 新功能全帶
- **commit**：待補（本機）
- **issue**：無
- **升級要做的**：移除 po-hr 外掛（兩邊會搶同一個人事請求）；手機版伺服器改跑外掛的 `remote/server.ts`（不再經本機客製伺服器）；開著的對話要重開或 `/reload-plugins` 才換新版

## 0.61.0 — 2026-11-14

- **改了什麼**：
  - Codex、agy 能接手 Claude 的角色卡：兩邊的 MCP 各加 `office_takeover(role, cwd)`。工具說明寫明「使用者說『你是 X，接手』時先用」，不靠 skill 觸發。它跑 Claude 外掛的 `scripts/takeover.py`：repo 的 `scripts/` 優先，再找 Claude 外掛 cache 的最高版。回傳卡、上次檢查點、collab 摘要，以及「接手後要做的」：登記、向主管報到並帶上次檢查點的下一步、照卡做事、檢查點的格式與檔案路徑
  - `takeover.py` 加 `--kind codex|agy --as <名牌> --id <辦公室 id>`：不讀 Claude 的 session 紀錄、不叫 `/rename`、不查同一對話開兩個視窗；撞角色照查
  - 兩邊的 `office_profile` 加 `team`，掛到主管底下
  - agy 的 office skill：「你是 X，接手」是接手角色，先叫 `office_takeover`，不是只登記名牌
  - 檢查點提醒，照 Claude 的規則：接手成功後做過事（`office_*` 工具不算）、一小時沒存 → Codex 下一則指令、agy 下一次呼叫時提醒一次。沒接成或第 2 層卡不提醒。Codex、agy 沒有 `/compact` 前提醒，也沒有下線補寫
  - Codex 外掛版號從 0.59.0 對齊到 0.61.0
  - Codex：使用者那句話符合「你是 X，接手」或「you are X, take over」時，UserPromptSubmit hook 提示先叫 `office_takeover(role=X)`。原因：同一句話實測兩次，一次叫了工具，一次直接說「已接手」就等指示，只靠工具說明不穩。使用者打的字只拿來比對、不存
  - `takeover.py` 給 Codex／agy 的登記行：主管在線時直接印 `team=<主管的 ListAgents 名稱>`。原因：讓 Codex 自己去名單上找，它填了名牌 `office`，不是 `office設計`，掛不上去。第 5 步寫明存檢查點是接手流程的一部分，卡上寫「不改檔」也要存；原因：卡的邊界寫「不做：改任何檔」時，Codex 就不存檢查點
  - `takeover.py` 給 Codex／agy 的登記行加建議名牌 `name=`：卡上 `office_name` 或角色名的英數字，不到 2 個字就用 `codex`／`agy`，撞到在線的人就接 2、3…（例：`codex`、`codex2`）。原因：預設名牌取自資料夾名，撞名時接 session id 尾碼，像 `pixeloff2c03`，看不出是誰（使用者 2026-11-14「接手時建議英文名牌」）
  - `lead.md` §4 派工單【不准碰】加預設：沒另外寫就不 push、不發布、不寄信、不碰客戶真資料（原本只在使用者本機的開場範本，範本刪除前搬進來）
  - 系統提示那段 pixel-office 指引（找人、開角色 → `roles.md` §5）沒進系統提示時，第一則指令改塞進 context 一次。
    - 原因：2026-11-14 實測，Claude Desktop 代管的 session 裡，pixel-office 的 `prompt.compose` 被 `cc-plugin-sec-default` 跳過；這個 mod 來源不明，2026-11-11 起就有。同時被跳過的還有 `classic.*` 與 `session.compact`
    - 判斷依據是「這個 session 的 compose 沒跑」，不是寫死 Desktop。compose 在 submit 之前跑（D1 的通知時間：compose 04:31:22.045，UserPromptSubmit 22.419），有跑就不塞，不會重複
- **為什麼**：使用者要測「agy 或 codex 接手角色可不可以」。2026-11-14 實測結果（測試資料夾 `agy-codex接手實測.md`）：
  - Codex 只聽到一句「接手」：會讀卡、做事、回報，但不讀上一筆檢查點、也不存新的
  - agy 的 office skill 把「接手」當成登記名牌，卡都沒去找
  - 兩邊的 `office_profile` 都沒有 team；從 Claude 開出的 Codex 被 `takeover.py` 認成開它的 Claude
  - 提案 T1～T5，使用者裁示「照提案 T1 到 T5 都做」
- **升級要做的**：
  - Claude Code 外掛要更新到 0.61.0：`office_takeover` 跑的是它的 `takeover.py`，舊版沒有 `--kind`，會回「too old」
  - Codex 重裝：`codex plugin remove pixel-office@pixel-office-codex`、`codex plugin add pixel-office@pixel-office-codex`，開 Codex 跳「hooks are new or changed」選 **Trust all**
  - agy 重裝：關掉所有 agy 視窗，`python <plugin>/agy/agy_office.py install`
- **實測**：
  - JSON-RPC 直接打兩邊的 MCP 程序：`tools/list` 有 `office_takeover`；呼叫後回卡與「接手後要做的」，「你」那段是 codex／agy 的名牌與辦公室 id
  - 模擬 hook：接手後記下檢查點檔；做過事、撥回兩小時 → 下一則提醒一次，第二次不提醒；`office_send` 不算做事；別人已持有同一角色 → STOP，舊記錄清掉
  - `claude plugin test .` 211 過（TypeScript 只改了版號）
  - code review（`claude -p` Sonnet，0.36 美元）7 條修 5 條：office 工具不算做事、Codex 沒給 cwd 用 hook 記的工作夾、提醒出錯不吞信、沒接成清掉舊記錄、只在「接手後要做的」那段找檢查點路徑。不修的 2 條：還沒寫 CHANGELOG（就是這段）；舊版腳本的偵測只認 argparse 英文訊息（argparse 沒附翻譯）
  - 真的 Codex、agy 對話實測（測試資料夾，卡上不寫接手步驟，只說「你是 X，接手」）：
    - agy（互動視窗，使用者按允許）：叫了 `office_takeover`；職稱「接手測試」、team＝office設計；報到帶出上次檢查點的暗號 BLUE-42；收工時加了一筆檢查點
    - Codex（`codex exec`）第 1 次：hook 還沒信任，工具拒絕
    - 第 2 次：信任了，卻沒叫工具，只說「已接手」→ 加 hook 提示
    - 第 3 次：重裝 Codex 外掛把信任重置，hook 全失敗
    - 第 4 次：接手、登記、報到都做了，但 team 填成名牌，也以「不改檔」為由不存檢查點 → 改 `takeover.py`
    - 第 5 次：全過，登記到 office設計 底下、報到、加了檢查點（7,008 tokens）
    - 坑：重裝 Codex 外掛會重置 hook 信任，要重新到 `/hooks` 按 Trust all
  - 補塞指引：`claude plugin test .` 212 過。`claude -p --plugin-dir`（一般 session）問模型那段出現幾次：只在系統提示一次，沒有重複（0.18 美元）。Desktop 代管的 session 裡補上了沒，等新開 session 驗
- **commit**：e0606bb、3c74706、31f0b80、2dd080b、ca09de5、a674224、209f222、9cf67e1

## 0.60.0 — 2026-11-14

- **改了什麼**：
  - 叫人流程寫成一段：skill `roles.md` §5（在線就傳話 → `roles.py` 找卡 → 有卡用卡上的角色名開 → 沒卡問使用者），`SKILL.md` 路由表加一列、description 加叫人、開、關、收到回報類觸發詞，`lead.md` §1 第 3 步指過去；§5 也寫了開場檔怎麼寫、開好之後提醒使用者什麼（不必另有本機範本）；系統提示補「roster 找不到人、或要開角色 → roles.md §5」
  - `open_role.py` 開之前檢查：同名或同職稱已在線 → STOP、exit 3（`--force` 照開）；名字沒卡但有相近的卡、`--dir` 跟卡的啟動位置不同、同名多張卡 → 印 Note；唯一一張卡的路徑寫進開場句（含 `--kickoff`）。團隊視窗 Relations 叫人撞到時，畫面說清楚撞到誰、改傳話或 `--force`
  - 升版提醒：`~/.claude/pixel-office/version.json` 記這台電腦見過的最新版；升版後第一則指令提醒一次、指到本檔「升級要做的」；開著的舊版視窗提醒重開。`/office version` 顯示這個視窗的版號
  - README 加「更新」段（Claude、Codex、agy 三種）
  - Claude Desktop 代管的 session 沒被點開也算員工：start_session 開的、App 重開後在背景恢復的 session 收不到 `session.attach`，原本一直被標成一次性對話，名單看不到。改成每 5 秒讀 CLI 自己的 `~/.claude/sessions/<pid>.json`，有 `hostSessionId` 就拿掉標記（不用環境變數 `CLAUDE_CODE_HOST_SESSION_ID`：子行程會繼承）
  - `open_role.py`（團隊視窗分頁也用）不再把上層的身分帶進新視窗：claude 替子行程設的傳訊權杖、session 編號等 9 個一律拿掉；上層是 Desktop 代管時，再拿掉 Desktop 塞的 `CLAUDE_CODE_*`、`CLAUDE_AGENT_SDK_*`、`ANTHROPIC_BASE_URL` 等（登錄檔有的照留）。原本從 Desktop 的主管開出的視窗帶著主管的 `CLAUDE_CODE_HOST_SESSION_ID`、`MESSAGING_SOCKET`／`TOKEN`，CLI 紀錄的 entrypoint 也被寫成 `claude-desktop`
  - skill `roles.md` §5 加 Claude Desktop 的開法：手上有 `start_session` 時，標題＝角色名、brief 帶卡路徑與主管，新 session 自己 `office_profile`
  - `lead.md` §7 主管可以關底下 peer 的 session（9a7db2e、5d551a8，使用者 2026-11-11 授權）
- **為什麼**：2026-11-14 主管被叫「開出 office 員工」時，沒載入 team skill，另開了一個沒職責的角色；其實已經有 office設計 的卡。調查發現流程分散在三份檔、平常的說法對不到觸發詞，維護者本機也停在 0.55.1 沒更新。使用者：「盡量不要把功能寫在 claude.md 的 ops 裡面，因為這樣其他人無法使用，所以去完善 pixel office 反而是更好的」。Desktop 這三項：主管用 start_session 開的評估 session 在名單上看不到，查的時候順便發現環境變數外洩；使用者裁示「全部完成一起發」
- **升級要做的**：
  - 自己抄過「開角色」流程到 CLAUDE.md 或其他設定的：改成「照 pixel-office team skill `roles.md` §5」，或補上「先 roster → `roles.py` 找卡」
  - 呼叫 `open_role.py` 的腳本：同名或同職稱已在線時會 exit 3，要開第二個就加 `--force`
  - Codex、agy 沒改，不用重裝
  - 在背景跑的 Desktop session 要重開才會載入新版，載入後 5 秒內出現在名單上
- **實測**：`claude plugin test .` 209 過。`open_role.py --dry-run` 用本機真實資料驗過：撞角色、相近的卡、`--dir` 不符、沒有卡四種情況。團隊視窗的撞名訊息只驗過程式能解析、`online_as` 有回值，沒開視窗點過。`claude -p` 觸發實測同樣 4 句平常說法（「幫我開出 office 員工」等）：改前 0/4 載入 team skill，改後 4/4 載入並先看 roster（各 1.10、1.14 美元，Opus）；測試的工作資料夾不在 repo 裡，讀 `roles.md` 被權限擋，§5 後半段沒驗到。code review（`claude -p` Sonnet，0.38 美元）確認 8 條都修：沒有 version.json（從 0.60 以前升上來）也提醒、版號含非數字也比得出來、版號檢查出錯不再跳過同一輪的收信與檢查點、撞名比對不分大小寫並加比名牌與卡上的 office_name、`--dry-run` 撞名時照印指令、用 office_name 叫的登記成卡名、團隊視窗訊息改成「到終端機加 --force」；另修開場句「。。」。
  Desktop 三項：測試 211 過（加 2 個模擬：Desktop 代管的 session 5 秒內變回員工；`claude -p` 繼承了 HOST_SESSION_ID 仍是一次性對話）。實測真的 `claude -p` 繼承那個變數時，CLI 紀錄沒有 `hostSessionId`（0.005 美元）。環境變數：從 Desktop 代管的 session 用 `open_role.py` 實開一個視窗，CLI 紀錄 entrypoint＝`cli`、ListAgents 列得到、SendMessage 送達、辦公室職稱與 team 正確，Bash 裡看不到 HOST_SESSION_ID、DESKTOP_APP_VERSION、ANTHROPIC_BASE_URL（看得到的 MESSAGING_SOCKET／TOKEN 是它自己的，跟來信位址一致）。code review（Sonnet，0.25 美元）指出原本的寫法會連使用者在 .bat 設的變數一起拿掉，改成兩層。
  **沒實測**：Desktop 代管的 session 實際載入新版後有沒有出現在名單上（要先更新本機外掛）；start_session 能不能指定工作資料夾；封存時外掛會不會補檢查點（後兩項寫在 `roles.md` §5）。每輪自動回摘要：主管量了 1 個 session、4 輪，每則約 400 字，ctx 9%→15% 大部分是對話本身，影響小
- **commit**：9a7db2e、5d551a8、812fa21、1f40bfb、d848a0e、3e6d913、72a32fd、012d9b5、160e4fe、74e02a5

## 0.59.0 — 2026-11-09

- **改了什麼**：Codex → Claude。Codex 外掛多一個 MCP server（`codex/.mcp.json`），給 Codex 三個工具：`office_roster`（誰在線、要寄給誰填什麼）、`office_profile`（改名牌、職稱）、`office_send`（傳話給 Claude、agy 或另一個 Codex；寄給 Claude 時附「用 session id 回信」的指令）。呼叫者從 MCP `_meta` 的 `sessionId` 取，不猜。收件人在 id、ListAgents 名稱、名牌、職稱任一欄對到兩人以上就拒絕並列出候選（含 id）；roster 撞名時直接給 id。在線判斷改看 Codex 自己的寫入鎖（`~/.codex/thread-writer-locks/<id>.lock`）：終端機 `codex` 和桌面 App 都經背景常駐程式，看行程會留下關掉的對話。撞名後綴改取 session id 尾 4 碼（id 照時間排，前幾碼都一樣）
- **為什麼**：0.58.0 只做到 Claude → Codex。jacky 2026-11-09「你跟他一起解決這些問題」（跟 Codex 一起試辦公室功能時，Codex 沒有工具能主動傳話）、「其他codex 我應該關閉了怎麼還在座位上面」、收件人比對核可「好，改」（Codex 寄「Office」送到另一個 ListAgents 叫 Office 的 session）
- **坑**：`.mcp.json` 裡 `${PLUGIN_ROOT}` 不會展開（hook 的會），改用 `python -c` 到 Codex 外掛 cache 找最新那份；MCP 的 stdin 在 Windows 預設 cp950，要用 UTF-8 讀，不然中文參數讓伺服器結束、Codex 只看到「工具連線中斷」
- **安裝**：已裝的要先 `codex plugin remove pixel-office@pixel-office-codex` 再 `codex plugin add pixel-office@pixel-office-codex`（`add` 不會更新已裝的）；開 Codex 跳「hooks are new or changed」選 **2. Trust all and continue**
- **實測**：2026-11-09 jacky 的 Codex（0.167.0，Windows）重裝 0.59.3：辦公室看得到、Claude ↔ Codex 雙向傳話、關窗後約 1 分鐘常駐程式放鎖並標離開（不會有 SessionEnd）。收件人比對的修改只用假資料測過。code review（`claude -p`，0.85 美元）10 條都修。TypeScript 沒動，沒跑 `claude plugin test .`
- **commit**：b581da2、3456be7、65f46f7、6c287d7

## 0.58.0 — 2026-11-09

- **改了什麼**：Codex CLI 接進辦公室。新資料夾 `codex/` 本身是一個 Codex 外掛（只有 hooks）：`codex_office.py` 在 SessionStart／UserPromptSubmit／PostToolUse／Stop／SessionEnd 寫狀態檔 `sessions/codex-<id>.json`（`kind: "codex"`）、Stop 的 `last_assistant_message` 寫 `replies/`，看守程式在 Codex 停著等鍵盤時續心跳。Claude 端 `codex_office.py send <名牌> "…" --from <自己>` 跑 `codex queue`，開著的 Codex 閒置時自己撿起來回；不能用時退回收件夾，下次使用者送出訊息時塞進那一輪。畫面：名牌後綠色 X 徽章（Desktop `vector.ts`、終端機 `scene.ts`），名單附 send 用法。Codex → Claude 還沒做
- **為什麼**：jacky 2026-11-08「這一個系統可以看到 agy，那是不是也可以看到 codex 呢」；做法跟 willy-codex 討論後 jacky「照計畫做」
- **安裝**：使用者自己跑 `codex plugin marketplace add "<pixel-office>/codex"`、`codex plugin add pixel-office@pixel-office-codex`，再在 Codex 打 `/hooks` 逐個事件點進去信任（沒信任不跑也不報錯）。信任綁 hook 內容的雜湊，升版重裝要重新信任
- **實測**：2026-11-09 jacky 的互動 Codex（0.167.0，Windows）：狀態、心跳、完成變閒置、最後一則回覆、關窗、收件夾、`codex queue`（含 `& % ^ "`）都過。`claude plugin test .` 207 過；code review（`claude -p`，0.96 美元）8 條都修。細節 `docs/designs/codex.md`
- **commit**：4061330、594951a、dc7fbce

## 0.57.0 — 2026-11-08

- **改了什麼**：session 名稱＝角色名。`takeover.py` 接手時，session 名稱跟角色名（卡上有 `office_name` 用它）不同就提醒使用者 `/rename`（原本只有卡上寫了 `office_name` 才提醒）；已有在線 session 叫這個名字時印 STOP；登記提示的 team 改寫「主管的 session 名稱（＝它的角色名）」。`skills/team/roles.md` §3 第 4 步、`lead.md` 跟著改。比對 team 的程式不變
- **為什麼**：team 記主管的 session 名稱，換一個 session 接手主管時下屬全掛在舊名字上，要一個個傳訊息重登。jacky 2026-11-08：「session 名稱就直接叫做角色名稱這樣統一比較好，一開始在帶入 role 時就應該要把 session 名稱與 team 名稱換好」。`open_role.py` 本來就用 `--name <角色>` 開，缺的只有在現有 session 接手這條
- **舊資料**：team 記舊 session 名字的下屬照樣認得（比對不變），換人接手後要重登一次；之後登記的都是角色名，不用再重登
- **主管角色名要帶範圍**：`<範圍>主管`（例 willy主管），不能只叫「主管」——session 名稱＝角色名、辦公室整台電腦共用，光叫「主管」會跟別的專案撞名（jacky 2026-11-08「名稱不能叫做主管，一定要是 XXX主管」）。`roles.md` §1／§2、`lead.md`、`squad.md` 寫進規則；`takeover.py`、`team_window.py` 判斷主管角色改看「以主管結尾」（舊卡的「主管」照樣認），角色名或 `reports_to` 只叫「主管」時 `takeover.py` 印提醒（不擋）
- **實測**：`takeover.py` 實跑印出 /rename 提示與新登記行；code review（`claude -p` Sonnet，0.13 美元）3 條都修；第二批實跑 willy主管：登記帶 role=主管、別人在線印 STOP；review 0.11 美元，沒有要修的

## 0.56.0 — 2026-11-08

- **改了什麼**：session 狀態檔多一欄 `configDir`：記下那個 session 行程的 `CLAUDE_CONFIG_DIR`（沒設就不寫）；`parseStatus` 讀進來，手機版伺服器的 `crew()` 會帶出這一欄。畫面不變
- **為什麼**：一台電腦用不同設定目錄（`CLAUDE_CONFIG_DIR`）跑幾套隔開的設定時，客製的手機伺服器要分辨 session 屬於哪一套；名牌、職稱、team 都是 AI 能自己改的，環境變數 AI 改不了。jacky 2026-11-08 核可
- **實測**：`claude plugin test .` 205 過（新增 2 項：有設會記下、沒設不寫）；`bun test remote` 6 過

## 0.55.1 — 2026-11-08

- **改了什麼**：文件補上手機版也可以用 Tailscale 連：`README.md`／`README.zh-TW.md` 標題與說明改成「Cloudflare 或 Tailscale」、加兩者怎麼選、補 0.55.0 的傳照片；`docs/使用說明.md` 手機版「對外」拆成 Cloudflare 與 Tailscale 兩種，Tailscale 附前置（MagicDNS、HTTPS Certificates）、停用指令、不要用 funnel、使用者實測遇到的三件事、「tailnet 裡的裝置都放行」的提醒（serve 會帶 `Tailscale-User-Login`，主管 2026-11-08 實測；伺服器還沒用它檢查）；`remote/server.ts` 只改開頭註解。程式行為不變
- **為什麼**：使用者照 Tailscale 試用說明實測可用（2026-11-08），但公開 repo 只寫 Cloudflare；jacky 問「有在上面提醒使用者要使用遠端可以用 tail 或者 cloud 嗎」，核可補上
- **實測**：只改文件與註解，`bun test remote` 6 過
- **commit**：（本版）

## 0.55.0 — 2026-11-08

- **改了什麼**：手機版傳照片：
  - `remote/page.html`：卡片輸入框旁加 📷；選照片後 `createImageBitmap` → canvas 縮到長邊 1600 → JPEG 0.85，連同輸入框的字送 `POST /upload { id, text, data }`（data＝base64）
  - `remote/server.ts`：新增 export `sendPhoto(id, text, jpeg: Uint8Array, now?)`，回傳錯誤訊息或 undefined（跟 `sendCommand` 一樣）。只收 JPEG 檔頭 `FF D8 FF`、≤ 8 MB、字 ≤ 3000、session 要在線；檔名由伺服器產生（時間＋隨機碼），存 `~/.claude/pixel-office/uploads/`，順便刪 7 天前的照片；再用 `sendCommand` 送「（手機傳來一張圖片：<路徑>，請用 Read 打開來看）」。`/upload` 只收同源 JSON（沿用 `sameOrigin`，不用 multipart：跨站表單送得出 multipart）
  - 已知限制（未處理）：命令一個 session 一格，照片未被收走時再送會蓋掉；一次一張；電腦端面板沒有 📷
- **為什麼**：使用者提案（2026-11-08，本機改過並以 Android＋Tailscale 實測兩張照片）；jacky 核可，保留期限 jacky 定 7 天。改成 export 函式是主管（Office 角色接手）的請求：客製伺服器要沿用同一套檢查；之後改 `sendPhoto` 參數要先跟主管說
- **實測**：`bun test remote` 6 過（新增 1 個：大小、類型、字數、離線都擋、page 用 `/upload`）；用暫存資料夾起 server（port 8799）實打：JPEG → ok、寫出 commands 與 uploads；PNG → `Not a JPEG photo`；multipart → 403；頁面 script 過 `node --check`。手機實機未測
- **commit**：（本版）

## 0.54.1 — 2026-11-08

- **改了什麼**：Remote Control（bridge）開的 session 不再被當成一次性對話：`session.start` 多看環境變數 `CLAUDE_CODE_ENVIRONMENT_KIND`，是 `bridge` 就不標 `oneshot`（`hooks/register.tsx`）
- **為什麼**：使用者回報（2026-11-08，Mac mini＋手機 Claude App 經 Remote Control 開 session）：這種 session 的 `isInteractive` 是 false、`$.session.surfaces()` 是空的、也收不到非 terminal 的 `session.attach`，於是全被標 `oneshot`：辦公室只算人數不畫員工、手機版顯示 0 online、手機送的命令被 `takeCommand()` 跳過、回覆不存。使用者本機改過並實測可用，jacky 核可併入
- **實測**：`claude plugin test .` 203 過（新增 1 個：bridge session 一開始就是員工）；「the cat walks…」第一次跑逾時（5 秒上限、機器忙），重跑 4.8 秒通過，未改它
- **commit**：（本版）

## 0.54.0 — 2026-11-08

- **改了什麼**：第 2 層（小隊卡，`layer: 2`）只放「怎麼做」、不留狀態：
  - `skills/team/roles.md`：卡格式第 2 層不寫 `reports_to`、不寫主管是誰（主管＝開你的人）、不寫上次做了什麼或待辦；接手不讀檢查點，報到寫「等派工單」；§4 加「第 2 層不存檢查點」
  - `skills/team/squad.md`：成員不寫檢查點、不讀 `collab.md`，紀錄只由部門主管寫；專案卡名用 `<組名><角色>`
  - 外掛：持有 `layer: 2` 卡的 session 不提醒存檢查點、`/compact` 不要求摘要、下線不補寫（`isLayer2`）
  - `takeover.py`：第 2 層不印上次檢查點與 collab 摘要，改印「照派工單做，做完交付、回報開你的人就收工」
  - 團隊視窗／Relations：叫小隊的分組改看卡名前綴（willy實作 → willy 組），不再看卡上的「部門主管是 <名>」；被右鍵的人名稱或職稱以組名開頭的，只列那一組
- **為什麼**：jacky 2026-11-08：「第二階層的 role 規則 他們不能紀錄主管 上一次的工作之類的 他們就是用於做好類似的事情……但他們不會有上一次做了什麼 或是還有什麼事情沒有做」；提案核可「照提案做」。studio 那 6 張第 2 層卡由主管清掉 reports_to 與「部門主管是」（jacky 交代）
- **實測**：`claude plugin test .` 202 過（新增 1 個：layer 2 只認 frontmatter）；`takeover.py willy測試` 印「# 第 2 層」、不印檢查點與 collab；真視窗（TW_EVAL，只看選單）：右鍵 Office 角色接手 → 開發小隊 · willy、· 客製兩組；模擬右鍵 willy設計 → 只列 willy 組
- **commit**：（本版）

## 0.53.4 — 2026-11-08

- **改了什麼**：員工桌上的 context 用量條不再蓋住電腦：螢幕往上移到名牌正下方（y+8.6 → y+8），用量條改放在螢幕下面（`nameTag` 多一個 `barAt` 參數，只有員工桌用；主管桌、走動中的名牌照舊）
- **為什麼**：jacky 2026-11-08 看部門主管畫面：「很好就是這樣 用量條擋住電腦了 你可以換一下嗎」
- **實測**：用 drawVector 畫 4 人（主管、部門主管、員工各一、92% 紅條）成 SVG，瀏覽器看：名牌 → 藍色螢幕 → 用量條，三者不重疊；`claude plugin test .` 201 過
- **commit**：（本版）

## 0.53.3 — 2026-11-08

- **改了什麼**：被人開出來的角色認得誰是主管：`open_role.py --team <X>` 與團隊視窗分頁（叫小隊帶 team 時）的開場句加「開你的是 <X>，它是你的主管，有事向它回報」；`skills/team/roles.md` §3 第 5 步改成名單上自己已有 `team` 就以那位為主管，卡上寫的主管不算，沒有 `team` 才照 `collab.md` 找
- **為什麼**：willy實作 2026-11-08 回報接手時把主管答成 willy設計（卡上「部門主管是 willy設計」），實際開它的是 Office 角色接手；根因：開場句沒寫誰開的、roles.md 規定照 collab.md 找主管。提案 A＋B（卡不改：在 studio repo，且有 A、B 後卡上那句當「沒人開你時」的預設），jacky「照 A＋B 做」
- **實測**：`open_role.py --team "Office 角色接手" --dry-run` 開場句帶上那句、preset 照舊；team_window.py 語法檢查過；`claude plugin test .` 201 過；沒真的開新 session
- **commit**：（本版）

## 0.53.2 — 2026-11-08

- **改了什麼**：只有 2 層——小隊成員再叫人，新的人掛部門主管、不掛成員：Relations／團隊視窗右鍵小隊成員（員工、上層是部門主管）時，Summon squad 改以那位部門主管為準（掛 team、開在他的資料夾、✓ 也照他算），選單多一行「Opens under <部門主管>」；`squad.md` §2 第 3 步加「成員要再開人也掛 `team=<部門主管>`」；升部門主管提醒不發給小隊成員（自己的上層已是部門主管就不提醒）
- **為什麼**：0.53.1 實測 willy實作 照 jacky 要求用 `open_role --team willy實作` 開了 willy測試，疊成第 3 層；jacky 2026-11-08：「小隊成員自己叫人時 應該就是你的底下 因為我們的系統只有2層不會出現更多的主管了」
- **實測**：`claude plugin test .` 201 過（升級提醒測試加 2 條：部門主管底下的成員不提醒、頂層主管底下的員工照提醒）；真視窗（TW_EVAL，只看選單、沒開人）右鍵 willy實作 → 「Opens under Office 角色接手」、「1 willy實作✓」
- **commit**：（本版）

## 0.53.1 — 2026-11-08

- **改了什麼**：叫小隊成員時叫的人自動升部門主管、不另外問：`skills/team/squad.md` §2 改成「要開小隊成員就直接升」（使用者叫小隊、從團隊視窗／Relations 叫出成員、或提議開人得到同意都直接升；第 1 步問的是開不開人，不是升不升）；外掛新增升部門主管提醒（`PROMOTE_NOTE`、`shouldRemindPromote`）：還是員工、名單上有人掛 `team=自己` → 下一則指令附一句照 squad.md §2 升，一次（升了或底下沒人就重算）；跟降層提醒對稱
- **為什麼**：0.53.0 實測從 Relations 叫出 willy實作 掛在 Office 底下，但 Office 還是員工，辦公室畫面把它畫在隊伍框外面；jacky 2026-11-08：「如果叫團隊你要自動升級不要我提醒 你改一下skills」
- **實測**：`claude plugin test .` 201 過（新增 1 個：員工底下有人才提醒、只一次、主管不提醒）；Office 角色接手照新規則 `office_profile(role=主管, team=程式碼整理能力評估)`，名單變 manager，willy實作 掛在它底下
- **commit**：（本版）

## 0.53.0 — 2026-11-08

- **改了什麼**：右鍵某人的「Summon squad」改成流水線：依序列出小隊角色（1 實作、2 測試、3 確認），點哪個只開哪個，已掛在這個人底下的標 ✓；成員掛 `team`＝被右鍵的人（Relations 視窗傳 `open_role --team`，團隊視窗分頁寫 `presets/<session id>.json`），開在那個人目前的資料夾，卡上的啟動位置要選（有 `<…>` 佔位）或沒寫就不看、不跳選單、不擋；卡上啟動位置可直接用的才照卡。沒點到人（或點到幽靈主管）就不列小隊。Relations 視窗與團隊視窗同一套（新 API `summon_role`）
- **為什麼**：jacky 2026-11-08 實測叫出客製組小隊後：「人呢我沒有看到他們兩位ㄟ」「而且relation 應該要掛在你下面阿 他們是二階腳色 在哪裡開都可以不會限制 它的是流水線」；提案核可「照提案做」
- **實測**（TW_EVAL，獨立啟動的 Relations 視窗）：右鍵 Office 角色接手 → 列出「開發小隊 · willy設計：1 willy實作、2 willy測試、3 willy確認」與客製設計一組；點 1 → willy實作開在 wiki-studio、辦公室登記 team＝Office 角色接手，再開選單變「1 willy實作✓」；`claude plugin test .` 200 過
- **commit**：（本版）

## 0.52.1 — 2026-11-08

- **改了什麼**：Relations 視窗（`--relations`）的圖照原本大小畫（不再放大撐滿視窗），方框跟著字變寬、名字與職稱全部顯示（團隊視窗照舊 112 寬、9 字截斷、縮放填滿）；視窗大小自動貼合內容（團隊人數變了就跟著變，用 pywebview 的 `resize`），最小 220×120（邊框拖拉與 `set_bounds` 的 640×400 下限只留給團隊視窗）
- **為什麼**：jacky 2026-11-08：「有一些問題字太大了 整體看起來太大很奇怪 然後字要全部顯示」「大小不對」「我拉了一下她就變 640*640 了然後我就動不了了」
- **踩坑**：直接 `SetWindowPos` 改大小會被 WinForms 記著的大小蓋回去（實測 323×231 過幾秒變回 640×400），改用 `window.resize`；`addGrips` 在 `relations` class 加上前就跑，最小值要在拖的當下才判斷
- **實測**（TW_EVAL）：SVG 242 寬、畫出來也是 242，文字沒有「…」；視窗 4 秒與 9 秒都是 258×185（CSS px，DPI 1.25），剛好包住圖、沒有捲軸；從 studio 主管叫客製組小隊：客製實作、客製測試各開一個 PowerShell 視窗在 wiki-studio，客製確認因 `客戶\C003-工程\演練\知識庫` 不存在而回錯誤、不開（跟團隊視窗同規則）
- **commit**：（本版）

## 0.52.0 — 2026-11-08

- **改了什麼**：
  - 新增只有 Relations 的視窗：`team-window/team_window.py --relations`（雙擊 `team-window/start-relations.bat`）。畫面只有團隊視窗的 Relations 圖，右鍵選單照舊（Open role、Summon squad、Close session、空白處開主管）；沒有分頁、不讀寫 `team.json`，叫出的角色各開一個 PowerShell 視窗（`open_role.py`，開在卡的啟動位置），同名同資料夾已在線就不重開
  - `open_role.py` 加 `--card`：沒給 `--kickoff` 時開場句帶角色卡路徑（「你是 X，接手。角色卡：…」，跟團隊視窗分頁同一句）
  - 拿掉 0.51.0／0.51.1 的外掛 Relations 面板（`/office relations`、session 啟動自動開）
- **為什麼**：jacky 2026-11-08 看了外掛面板：「用這一個方式是不是不能如 GUI 那樣叫出工作流程或是 session 呢 如果不行 我們就開一個 GUI 只有 relation 即可」——外掛不能開新的 Claude session（API 只能在本 session 開 subagent），面板做不到右鍵開角色、叫小隊；接著「把 desk 的介面刪除 這是多餘的功能」
- **限制**：跟團隊視窗一樣要手機面板伺服器（8767，`~/.claude/pixel-office/start-remote.bat`）在跑，沒跑時圖的位置寫「Office state unavailable」；點方框不會切到那人的視窗；外掛不能啟動外部程式，所以不會在 session 啟動時自動打開
- **實測**：`claude plugin test .` 200 pass（拿掉面板的 5 個測試）；真視窗（TW_EVAL）：只有 Relations 顯示、辦公室與分頁隱藏、iframe 不載；伺服器沒跑時顯示 unavailable，跑起來畫出在線的主管與員工；`add_tab('office設計')` 在 pixel-office 開出新 PowerShell 視窗，開場句帶卡路徑，新 session 接手時撞角色印 STOP
- **commit**：（本版）

## 0.51.1 — 2026-11-08

- **改了什麼**：Relations 面板在桌面 app 改畫跟團隊視窗 Relations 同一張圖（`relationsSvg`，照抄 `team-window/web/index.html` 的 `drawTrees`／`soloChip`：112×40 圓角框、左上狀態圓點、主管置中在員工上方的曲線連線、不在線主管虛線框、沒團隊的畫成膠囊、自己藍框、名稱用 ListAgents 名稱、超過 9 字截 8 字＋…、同一組配色）；終端機畫不了圖，仍是 0.51.0 的文字樹
- **為什麼**：jacky 2026-11-08 看了 0.51.0：「我要的不是這一種是跟 relation 相同的介面」
- **跟團隊視窗不同的地方**：卡住、出錯的點也畫紅（團隊視窗沒對應顏色，畫成藍）；`team` 也認名牌（團隊視窗只認 ListAgents 名稱）；沒有點分頁、右鍵選單（面板裡沒有分頁可切）
- **實測**：`claude plugin test .` 205 pass（新增 2 個：SVG 內容、桌面畫 Svg）；範例 SVG 在瀏覽器窗格目視
- **commit**：（本版）

## 0.51.0 — 2026-11-08

- **改了什麼**：新增獨立的 Relations 面板（pane id `pixel-office-relations`），只畫團隊樹：`team` 對到主管的 ListAgents 名稱或名牌就掛在底下（部門主管再往下縮排），主管不在線畫成「(offline)」空殼，沒團隊的列在「No team」下；每人一行「名牌 · 職稱 — 狀態」，卡住紅、等核准橘、在做事綠、等輸入淡。每個 session 啟動時自動打開（`claude -p` 不開）；`/office relations` 手動開，`/office relations off|on` 關掉／恢復自動開（存 `$.store`）
- **為什麼**：jacky 2026-11-08：「一般使用會想要看到 relation 的小格子」「我想要他獨立出來 這樣我才可以快速知道我目前的團隊狀況」；原本 Relations 只在團隊視窗左欄，要先叫出團隊視窗才看得到。選方案 A（Claude 裡的面板）而非獨立小視窗：外掛本身不能啟動外部程式，A 只改 `register.tsx`
- **限制**：依 `$.ui.open` 說明，沒人要求時開的面板，終端機要 144 欄以上才畫（不到就先留著不畫）；桌面 app 由畫面自己擺。狀態沒有「等了幾分鐘」，只在名單變動時重畫
- **實測**：`claude plugin test .` 203 pass（新增 3 個：團隊樹含空殼與沒團隊、部門主管縮排與 team 繞圈、`/office relations` 開面板與 on/off）
- **commit**：（本版）

## 0.50.0 — 2026-11-08

- **改了什麼**：接手時自動到角色卡的啟動位置。`takeover.py` 比對卡的啟動位置（卡上沒寫：別處的卡用它所在專案根目錄）與目前資料夾（同資料夾、在它底下、同一主 repo 的 worktree 都算在），不同就只印 `MOVE` 與一行到那裡開新視窗的 `open_role.py` 指令、exit 3；`<角色>` 也認卡上的 `office_name`（`roles.py` 的 `find` 同步）。`open_role.py` 的 `--dir` 省略用卡的啟動位置、`--kickoff` 省略開場句是「你是 <角色>，接手」。`roles.md` §3 加 MOVE 怎麼處理。順手修：啟動位置那行路徑後面接說明（例「`…`（公開 repo…）」）時讀不到、退回成卡所在專案
- **為什麼**：jacky 2026-11-08：「我就是想要自動讓他 在正確的位置啟用」。在別的資料夾說接手，session 搬不了家：讀不到那個 repo 的 `CLAUDE.md`，同名卡（例：兩個專案都有「主管」）會先接到本專案那張
- **實測**：6 種位置跑 `takeover.py`（studio 接 office設計 → MOVE 到 pixel-office；pixel-office 接 office設計 → 照常；studio 接 GUANGUAN → MOVE 到 AEGIVERSE、指令帶 `--role GUANGUAN --title 協作主管`；AEGIVERSE 接 GUANGUAN → 照常、角色換成 主管；studio 接 主管 → 本專案那張；pixel-office 接 主管 → 兩張同名 STOP）；`open_role.py --dry-run` 4 種；真視窗 `open_role.py --role office設計`（不給 `--dir`）開在 pixel-office、名稱 office設計
- **commit**：（本版）

## 0.49.0 — 2026-11-04

- **改了什麼**：名單加 `new tok` 欄＝這個 session 累計用掉的「新 token」（未快取輸入＋寫入快取＋輸出，不含快取讀取），從對話檔 `~/.claude/projects/<資料夾>/<session>.jsonl` 加總（同一則回應依訊息 id 去重、略過子代理的行）。`/office who` 改成依這欄由大到小排（人看的，最花的在最上面）；給模型的 `office_roster` 維持主管在前。每輪結束算一次、最多每分鐘一次、檔案沒變不算；resume 時先把之前的算進來，數字寫進狀態檔（`newTokens`）
- **為什麼**：jacky 2026-11-04：「我想要看的效果就是誰最花 tokens，這樣我就可以對她進行優化」；訂閱制，只看數量不看錢。2026-11-04 實測 12 個 session：快取讀取佔全部的 96～99%，若拿「全部」排名會變成誰回合多誰第一（主管 5,039 萬），「新 token」才反映該優化誰（某員工 88 萬 > 主管 56 萬）
- **限制**：子代理（subagent）自己的用量不在主對話檔裡，沒算進去；`$.fs.read` 不能讀一段，每次整份讀對話檔（數十 MB 約幾十毫秒），所以才限制每分鐘一次
- **實測**：`claude plugin test .` 200 pass（新增 3 個：加總與去重、資料夾名編碼、名單欄與排序）；真視窗（團隊視窗分頁）：新 session 第二輪名單顯示 17k，同一份對話檔用 python 另外加總為 18,966（名單取值後又回了一輪）；重開後的另一個 session resume 時顯示 328k，與先前試算的 32 萬相符。修了一個小錯：session.start 時檔案還不存在，卻已記下節流時間，使第一輪要等 60 秒才算——現在「還沒有值」時不節流
- **commit**：（本版）

## 0.48.1 — 2026-11-04

- **改了什麼**：0.48.0 的 context 條加粗（高 0.5→1.5、寬 6→8.4）、深色外框（跟後面桌上的藍色螢幕分開）、顏色改飽和（<80% 綠、≥80% 黃 `#ffb000`、≥90% 紅 `#e02f3f`），條裡寫百分比，壓縮過加「 ·N」（例「62% ·1」），沒壓縮不標；沒有值照舊不畫
- **為什麼**：jacky 2026-11-04「加粗加數字」。看 0.48.0 示意圖：條太細、顏色偏淡，12% 幾乎看不到，紅色跟名牌下原有藍塊容易混
- **實測**：`claude plugin test .` 通過（顏色門檻、標籤字、有／無壓縮、無值不畫）；Chrome 轉圖看過同一組 hot 93%·1／warn 84%／mid 55%·2／low 12%／none，主管桌 ★ 名牌下也有
- **commit**：（本版）

## 0.48.0 — 2026-11-04

- **改了什麼**：桌面辦公室畫面（`vector.ts`）名牌正下方加 context 細條：灰底、填到 `ctxPct`%；<80% 青、≥80% 黃、≥90% 紅；沒有值（還沒回應、舊版外掛）不畫。員工桌、站著的人、兩種主管桌都有。終端機版（Raster）不動
- **為什麼**：jacky 2026-11-04「桌面進度條ｏｋ」——他平常看的是辦公室畫面，0.47.0 的 ctx 只在 `office_roster`／`/office who`，找不到
- **實測**：`claude plugin test .` 通過（新增 1 個：顏色門檻、填滿比例、沒有值不畫、主管桌與員工桌）；用 Chrome 把 SVG 轉成圖看過：12% 青、55% 青、84% 黃、93% 紅、無值不畫，主管桌 ★ 名牌下也有
- **commit**：（本版）

## 0.47.1 — 2026-11-04

- **改了什麼**：自動檢查點新檔的標題改用角色名（檔名），不用 title（原本 title 是任務名時寫成「# 任務乙 檢查點」）
- **為什麼**：0.47.0 本機實測時發現。同次實測結果：title 改成任務名（≠ 角色卡名）時，下線（`/exit`）仍代寫出自動檢查點
- **實測**：`claude plugin test .` 見 commit；真視窗（團隊視窗分頁、`/exit`）寫出 `checkpoints/<角色>.md` 一筆「自動：下線前沒存」
- **commit**：（本版）

## 0.47.0 — 2026-11-04

- **改了什麼**
  - ① 檢查點的角色對照：`agent`（ListAgents 名稱）或 `title` 任一個對得到 `roles/<名>.md` 就算（agent 優先），找到的角色名快取，之後 title 怎麼改都不丟（`heldRole`、`checkpointFile`）。原本只看 `title`
  - ③ 團隊視窗擋重複分頁：除了比 session 編號，也比「同 `--name`＋同資料夾的在線程序」（`open_role.py` 新增 `sessions_named`）；分頁開著時每 5 秒看程序現在的 session 編號，變了（對話裡下 `/clear`）就寫回 team json 的 `id`，下次 `--resume` 接最新那段
  - ④ 名單加 `ctx` 欄：目前 context 佔比（`$.session.usage()`，每輪結束取）與壓縮次數（`session.compact` 計數，寫在狀態檔、resume 接著算）；`Coworker` 加 `ctxPct`、`compacts`，`parseStatus` 讀得到。不顯示累計 token
- **為什麼**：主管派工、jacky 2026-11-04「做這三件」。① 2026-11-04 讀 6 個角色 session 狀態檔：2 個 title 被改成任務名（例如「收工」「找原檔」），`checkpointFile` 回 undefined，提醒與下線代寫全跳過，agent 欄位卻對得到卡。③ 某分頁的 team json 記 `5b0e6c1e`，程序 `/clear` 後已是 `3d5446f6`，`live_sessions(id)` 比不到。④ 累計 token 多半是快取讀取（一次整理約 55 萬），佔比才決定要不要壓縮
- **不做**：每輪代寫檢查點、桌面進度條（jacky：等 ① 跑一陣子再看）
- **實測**：`claude plugin test .` 196 pass（新增 2 個：`heldRole`、`ctxText` 與名單）；`bun test remote` 5 pass；`sessions_named` 對在線的 office設計 session：同名同資料夾找得到（正反斜線、大小寫不同也行）、別的資料夾與 `since` 在未來都回空。團隊視窗分頁行為（擋第二份、寫回新編號）與真視窗的 ctx 欄沒有自動化測試，待本機安裝後實測
- **commit**：（本版）

## 0.46.0 — 2026-11-02

- **改了什麼**：新增 `scripts/roles.py`，列整台電腦建過的角色卡（`~/.claude.json` 的 projects 換算 `<office>`＋`projects.json`＋小隊；跳過系統暫存夾），`<關鍵字>` 篩、`--path <角色>` 只印路徑。`takeover.py` 本專案沒卡時自動用它（同名多張印 STOP），`office_dir` 拆出 `project_office` 共用。`skills/team/roles.md` §3 第 1 步「卡在別的專案」改指這支（原為手動 glob 上層資料夾，該句先前未 commit）
- **為什麼**：使用者 2026-11-02 要主管開 AS9100pro，卡已搬到 QA-QC，本專案找不到；「我們很有可能會需要搜索電腦中全部建立的腳色」
- **實測**：`roles.py` 列出 21 張（LLM-Wiki-AEGIVERSE 6、wiki-studio 11、QA-QC 1、開發小隊 3），約 3 秒；`takeover.py` 測別專案（AS9100pro）、小隊（實作）、整台都沒有（exit 1）、本專案優先（主管）四種。bun 測試不涵蓋 scripts/，未跑
- **commit**：（本版）

## 0.45.0 — 2026-11-02

- **改了什麼**：`scripts/takeover.py` 接手主管時多印「# 待處理」：collab 在線表、佔用表裡 `[ref]` 都不在線的列，佔用起始超過 7 天的列；非主管角色不印。抽出 `live()` 給 `holders()` 共用
- **為什麼**：使用者 2026-11-02 接手時，摘要照抄 6 個早已離線的「在線」列、兩任前主管 [a1fe38] 的佔用、38 擱 16 天的佔用，主管得自己逐列比對 ListAgents
- **實測**：舊 collab 抓出 6 離線列＋4 佔用（與手動清理一致）；清理後的 collab 無輸出；`GS-1A-AP` 角色不印。bun 測試不涵蓋本腳本，未跑
- **commit**：（本版）

## 0.44.1 — 2026-10-31

- **改了什麼**：牆上時鐘加大（6×1.8 → 8×2.8，字 1.6 → 2.4；放不下 8 寬時縮到「空間−1」、字 1.9），框改銀色加粗；字從紅（夜裡橘）改成招牌的青色（夜裡黃）。多出的高度往員工區掛下來，第一排桌子在牆下 4 以外
- **為什麼**：jacky 2026-10-31：「時鐘改一下 不要是紅色的然後要明顯一點」
- **實測**：`claude plugin test .` 194 pass（含 B1 時鐘不被蓋住）
- **commit**：（本版）

## 0.44.0 — 2026-10-31

- **改了什麼**：團隊視窗搬進 repo（`team-window/`）：`team_window.py`、`web/`（含 xterm 6.0.0 與授權檔）、`start.bat`、`team.example.json`、說明。改兩處：先找同 repo 的 `scripts/open_role.py`；不帶參數且沒有 `team.json` 時從範例建一份。缺 pywebview／pywinpty 時跳視窗說要裝什麼（pythonw 沒有主控台）。`team*.json` 不進 git（範例除外）
- **為什麼**：jacky 2026-10-31：「為什麼他們不能用我們設計的 GUI」——之前只在本機測試資料夾 `pixel-office-測試/團隊視窗/`（不是 git repo），從 GitHub 裝的人拿不到
- **實測**：repo 原位 `plugin_scripts()` 指到本 repo `scripts/`；複製到別處不帶參數會建出 `team.json`；`TW_EVAL` 空隊伍開窗：標題 Pixel Office、xterm 載入、`tabs()` 有回
- **commit**：（本版）

## 0.43.0 — 2026-10-31

- **改了什麼**：每輪固定成本瘦身
  - 系統提示那段從 899 字元縮到 345 字元（ListAgents 自動登記、title、auto、team、找人用 roster、多 session 走 skill；細節在 skill 與工具說明）
  - `office_profile`、`office_roster` 不再強制開場載入（拿掉 `tool.describe` 的 `isDeferred: false`），用到才經 ToolSearch 載入；系統提示寫出工具全名
  - `skills/team/SKILL.md` 的 description 從 450 字元縮到 204 字元
- **為什麼**：jacky 2026-10-31：看外掛哪裡能省 token。API 實測（Sonnet，只回 OK）：不載外掛 25,564 token；載 pixel-office 0.42.0 多 1,198，是所有外掛裡最多的
- **實測**：只回 OK：多 1,198 → 367 token（−69%）；接手 S1 花費中位 $0.0701（0.41.0 時 $0.0755）、升層 S3 $0.0692（多一次 ToolSearch，0.40.0 時 $0.0667），兩個情境都照樣呼叫 office_profile、office_roster，升層照樣建好 collab.md；`claude plugin test .` 194 pass
- **commit**：（本版）

## 0.42.2 — 2026-10-31

- **改了什麼**：信箱改由收件人自己的外掛投遞——每 5 秒看有沒有給自己（名稱或職稱）的信，認領、下一輪確認後用 `$.prompt.submit` 送進自己的對話（閒著也會開始一輪，畫面標明是 pixel-office 送的）；拿掉別的視窗 `$.session.send` 轉交
- **為什麼**：0.42.1 在信裡記下的失敗原因：「The server-side auto mode classifier gave no verdict for SendMessage: the request that produced this action did not ask for one」——auto 模式下，計時器發起的跨視窗送信沒有對應的使用者要求，分類器不放行。改成收件人自己投遞時，commit 被 auto 模式分類器判為繞過；jacky 2026-10-31 裁示採用這個做法
- **commit**：（本版）

## 0.42.1 — 2026-10-31

- **改了什麼**：信箱轉交送不到時，把原因寫進信（`note`），並清掉認領讓別的視窗也能試；`parseMail` 保留 `note`
- **為什麼**：0.42.0 真視窗實測：收件人只剩自己在線時，下一則指令附信可行，對方也回了「收到」；但收件人已經閒著時，寄件視窗每 5 秒認領、送、失敗，一直重複，看不到原因。用 `claude -p` 跑探測外掛：在 `session.start` 用 `$.session.send({ to: { sessionId } })` 和用名稱送都送得到；`-p` 裡 `$.clock.every` 不會觸發，計時器路徑只能在真視窗查
- **commit**：（本版）

## 0.42.0 — 2026-10-31

- **改了什麼**：離線信箱
  - 寄：模型的 `SendMessage` 送不到、原因不是「同名多人／拒收／hook 擋」→ 存 `~/.claude/pixel-office/mail/<時間>-<亂數>.json`（收件名：名稱去掉 [ref]；uds 位址查辦公室狀態檔換成那人的名稱或職稱），SendMessage 的結果後附一段 context 給模型「已存信箱、不用重送或寫 peer-reply」（名稱查無時引擎在 hook 之後才拒收、用自己的字，改 `reason` 模型看不到，API 實測過）；`claude -p` 寄的也存，轉交才排除 oneshot
  - 轉交：每 5 秒，任一個在線視窗看到收件人（`agent` 或 `title`＝收件名）在線 → 先寫認領、下一輪確認還是自己的才 `$.session.send({ to: { sessionId } })`，多視窗只送一次；收件人是自己（例如只剩自己在線）→ 下一則指令附在 context
  - 一天沒人收就作廢；`$.fs` 沒有刪除，送完只把狀態寫成 done
  - `skills/team/SKILL.md` 共通前提改寫
- **為什麼**：jacky 2026-10-31：對方 session 重開就收不到訊息、沒有離線留言（主管回 office設計 失敗：ENOINBOX）。根因：SendMessage 投遞到收件程序的 socket，不落地。API 量測（0.38.0 基準）：送給不在線的人 3 次都退回寫 `peer-reply-*.md`
- **API code review 後修正**（Sonnet，0.52 美元；0.39.0～0.42.0 都還沒發行，一起修在這版）：
  - 自動檢查點：檔案在卻讀不到（被鎖）就不寫，原本會退回只有標題、整檔覆寫洗掉歷史
  - 撞號 `dup`：對方 20 秒沒再寫就解除；`/resume`、`/clear` 換對話後重新偵測（原本設了就清不掉、換對話也不再設）
  - 信箱提示依 SendMessage 的 `to`（去掉 [ref]）對應，一輪平行送多封不會貼錯；收件名不是在線的人、也不是任何 session 的現名或舊名（多半打錯）→ 提示模型確認。🔴 對應要在 `session.send` hook 裡**同步**先記：SendMessage 的結果不等這個 hook 跑完，第一版先掃 458 個狀態檔再記，API 重跑 3 次提示都沒貼上、模型又寫 peer-reply；改成同步後 3 次都貼上（送給不在線花費中位 $0.0408，基準 $0.0454）
  - 信箱讀檔略過超過效期的檔（只增不減，原本每 5 秒全讀）
  - 團隊視窗：被擋時印出 `~/.claude/sessions/<pid>.json`，殘檔或 pid 重用可刪檔解除；log 不再印舊 pid
  - 沒修：`takeOwnMail` 先標 done 才送進指令（指令被取消信就沒了）、認領沒有 compare-and-swap（窄窗口可能重送一次）——前者機率低、後者重送比漏送好
- **待實測**：外掛 `$.session.send` 寄給另一個互動視窗、讓閒著的對方開始一輪——型別文件說會當成 peer 訊息，還沒在真視窗看過
- **實測**：`claude plugin test .` 194 pass（新：存不存信箱、名稱或職稱都收、認領→送→作廢、送不到時存檔）；API（Sonnet 各 3 次）送給不在線：花費中位 $0.0454 → $0.0399、輸入 token 117k → 87k，3 次都不再寫 peer-reply
- **commit**：（本版）

## 0.41.0 — 2026-10-31

- **改了什麼**：檢查點由外掛提醒與兜底（只對持有角色的 session：title 對得到 `<office>/roles/<title>.md`；`claude -p` 不算）
  - 用過工具、距開工或上次存檔滿 60 分鐘 → 下一則指令（使用者或 peer 訊息）附一次提醒（`cpNote`）；存了（檔案 mtime 變新）就重新起算
  - `/compact`（含自動）→ 摘要指示加一句：保留做完／卡在／下一步（`CP_COMPACT_NOTE`）
  - 正常結束（`session.end`）而這段做過事沒存 → 外掛往後加一筆 `## <時間> <名稱>（自動：下線前沒存）`：最後指令、`claude --resume <id>（在 <cwd>）`、下一步「先 resume 讀末段或問主管」；不猜做到哪
  - `scripts/takeover.py`：最後一筆是自動那筆 → 多印一行「先 resume 讀末段」
  - `skills/team/roles.md` §4 加一段說明
- **為什麼**：jacky 2026-10-31：角色常不寫檢查點，全員下線後接不上（studio `checkpoints/` 只有主管、需求維護）。根因：只靠 skill 叫模型寫，收工常是直接關視窗；API 量測另發現模型寫 `.claude/` 會被權限擋，外掛 `$.fs` 寫不經權限
- **限制**：強制結束（關視窗、kill、團隊視窗 terminate）`session.end` 不一定跑，補不到，靠 60 分鐘提醒
- **實測**：`claude plugin test .` 190 pass（新：提醒條件、自動那筆格式、做過事才補且只往後加）；takeover 對自動那筆印提示
- **commit**：（本版）

## 0.40.0 — 2026-10-31

- **改了什麼**：升層時外掛補 `collab.md`
  - `office_profile(role=manager)` 從員工升主管：算出 `<office>`（`officeFor()`，跟 `takeover.py office_dir()`、SKILL.md 同規則：`~/.claude/office/projects.json` 優先，值可相對或絕對，否則 `<主 repo>/.claude/office`）；目錄已在、`collab.md` 不在 → 寫 lead.md §2 六段骨架，主管列填自己（範圍「（待填）」）。目錄不在或 `collab.md` 已有 → 不寫，回覆照舊提示
  - `skills/team/lead.md` §1 第 2 步：外掛已建骨架就只填範圍
  - `scripts/takeover.py`：找不到卡時提示「卡放在別的 repo → projects.json 或 --office」
- **為什麼**：jacky 2026-10-31：studio 有 `.claude/office/` 卻沒有 `collab.md`，接手的人都當「沒有主管」不報到；卡放在別的 repo 時 takeover 要找得到。API 量測（0.38.0 基準）：模型自己寫 `.claude/office/collab.md` 被擋成敏感路徑，3 次全失敗、加 acceptEdits 也一樣；外掛用 `$.fs` 寫不經權限
- **實測**：`claude plugin test .` 187 pass（新：office 目錄規則、骨架六段、升層只在目錄在且沒有 collab.md 時寫）
- **commit**：（本版）

## 0.39.0 — 2026-10-31

- **改了什麼**：同一份對話開在兩個視窗（`--resume` 接到還開著的對話）抓得到了
  - 外掛：原本偵測到撞號只跳一次 toast；現在狀態檔寫 `dup`，名單最上面標 🔴「同一份對話開在兩個視窗」，該視窗下一則指令附提醒（`DUP_NOTE`：停下來請使用者關掉一個）
  - `scripts/open_role.py` 加 `live_sessions(session_id)`：讀 `~/.claude/sessions/*.json` 並確認 pid 還活著（強制結束會留下檔）
  - `scripts/takeover.py`：這份對話同時有兩個活著的程序 → 印 STOP
  - 團隊視窗（外掛外的原型）開分頁前用 `live_sessions` 檢查，已開著就不再 `--resume`，分頁顯示在哪裡開著
- **為什麼**：jacky 2026-10-31：團隊視窗 resume 同一份對話變成兩個分頁、撞角色檢查抓不到。實測兩個 ref 是同一個 session id 的兩個程序；狀態檔以 session id 命名，兩邊輪流覆蓋成一列，`takeover.py` 撞角色又以 session id 排除自己
- **實測**：假的 `~/.claude/sessions`（兩個活 pid＋一個已死 pid、同 session id）→ takeover 印 STOP，只列兩個活的；`claude plugin test .` 185 pass
- **commit**：（本版）

## 0.38.0 — 2026-10-31

- **改了什麼**：`scripts/takeover.py <角色>`（新）—— 接手前置一次印完，不寫檔
  - 角色卡（拿掉註解與 frontmatter）；你的名稱（`CLAUDE_CODE_SESSION_ID` 對 `~/.claude/sessions`），卡有 `office_name` 而不同 → 提醒請使用者 `/rename`
  - 撞角色：辦公室狀態檔裡別的在線 session 職稱＝角色（或卡的 `office_title`）→ 印 STOP
  - `office_profile` 那行（`office_name`／`office_title` 優先）；最後一筆檢查點
  - `collab.md` 只取「主管」「在線」「檔案佔用」三節（標題第一個詞完全相同才算，「主管裁定」不算），引言與分隔列拿掉、每格截 80 字
  - `skills/team/roles.md` §3 加捷徑一句
- **為什麼**：jacky 2026-10-31：主管角色每次載入都花很多 tokens，問能不能簡化或用 py 代替。量 GUANGUAN 10-30 接手（transcript）：開場 62.7k → 接手完 73.7k（+11k、輸出 3k），其中 collab.md 前 48 行 5.4k 字元、找 `role_cards.py` 在哪多跑 2 次 Bash（卡指向已凍結的 llm-wiki）
- **實測**：2026-10-31 在 AEGIVERSE 跑 `takeover.py 主管`：輸出 3,301 字元、一次呼叫（原本讀卡＋Grep＋讀 collab＋2 次找腳本＝5 次）；collab 只印三節，裁定與待辦沒印；卡不存在 → 報錯 exit 1。AEGIVERSE 主管卡接手步驟同日改成只跑這支（vault 那邊的 commit）
- **commit**：（本版）
- **issue**：無

## 0.37.0 — 2026-10-31

- **改了什麼**：`/rename` 之後辦公室跟上（`hooks/register.tsx`，每 5 秒跟 `followSession` 一起跑 `followRename`）
  - 讀 Claude Code 自己的 `~/.claude/sessions/*.json`（`parseCliSession`：現名、`formerNames` 舊名）
  - 自己的 agent 跟現名不同 → 改成現名（以前只有啟動、`/office`、`office_profile` 才更新）
  - 自己的 team 指的名字已沒有 session 在用、卻是某個 session 的舊名 → 改成它的現名（主管只是離線、名字沒換的不動；自己的舊名不算）
- **為什麼**：jacky 2026-10-31：「我改名後 Relations 裡面的 session 沒有改名，反而被納入新的 session」。實際資料：GUANGUAN（原 claim-supervisor-role-handover）改名後，AS9100pro 的 team 還是舊名 → 團隊視窗關係圖長出舊名的空殼節點、AS9100pro 掛在空殼下
- **實測**：2026-10-31 改版前用團隊視窗的「改名測試」團隊（主管＋組員兩個分頁）重現：`/rename` 15 秒後 CLI 名已換、辦公室 agent 還是舊名；再打 `/office` 後主管 agent 換了、組員 team 還指舊名 → 關係圖出現「改名主管測試 (offline)」空殼。`claude plugin test .` 183 過（新 3 個：讀 CLI 檔、改名規則 4 種情況、5 秒後 agent 與 team 都跟上）。改版後（本機裝 0.37.0）同一個測試重跑：`/rename 改名後主管` 15 秒內主管 agent＝改名後主管、組員 team 自動改成改名後主管；關係圖主管顯示新名、組員仍掛在它底下，沒有空殼
- **commit**：（本版）
- **issue**：無

## 0.36.0 — 2026-10-31

- **改了什麼**：外掛提供「開角色視窗」入口，開的時候順便登記辦公室
  - `scripts/open_role.py`（新）：`--role --dir --kickoff [--team --title --plate --plugin-dir --dry-run]`。子程序環境拿掉 `CLAUDE_CODE_CHILD_SESSION`、`ANTHROPIC_API_KEY`；指令用 `-EncodedCommand` 傳（不經 `-Command` 的引號剖析，不必 UTF-8 BOM）；路徑不存在報錯不開；`--dry-run` 只印指令與預設登記
  - 先產生 session id 帶 `--session-id`，寫 `~/.claude/pixel-office/presets/<id>.json`（title＝角色、role=staff、team、名牌）
  - `hooks/register.tsx`：`applyPreset` —— 這個 session 編號沒有任何存過的身分（全新）才讀預設登記檔、經 `applyProfile` 套用；resume 已有存檔，不蓋。agent／ref 本來就由 `selfRegister` 讀 ListAgents 自己填
  - `skills/team/lead.md` §1 第 3 步改叫 `open_role.py`；`roles.md` §3：預先登記的那列是自己、不算撞角色，已登記就跳過第 4 步
  - 團隊視窗（不在本 repo）的 pty 分頁改 import `open_role.child_env`，不再自己寫一份清單
- **為什麼**：jacky 2026-10-31 同意（willy主管辦公室派工）：健康檢查 14 天裡手組 `Start-Process powershell` 開角色 53 次，只有 wiki-studio 有一支臨時腳本（`ops/開角色.ps1`）；開場檔每次都要寫「開工先登記辦公室」一段
- **實測**：2026-10-31 `claude plugin test .` 180 過（新 3 個：預設檔欄位過濾、全新 session 套用、resume 不蓋）；`--dry-run` 跑含單雙引號與中文的角色名（引號照原樣進 `--name`）、不存在的路徑（報錯、exit 1）。本機裝 0.36.0 後開真視窗（父程序故意設 `CLAUDE_CODE_CHILD_SESSION=1`）：`~/.claude/sessions/<pid>.json` 照常寫出、ListAgents 列出「開角色測試 [aa09cb]」；辦公室狀態檔一啟動就是 名牌 rtest／職稱 開角色測試／team office設計／role staff，agent、ref 由 selfRegister 填上。用團隊視窗的 Close session 關掉：claude、`-EncodedCommand` 的 PowerShell 視窗、sessions 殘檔都清掉
- **commit**：（本版）
- **issue**：無

## 0.35.0 — 2026-10-30

- **改了什麼**：手機面板（`remote/`）卡片的「Latest reply」用 Markdown 畫：表格、清單、粗體、行內 code、程式碼區塊；表格太寬橫向捲動
  - `page.html`：`marked.parse` 轉出的 HTML 一律過 `DOMPurify.sanitize` 才放進頁面；兩個檔沒載到退回純文字
  - `server.ts`：`/vendor/marked.umd.js`、`/vendor/purify.min.js` 兩個路由（只放行這兩個檔）
  - `remote/vendor/`：marked 18.1.2（MIT）、DOMPurify 3.4.17（Apache-2.0 或 MPL-2.0），附 `LICENSE-*`；不從 CDN 載
- **為什麼**：jacky 2026-10-30 同意（willy主管辦公室轉達）：原本 `esc()` 原文放進 `<pre>`，表格變成一堆 `|`；團隊視窗第二階段直接嵌這一頁。回覆是 AI 寫的、頁面能從手機遠端開，所以不准跳過過濾
- **實測**：2026-10-30 無頭 Edge 跑頁面裡的同一個 `md()`：測試A 含表格的回覆畫成 1 張表 3 列（格內 `<br>` 保留）；`<script>`、`<img onerror>`、`javascript:` 連結、`onclick` 都被拿掉，4 個旗標都沒被設
- **commit**：（本版）
- **issue**：無

## 0.34.0 — 2026-10-30

- **改了什麼**：team skill 接上「協作目錄放在專案平常不讀的區」（只改 skill 文字）
  - `SKILL.md`：projects.json 有設定＝使用者同意讀寫該目錄，只碰 `<office>` 底下；建資料夾與寫檔一律用檔案工具（有些專案只放行檔案工具寫入）；寫不進去時的建議補一句「建置、要交付的專案指到團隊自己的地方，那一區可能交付前要清空，office 不替你清」
  - `roles.md`：卡片可多加節（`啟動位置`、`踩過的坑`），接手照讀、先到啟動位置；報到對象＝`collab.md` 登記的主管，沒有就當無主管，不找名單上別專案的主管
  - `lead.md`：目錄在、`collab.md` 不在 → 補建 `collab.md`，roles／checkpoints 照用
- **為什麼**：jacky 2026-10-30「執行」（willy主管辦公室轉達）：willy #21 的 `_extras` 規則是「平常不讀、檔案工具寫放行、指令寫擋、交貨前要空」；團隊卡（wiki-studio a46ee33）多了啟動位置、踩過的坑兩節；2026-10-29 在 obsidion-book 實測接手，回報「目錄在但沒 collab.md 算不算已建」「reports_to 是角色名，會報錯主管」
- **實測**：2026-10-30 在 willy #21 確認複本（`總資料夾-第2輪`，載 willy-wt-彈性區）把協作目錄指到 `_extras/office`：Write 建 `.gitignore`、`collab.md` 放行；Bash `echo >` 被擋（「用指令改的退不回來，請用檔案工具改。」，ledger `Z12 shell_write`）。複本停用了 pixel-office、本機裝的是 0.33.0，skill 是照原始碼手動走，名單升降層沒測。依此在「寫不進去」補「shell 被擋先改用檔案工具」
- **實測 2**：同日第 2 輪，複本啟用 pixel-office、`--plugin-dir` 載 0.34.0（跟使用者層 0.33.0 沒有重複，skill／MCP 各一套）：升主管、建角色卡、降層、接手（無主管→跳過報到）、存檢查點全走通，hook 沒擋；庫裡 `_extras/office` 以外只有 willy 自己的日誌與備份變動。依回報補三句：`rev-parse` 失敗＝不是 git repo、沒主管時 `team` 怎麼設、檢查點用當地時間
- **commit**：（本版）
- **issue**：無

## 0.33.0 — 2026-10-29

- **改了什麼**：team skill 的協作目錄（collab.md、roles/、checkpoints/）可以指定位置
  - 新設定 `~/.claude/office/projects.json` = `{"<主 repo 絕對路徑>": "<目錄>"}`，目錄可相對專案或絕對；有設定就用，沒有照舊 `<主 repo>/.claude/office/`（`skills/team/SKILL.md`「協作目錄」段；`lead.md`／`roles.md`／`squad.md` 改引用它）
  - 寫不進去（權限或守門腳本擋下）→ 問使用者放哪、記進 projects.json 再寫；提示文字可建議 `_extras/office`，程式不寫死。換位置時舊 roles／checkpoints 問過才搬
  - 升主管的提示（`register.tsx`）提到 projects.json；README、使用說明補一句
  - 邊界：llm-wiki（已凍結）的 `role_cards.py migrate` 仍只搬到 `.claude/office/`
- **為什麼**：使用者 2026-10-29 決定：知識庫的 `.claude/` 擋 AI 寫入，設定要放專案外、協作檔要能改放知識庫內 AI 可寫的區（例如知識庫的 `_extras`）
- **commit**：（本版）
- **issue**：無

## 0.32.0 — 2026-10-29

- **改了什麼**：看得到的介面全改英文
  - 面板、按鈕（Night mode／Lights on、Review <名牌>、Allow (in 1s)／Allow (ready)、Cancel）、家具名與選單（Recent mail、Add event…）、狀態字、toast、`/office` 的回覆與用法、`office_profile` 回覆、名單表頭（Name／Title／Role／Now）與角色（manager／staff／dept lead）
  - 門牌：主管室→`MANAGERS`、會議室→`MEETING`（`vector.ts`；112、60 欄實測放得下）
  - 手機面板 `remote/page.html`、`remote/server.ts` 的狀態字與錯誤、manifest 名稱
  - agy：`agy_office.py` 的訊息、寄信抬頭改 `📨 Pixel office message from …`、名單表頭；`agy/skills/office/SKILL.md` 跟著改
  - 英文比中文寬，兩處重調：Allow 冷卻中的字改 `Allow (in 1s)`，跟 `Allow (ready)` 同寬（Deny 不跳位）；月曆選單 `Add event`（48 欄才放得進房間）
  - **沒改**：skill `team` 內容（llm-wiki 相容：collab.md 的「主管／在線」標題）；中文參數照收（`/office role 主管`、`/office pet 貓`…）；選單裡 `/llm-wiki:wiki-day 開工／收工` 的參數
  - README／使用說明的畫面字樣、`docs/office.png`、`meeting.png`、`social-preview.png` 重拍（門牌英文）
- **為什麼**：jacky 2026-10-29「辦公室內部的也改成英文好了 盡量不要讓我們的介面有中文」，範圍選「只改看得到的介面」
- **commit**：（本版）
- **issue**：無

## 0.31.0 — 2026-10-29

- **改了什麼**：搬到獨立 repo `Q00jkf/pixel-office`（`git subtree split` 帶 105 筆歷史），自帶 marketplace `pixel-office`；README／agy 指南的安裝指令、cache 路徑、`plugin.json` 的 repository、各檔裡的 `plugins/pixel-office/` 路徑改成新 repo；補 `LICENSE`、`CHANGELOG.md`、`CLAUDE.md`。行為不變
- **為什麼**：jacky 2026-10-29 定：llm-wiki 停止更新，office 開新 repo 只放 office、歷史一起帶過去，舊 repo 凍結後 archive
- **commit**：（本版）
- **issue**：無

## 0.30.4 — 2026-10-29

- **改了什麼**：agy 在辦公室跟 Claude session 分得出來
  - Desktop：名牌右邊加藍紫底白字的 **G** 徽章（`vector.ts` `nameTag`，徽章佔名牌寬度，名字少一字的空間）；上衣固定白衣藍紫邊（`build_sheet.py` 的 `SHIRTS` 在主管西裝前插一種，重產素材表；員工輪替數不變，現有的人不換色）
  - 終端機：名字後加「 G」、上衣藍紫
- **為什麼**：jacky 2026-10-29：agy 跟 Claude 長得一樣分不出來；先看預覽，只換上衣不夠清楚，加 G 徽章＋上衣選 C
- **commit**：（本版）
- **issue**：無

## 0.30.3 — 2026-10-29

- **改了什麼**：agy 看守程序（`agy_office.py watch`）續心跳時，把停在「完成」超過 5 秒的 agy 改回「閒置」（`DONE_MS = 5000`，同 `register.tsx` 的 `revertLater`）
- **為什麼**：jacky 2026-10-29 發現 agy 停下來後在辦公室一直顯示完成（綠條＋星星）；Claude 端 Stop 後 5 秒會回閒置，agy 端只有 hook 會改 mode，停下來就沒有 hook 了
- **commit**：（本版）
- **issue**：無

## 0.30.2 — 2026-10-29

- **改了什麼**：agy skill `office` 加一條：`call_mcp_tool` 回「unknown tool」時等約 10 秒重試一次，不要自己從 shell 啟動 `agy_office.py mcp`
- **為什麼**：jacky 2026-10-29 實測（agy 換成 Claude Opus 4.6）：視窗剛開就下指令，第一次 `call_mcp_tool` 回 unknown tool，稍後列工具時它已在清單上——推測外掛 MCP server 在登入後才載入（log 同秒有「Not reloading plugin MCP servers」再登入成功；未能直接證明）。agy 自己用 shell 手動跑 MCP server 繞過，經 PowerShell 管線把中文職稱寫成「???」
- **commit**：（本版）
- **issue**：無

## 0.30.1 — 2026-10-29

- **改了什麼**：agy 的 skill `office` 與送進 agy 的信，寫明確切的 `call_mcp_tool(ServerName="pixel-office_office", ToolName=…, Arguments=…)` 格式，並講明「清單裡看不到也照叫」
- **為什麼**：jacky 2026-10-29 實測：agy 讀了 skill 卻回「沒有 call_mcp_tool」不去試（lazy MCP 工具與 `call_mcp_tool` 都不在它列的工具清單）；指定確切呼叫後 `office_profile` 成功（名牌 research、職稱 查規格）
- **commit**：（本版）
- **issue**：無

## 0.30.0 — 2026-10-29

- **改了什麼**：`agy/` 改成一個 agy 外掛（`plugin.json`、`hooks.json`、`mcp_config.json`、`skills/office/SKILL.md`）
  - agy 有自己的 MCP 工具：`office_profile`（名牌、職稱）、`office_roster`（誰在線）、`office_send`（寄信，寄完照樣等回信 90 秒）；呼叫者的對話 id 取自 `_meta`
  - 預設名牌跟在線 agy 撞名時接對話 id 前 4 碼
  - `install` 改成移除舊版全域 hook＋`agy plugin install`；hook 每次把腳本同步到 `~/.claude/pixel-office/agy/`（Claude 端寄信用固定路徑）；看守改在那裡跑，不佔外掛資料夾
  - 送進 agy 的信改成指示用 `office_send` 回覆；使用者筆記 `docs/agy-寄件協作.md` 改寫安裝與用法
- **為什麼**：jacky 2026-10-29「同名稱的問題」→「給 agy 一個外掛件讓 agy 也可以用 office 的功能」；探測外掛實測見 `docs/designs/agy.md`
- **commit**：（本版）
- **issue**：無

## 0.29.0 — 2026-10-29

- **改了什麼**：agy 寄完信等回信。PostToolUse 看到 agy 跑了 `agy_office.py … send` 就標記；這一輪結束時 Stop hook 每秒看收件夾、最多 90 秒，等到就 `continue` 帶著信，沒等到就停。沒有使用者介入最多自動續跑 5 輪。Stop 的 hook timeout 改 110 秒（要重跑 `install`）
- **為什麼**：jacky 2026-10-29「至少把時間稍微拉長」。agy 回覆 Stop hook 等待中會凍結輸入，所以只在寄過信的輪等，不每輪都等；「需要時由 Claude 啟動 py 點視窗」（模擬按鍵）先不做：要搶前景、Windows Terminal 分頁難定位、會撞上使用者打字
- **commit**：（本版）
- **issue**：無

## 0.28.0 — 2026-10-29

- **改了什麼**：agy 跟 Claude session 互傳訊息（A 案：互動視窗＋收件夾）
  - `agy_office.py send <收件者> <訊息> --from <寄件者>`：收件者是 agy → `agy/inbox/<對話>.jsonl`，hook 在 `PreInvocation`（`injectSteps` userMessage）或 `Stop`（`decision: continue`＋reason）塞進對話；是 Claude → 寫 `commands/<session>.json` 並帶 `from`
  - `takeCommand` 帶 `from` 的命令顯示「📨 <寄件者>：…」而不是 📱（`commandText`），標明不是使用者本人
  - 名單上 agy 那列改寫成怎麼寄給它；新增設計筆記 `docs/designs/agy.md`
- **為什麼**：jacky 2026-10-29「看得到了但為什麼不能跟它說話」；agy 自查確認閒置的互動視窗從外部叫不醒，jacky 選 A（不改用 stream-json 橋接常駐，那是 B 案）
- **commit**：（本版）
- **issue**：無

## 0.27.0 — 2026-10-29

- **改了什麼**：Antigravity CLI（agy）的對話也畫進辦公室（只顯示，不能傳訊）
  - 新增 `agy/agy_office.py`：`install`／`uninstall` 管 `~/.gemini/config/hooks.json` 裡的「pixel-office」一組；`hook` 把 agy 事件轉成 `sessions/agy-<對話>.json`（`kind: "agy"`）；`watch` 背景看守用 presence lock 續心跳
  - `Coworker.kind`、`parseStatus` 帶出 `kind`；名單 ListAgents 欄顯示「Antigravity（不能傳訊）」
- **為什麼**：jacky 2026-10-29 測 Antigravity CLI，問能不能在辦公室看到；探測 hook 實測 Windows 可跑、各事件帶 `conversationId`／`workspacePaths`，presence lock 開著時被鎖
- **commit**：（本版）
- **issue**：無

## 0.26.1 — 2026-10-29

- **改了什麼**：小隊的內容集中到 skill `team` 的新檔 `squad.md`（原本散在 `SKILL.md`「小隊」段、`lead.md` §8、`roles.md` §5）；`SKILL.md` 路由表加一列指過去
- **為什麼**：jacky 2026-10-29 問要不要把小隊拆成另一個 skill、用到才啟用；改用同 skill 內按需讀的檔——效果相同，又不多一份每個 session 都付的 skill 描述（約 100–150 token，估計）
- **commit**：（本版）
- **issue**：無

## 0.26.0 — 2026-10-29

- **改了什麼**：skill `team` 的第 2 層改成「部門主管＋小隊」
  - 第 1 層的員工要另開人時升成部門主管：自己跟使用者商討，研發、測試等從小隊挑、用到才開；登記 `role=主管`＋`team=<上層主管>`，降回時改回員工（`lead.md` §8；§1 第 4 步改指過去）
  - 小隊＝整台電腦共用的角色卡組 `~/.claude/office/squads/<小隊>/`（`squad.md`＋`roles/`），不進 git、複製資料夾就能帶走；外掛不內建，照使用者指定的規則建（`roles.md` §5）
  - 找卡順序：專案 `roles/` 先、小隊後（專案同名卡蓋過小隊）；小隊卡 `reports_to: 部門主管`，專案背景由部門主管派工時帶
- **為什麼**：jacky 2026-10-29：第二層像把 gstack 的員工抓出來（商討、研發、測試），部門主管自己商討；它應該是「這台電腦都使用、可以複製」的系統，可選開研發測試或 PM 採購。名稱「小隊」與三個傾向（專案卡優先、不內建、不進 git）由 jacky 核可
- **commit**：（本版）
- **issue**：無

## 0.25.1 — 2026-10-29

- **改了什麼**：skill `team` 的 `SKILL.md`「在知識庫裡」補一句：vault 卡多「用到才查」「守門腳本」、`collab.md` 有 vault 擴充段、舊 vault 用 `role_cards.py migrate` 搬
- **為什麼**：llm-wiki 1.16.0 把 vault 協作檔搬到 `.claude/office/`（jacky 2026-10-29）
- **commit**：（本版）
- **issue**：無

## 0.25.0 — 2026-10-29

- **改了什麼**：一人多 session 協作搬進 pixel-office
  - 新 skill `team`（`skills/team/`：`SKILL.md`、`roles.md`、`lead.md`、`meet.md`）：分層 0／1／2 骨架、升層（session 提議、使用者說好）與降層、專案資料夾 `<主 repo>/.claude/office/`（`collab.md` 狀態只有主管寫、`roles/` 進 git、`checkpoints/` 只往後加；登記主管時才建）、從規則產生角色（提案表＋「為什麼另開 session」三判準、使用者核可才建卡、建卡跟開人分開）、派工單、回報、開會（自 `wiki-collabteam/meet.md` 搬入）
  - 部門主管（第 2 層）：主管也可以填 `team`，`team` 對到另一位在線主管就是部門主管 —— 不進主管室、坐自己部門那一區第一個位子、那一區的地毯和 TEAM 是他的；底下沒人時坐上一層主管那一區；互相掛不算。`scene.ts` `isDeptLead`、`teamZones`、`seatBosses`、`assignSeats`，手機 `deskRowsNeeded` 同步；名單標「部門主管」
  - 降層提醒：主管底下沒有在線的人滿 20 分鐘，下一則使用者指令附一段 context 給模型（一段沒人的期間只一次），只提醒不自動改
  - 升層時 `office_profile` 的回覆提示照 skill 建資料夾；系統提示加 (6) 指向 skill；家具選單「開會」改 `/pixel-office:team 開會`；README「選裝」改成「要多 session 協作就要裝」
  - 每個 session 都會載入的模型文字（系統提示段、3 個工具說明、降層提醒、skill `team` 描述）改成精簡英文；`主管`／`員工` 值與觸發詞保留中文。估計每 session 約 1,640 → 1,040 tokens（字元數推估；`claude -p` 實量量不出差異）
  - 實測（office測試 session，用完即丟的 repo＋worktree）後補 skill 文字：新建 `collab.md` 也加自己主管列、骨架帶表格分隔列、降層只清「在線」列、主線角色免填理由、`reports_to`／`source` 寫法、規則指名的決策者不建卡
- **為什麼**：jacky 2026-10-29 與 office設計 討論定的：外掛只當輔助（畫面、省 token），不寫死 AIMM／gstack，角色由規則產生；資料夾、升降層、部門主管、檢查點、跟 `wiki-collabteam` 逐步搬的做法逐題定案，降層門檻 20 分鐘。設計稿 `plugins/pixel-office/docs/designs/team.md`
- **commit**：（本版）
- **issue**：無

## 0.24.0 — 2026-10-27

- **改了什麼**：外掛自己跑 ListAgents 登記 ListAgents 名稱（`selfRegister`：`$.tool.check` 是 allow 才 `$.tool.call`，不經模型、不花 tokens）：session 開始 3 秒後一次、每次 `/office` 一次。`/office` 回報結果：登記到的名稱；沒名字的 session（ListAgents 不印「This session is」）提示用 `/rename` 取名；要權限則提示手動登記
- **為什麼**：jacky 2026-10-27：finance（Claude Desktop）沒登記，別的 session 傳訊息找不到它；問 `/office` 能不能自動登記
- **commit**：（本版）
- **issue**：無

## 0.23.2 — 2026-10-27

- **改了什麼**：manifest 的 `<link>` 加 `crossorigin="use-credentials"`，Chrome 抓 manifest 與圖示時帶 Cloudflare Access 的登入 cookie
- **為什麼**：jacky 2026-10-27：換成 PNG 後主畫面還是「J」。Chrome 預設不帶 cookie 抓 manifest，被 Access 302 到登入頁，拿不到圖示；照 finance 看盤台（dash.example.com）已用的做法
- **commit**：（本版）
- **issue**：無

## 0.23.1 — 2026-10-27

- **改了什麼**：手機主畫面圖示改成 PNG（192／512／maskable），圖案是辦公室素材拼的「打電腦的人」，`remote/build_icon.py` 產生；manifest 與頁面改指這些 PNG
- **為什麼**：jacky 2026-10-27：加到主畫面後圖示只有「J」（Android 不吃 SVG 圖示，退成網址字首），選 A 打電腦的人
- **commit**：（本版）
- **issue**：無

## 0.23.0 — 2026-10-27

- **改了什麼**：每輪結束（`turn.complete`，只算主對話）把最後的回覆寫到 `replies/<session>.json`（上限 8000 字，超過截掉）；那一輪是手機命令觸發的就帶上那道命令。手機卡片顯示「最新回覆（幾分鐘前）・回你：📱 …」，保留換行、可捲動，同一則回覆不重畫
- **為什麼**：jacky 2026-10-27：手機下命令後看不到回應，不知道要跟他說什麼；選所有 session 的最新回覆都顯示
- **commit**：（本版）
- **issue**：無

## 0.22.0 — 2026-10-27

- **改了什麼**：手機（只有 2 欄）改成一隊一整排（2 組桌、8 個位子），伺服器依「有 peer 的主管數＋沒 team 的人每 8 人一排」加長畫面，頁面可上下滑；team 框不疊到下一排。手機卡片可以下命令：`POST /command` 寫 `commands/<session>.json`（只收同源 JSON），那個 session 的外掛每秒來拿（`takeCommand`），以使用者自己打的字送出（`$.prompt.submit` `asUser`，前面加 📱），先寫 `<session>.done.json` 再送，重載不重送；10 分鐘沒被收作廢。卡片顯示上一道命令「已送出／已收到／作廢」
- **為什麼**：jacky 2026-10-27：0.21.0 一隊只佔一組桌（我上一輪說「一隊一整排」卻做成一組，做錯）、要能滑動看更多 session；要從手機對 session 下命令，選「當成我打的」
- **commit**：（本版）
- **issue**：無

## 0.21.0 — 2026-10-27

- **改了什麼**：只有 2 欄、又不只一排時（手機直立、窄面板）團隊分區改成一隊一組桌（`zoneUnits`，由上往下、每排從右往左），3 欄以上照舊一隊一欄；同名的人名牌後加 ①②，截字時保住編號（`sameNameNumbers`，Desktop 與手機都有）；手機頁點人跳出卡片（職稱、狀態、工具、等核准的工具、隊伍、ListAgents 名稱、最近錯誤），`/state.json` 多回每個人在圖上的位置
- **為什麼**：jacky 2026-10-27 手機截圖：兩隊只畫出「TEAM office」一框，willy 隊的 r2、test 被擠進去（2 欄扣掉沒 team 的人那欄只剩 1 欄可分）；兩個 `LLM-Wiki-` 分不出來；點不到人
- **commit**：（本版）
- **issue**：無

## 0.20.0 — 2026-10-27

- **改了什麼**：第 3 期手機版第一步（只看）。新增 `remote/server.ts`＋`remote/page.html`：本機 bun 伺服器讀共用資料夾、用同一套 `scene.ts`／`vector.ts` 畫直立辦公室（寬 64 單位、高照螢幕比例），手機頁每秒更新、可加到主畫面（manifest）。經 Cloudflare 的要求要帶 Access 驗過的 owner email，否則 403。session 狀態解析抽成 `hooks/status.ts`（面板與伺服器共用）。伺服器測試 `remote/server.spec.ts` 2 個
- **為什麼**：jacky 2026-10-27 選方案 A（自建 App）。手機 Claude App 實測不會以 `mobile` 畫面接上外掛（`debug-open.json` 只有 terminal／desktop），所以 B 走不通。對外改用 finance 已有的 Cloudflare Tunnel＋Access，不另做 Worker 與密碼
- **commit**：（本版）
- **issue**：無

## 0.19.3 — 2026-10-27

- **改了什麼**：`/office` 回報面板有沒有畫出來（`$.ui.open` 的 `isPlaced`／`reason`）與接著哪些畫面（`$.session.surfaces()`），並寫一份 `~/.claude/pixel-office/debug-open.json`
- **為什麼**：jacky 2026-10-27 在手機（Claude App＋Remote Control）打 `/office`，回「已開啟」卻沒有畫面；原本不看 `$.ui.open` 的結果，查不出原因
- **commit**：（本版）
- **issue**：無

## 0.19.2 — 2026-10-27

- **改了什麼**：Claude Desktop 的 session 不再被當成一次性對話。`session.attach`（非 terminal）或面板在 Desktop／手機畫出來時清掉 `oneshot`／`label` 並重寫狀態檔；`session.start` 當下已有非 terminal 的 surface 也不標。測試 166 → 167
- **為什麼**：jacky 2026-10-27 回報 0.19.0 後 Desktop 的員工都消失。根因：0.19.0 只看 `isInteractive`＝false，但 Desktop 的 session 也走 SDK，一樣是 false（實測三個 Desktop session 的狀態檔都是 `oneshot: true`）；G4 只用 `claude -p` 驗過
- **commit**：（本版）
- **issue**：無

## 0.19.1 — 2026-10-27

- **改了什麼**：走路走到一半換路線不再瞬移。新增 `rejoin`：新路線回到舊起點就原地掉頭；從舊起點出發就先掉頭回座位再走；從舊終點出發就先走完舊路線。`trackMoves`、等核准排隊兩處都改用 `walkTo`。測試 165 → 166（換路線時每格位移不超過 `WALK_SPEED`、核准時掉頭只走回已走的路）
- **為什麼**：jacky 2026-10-27 回報「人物的走動看起來怪怪的有時候會瞬移」。根因：走去櫃台排隊途中就核准（或角色改變），舊的走路被丟掉，新路線從目的地起算，人跳到櫃台再走回來
- **commit**：（本版）
- **issue**：無

## 0.19.0 — 2026-10-27

- **改了什麼**：G4 —— `claude -p` 一次性對話不畫成員工
  - 認得出非互動：`session.start` 的 `isInteractive`＝false → 狀態檔加 `oneshot: true`，`label`＝啟動時的 `--name`（classic `SessionStart`、`source`＝startup 的 `session_title`；2026-10-27 實測 `claude -p --name API-probe-01-1` 拿到原字串）
  - 讀名單時一次性對話不進 `others`：不排座位、不畫、不列入 `/office who`／`office_roster`（最後一行計數）；Desktop 在櫃台右邊（窄面板在檔案櫃右上）畫「⚙ <前綴> ×N」徽章，終端機在按鈕列右邊留一行（Raster 不變）
  - 分組 `oneshotGroups`：`--name` 第一個 `-` 之前；沒帶的歸「一次性」
  - 互動 session 帶 `--name` 的，預設名牌改用它（`launchPlate`：去掉非 ASCII、截 12 字、至少 2 字）；手動設過的不動
  - **修 `sessions/me.json` 垃圾檔**：classic `SessionStart` 比 `session.start` 先跑，那時 session 編號還是預設的 `me`，`session_title` 觸發的 publish 寫出 `me.json`（left:false，會被當成在線的人），真正的狀態檔反而拿不到標題。改成編號還沒拿到時只記下、session.start 拿到編號後再套用
  - 測試 159 → 165：分組與徽章文字、`launchPlate`、名單排除與計數、別的視窗的一次性對話不進 Raster／Svg 員工區且畫出徽章、`-p` 啟動不留 `me.json` 且寫 `oneshot`＋`label`、互動 `--name` 當名牌
- **為什麼**：willy主管辦公室 2026-10-27 需求（`.team/to-office/impl-fwd-willy-105826.md`），jacky 核准；主管 office 信件 office-G4、裁示名牌照 (A)
- **commit**：待補
- **issue**：無

## 0.17.0 — 2026-10-27

- **改了什麼**：G2 —— Desktop 整個面板都是辦公室、家具選單看得清楚且位置固定；終端機 Raster 不變（40 個雜湊照過）
  - 場景高度撐滿面板：`scene.ts` `desktopRows`＝bodyRows×1.25／k（Desktop 一列＝2.5／k 單位），拿掉 80 列上限，只扣核准列；`setSpread` 只在畫 Desktop 時開，多出來的高度平均分到座位群之間與上方，不全堆在走廊（終端機版面照舊）
  - Desktop 拿掉「個人按鈕：…」提示與「夜間模式」按鈕：點牆上任何一扇窗切換（`Hit` 新增 `window`，第一扇 key 沿用 `night`）；舊格式個人按鈕疊在員工區上緣左邊
  - 家具選單：Desktop 改深色不透明底（`#1a1c2c`）＋金色圓角框＋標題列（家具名），選項字指定白色；`menuSize` 把框與標題算進大小
  - 選單位置固定：`menuPlace` 的 others 改成 `menuOthers`（其他可點的家具／窗／柯基＋`VectorScene.fixed` 櫃台與 YOU 牌），不再看走動、排隊的人與寵物
  - 30 人 SVG：面板 ~900px 高（77 列）63,761 字元；112×200 列 112,638 字元，仍在 131072 內
  - 測試 148 → 155：desktopRows 換算、Desktop 只剩場景（無提示、無按鈕列）、點窗切夜間、拉高時座位群分散且終端機版面不變、選單深色有框、選單在任何走動／排隊／寵物位置下都不動、選單不蓋櫃台、112×200 SVG 上限
- **為什麼**：jacky 2026-10-27 Desktop 截圖（`.team/reports/G2-jacky-desktop.png`）；主管 office 信件 office-G2、office-G2b（名牌不改；選單要明顯、位置固定）
- **commit**：待補
- **issue**：無

## 0.16.1 — 2026-10-27

- **改了什麼**：oftest F 期驗收（`.team/reports/F-test.md`）小修；終端機 Raster 不變
  - 選單位置（`vector.ts` `menuPlace`）：依序試家具的右、左、上、下，選單要整個留在家具所在的房間（`Hit.room`：會議室／主管室／員工區），先挑不蓋到其他可點的東西與走動、排隊的人（`VectorScene.avoid`）的那一側；選單寬照字寬算（全形 2 格＋4）。修 G1：48 欄影印機選單原本固定往左退 18 欄，蓋到排隊的人、黑貓、郵筒，現在改開在影印機上方；終端機會議選單不再壓主管室金框
  - 終端機點寵物：toast 照送，另在按鈕列右邊留一行結果約 5 秒（oftest 實機截圖看不到 toast）
  - `CELL_UNITS`、`cellAt`、`menuPlace` 搬到 `vector.ts`（純函式，預覽腳本也能用），`register.tsx` 轉出
  - 測試 144 → 148：40 個情境 × 兩種面板，每件家具的選單都在房間內；48 欄影印機選單不蓋東西；會議選單不跨進主管室；終端機點寵物留一行
- **為什麼**：主管 office 2026-10-27 信件 office-015055
- **commit**：待補
- **issue**：無

## 0.16.0 — 2026-10-27

- **改了什麼**：F 期 —— 點寵物、點家具開選單、寶寶與山雀換像素圖、走路格；終端機 Raster 像素不變（`vector.test.tsx` 40 個雜湊照過）
  - **點寵物**（`register.tsx` `overlay`／`pressPet`）：走動中點 → 貓餵飯、寶寶餵奶、山雀放飛；停著再點 → 換下一隻。底下的「餵／放／換寵物」按鈕（`c`／`b`／`p`）拿掉，`/office pet`、`/office bite` 照舊。點柯基冒愛心（只在 Desktop）
  - **家具選單**：影印機、檔案櫃、郵筒、月曆、販賣機、時鐘、會議桌 7 件，各有預設選單（`MENUS`），選一項走個人按鈕同一套 `runButton` 送 prompt；同時只開一個、有「取消」、沒有快捷鍵；畫面上沒畫的家具沒有選單
  - `buttons.json` 新格式 `{ "object": "printer", "label": "查信", "prompt": "…" }`：同 `object` 整份取代那件家具的預設選單；沒有 `object` 的舊格式照舊畫在底下那排（家具項目不佔那 6 顆名額）；`/office buttons` 分開列兩種；`buttons.example.json` 改示範新格式
  - 疊按鈕：absolute `Box`，場景單位 → 字元格 `CELL_UNITS`（終端機 1×2；Desktop 1×2.5，2026-10-27 Desktop 實測，`office-calib` 0.0.2）；Svg 被縮小時乘「面板欄數／場景寬」。Desktop 用空白 plain 按鈕鋪滿整塊；終端機中心一格 `▾`／`♥`（會蓋掉 Raster 那一格的顯示，Raster 本身的 cells 不變）；終端機寵物換格才重畫面板
  - `vector.ts`：`drawVector` 多回傳 `hits`（每件點得到的東西的框）；走廊多畫一個檔案櫃（素材沒有，照色盤畫），販賣機移到影印桌與櫃台之間、擠不下就不畫
  - 升為主管／設為員工按鈕拿掉（jacky：用不到），改角色用 `/office role`
  - **寶寶、山雀**：`build_sheet.py` 依 Sweetie 16 手繪像素圖（寶寶坐／爬、山雀停／飛）
  - **走路**：5 個人物 × 8 種上衣各多 4 格（正面左右腳、側面左右腳），抬起那隻腳短 1 像素＋1 像素起伏；往左走翻面、上下走維持正面。素材表 256×220 → 256×545，base64 約 3.1 萬字元；最大情境 SVG 65,971 字元（上限 131072）
  - 測試 136 → 144
- **為什麼**：主管 office 2026-10-27 轉 jacky 裁示（信件 office-010229、010741、010853、012052）；點擊位置先用獨立 mod `office-calib` 在 Desktop 實測定案
- **commit**：96612d9
- **issue**：無

## 0.15.1 — 2026-10-27

- **改了什麼**：oftest E 期驗收（`.team/reports/E-test.md`）B1～B4，只動 `vector.ts`，終端機不變
  - B1 會議室下排椅子底端收在房間下緣（原本伸出 1.4 單位：112 欄蓋住時鐘、48 欄伸進門洞）；時鐘改成建築最後畫
  - B2 桌上杯子的杯底移到名牌框上方，不再壓到名牌右端
  - B3 主管都穿西裝但造型不重複：依桌號從名字雜湊那個造型起找沒人用的（max 情境 cc 與主管乙原本撞同一個）
  - B4 寵物改在走動、排隊的人之前畫，窄面板排隊的人在貓前面；貓不改路線 —— 位置是跟 Raster 共用的計算，改了終端機畫面就會變
  - 測試 132 → 136
- **為什麼**：主管 office 轉 oftest 驗收報告，2026-10-27 裁示一起修
- **commit**：7ae7c8c
- **issue**：無

## 0.15.0 — 2026-10-27

- **改了什麼**：Desktop 畫面換成 2dPig「Pixel Office」素材（CC0）；終端機 Raster 一個像素都沒變（`vector.test.tsx` 40 個雜湊照過）
  - 新 `assets/build_sheet.py` → `assets/office-sheet.png`（256×220，原素材表去天空＋5 人物 × 8 種上衣色）與 `hooks/sheet.ts`（base64 約 1.4 萬字元＋裁切框）
  - `vector.ts`：新形狀 `sprite`；SVG 的 `<defs>` 只嵌一次素材表，每個圖素是巢狀 `<svg viewBox>`＋`<use href="#S">`（2026-10-27 用 Edge 以 `<img>` 開實測：`<use>` 引用 `<image>`、翻面、`image-rendering:pixelated` 都有效）
  - 長相：會議室與主管室白色後牆＋窗戶、月曆、國旗；藍磚地板；隔間＝素材灰隔板＋橘桌（人在桌後，桌子擋下半身）；會議長桌兩端照比例、中段拉長；走廊販賣機、影印桌、紅色垃圾桶當郵筒、櫃台橘桌
  - 人物：5 個造型依名字雜湊固定分配，再依名字換上衣顏色（不用橘、黃，會跟膚色糊在一起）；主管一律深藍西裝。素材沒有動畫格 → 走路、打字上下輕跳 1 個素材像素
  - 狀態泡泡、問號、紅牌、冷汗、閃光、名牌照舊向量畫；圓頭小人的眼睛表情（思考眼睛往上、眨眼）沒了，閒著改成頭旁打瞌睡的 z
  - 寵物：橘貓換素材黑貓（往右走翻面、走路輕跳）；主管室右下角趴一隻柯基（只在 Desktop，不是可切換的寵物）；寶寶、鳥照舊向量
  - 時鐘：員工區看得到的那面牆（會議室門與隔牆之間）掛數字鐘，`register.tsx` 傳現在時間（本機時區）；放不下（48 欄）就不掛
  - 團隊地毯、TEAM 牌、櫃台 YOU、核准按鈕不變
  - SVG 最大 48,278 字元（2026-10-27 實測 max-112-7，含素材表；上限 131072），測試加 < 80000 斷言
- **為什麼**：jacky 嫌 Desktop 向量畫面醜；主管 office 2026-10-27 指派 E 期換皮
- **commit**：ea50ee4
- **issue**：無

## 0.14.1 — 2026-10-26

- **改了什麼**：Desktop 向量畫面的重疊瑕疵（oftest D 期驗收第 4 節，7 類）
  - 名牌、TEAM 牌、+N 改畫在最上層（夜間也在暗幕之上），字帶描邊（深字白邊、金字深棕邊）—— 修好文件圖示壓字尾、通知紅牌蓋 TEAM 牌、貓蓋排隊名牌、被咬的人蓋自己名牌
  - 主管思考泡泡、問號、紅牌改畫在頭的右側，不再蓋到主管名牌
  - 坐不下的主管 +N 從名牌拆出來，變成桌角一顆小徽章；名牌放不下先縮字（最小 1.5）再截字，窄面板「★主管乙」完整
  - 會議室上排名牌貼牆放不下就放到人下面
  - `scenarios.ts` 的 max 情境改帶開會座位（參加者改成閒著的人，會議室真的有人）；Raster 鎖的 8 個 max hash 用 0.13.2（9fe6804）的 scene.ts 重算，終端機畫法沒動
  - SVG 最大約 4.9 萬字元（2026-10-26 實測，上限 131072）
- **為什麼**：主管 office 轉 oftest 驗收報告
- **commit**：de022bd
- **issue**：無

## 0.14.0 — 2026-10-26

- **改了什麼**：Desktop 辦公室改畫向量（設計稿第 2 期）
  - 新 `hooks/vector.ts`：吃跟 `drawScene` 同一份 crew、座位、SceneOptions，輸出形狀清單（圓角矩形、圓、橢圓、路徑、文字），純資料不依賴 `$`；`vectorSvg` 轉成 SVG（磁磚用 `<pattern>`，夜間蓋暗幕、螢幕與問號畫在暗幕上）
  - 人物：圓頭＋兩眼，依 mode 換表情 —— thinking 眼睛往上＋泡泡、error 冒汗發抖、done 跳一下＋閃光、waiting 頭上問號、idle 8 格眨一次眼、typing 手動、reading 拿紙、blocked 紅牌
  - 名牌、門牌（會議室／主管室）、TEAM 牌可中文，依顯示寬度截字（全形算 2）
  - Desktop（Svg）改用向量；終端機（Raster）的 `drawScene`＋`encode` 不動，新測試用 40 個情境的 hash 鎖住跟 0.13.2 逐位元相同
  - SVG 大小（2026-10-26 實測）：最大情境 112×80、30 人＋貓＋紙飛機＋開會＋排隊約 4.6 萬字元（點陣版 8.0 萬），上限 131072
  - 新 `hooks/scenarios.ts`（測試與截圖共用的情境）；`scene.ts` 只多 export 常數與配色
  - 沒做：支援圖片的終端機（`Image` 元素）、眼睛看向游標 —— 設計稿列為之後
- **為什麼**：設計稿第 2 期；點陣在 Desktop 放大後糊、名牌不能寫中文
- **commit**：6ee166f
- **issue**：無

## 0.13.3 — 2026-10-26

- **改了什麼**：辦公室核准保留、預設關閉
  - 審核端開關 `/office approve on｜off`（存 `$.store`，重開記得；預設 off）；狀態檔多一欄 `approve`（開著面板且核准開啟才為 true）。請求端只在有人 `office && approve` 時送單，否則 PermissionRequest 直接 `next(e)`
  - 關著時面板不顯示「審」與 Allow／Deny；開著時面板頂端常駐「核准已開啟（/office approve off 關閉）」
  - 排隊走去櫃台改看 `mode === 'waiting'`（依 since 排序），不再靠核准單 —— 核准關著也照常排隊
  - Allow 按鈕冷卻中「Allow（等一秒）」、可按「Allow（可以按）」同寬，Deny 不再左移（oftest 回報）
  - README 指令表與「點人核准」節更新；`/office` 說明加 `approve on|off`
- **為什麼**：jacky 2026-10-26 最終裁示 B（保留辦公室核准、預設關閉），細節是主管 office 轉達
- **commit**：c1ec1ca
- **issue**：無

## 0.13.2 — 2026-10-26

- **改了什麼**：點人核准的等待放進 hook 的 10 秒預算內
  - 等待上限改成 `next.budget.remainingMs − 1500 ms`（`approvalWindow`；剩不到 2 秒就不送單，沒有計時時上限 120 秒），單與狀態檔都帶 `deadline`（絕對時間），到期自己清成墓碑、回 `next(e)`
  - 聽 `next.signal`：中止時睡眠立刻醒、清單、結束迴圈
  - 面板：核准區移到最上方，展開時顯示「剩 N 秒」、每秒重畫；過了 deadline 就收起、不給按（到點自動重畫，不等下一輪 refresh）；`decide()` 寫決定前再檢查 deadline；`parseApproval` 以 deadline 判斷過期（沒有 deadline 的舊單當不存在）
  - `/office who` 第一行：「🟡🟡 等你核准…：<名牌>（工具，剩 N 秒）」
- **為什麼**：oftest 2026-10-26 實測 `classic.PermissionRequest` 的 hook 預算固定 10 秒（`HookBudget.ms`），超過就改由終端機問但 hook 還在背景跑 → 單一直顯示 waiting，使用者按 Allow 寫得出決定卻不會被採用（以為放行了其實沒有）。修法是主管 office 裁示
- **commit**：9fe6804
- **issue**：無

## 0.13.1 — 2026-10-26

- **改了什麼**：核准決定綁指令內容
  - 決定檔多帶 `textHash`（面板展開時看到的全文的 SHA-256）；等的那方用自己手上的指令算 hash，四項（session、toolUseId、nonce、textHash）全對才採用，不符丟棄＋log
  - 面板按下時重讀單，全文跟展開時不同就不送；單上的 text 變了也重新展開
  - README 新增「點人核准」節，寫明限制：決定檔是本機共用檔，防誤按與配錯，不防本機惡意程式；同時更新桌數門檻與分區規則的舊說明
- **為什麼**：主管 office 2026-10-26 審 dbc5c81：approvals 檔任何本機程式都能改，同一張單（toolUseId＋nonce 不變）的 text 被換成無害字樣時，使用者看到的跟實際放行的會不同
- **commit**：77933aa
- **issue**：無

## 0.13.0 — 2026-10-26

- **改了什麼**：控制塔第 1 期「點人核准」—— 開著辦公室面板的視窗可以替別的 session 按 Allow／Deny
  - 請求端：`tool.check` 判 ask 時記下 toolUseId；`classic.PermissionRequest`（沒有 tool_use_id）用 2 秒內 tool＋input 完全相同、剛好一筆的 ask 配對，配不上就不接手。auto、bypass 類模式、subagent、host 代答、沒有人開辦公室 → 直接交回終端機
  - 送單 `~/.claude/pixel-office/approvals/<session>.json`（含隨機 nonce），每 300 ms 讀 `decisions/<session>.json`；session＋toolUseId＋nonce 全對才採用，不符丟棄並記一行 log；壞檔、逾時 120 秒、終端機先按（PostToolUse／PostToolUseFailure／PermissionDenied／tool.call 結束）→ 不回答。只回 allow／deny，從不送 updatedPermissions
  - 處理完兩個檔都覆寫成墓碑 `{"state":"done"}`（`$.fs` 不能刪檔）；開機先清自己的殘檔；逾時的一律當不存在
  - 面板：「🟡 等你核准：審 <名牌>」按鈕 → 展開全文＋Allow／Deny／收起。Allow 展開後 1 秒才按得下去，單被換成新的一筆就重新展開、冷卻重算；全文超過 1500 字或 20 行只給 Deny 與「回終端機按」；Allow／Deny 不給 hotkey。決定檔只有面板按鈕會寫，沒有任何模型工具能寫
  - 畫面：等核准的人拿著紙走到櫃台排隊（窄面板排大門口），結案後走回座位；名單標「辦公室面板可審」
  - 分區：最左一欄只在有人分不到區時才保留（主管 office 裁示），60～80 欄兩位主管各帶 peer 時有兩區
- **為什麼**：控制塔設計稿第 1 期；安全底線 8 條與冷卻、2 秒、不給 hotkey 是主管 office 2026-10-26 裁示
- **commit**：dbc5c81
- **issue**：無

## 0.12.1 — 2026-10-26

- **改了什麼**：多主管畫面在實機寬度（50～80 欄）看得到
  - 小主管桌 10→8 寬、間距 12→9，往左排到主管室牆邊（盆栽在最後一張桌壓到時讓位）：≥60 欄就有 2 張、≥80 欄 3 張（原本 84／112）
  - peer 分區不再依賴有沒有桌子：坐不下的主管排在有桌的後面，他的 peer 照樣有一區與 TEAM 牌（分區數仍受欄數限制：最左一欄留給沒有 team 的人）
  - 櫃台貼下牆、矮一格（4 列）：走底部走廊去影印機／檔案櫃／郵筒的人不再壓到櫃台
- **為什麼**：oftest B 期驗收（實機面板 50～80 欄看不到第 2 張桌；跑腿的人壓到櫃台上緣），修法是主管 office 2026-10-26 裁示
- **commit**：e8c47be
- **issue**：無

## 0.12.0 — 2026-10-26

- **改了什麼**：控制塔第 0 期畫面 —— 多主管、各主管 peer 區、櫃台
  - 主管室：一位主管照舊坐 L 型大桌；兩位以上換 10 寬小桌，依寬度最多 3 張（第 0 張站位與大桌相同，人數變了不起身）；坐不下的不畫，最後一張桌名牌加 `+N`（不再被排去員工座位）
  - peer 區：`teamZones` 每位有 peer 在線的主管一欄（最右起），地毯金／藍／綠、各掛「TEAM <名牌>」，最左一欄留給沒有 team 的人；一位主管時行為不變
  - 櫃台：大門右邊、下方外牆標 `YOU`，`counterSpot()` 給第 1 期排隊用；窄面板放不下不畫
  - 設計稿 `docs/designs/control-tower.md` 進 repo，第 0 期標已實作
- **為什麼**：控制塔設計稿第 0 期（jacky 2026-10-26 加入多主管；核准一律走到使用者的櫃台）
- **commit**：d1f4ce3
- **issue**：無

## 0.11.1 — 2026-10-26

- **改了什麼**：名單「等輸入／剛完成」也附「上次出錯 N 分前」；沒名稱者的位址改用 code 格式 `to=uds:…`，系統提示 (3) 提醒照抄（兩個反斜線）；`plugins/*/tsconfig.json`（引擎載入 inline mod 時產生）加進 .gitignore
- **為什麼**：oftest A 期驗收（`.team/reports/A-test.md`）：idle／done 提早 return，出錯後停下來等人時看不到錯誤；模型抄位址掉一個反斜線 → ENOINBOX no-key
- **commit**：待補
- **issue**：無

## 0.11.0 — 2026-10-26

- **改了什麼**：控制塔 A 期 —— 名單（`office_roster`、`/office who`）資訊細分
  - 「目前」欄：「🟡 等核准 N 秒」與「等輸入（N 分）」分開（狀態檔新增 `since`）；出錯時存錯誤第一行（最多 80 字，`lastError`），名單顯示，之後 10 分鐘內標「上次出錯 N 分前」
  - 職稱自動帶：沒職稱時，使用者自己打的指令（composer／bridge，不含 slash 指令與 peer 訊息）以 classic hook 的 `session_title`（有的話）或指令前 16 字帶入，名單標「(自動)」；自動帶的放超過 30 分鐘再來新指令才換。手動設的永遠不蓋，但超過 30 分鐘沒更新又來新指令時標「（N 分前設）」並在「目前」欄附最新指令
  - 回信位址：每個 session 發布自己的 `uds:<CLAUDE_CODE_MESSAGING_SOCKET>`（`addr`）；沒有 ListAgents 名稱時名單顯示「SendMessage 用 to=uds:…」；寄到位址也畫得出紙飛機
  - 系統提示 (2) 加一句「名單顯示你的職稱過期時，請更新 title」
- **為什麼**：控制塔設計稿（`plugins/pixel-office/docs/designs/control-tower.md`）A 期；手動 title 不蓋、改為過期標示是主管 office 2026-10-26 裁示
- **commit**：待補
- **issue**：無

## 未發版（0.10.5 之後，併入 0.11.0）

- **改了什麼**：山雀加一支渲染層測試（連續 8 格白色像素數必須相同）
- **為什麼**：使用者截圖回報跳起來頭還是被切掉。實測程式正確，使用者看到的是 1–2 天前開的 session 載入的舊版 —— plugin 在 session 啟動時載入記憶體，在跑的視窗不會重讀
- **commit**：`ae18a60`
- **issue**：無

## 0.10.5 — 2026-10-08

- **改了什麼**：開會點名改用 ref 比對；山雀跳躍改成整隻位移
- **為什麼**：agent 名稱與名牌都不唯一（實測兩個 session 同名、四個名牌同為 `user`），點名會抓錯人；跳躍原本是裁掉頂端列來假裝上移，切掉的正是頭
- **commit**：`722f986`
- **issue**：無

## 0.10.4 — 2026-10-08

- **改了什麼**：`office_roster` 加 ref 欄，撞名時直接給可貼的定址字串
- **為什麼**：同名 session 時 `SendMessage` 必須帶 `[ref]`，原本得再跑一次 `ListAgents`
- **commit**：`99fb0d0`
- **issue**：無

## 0.10.3 — 2026-10-07

- **改了什麼**：銀喉長尾山雀改回側面，羽色照圖鑑
- **為什麼**：使用者覺得斜前方看起來奇怪，要求先查北海道シマエナガ照片再上色
- **commit**：`cf8406d`
- **issue**：無

## 0.10.2 — 2026-10-07

- **改了什麼**：山雀照使用者給的照片重畫（斜前方視角）
- **為什麼**：使用者貼照片要求
- **commit**：`dc68a45`
- **issue**：無

## 0.10.1 — 2026-10-07

- **改了什麼**：山雀改成全白
- **為什麼**：使用者：「山雀是全白的」
- **commit**：`1baceaf`
- **issue**：無

## 0.10.0 — 2026-10-07

- **改了什麼**：新增可切換的寵物銀喉長尾山雀（貓 → 寶寶 → 山雀）
- **為什麼**：使用者要求「多加一個可以切換的寵物」
- **commit**：`714e53c`
- **issue**：無

> 0.10.0 之前尚未補記。要查就看 `git log -p -- plugins/pixel-office/.claude-plugin/plugin.json`。
