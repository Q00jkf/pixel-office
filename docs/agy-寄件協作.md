# Claude Code ↔ Antigravity CLI 寄件協作

讓 Claude Code 的 session 和 Antigravity CLI（agy）的對話互相寄信：Claude 可以交代 agy 一件事，agy 做完回報；agy 也可以問 Claude。兩邊都出現在像素辦公室，看得到誰在做什麼。

> 2026-10-29 在 Windows 11 實測（pixel-office 0.30.0、agy 用 gemini-3.8-flash-high）。macOS／Linux 沒測過。

## 先講清楚：兩邊都用一般互動視窗

- Claude Code：照常開 `claude`。
- agy：照常在終端機打 `agy` 開互動視窗。**不要用 `agy -p`**——`-p` 每次都是全新對話（光開場就約 7k token）、不記得前面在做什麼，而且沒人能按權限詢問，agy 要寄信時會被自動拒絕。
- 這套是「信箱」模式：信放著，等對方下次動起來時拿。你一直看得到兩邊的視窗、隨時可以插話。

## 需要什麼

| 項目 | 說明 |
|---|---|
| Claude Code | 裝 pixel-office 外掛 0.30.0 以上 |
| Antigravity CLI | 能在終端機打 `agy`，而且登入過 |
| Python 3 | Windows：終端機打 `python` 叫得到。Mac：系統的 `python3`（0.65.0 起 install 會把外掛裡的 `python` 換成跑 install 的那個 python3 的完整路徑，不用另外設定；不能用虛擬環境裡的 python；Windows 上 python 的路徑不能有空白，有的話 install 會拒絕） |

## 安裝（一次）

**1. Claude Code 裝外掛**（在 Claude Code 裡打）：

```
/plugin marketplace add Q00jkf/pixel-office
/plugin install pixel-office@pixel-office
```

重開 Claude Code，打 `/office` 看得到辦公室就成功。

**2. 給 agy 裝它那一半**（先**關掉所有 agy 視窗**，再在 PowerShell 跑；`<版本>` 換成你裝的版本，例如 `0.30.0`）：

```powershell
python "$HOME\.claude\plugins\cache\pixel-office\pixel-office\<版本>\agy\agy_office.py" install
```

它會用 `agy plugin install` 裝一個叫 `pixel-office` 的 agy 外掛，裡面有：
- **四個工具**給 agy 用：`office_profile`（登記名牌、職稱、主管）、`office_roster`（看誰在線）、`office_send`（寄信）、`office_takeover`（接手角色卡，0.61.0）
- **hook**：把 agy 的狀態畫進辦公室、收信、寄完信等回覆
- **skill**：教 agy 這套怎麼用

> 🔁 外掛升版後，關掉所有 agy 視窗、重跑一次 `install`（agy 安裝時是整份複製，開著的 agy 會佔住舊檔換不掉）。
> 為什麼要自己跑：這一步改的是 agy 的設定，Claude Code 的 auto 模式會擋下「在外掛外面留常駐設定」的動作，所以由你本人跑。

### Mac（0.65.0 起）

Mac 上的 agy 跟著 **Gemini.app** 裝好（`/Applications/Gemini.app/Contents/Helpers/agy`），不用另外裝。照下面一行一行打（「終端機」app 裡）：

1. 先**結束 Gemini.app**（在 Gemini.app 按 ⌘Q），也關掉所有 agy 視窗。開著的話 agy 會佔住外掛資料夾，裝不上。
2. 第一次用 agy CLI 要先登入一次（已經登入過就跳過）：

   ```bash
   /Applications/Gemini.app/Contents/Helpers/agy
   ```

   照畫面選 Google 登入；登入好打 `/exit` 離開。
3. 裝辦公室的 agy 外掛（`0.65.0` 換成你裝的版本）：

   ```bash
   python3 ~/.claude/plugins/cache/pixel-office/pixel-office/0.65.0/agy/agy_office.py install
   ```

   成功會印三行：用了哪個 python（`Python for hooks/MCP: …`）、外掛複製到哪（`Plugin copied to: ~/.claude/pixel-office/agy/plugin`）、`agy plugin install: OK`。
   印「virtual environment」就是用到虛擬環境的 python：改打 `/usr/bin/python3 ~/.claude/plugins/…/agy_office.py install`。
4. 重新打開 Gemini.app。

> 🔁 **每次升級辦公室後都要重跑第 1、3 步**：外掛是複製一份裝進 agy（`~/.gemini/config/plugins/pixel-office`），不會跟著辦公室更新。沒重跑時，狀態卡上會寫「agy 外掛是舊版」。
> 🔁 **升級或移除 Python 以後也要重跑第 3 步**（0.65.1）：install 把跑它的那個 python3 的完整路徑寫進外掛（例：`/Library/Frameworks/Python.framework/Versions/3.15/bin/python3`），Python 升級或移除後那個路徑就不在了，agy 的 hook 會全部靜靜失效、辦公室看不到 agy。伺服器發現這種情況時，手機頂端和 agy 的狀態卡會寫「agy 外掛用的 Python 不見了：請重跑 install」。
> `~/.claude/pixel-office/agy/plugin` 是安裝用的那份，agy 自己另有一份，刪了不影響使用（下次 install 會重建；刪了以後伺服器就看不出 Python 不見了，要等重跑 install）。

