---
name: team
description: "Multi-session collaboration: calling or opening a role's session, manager/staff layers, role cards from a rule set, squads, takeover, checkpoints, dispatch, peer reports, closing sessions, meetings. Use before opening any new Claude window for a person/role, or when a peer session messages you. Triggers: 叫 X 來, 開 X, 找做 Y 的人, 幫我開一個…的人, 把 X 關掉, 收到回報, 當主管, 升層, 降層, 小隊, 角色卡, 接手, 派工, 開會, 請裁示, 存檢查點, collab.md; call/open/close someone, bring X in."
---

# team：一人多 session 協作

外掛的角色是**輔助**：把現況畫出來、讓每個 session 少讀東西。**不內建任何方法**——要照 AIMM、gstack 或專案自己的流程，由使用者指定規則來源，讀完提案、使用者核可才建角色。
**按需讀一份，不要全部載入。**

| 你現在的情境 | 讀 |
|---|---|
| 「叫 X 來」「開 X」「找做 Y 的人」：叫人或開某角色的視窗 | `roles.md` §5 |
| 「照 <規則> 設角色」、建角色卡、「你是 <角色>，接手」、存檢查點 | `roles.md` |
| 要不要多開人（升層）、當主管、收到 peer 回報／佔用申請／BLOCKED、派工、關 peer 的 session、降層提醒、「大家在幹嘛」 | `lead.md` |
| 開會、收到 `📋 開會`、主持人送來「請裁示：」 | `meet.md` |
| 升部門主管、開小隊成員、建小隊（第 2 層） | `squad.md` |

## 分層（外掛只管骨架，各層內容由規則產生）

| 層 | 長相 | 辦公室登記 |
|---|---|---|
| 0 | 一個 session 自己做完 | 員工 |
| 1 | 主管開 session，一件事一條線（審查、測試另開） | 主管＋peer 掛 `team=<主管>` |
| 2 | 第 1 層的員工升成**部門主管**，自己商討，從整台電腦共用的**小隊**挑人用到才開（`squad.md`） | 部門主管＝`role=主管`＋`team=<上層主管>`；小隊成員掛 `team=<部門主管>` |

- **升層**：session 判斷要多開人時**提議**，使用者說好才登記成主管（`lead.md` §1）。
- **降層**：主管（含部門主管）底下沒有在線的人滿 20 分鐘，外掛會在下一則指令附提醒；**問使用者**，只是暫時關視窗就照舊。外掛不自動改。

## 協作目錄 `<office>`

**有人登記成主管時才建**（第 0 層用不到）。`<主 repo>`：git repo 取 `git rev-parse --path-format=absolute --git-common-dir` 的上一層（所有 worktree 寫回同一處）；不是 git repo（`rev-parse` 失敗，環境資訊寫什麼不算）就是目前資料夾。

