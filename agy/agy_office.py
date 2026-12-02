"""Antigravity CLI（agy）↔ 像素辦公室。這個資料夾本身就是一個 agy 外掛（plugin.json、hooks.json、mcp_config.json、skills/）。

用法：
  python3 agy_office.py install    移除舊版全域 hook，把這個資料夾複製到 ~/.claude/pixel-office/agy/plugin/、
                                   指令裡的 python 換成跑 install 的直譯器（絕對路徑），再 `agy plugin install` 那份（要先關掉所有 agy 視窗）。
                                   可以重複跑（覆蓋那份）；每次升級辦公室後要重跑
  python3 agy_office.py uninstall  `agy plugin uninstall pixel-office`＋刪掉那份複製＋移除舊版全域 hook
  python3 agy_office.py send [--from <寄件者>] <收件者> <訊息>   Claude 端 0.64.3 起由外掛的 office_send 工具代跑，沒有那個工具時才手動跑（agy 自己用 MCP 工具 office_send）
                                   收件者是 agy → 收件夾，agy 下次動作時塞進對話（閒著的：辦公室招進 tmux 的由伺服器叫醒，其他叫不醒）
                                   收件者是 Claude session → commands/<session>.json，對方外掛每秒來拿
  python agy_office.py hook <事件>  agy 的 hooks.json 呼叫：寫狀態檔、收信、寄完等回信
  python agy_office.py mcp         agy 的 mcp_config.json 呼叫：stdio MCP server（office_profile／office_roster／office_send）
  python agy_office.py watch       背景看守：agy 的 presence lock 還鎖著就續心跳，放掉就標離開

🔴 hook 失敗（exit 非 0）會中斷 agy 那一輪：hook 模式的每一步都吞例外、一律 exit 0。
不存 lastUserInput（使用者打的話）。實測與設計：pixel-office 的 docs/designs/agy.md。
"""
import json
import os
import re
import shutil
import subprocess
import sys
import time
import uuid
from pathlib import Path

HOME = Path.home()
SESSIONS = HOME / ".claude" / "pixel-office" / "sessions"
COMMANDS = HOME / ".claude" / "pixel-office" / "commands"
DATA = HOME / ".claude" / "pixel-office" / "agy"  # 收件夾、等回信標記、看守 pid；也放一份腳本給 Claude 端跑 send
CLI = DATA / "agy_office.py"
INBOX = DATA / "inbox"
AWAIT = DATA / "awaiting"
PRESENCE = HOME / ".gemini" / "antigravity-cli" / "presence"
LEGACY_HOOKS = HOME / ".gemini" / "config" / "hooks.json"  # 0.27～0.29 寫在這裡的全域 hook
PLUGIN = "pixel-office"
STALE_MS = 20000  # 同 hooks/status.ts
BEAT = 5          # 看守多久續一次心跳（秒）；辦公室 20 秒沒心跳就當離開
IDLE_EXIT = 60    # 沒有 agy 在線這麼久，看守自己結束
DONE_MS = 5000    # 「完成」顯示多久後改回閒置（同 hooks/register.tsx revertLater 5000）
WAIT_S = 90       # 寄過信的那一輪，Stop 最多等回信幾秒（等待中 agy 轉圈、不能打字，Esc 可中斷）；hooks.json 的 Stop timeout 要比它長
MAX_CHAIN = 5     # 沒有使用者介入時，最多自動續跑幾輪（防兩個 AI 無限互回）
READ_TOOLS = re.compile(r"view|read|list|grep|search|find|glob|fetch|browser_get", re.I)
SENT = re.compile(r"agy_office\.py\S*\s+send\s")  # agy 用 shell 跑 send（舊寫法）也算寄過信
NAME_OK = re.compile(r"^[A-Za-z0-9]{1,12}$")       # 同辦公室名牌規則
PLUGIN_COPY = DATA / "plugin"  # install 複製外掛到這裡（指令換成絕對路徑的直譯器）再 agy plugin install 這份
MAC_AGY = Path("/Applications/Gemini.app/Contents/Helpers/agy")  # Gemini.app 內附的 agy（PATH 沒有時用）
# Gemini App 的對話沒有 CLI 的 presence lock（在 antigravity-cli/ 底下）：最後一次 hook 後這麼久沒動靜就當離開（0.65.0，顧問 ② 條件 3）
APP_IDLE_MS = 10 * 60000
NO_UPDATE = {"AGY_CLI_DISABLE_AUTO_UPDATE": "1"}  # 辦公室自己啟動的 agy 一律不自動更新（使用者自己開的照常）


def plugin_version(folder: Path = Path(__file__).resolve().parent) -> str:
    """這份外掛的版號（plugin.json 的 version）；伺服器拿它跟 repo 比，舊了在狀態卡提醒重跑 install"""
    return str(load(folder / "plugin.json").get("version") or "")


def surface(d: dict, env=os.environ) -> str:
    """app＝Gemini App 裡的對話（沒有工作區、或環境變數有 AGY_ENABLE_HUB，2026-11-26 實測），cli＝終端機的 agy"""
    return "app" if not (d.get("workspacePaths") or []) or "AGY_ENABLE_HUB" in env else "cli"


def status_file(cid: str) -> Path:
    return SESSIONS / f"agy-{cid}.json"


def load(p: Path) -> dict:
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return {}