**Gemini.app 裡的對話**也會進辦公室：名牌是 `gemini` 加對話編號前 4 碼（例如 `gemini7f3a`），後面標「・App」。它在 App 裡，辦公室不能打斷或解雇；傳話它下一輪才看得到。

**agy 叫辦公室工具時可能會先問你**（「Allow calling this tool?」）：選 1 是只允許這次，選 3 是以後都允許這個工具。從辦公室招聘的 agy 不會問（招聘時只對那段對話放行辦公室自己的四個工具）。

**3. 確認**：開一個 agy 視窗問它任何一句話，再到 Claude Code 打 `/office who`——名單上會多一個人，標著「Antigravity」。預設名牌是工作資料夾名的英數字部分（在 `C:\Users\amy` 開的就是 `amy`；同資料夾開第二個會自動接對話 id 前 4 碼）。

## 怎麼用

### 給 agy 取名字

在 agy 說：「在辦公室登記名字叫 research，職稱查規格」。它會用 `office_profile`，名單上就換成你取的名字。名牌只能 1～12 個英文字母或數字，不能跟別人重複。

### 從手機招聘、叫角色（0.64.5，只有 Windows）

手機頁「招聘新員工」的「誰來做」選 **agy**，或「從角色卡挑」清單上「誰來開」選 agy：電腦上開一個跑 agy 的視窗（`open_role.py --agent agy`）。名牌（英數字 12 字內的名字）、職稱、主管、座位事先登記好，agy 第一個動作後就照這些進辦公室。

- 先只能當員工或行政（不能當主管）；會花 Google 的用量。
- 手機不能替它按允許、換模型、打斷，只能傳話；要允許請到電腦上的 agy 視窗按。
- 沒交代第一件工作的，要等你在 agy 視窗打字才進辦公室；座位保留 30 分鐘。

### Claude 交代 agy

在 Claude Code 說：「寄信給 agy 的 `<名牌>`，請它 …」。Claude 會照辦公室名單上寫的指令寄出。

然後**到 agy 視窗打任何一句話**（例如「看信」）——agy 閒著時叫不醒，它下次動起來才會收到。信上標明「來自另一個 AI session，不是使用者本人」。

### agy 問 Claude（會自己等回覆）

在 agy 說：「寄信問 `<Claude 的名稱>` …，等它回覆」。

1. agy 用 `office_send` 寄出（第一次可能跳權限詢問，按允許）
2. Claude 那邊幾秒內收到（顯示「📨 <名牌>（Antigravity，不是使用者本人）：…」），處理後回信
3. agy 這一輪結束時會**轉圈最多 90 秒等回信**，等到就自己接著處理，不用你再打字

等待中 agy 不能打字；不想等就按 Esc。沒等到也沒關係，信留在信箱，你下次在 agy 打字時一起收到。

### Claude 那邊寄信用的指令

Claude 用外掛的 `office_send` 工具寄（0.64.3 起；名單上寫的就是它），你不用記。沒有這個工具的舊版、或你要自己手動寄（PowerShell）：

```powershell
python "$HOME\.claude\pixel-office\agy\agy_office.py" send --from <自己的名稱> <收件者> "<訊息>"
```

## 會發生什麼、不會發生什麼

| 情況 | 行為 |
|---|---|
| agy 閒著、Claude 寄信來 | 不會自動醒；你在 agy 打下一句話時才收到 |
| agy 寄信後等回覆 | 最多等 90 秒；這段時間 agy 轉圈、不能打字 |
| agy 一般使用（沒寄信） | 跟沒裝一樣，一輪結束立刻能打字 |
| 兩個 AI 一直互回 | 沒有你介入時最多自動續跑 5 輪就停（防燒 token） |
| agy 關掉 | 約 5 秒後從辦公室消失 |
| 隱私 | 不存你在 agy 打的字，只記狀態（思考中、打字、完成） |

## 省 token 的提醒

- 每封信會讓收件的那一方多跑一輪，那一輪照樣要送整段對話給模型。偶爾交代、問進度很划算；來回幾十次就會吃額度。
- agy 的額度分組計算（Gemini 一組、Claude/GPT 一組，各自每週上限）。Gemini 快用完時可以把 agy 換成另一組模型。

## 移除

```powershell
python "$HOME\.claude\pixel-office\agy\agy_office.py" uninstall
```

移除 agy 外掛 `pixel-office`；`~/.claude/pixel-office/agy/` 留著，要刪自己刪。

## 出問題時

| 症狀 | 看哪裡 |
|---|---|
| `install` 說外掛資料夾被佔用 | 還有 agy 視窗開著 → 全部關掉再跑 |
| 辦公室看不到 agy | agy 有沒有問過至少一句話（剛開、還沒問的看不到）；`agy plugin list` 有沒有 `pixel-office (enabled)` |
| agy 說沒有 office 工具 | 工具是「延遲載入」的，agy 要透過 `call_mcp_tool` 呼叫（server 名 `pixel-office_office`）；叫它看自己 system prompt 的 MCP 區段 |
| agy 寄信被拒 | 你用了 `agy -p`（沒人能按允許）→ 改用互動視窗 |
| 外掛升版後行為沒變 | 關掉所有 agy、重跑 `install` |
| 升級或移除 Python 以後看不到 agy；手機寫「agy 外掛用的 Python 不見了」 | 關掉所有 agy、用現在的 `python3` 重跑 `install` |

設計與實測紀錄：`docs/designs/agy.md`。