`<office>` 怎麼定：
1. 讀 `~/.claude/office/projects.json`（`{"<主 repo 絕對路徑>": "<目錄>"}`；目錄可相對 `<主 repo>` 或絕對）。比對 key 不分大小寫、`\` 與 `/` 視為相同。有這個專案 → 用它。設定在＝使用者同意 AI 讀寫這個目錄，就算它在專案「平常不讀」的區裡；只碰 `<office>` 底下，同一區的其他檔照專案規則不讀不搜。
2. 沒有 → `<主 repo>/.claude/office/`。
3. **寫不進去**（權限或守門腳本擋下；用 shell 寫被擋就先改用檔案工具，檔案工具也不行才算）→ 不重試、不自己換地方，問使用者：「這裡寫不進去，協作紀錄要放哪？」（專案裡若有給 AI 寫的區，例如 `_extras/`，可建議 `_extras/office`；專案還在建置、要交給別人的，建議指到團隊自己的地方，那一區可能交付前要清空，office 不會替你清）。答案寫進 `projects.json`（沒有就建），再寫到新位置。
4. 換了位置、舊的 `.claude/office/` 還有 `roles/`、`checkpoints/` → 問使用者要不要搬，不自動搬。

建資料夾、寫 `<office>` 與 `projects.json` 一律用檔案工具（Write／Edit；Write 會自己建資料夾），不用 shell 的 `mkdir`、`echo >`：有些專案只放行檔案工具寫入。

```
<office>/
├─ .gitignore            ← 兩行：collab.md、checkpoints/
├─ collab.md             ← 狀態：誰在線、負責什麼、佔用、待裁示。只有主管寫
├─ roles/<角色>.md        ← 角色定義，進 git。使用者核可才建、才改
└─ checkpoints/<角色>.md  ← 檢查點，只往後加；持有該角色的 session 自己寫
```

🔴 **一個檔只有一個寫的人**：多 session 改同一檔沒有鎖，後存檔無聲覆蓋先存檔。`collab.md` 只有主管寫（多位主管各寫自己那列）；別人用 `SendMessage` 回報，由主管登記。

## 在知識庫（llm-wiki vault）裡

照常用本 skill；vault 才有的規則（受控紀錄的禁止事項、`_README.md` 歸屬、`hot.md`／`log.md`）在 llm-wiki 的 `wiki-collabteam`，**那份是補充，不取代這份**。vault 的卡多「用到才查」「守門腳本」兩段，`collab.md` 多幾段擴充；舊 vault 的 `wiki/meta/coordination.md`、`wiki/meta/roles/` 用 `role_cards.py migrate` 搬過來。

## 共通前提

- `SendMessage` 是 deferred tool，先 `ToolSearch("select:SendMessage")`；收件者＝`ListAgents` 上的名稱，或對方的職稱（角色名）。
- 對方不在線：外掛把信存進辦公室信箱（回覆會寫 saved it to its mailbox），對方以同名或同職稱上線時由對方的外掛送進它的對話，24 小時內有效——不用重送。回覆沒說存了（同名多人、被拒）才寫 `peer-reply-<自己的名稱>.md` 到專案根目錄，請使用者轉交。
- 開新 session 由使用者決定（多花 token 是他的成本）；未經允許不開 subagent。
- `office_roster` 一次給每個人的名牌、職稱、主管／員工、ListAgents 名稱、正在做什麼——**先看它，不要逐張讀角色卡**。名單是即時畫面，權責以 `collab.md` 為準。
- **不替其他 session 打字**：傳話一律走 `SendMessage`／`office_send`（收件夾），不對別人的視窗 `tmux send-keys`、不 attach 進去打字。唯讀看畫面（`capture-pane`）可以，對話內容不帶進紀錄。**唯一的例外：辦公室叫醒 tmux 裡閒著的 agy，只打固定一句**——伺服器看到收件夾有新訊息，而且那位是辦公室招進 tmux 的 agy、真的閒著（狀態閒著超過 3 秒、畫面最下面是 `? for shortcuts`、輸入框空、沒在轉圈、不在確認畫面或捲動模式、10 秒內沒人在那個視窗按鍵、60 秒內沒叫過），才在它的輸入框打程式寫死的「（辦公室）收件夾有新訊息，請照收件夾的內容處理」＋Enter；傳話內容照舊由 agy 的 hook 從收件夾塞進對話。這是伺服器自己做的，session 不要自己仿照去打字。

## 本機呼叫辦公室伺服器（手機版，0.63.56 起要金鑰）

在電腦上用 curl 打辦公室伺服器（`http://127.0.0.1:8767`，第二間辦公室看它的 `remote*.json` 的 port）時，要帶本機金鑰：

```
po() { curl -s -H @<(printf 'X-PO-Key: %s' "$(cat ~/.claude/pixel-office/local-key)") "$@"; }
po http://127.0.0.1:8767/state.json
po -X POST -H 'content-type: application/json' \
  -d '{"id":"<session id>","text":"<要說的話>"}' http://127.0.0.1:8767/command
```

（`-H @<(…)` 讓金鑰不出現在指令列：`ps` 和辦公室的存取紀錄只看得到 `/dev/fd/…`。不要寫成 `-H "X-PO-Key: $(cat …)"`。）