def save(p: Path, s: dict) -> None:
    tmp = p.with_suffix(f".{os.getpid()}.tmp")
    tmp.write_text(json.dumps(s, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, p)


def now_ms() -> int:
    return int(time.time() * 1000)


def live_crew() -> list:
    now = now_ms()
    out = []
    for p in SESSIONS.glob("*.json"):
        s = load(p)
        if s and not s.get("left") and isinstance(s.get("updatedAt"), (int, float)) and now - s["updatedAt"] < STALE_MS:
            out.append(s)
    return out


def plate(workspaces: list, cid: str, app: bool = False) -> str:
    """預設名牌：工作資料夾名的英數字（最多 12 字）；跟在線的 agy 撞名就接對話 id 前 4 碼。
    Gemini App 的對話沒有工作資料夾：gemini 加對話 id 前 4 碼（使用者 2026-11-26 決定 gemini-＋4 碼，11-27 同意不帶連字號；辦公室名牌最多 10 字、名牌規則只收英數字，
    所以不帶連字號：gemini7f3a；不用 cwd，App 的 cwd 可能是 / 或家目錄）。撞名改用 gem＋前 7 碼（一樣 10 字）"""
    short = re.sub(r"[^A-Za-z0-9]", "", cid)
    taken = lambda n: any(s.get("name") == n and s.get("id") != f"agy-{cid}" for s in live_crew())
    if app:
        base = f"gemini{short[:4] or 'app'}"
        return f"gem{short[:7]}" if taken(base) and len(short) > 4 else base
    base = re.sub(r"[^A-Za-z0-9]", "", Path(str(workspaces[0])).name if workspaces else "")[:12] or "agy"
    if taken(base):
        base = base[:8] + short[:4]
    return base


def state(event: str, d: dict) -> tuple:
    """事件 → (mode, tool)"""
    if event in ("SessionStart", "PreInvocation"):
        return "thinking", ""
    if event == "PostInvocation":
        return "typing", ""
    if event == "PostToolUse":
        tc = d.get("toolCall") or {}
        name = str(tc.get("name", ""))
        if name == "call_mcp_tool":
            name = str((tc.get("args") or {}).get("ToolName") or name)
        if d.get("error"):
            return "error", name
        return ("reading" if READ_TOOLS.search(name) else "typing"), name
    if event == "Stop":
        return ("error" if d.get("error") else "done"), ""
    return "idle", ""


def locked(cid: str) -> bool:
    """agy 開著這個對話時會鎖住 presence/<cid>.lock"""
    p = PRESENCE / f"{cid}.lock"
    if not p.exists():
        return False
    try:
        import msvcrt
        fd = os.open(p, os.O_RDWR)
        try:
            msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
            msvcrt.locking(fd, msvcrt.LK_UNLCK, 1)
            return False
        except OSError:
            return True
        finally:
            os.close(fd)
    except ImportError:
        import fcntl
        with open(p, "rb+") as f:
            try:
                fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
                fcntl.flock(f, fcntl.LOCK_UN)
                return False
            except OSError:
                return True
    except OSError:
        return False


def sync_cli() -> None:
    """把自己複製一份到 DATA：Claude 端寄信用固定路徑，agy 外掛升版也跟上"""
    me = Path(__file__).resolve()
    try:
        if me == CLI.resolve():
            return
        if CLI.exists() and CLI.stat().st_size == me.stat().st_size and CLI.stat().st_mtime >= me.stat().st_mtime:
            return
        DATA.mkdir(parents=True, exist_ok=True)
        shutil.copy2(me, CLI)
    except OSError:
        pass


def ensure_watch() -> None:
    pidf = DATA / "watch.pid"
    try:
        if pidf.exists() and time.time() - pidf.stat().st_mtime < BEAT * 3:
            return  # 看守還在跳
    except OSError:
        pass
    flags = 0
    if os.name == "nt":
        flags = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.CREATE_NO_WINDOW
    exe = sys.executable.replace("python.exe", "pythonw.exe") if os.name == "nt" else sys.executable
    if not Path(exe).exists():
        exe = sys.executable
    # 跑 DATA 那份、工作目錄放 DATA：看守若佔著外掛資料夾，agy plugin install 會換不掉
    script = CLI if CLI.exists() else Path(__file__).resolve()
    subprocess.Popen([exe, str(script), "watch"], cwd=str(DATA), creationflags=flags,
                     stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=True)


# ---------------------------------------------------------------- 寄信

def deliver(to: str, text: str, frm: str) -> str:
    """寄一封信；成功回說明，失敗丟 ValueError"""
    want = re.sub(r"\s*\[[0-9a-f]+\]$", "", to.strip())
    crew = live_crew()
    hits = [s for s in crew if want in (s.get("agent"), s.get("name"), s.get("id"))]
    if len(hits) != 1:
        names = ", ".join(f"{s.get('name')} ({s.get('agent') or s.get('kind') or '—'})" for s in crew)
        raise ValueError(f"No unique recipient \"{to}\" ({len(hits)} matches). Online: {names or 'nobody'}")
    text = text.strip()
    if not text or len(text) > 4000:
        raise ValueError("Message is empty or too long (max 4000 characters)")
    s = hits[0]
    if s.get("kind") == "agy":
        INBOX.mkdir(parents=True, exist_ok=True)
        with open(INBOX / f"{str(s['id'])[len('agy-'):]}.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps({"from": frm, "text": text, "at": now_ms()}, ensure_ascii=False) + "\n")
        return f"Put in {s.get('name')}'s inbox: delivered on its next action (the user types, or its current turn ends); an idle agy hired into the office tmux is woken by the office server when it is running; other idle agy wait for their next action"
    COMMANDS.mkdir(parents=True, exist_ok=True)
    reply = f"python \"{CLI}\" send {frm} \"<reply>\" --from <your ListAgents name>"
    enqueue_command(str(s["id"]), {
        "nonce": uuid.uuid4().hex, "at": now_ms(), "from": f"{frm} (Antigravity, not the user)",
        "text": f"{text}\n(Reply with {reply}; the sender waits about 90 s for a reply, after that it arrives on its next action)"})
    return f"Sent to {s.get('agent') or s.get('name')}: its plugin picks it up every second; discarded if not picked up in 10 minutes"


def enqueue_command(cid: str, item: dict) -> str:
    """commands/<id>.json 是佇列（0.63.17，複驗 D；跟 remote/server.ts enqueueCommand 同一套）：拿掉收過的、過期的，新的接在後面。
    寫的人共用一把鎖（0.63.22，最後複驗第 1 項）：commands/<id>.lock 資料夾，搶到才寫，5 秒以上的當成留下來的清掉。
    滿 20 則丟 ValueError（不靜默丟舊的）"""
    COMMANDS.mkdir(parents=True, exist_ok=True)
    lock = COMMANDS / f"{cid}.lock"
    got = False
    for _ in range(40):
        try:
            lock.mkdir()
            got = True
            break
        except FileExistsError:
            try:
                if time.time() - lock.stat().st_mtime > 5:
                    shutil.rmtree(lock, ignore_errors=True)
                    continue
            except OSError:
                pass
            time.sleep(0.05)
    if not got:
        raise ValueError("The recipient's inbox is busy, try again shortly")
    try:
        f = COMMANDS / f"{cid}.json"
        c, d = load(f), load(COMMANDS / f"{cid}.done.json")
        done = set(x for x in (d.get("nonces") or []) if isinstance(x, str)) | {d.get("nonce")}
        items = c.get("items") if isinstance(c.get("items"), list) else ([{k: c[k] for k in ("nonce", "text", "at", "from") if k in c}] if isinstance(c.get("nonce"), str) else [])
        now = int(time.time() * 1000)
        keep = [i for i in items if isinstance(i, dict) and i.get("nonce") not in done and now - (i.get("at") or 0) < 10 * 60 * 1000]
        if len(keep) >= 20:
            raise ValueError(f"The recipient still has {len(keep)} unread messages; wait for it to catch up before sending more")
        save(f, {**item, "items": keep + [item]})
        return item["nonce"]
    finally:
        shutil.rmtree(lock, ignore_errors=True)


def take_mail(cid: str) -> str:
    """收件夾整份拿走（先改名再讀，不跟同時寄進來的搶）→ 給 agy 看的一段文字；沒信回空字串"""
    box = INBOX / f"{cid}.jsonl"
    if not box.exists():
        return ""
    taking = box.with_suffix(f".{os.getpid()}.taking")
    os.replace(box, taking)
    lines = []
    for ln in taking.read_text(encoding="utf-8").splitlines():
        try:
            m = json.loads(ln)
        except Exception:
            continue
        if m.get("src") == "phone":  # 使用者從手機面板傳來的（remote/server.ts deliverAgy）：是使用者本人，不是別的 AI，也沒有對象可回信
            lines.append(f"📱 Message from the user, sent from the pixel-office phone panel: {m.get('text', '')}\n"
                         "Answer in your normal reply; the user reads it on the phone panel.")
            continue
        frm = m.get("from") or "unsigned"
        lines.append(f"📨 Pixel office message from {frm} (another AI session, not the user): {m.get('text', '')}\n"
                     f"To reply, call call_mcp_tool(ServerName=\"pixel-office_office\", ToolName=\"office_send\", Arguments={{\"to\": \"{frm}\", \"text\": \"<reply>\"}}) (call it even if it is not in your tool list).")
    taking.unlink(missing_ok=True)
    return "\n\n".join(lines)


def mark_awaiting(cid: str) -> None:
    """這一輪寄過信：一輪結束時等回信"""
    AWAIT.mkdir(parents=True, exist_ok=True)
    (AWAIT / cid).touch()


def wait_reply(cid: str) -> str:
    """這一輪寄過信才等：最多 WAIT_S 秒、每秒看收件夾。
    <cid>＝這一輪寄過信（用一次就刪）；<cid>.n＝這一串已自動續跑幾輪，沒等到或續跑滿 MAX_CHAIN 就歸零"""
    armed, count = AWAIT / cid, AWAIT / f"{cid}.n"
    if not armed.exists():
        count.unlink(missing_ok=True)  # 這一輪沒寄信＝一串結束
        return ""
    armed.unlink(missing_ok=True)
    try:
        n = int(count.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        n = 0
    if n < MAX_CHAIN:
        end = time.time() + WAIT_S
        while time.time() < end:
            time.sleep(1)
            mail = take_mail(cid)
            if mail:
                count.write_text(str(n + 1), encoding="utf-8")
                return mail
    count.unlink(missing_ok=True)
    return ""


# ---------------------------------------------------------------- hook

def apply_preset(s: dict, cid: str):
    """手機招聘、叫角色開的 agy（0.64.5）：open_role.py --agent agy 把預先登記寫在 PO_PRESET 指的檔，這個視窗第一個對話開場時套用一次就刪掉
    （同 Claude 的 presets/<id>.json；agy 開之前不知道對話 id，所以靠環境變數，hook 會繼承 agy 的環境，2026-11-27 實測）。
    launch＝伺服器釘座位用的暫代 id（agp-<8 碼>），上線後伺服器照它把座位換到 agy-<對話 id>。
    回登記檔的路徑：呼叫的人存好狀態檔才刪（先刪再存的話，hook 中途被砍＝登記丟了，2026-11-27 實測名牌變成預設的）"""
    f = os.environ.get("PO_PRESET")
    if not f or s.get("id"):
        return None
    pre = load(Path(f))
    if not pre:
        return None
    name = str(pre.get("name") or "")
    if NAME_OK.match(name) and not any(c.get("name") == name and c.get("id") != f"agy-{cid}" for c in live_crew()):
        s["name"] = name
    if pre.get("title"):
        s.update(title=str(pre["title"])[:16], titleAuto=False, titleAt=now_ms())
    for k in ("agent", "team", "launch"):
        if pre.get(k):
            s[k] = str(pre[k])[:64]
    if pre.get("role") in ("staff", "manager"):
        s["role"] = pre["role"]
    return Path(f)


def hook(event: str) -> None:
    out = {"decision": "stop"} if event == "Stop" else {}
    try:
        sync_cli()
        d = json.loads(sys.stdin.buffer.read().decode("utf-8", "replace") or "{}")
        cid = str(d.get("conversationId") or "")
        if cid and event == "PreInvocation":
            mail = take_mail(cid)
            if mail:
                out = {"injectSteps": [{"userMessage": mail}]}
        elif cid and event == "Stop":
            mail = take_mail(cid) or wait_reply(cid)
            if mail:  # 一輪剛結束：不停，帶著信再跑一輪
                out = {"decision": "continue", "reason": mail}
        elif cid and event == "PostToolUse" and SENT.search(str(((d.get("toolCall") or {}).get("args") or {}).get("CommandLine", ""))):
            mark_awaiting(cid)
        if cid:
            SESSIONS.mkdir(parents=True, exist_ok=True)
            p = status_file(cid)
            s = load(p)
            used = apply_preset(s, cid)
            if event == "PreInvocation" or (event == "Stop" and out.get("decision") != "continue"):  # 帶著同事的回信續跑＝同一輪，不算結束
                ask_turn(cid, event)
            if event == "PreInvocation":
                note = cp_note(s)
                if note:
                    out = {"injectSteps": [*out.get("injectSteps", []), {"userMessage": note}]}
            now = now_ms()
            mode, tool = state(event, d)
            if event == "PostToolUse" and s.get("cpFile") and "office_" not in tool:  # 接手、登記、報到不算做事
                s["cpWorked"] = True
            ws = d.get("workspacePaths") or []
            cwd = str(d.get("cwd") or "")
            if cwd in ws:  # 帶 --add-dir 時 workspacePaths 第一個可能是加進來的資料夾（2026-11-26 實測）：工作資料夾（cwd）放前面
                ws = [cwd] + [w for w in ws if w != cwd]
            surf = surface(d)
            s.pop("leftIdle", None)  # App 逾時被標離開的同一段對話回來：同一個人、同一個座位（顧問 ② 條件 1）
            tp = d.get("transcriptPath")
            s.update({
                "id": f"agy-{cid}", "kind": "agy", "role": s.get("role", "staff"),
                "name": s.get("name") or plate(ws, cid, surf == "app"),
                # App 的預設職稱＝名牌（gemini7f3a 這種）：辦公室的名牌顯示職稱，寫「Gemini App」每段 App 對話都會同名；是 App 由小標「App」看
                "title": s.get("title") or (s.get("name") or plate(ws, cid, True) if surf == "app" else Path(str(ws[0])).name[:16] if ws else "Antigravity"),
                "titleAuto": s.get("titleAuto", True),
                "mode": mode, "tool": tool, "updatedAt": now, "hookAt": now, "left": False,
                "surface": surf,
                "pid": os.getppid(),  # hook 是 agy 的子程序：記 agy 本身，伺服器沿 ppid 找 tmux pane（招聘的 agy）
                "pluginVersion": plugin_version(),
                **({"cwd": str(ws[0])} if ws else {}),  # office_takeover 沒給 cwd 時用
                **({"transcriptPath": tp} if isinstance(tp, str) and tp else {}),  # 完整對話；伺服器只認 ~/.gemini 底下的 transcript(_full).jsonl
            })
            if s.get("modeWas") != mode:
                s["since"] = now
            s["modeWas"] = mode
            err = d.get("error")
            if err:
                s["lastError"] = {"text": str(err).splitlines()[0][:80], "at": now}
            save(p, s)
            if used:
                used.unlink(missing_ok=True)
            ensure_watch()
    except Exception:
        pass
    sys.stdout.write(json.dumps(out))
    sys.stdout.flush()


# ---------------------------------------------------------------- MCP server（stdio，每行一則 JSON-RPC）

# 接手角色：說明寫明什麼時候用，不靠 skill 觸發（2026-11-14 實測：只說「接手」時 Codex 不讀也不存檢查點）。codex_office.py 有同一段
TAKEOVER_TOOL = {
    "name": "office_takeover",
    "description": "Use FIRST when the user says \"你是 <role>，接手\" / \"you are <role>, take over\" (a pixel-office role card). "
                   "Returns the role card, the previous holder's last checkpoint, the team status, and the steps to follow "
                   "(register with office_profile, report to the manager with office_send, append a checkpoint). "
                   "role: the role name the user said. cwd: your working folder (absolute).",
    "inputSchema": {"type": "object", "properties": {"role": {"type": "string"}, "cwd": {"type": "string"}}, "required": ["role"]}}


def find_script(name: str):
    """Claude 那半的 scripts/<name>：Codex／agy 外掛只複製自己的資料夾。先找同一個 repo，再找 Claude 外掛快取裡版號最大的"""
    here = Path(__file__).resolve().parent.parent / "scripts" / name
    if here.is_file():
        return here

    def ver(p):
        try:
            return tuple(int(x) for x in p.parent.parent.name.split("."))
        except ValueError:
            return ()
    hits = sorted((HOME / ".claude" / "plugins" / "cache" / "pixel-office" / "pixel-office").glob(f"*/scripts/{name}"), key=ver)
    return hits[-1] if hits else None


def run_takeover(kind: str, office_id: str, me: str, a: dict) -> str:
    role = str(a.get("role") or "").strip()
    if not role:
        raise ValueError("role is required: the role name the user said")
    script = find_script("takeover.py")
    if not script:
        raise ValueError("Claude Code's pixel-office plugin (scripts/takeover.py) is not on this computer: install it to use role cards")
    r = subprocess.run([sys.executable, str(script), role, "--kind", kind, "--as", me, "--id", office_id, "--cwd", str(a.get("cwd") or os.getcwd())],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60, env={**os.environ, "PYTHONIOENCODING": "utf-8"})
    if "--kind" in r.stderr and "unrecognized" in r.stderr:
        raise ValueError(f"{script} is too old for {kind} (needs pixel-office 0.61.0+): ask the user to update the Claude Code plugin")
    return (r.stdout + ("\n" + r.stderr if r.stderr.strip() else "")).strip() or f"takeover.py exited {r.returncode} with no output"


CP_REMIND_MS = 60 * 60000  # 跟 register.tsx 一樣：持有角色、做了事、一小時沒存 → 下一輪提醒一次


def hold_role(p: Path, out: str) -> None:
    """office_takeover 接成了：記下檢查點檔與起算時間，hook 照這個提醒（第 2 層卡沒有第 5 步＝不提醒；有 STOP＝沒接）"""
    m = re.search(r"^5\. .*?在 (.+?\.md) 檔尾", out.split("# 接手後要做的")[-1], re.M)  # 只看最後那段：卡與檢查點內文不算
    s = load(p)
    if m and not re.search("^STOP：", out, re.M):
        s.update({"cpFile": m.group(1), "cpBase": now_ms(), "cpWorked": False, "cpNoted": False})
    else:  # 沒接成、第 2 層卡：先前接的角色也不再提醒
        for k in ("cpFile", "cpBase", "cpWorked", "cpNoted"):
            s.pop(k, None)
    save(p, s)


def cp_note(s: dict) -> str:
    """每則指令前：檔案比起算時間新＝剛存過，重新起算；做過事、滿一小時、這段沒提醒過 → 回提醒（會改 s，呼叫的人負責存）"""
    try:  # 出錯不能連累同一輪的收信
        f = s.get("cpFile")
        if not f:
            return ""
        try:
            m = int(os.path.getmtime(f) * 1000)
        except OSError:
            m = 0
        if m > int(s.get("cpBase") or 0):
            s.update({"cpBase": m, "cpWorked": False, "cpNoted": False})
        if s.get("cpWorked") and not s.get("cpNoted") and now_ms() - int(s.get("cpBase") or 0) >= CP_REMIND_MS:
            s["cpNoted"] = True
            return (f"Pixel office: you hold a role and have not saved a checkpoint for an hour. At a good stopping point append one entry "
                    f"to {f} (## YYYY-MM-DD HH:mm <you> / - 做完： / - 卡在： / - 下一步：).")
    except Exception:
        pass
    return ""


# ---------------------------------------------------------------- office_ask（0.67.0）：「摘要＋一個問題＋1～3 顆按鈕」放到辦公室（同 hooks/register.tsx askPlan）

ASKS = HOME / ".claude" / "pixel-office" / "asks"
ASK_MAX = {"summary": 300, "question": 120, "option": 20, "options": 3}
ASK_TOOL = {"name": "office_ask",
            "description": "Post a question for the user on the pixel office (phone and desktop panel) as a card with buttons. Call it at the end of a turn "
                           "when you need the user to decide something before you can go on: summary = two or three sentences on what you did and where you "
                           "are stuck; question = one question; options = 1-3 short answers (max 20 characters each), your recommendation first. Then end "
                           "your turn: the user taps a button (its label comes back as their next message) or types something else. Not for reporting that "
                           "work is done, not for permission prompts. Write the question in your reply too.",
            "inputSchema": {"type": "object", "properties": {
                "summary": {"type": "string"}, "question": {"type": "string"},
                "options": {"type": "array", "items": {"type": "string"}, "minItems": 1, "maxItems": 3}}, "required": ["question", "options"]}}


def ask_card(a: dict, now: int) -> dict:
    """驗參數、組卡片；不對就 ValueError（訊息給模型看）"""
    one = lambda x: re.sub(r"\s+", " ", x).strip() if isinstance(x, str) else ""
    q = one(a.get("question"))
    summary = re.sub(r"\n{3,}", "\n\n", a.get("summary").strip()) if isinstance(a.get("summary"), str) else ""
    raw = a.get("options") if isinstance(a.get("options"), list) else []
    opts = list(dict.fromkeys(o for o in (one(x) for x in raw) if o))
    if not q:
        raise ValueError("question is required: one question for the user, ending with a question mark.")
    if len(q) > ASK_MAX["question"]:
        raise ValueError(f"question is too long ({len(q)} > {ASK_MAX['question']} characters): ask one short question; put the background in summary.")
    if len(summary) > ASK_MAX["summary"]:
        raise ValueError(f"summary is too long ({len(summary)} > {ASK_MAX['summary']} characters): two or three sentences.")
    if not 1 <= len(opts) <= ASK_MAX["options"] or len(raw) > ASK_MAX["options"]:
        raise ValueError(f"options: give 1 to {ASK_MAX['options']} short answers (the first is your recommendation); the user can still type anything else.")
    for o in opts:
        if len(o) > ASK_MAX["option"]:
            raise ValueError(f"option \"{o[:30]}…\" is too long (max {ASK_MAX['option']} characters): each option is a button label.")
    return {"askId": f"{now:x}{uuid.uuid4().hex[:6]}", "summary": summary, "question": q, "options": opts, "at": now}


def ask_turn(cid: str, event: str) -> None:
    """agy 沒有「使用者送出」的事件（PreInvocation 每次叫模型都有）：一輪結束（Stop）時在卡上記 ended，
    之後第一個 PreInvocation＝新的一輪（使用者回了、或手機傳話被它收進來）→ 問題卡收掉"""
    f = ASKS / f"agy-{cid}.json"
    try:
        card = json.loads(f.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return
    if event == "Stop" and not card.get("ended"):
        card["ended"] = now_ms()
        save(f, card)
    elif event == "PreInvocation" and card.get("ended"):
        f.unlink(missing_ok=True)


def tool_ask(sid: str, a: dict) -> str:
    card = ask_card(a, now_ms())
    ASKS.mkdir(parents=True, exist_ok=True)
    save(ASKS / f"agy-{sid}.json", card)
    return ("The question is on the pixel office (phone and panel) with buttons. End your turn now; the user's answer arrives as their "
            "next message (a button sends its label as text).")


TOOLS = [
    {"name": "office_profile",
     "description": "Set your nameplate, job title and/or manager in the pixel office (shown to every Claude/agy session). "
                    "name: 1-12 ASCII letters/digits. title: what you are working on, max 16 chars, Chinese OK. "
                    "team: an online manager's ListAgents name from office_roster (you sit in its team; offline or unknown names are refused); off to leave.",
     "inputSchema": {"type": "object", "properties": {"name": {"type": "string"}, "title": {"type": "string"}, "team": {"type": "string"}}}},
    TAKEOVER_TOOL,
    {"name": "office_roster",
     "description": "List everyone online in the pixel office: nameplate, title, kind (Claude/agy), what they are doing. Use it to find who to message.",
     "inputSchema": {"type": "object", "properties": {}}},
    {"name": "office_send",
     "description": "Send a message to another session in the pixel office (Claude Code or another agy). to: their nameplate or ListAgents name from office_roster. "
                    "After sending, this turn waits up to 90 s for a reply at its end.",
     "inputSchema": {"type": "object", "properties": {"to": {"type": "string"}, "text": {"type": "string"}}, "required": ["to", "text"]}},
    ASK_TOOL,
]


def resolve_team(team: str, crew: list) -> str:
    """主管只能掛現在在線的主管（0.64.10，jacky 11-28「只能用當前存在的主管」）：ListAgents 名稱、名牌、名字完全相同 → 回他的 ListAgents 名稱；
    都不同但只有一位在線主管的 ListAgents 名稱或名字包含它（「GUANGUAN」→「接手GUANGUAN主管位置」）→ 也認他；對不到 → ValueError（不存）"""
    t = re.sub(r"\s*\[[0-9a-f]+\]$", "", team.strip(), flags=re.I)
    bosses = [c for c in crew if c.get("role") == "manager" and c.get("agent")]
    for c in bosses:
        if t in (c.get("agent"), c.get("name"), c.get("plate")):
            return c["agent"]
    part = [c for c in bosses if t and (t in str(c.get("agent")) or t in str(c.get("name") or ""))]
    if len(part) == 1:
        return part[0]["agent"]
    names = ", ".join(sorted({c["agent"] for c in bosses})) or "none"
    raise ValueError(f"No online manager is named {t}; team was not changed. Online managers (ListAgents names): {names}. "
                     "Use one of them exactly (a manager must be online to join their team)")


def tool_profile(cid: str, a: dict) -> str:
    p = status_file(cid)
    s = load(p)
    if not s:
        raise ValueError("The office has no status for you yet (let this conversation run one turn first)")
    name, title = a.get("name"), a.get("title")
    if name is not None:
        name = str(name).strip()
        if not NAME_OK.match(name):
            raise ValueError("Nameplate must be 1–12 letters or digits")
        if any(c.get("name") == name and c.get("id") != s["id"] for c in live_crew()):
            raise ValueError(f"Nameplate {name} is taken, pick another")
        s["name"] = name
    if title is not None:
        s.update(title=str(title).strip()[:16], titleAuto=False, titleAt=now_ms())
    team = a.get("team")
    if team is not None:  # 掛到主管底下（Claude 的 office_profile 同一欄）；off 或空字串拿掉
        team = str(team).strip()
        if team.lower() in ("", "off"):
            s.pop("team", None)
        else:
            s["team"] = resolve_team(team, [c for c in live_crew() if c.get("id") != s["id"]])[:64]
    save(p, s)
    return f"Registered: nameplate {s.get('name')}, title {s.get('title')}, team {s.get('team') or '—'}"


def tool_takeover(cid: str, a: dict) -> str:
    s = load(status_file(cid))
    out = run_takeover("agy", f"agy-{cid}", s.get("name") or "agy", {**a, "cwd": a.get("cwd") or s.get("cwd")})
    hold_role(status_file(cid), out)
    return out


def tool_roster() -> str:
    rows = ["| Name | Title | Kind | Send to | Now |", "|---|---|---|---|---|"]
    for s in sorted(live_crew(), key=lambda c: str(c.get("name"))):
        kind = "agy" if s.get("kind") == "agy" else "Claude"
        rows.append(f"| {s.get('name')} | {s.get('title') or '—'} | {kind} | {s.get('agent') or s.get('name')} | {s.get('mode')} {s.get('tool') or ''} |")
    return "\n".join(rows) if len(rows) > 2 else "Nobody in the office right now"


def tool_send(cid: str, a: dict) -> str:
    me = load(status_file(cid)).get("name") or "agy"
    msg = deliver(str(a.get("to", "")), str(a.get("text", "")), me)
    mark_awaiting(cid)
    return msg + ". This turn will wait up to 90 s for a reply when it ends."


def mcp() -> None:
    def reply(mid, result=None, error=None):
        m = {"jsonrpc": "2.0", "id": mid}
        m.update({"error": error} if error else {"result": result})
        sys.stdout.write(json.dumps(m, ensure_ascii=False) + "\n")
        sys.stdout.flush()

    for line in sys.stdin:
        try:
            m = json.loads(line)
        except Exception:
            continue
        mid, meth, params = m.get("id"), m.get("method"), m.get("params") or {}
        if mid is None:
            continue  # 通知不用回
        if meth == "initialize":
            reply(mid, {"protocolVersion": params.get("protocolVersion", "2025-06-18"), "capabilities": {"tools": {}},
                        "serverInfo": {"name": "pixel-office", "version": "1"}})
        elif meth == "ping":
            reply(mid, {})
        elif meth == "tools/list":
            reply(mid, {"tools": TOOLS})
        elif meth == "tools/call":
            # agy 在 _meta 帶呼叫者的對話 id（2026-10-29 實測）
            cid = str((params.get("_meta") or {}).get("antigravity.google/conversation_id") or "")
            name, args = params.get("name"), params.get("arguments") or {}
            try:
                if not cid:
                    raise ValueError("No conversation id (_meta has no antigravity.google/conversation_id)")
                text = {"office_profile": lambda: tool_profile(cid, args), "office_roster": tool_roster,
                        "office_send": lambda: tool_send(cid, args), "office_takeover": lambda: tool_takeover(cid, args),
                        "office_ask": lambda: tool_ask(cid, args)}[name]()
                reply(mid, {"content": [{"type": "text", "text": text}]})
            except KeyError:
                reply(mid, error={"code": -32602, "message": f"No such tool: {name}"})
            except Exception as e:
                reply(mid, {"content": [{"type": "text", "text": str(e)}], "isError": True})
        else:  # 包括新版的 server/discover：回「沒有這個方法」，agy 會改走 initialize
            reply(mid, error={"code": -32601, "message": f"Method not found: {meth}"})


# ---------------------------------------------------------------- 看守

def alive(cid: str, s: dict, now: int = 0) -> bool:
    """CLI：presence lock 鎖著；App：最後一次 hook 後 APP_IDLE_MS 內"""
    if s.get("surface") == "app":
        return (now or now_ms()) - int(s.get("hookAt") or s.get("updatedAt") or 0) < APP_IDLE_MS
    return locked(cid)


def watch() -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    pidf = DATA / "watch.pid"
    quiet_since = time.time()
    while True:
        pidf.write_text(str(os.getpid()))
        live = 0
        for p in SESSIONS.glob("agy-*.json"):
            s = load(p)
            if not s or s.get("left"):
                continue
            if alive(p.stem[len("agy-"):], s):
                live += 1
                s["updatedAt"] = now_ms()
                if s.get("mode") == "done" and now_ms() - s.get("since", 0) > DONE_MS:
                    s.update(mode="idle", modeWas="idle", since=now_ms())
            else:
                s["left"] = True
                if s.get("surface") == "app":
                    s["leftIdle"] = True  # 逾時不算真的離開：不發離開通知、不清釘選、不收人事令（顧問 ② 條件 2）
            try:
                save(p, s)
            except OSError:
                pass
        if live:
            quiet_since = time.time()
        elif time.time() - quiet_since > IDLE_EXIT:
            pidf.unlink(missing_ok=True)
            return
        time.sleep(BEAT)


# ---------------------------------------------------------------- 安裝

def agy_exe() -> str:
    """PATH 的 agy → Gemini.app 內附的（Mac）→ Windows 的 %LOCALAPPDATA%\\agy\\bin\\agy.exe → agy；伺服器（remote/hr.ts agyBin）用同一個順序"""
    found = shutil.which("agy")
    if found:
        return found
    cands = [MAC_AGY] + ([Path(os.environ["LOCALAPPDATA"]) / "agy" / "bin" / "agy.exe"] if os.environ.get("LOCALAPPDATA") else [])
    return next((str(c) for c in cands if c.is_file()), "agy")


def drop_legacy() -> None:
    cfg = load(LEGACY_HOOKS)
    if cfg.pop(PLUGIN, None) is None:
        return
    if cfg:
        save(LEGACY_HOOKS, cfg)
    else:
        LEGACY_HOOKS.unlink()
    print(f"Removed the old global hook (\"{PLUGIN}\" in {LEGACY_HOOKS})")


PY_CMD = re.compile(r"^python(?=\s)")


def with_python(node, exe: str):
    """hooks.json／mcp_config.json 裡的 python 換成 exe。hook 的指令字串：路徑有空白才加引號——Windows 上加引號會被 agy 轉成 \\" 而失敗
    （docs/使用說明.md agy 節，10 月實測），Mac 上加引號可以跑（2026-11-26 實測）；MCP 的 command 是單獨一欄、原樣放"""
    if isinstance(node, dict):
        out = {}
        for k, v in node.items():
            if k == "command" and isinstance(v, str):
                v = exe if v == "python" else PY_CMD.sub(lambda _: f'"{exe}"' if re.search(r"\s", exe) else exe, v)
            out[k] = with_python(v, exe)
        return out
    if isinstance(node, list):
        return [with_python(v, exe) for v in node]
    return node


def build_copy(src: Path, dst: Path, exe: str) -> None:
    """把外掛複製到 dst（整份覆蓋），指令裡的 python 換成 exe；repo 裡的檔不動（Windows 照樣用 python）"""
    if src.resolve() != dst.resolve():
        shutil.rmtree(dst, ignore_errors=True)
        shutil.copytree(src, dst, ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "*.tmp"))
    for name in ("hooks.json", "mcp_config.json"):
        f = dst / name
        save(f, with_python(load(f), exe))


def in_venv() -> bool:
    return sys.prefix != getattr(sys, "base_prefix", sys.prefix)


def windows_space(exe: str, nt: bool = os.name == "nt") -> bool:
    """Windows 上直譯器路徑含空白：hook 指令加引號會被 agy 轉成 \" 而失敗，不加引號又會從空白斷開，兩種都壞——install 直接拒絕（顧問 11/27 裁示 D）"""
    return nt and bool(re.search(r"\s", exe))


def install() -> None:
    if in_venv():  # 虛擬環境一刪 hook 就全壞、沒人會發現（顧問 ① 條件 1）
        sys.exit(f"This python is inside a virtual environment ({sys.prefix}). Run install with the system python3 instead, e.g. /usr/bin/python3 {Path(__file__).resolve()} install")
    exe = os.path.abspath(sys.executable)  # 不解開符號連結：/opt/homebrew/bin/python3 這類路徑升級小版號後照樣在
    if windows_space(exe):
        sys.exit(f"This python's path has a space in it ({exe}). On Windows agy cannot run hooks from such a path (quoted or not), so nothing was installed. "
                 "Install Python to a folder without spaces (e.g. C:\\Python312) and run install with that python.")
    drop_legacy()
    sync_cli()
    build_copy(Path(__file__).resolve().parent, PLUGIN_COPY, exe)
    print(f"Python for hooks/MCP: {exe}")
    print(f"Plugin copied to: {PLUGIN_COPY}")
    r = subprocess.run([agy_exe(), "plugin", "install", str(PLUGIN_COPY)], env={**os.environ, **NO_UPDATE})
    if r.returncode:
        print(f"agy plugin install: failed (exit {r.returncode})")
        sys.exit("Most likely an agy window (or Gemini.app) is open and holds the plugin folder. Close them all and run again")
    print("agy plugin install: OK. Takes effect in newly opened agy windows. Run install again after every pixel-office update.")


def uninstall() -> None:
    drop_legacy()
    r = subprocess.run([agy_exe(), "plugin", "uninstall", PLUGIN], env={**os.environ, **NO_UPDATE})
    shutil.rmtree(PLUGIN_COPY, ignore_errors=True)
    print(f"agy plugin uninstall: {'OK' if r.returncode == 0 else f'exit {r.returncode}'}; removed {PLUGIN_COPY}. {DATA} is kept (safe to delete).")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "hook":
        hook(sys.argv[2] if len(sys.argv) > 2 else "")
        sys.exit(0)
    if cmd == "mcp":
        if hasattr(sys.stdin, "reconfigure"):
            sys.stdin.reconfigure(encoding="utf-8")
            sys.stdout.reconfigure(encoding="utf-8")
        mcp()
        sys.exit(0)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if cmd == "send":
        args = sys.argv[2:]
        frm = "unsigned"
        if "--from" in args:
            i = args.index("--from")
            frm = " ".join(args[i + 1:i + 2]) or frm
            args = args[:i] + args[i + 2:]
        if len(args) < 2:
            sys.exit("Usage: send [--from <sender>] <to> <message>")
        try:
            print(deliver(args[0], " ".join(args[1:]), frm))
        except ValueError as e:
            sys.exit(str(e))
    else:
        {"install": install, "uninstall": uninstall, "watch": watch}.get(cmd, lambda: print(__doc__))()