Windows（Git Bash 的 curl 讀不到 `<(…)`）改用 Python，金鑰一樣不上指令列；第二個參數是 POST 的 JSON，不給就是 GET：

```
po() { python -I -c "import os,sys,urllib.request as u,urllib.error as e;sys.stdout.reconfigure(encoding='utf-8');k=open(os.path.expanduser('~/.claude/pixel-office/local-key')).read().strip();d=sys.argv[2].encode() if len(sys.argv)>2 else None;r=u.Request(sys.argv[1],data=d,headers={'X-PO-Key':k,'content-type':'application/json'})
try: print(u.build_opener(u.ProxyHandler({})).open(r).read().decode('utf-8'))
except e.HTTPError as x: print(x.code,x.read().decode('utf-8'))" "$@"; }
po http://127.0.0.1:8767/state.json
po http://127.0.0.1:8767/command '{"id":"<session id>","text":"<要說的話>"}'
```

- 金鑰由伺服器第一次啟動時產生（`~/.claude/pixel-office/local-key`，Mac／Linux 權限 600；Windows 沒有這種權限，不檢查）。不要貼進對話、檔案、commit 或 issue；不要改它的權限（太寬伺服器就不用它，本機呼叫全部回 401）。
- 沒帶金鑰回 401「還沒登入…」。使用者要用這台電腦的瀏覽器看：請他跑 `python <pixel-office>/scripts/open_office.py`（一次性登入連結，0.64.1），不要把金鑰給瀏覽器。瀏覽器登入（cookie）只在 127.0.0.1 網址、本機連線算數，而且不能按允許、選項、換權限、自動允許、換模型和投入程度（0.66.0）。
- 帶金鑰能打的端點：頁面、程式、圖以外的端點都收本機金鑰（`remote/gate.ts` 的 `gate`）。其中 `/approve`（按允許）、`/stuck`（替新員工按確認畫面）、`/perm`（換模式）、`/auto-allow`（自動允許）、`/model`、`/effort`（換模型、投入程度）用金鑰時**只收本機連線**（127.0.0.1／::1，`KEY_LOOPBACK_ONLY`）：從別台轉進來的回 403。手機頁（JWT）不受這條限制。
- 存取紀錄（`~/.claude/pixel-office/access-log.jsonl`：時間、端點、身分、來源程序，不記內容）：寫入（POST 等）每次都記，讀同一組 10 分鐘記一筆（`accessShouldLog`）；測試埠沒帶身分的請求（via `dev`）和頁面、程式、圖這類公開檔（via `open`）不記。`/approve`、`/stuck`、`/perm`、`/auto-allow`、`/model`、`/effort`、`/hire`、`/summon`、`/helper`，以及 `/tables` 的刪桌、改桌，另外標成高風險（`risk: high`，`HIGH_RISK`）。
- 招人（`POST /hire`，0.65.6 起；使用者 2026-11-27「電腦也要能招自動模式」）：
  - **沒帶 `perm` 就是手動模式**（`default`），不會自動略過允許。
  - 要自動就明講 `"perm": "auto"`，例：`po -X POST -H 'content-type: application/json' -d '{"name":"<名牌>","perm":"auto","task":"<交代>"}' http://127.0.0.1:8767/hire`。Codex 加 `"agent":"codex"`，一樣用 `"perm":"auto"`。
  - 帶金鑰只能選 `default`、`plan`、`read-only`、`auto`；`acceptEdits`、`bypassPermissions` 回 403（要使用者在手機上招）。
  - **agy 不吃 `perm` 這一欄**：agy 自不自動看 Gemini 的全機設定（`~/.gemini/config/config.json` 的 `permissionPreset`），招聘時指定不了。
  - 用金鑰招、招聘時和現在都是 auto 的人，狀態卡多一行「電腦招的・自動模式」（名牌不加記號；agy 不顯示）。存取紀錄的 `/hire` 那筆記 `agent`、`perm`、`name`，不記交代內容。
- 測試埠（8781／8782）用 `PO_DEV=1 PO_PORT=8782 bun remote/server.ts` 開，可以不帶金鑰；其他埠設了 `PO_DEV` 也不理。
