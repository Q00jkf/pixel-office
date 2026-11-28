"""新桌椅＋工作圖整理進手機版 assets（2026-11-27，顧問 team-v2/工作圖上線-裁示-2026-11-27.md）。

做的事：
  1. 新桌圖（ctable4/8、office2、desk 與各自 _over；0.65.19 起沒有 2、6 人桌，ctable4 換成 2026-11-28 的新圖）、椅子 v6（chair_back、far_chair、boss_chair_front）照 TABLES 複製；
     manifest 的 tables_geom 照新 geom.json 更新 desk_top、far_edge_y（桌後緣下壓 28 px；lid、cx、scr、chair_* 沿用）
  2. 工作圖（坐著工作 4 格）：每組照 SETS 的「比例＋位移」放進半尺寸畫布 224×256、腳底 (112,250)（＝全尺寸 448×512、(224,500)），
     最近鄰縮放（顧問條件 5）
     - work_<角色>_<down|up>_<0..3>：人物層（整個人）；work_<角色>_<方向>_sit＝第 0 格（顧問裁示第 2 點：待機靠狀態燈分辨）
     - work_<角色>_down_<sit|0..3>_desk：遠側桌面層＝人物層裡「切線 CUT_Y 以下、而且在桌面區域框 DESK_BOX 裡」的像素＋遠側設備
       （裁示第 1 點：框外的腰、腿留在人物層，照樣被 _over 蓋住，不會穿過桌面）
     - Gemini：投影區域框 HOLO_BOX 裡的半透明像素拆成 work_gemini_<方向>_<格>_holo（像素 alpha 設 255，透明度由程式疊 HOLO_ALPHA）；
       框外的照 128 二值化（裁示第 4 點）
     - Claude 三螢幕、DeepSeek 筆電：整理時合進兩層（遠側進桌面層、近側在人物層裡、畫在人的下面；裁示第 3 點）
  3. 全部 alpha 只用 0／255；用 Pillow 重存（不帶 tEXt／iTXt／zTXt／eXIf／iCCP），再照 quantize.py 量化
  4. manifest 登記新圖的 {w, h}；印出 HOLO_ALPHA（Gemini 投影像素 alpha 的中位數）

用法（要 pillow、imagequant，跟 import_characters.py 一樣）：
    python assets/import_work.py --dry-run     # 只驗證、印會做什麼
    python assets/import_work.py               # 真的寫入
    python assets/import_work.py --preview DIR # 另外把每組的人物層、桌面層、holo 層拼成一張檢查圖放到 DIR（不進 repo）
"""
import io
import json
import statistics
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_characters import SIT_SCALE, quantized  # noqa: E402  同一套量化（imagequant，不抖色）；坐姿放大倍率（0.65.20）

ROOT = Path(__file__).resolve().parent.parent
DST = ROOT / 'remote' / 'v2' / 'assets'
ART = ROOT / 'art-inbox'
WS = ART / '2026-11-27-workstations'
CH = ART / '2026-11-27-chairs-low'
# 0.65.19：協作桌只能 4 或 8 人（使用者 11/28）；4 人桌照 8 人桌的樣子重畫（主管代使用者核可），整筆 geom 換掉
T4 = ART / '2026-11-28-ctable4-new'
W, H = 224, 256          # 半尺寸畫布
FEET = (112, 250)        # 腳底錨點
PPU = 6.4                # 半尺寸畫布：每場景格 6.4 px（全尺寸 12.8）
ALPHA_MIN = 128          # 二值化的界線
FRAMES = [0, 1, 2, 3]

# 新桌圖、椅子：assets 裡的名字 → 來源（使用者 11/27 定案）
TABLES = {
    **{n: WS / f'{n}.png' for t in ['ctable8', 'office2', 'desk'] for n in (t, f'{t}_over')},
    **{n: T4 / f'{n}.png' for n in ('ctable4', 'ctable4_over')},
    'chair_back': CH / 'chair_back.png',
    'far_chair': CH / 'far_chair.png',
    'boss_chair_front': CH / 'boss_chair_front.png',
}

# 工作圖：角色 → 方向 → (來源樣式, 比例, 位移)。比例、位移＝原圖縮放後，原圖 (0,0) 放在半尺寸畫布的哪裡
# 先用 team-v2/工作圖上線-對位量測-register.py 對現有坐姿圖自動量，再用 ctable2／4／8 試疊圖微調。
# 0.65.11（使用者回報入座跳一下）：Claude、Gemini、DeepSeek 改以坐下動作最後一格（full_<角色>_<方向>_sitdown_3）的頭部為準重新對位
# （頭部區域、去掉投影，比例 ±0.08 每 0.01 試一次）
SETS = {
    'claude': {'down': ('2026-11-27-agy-work/codex-v3/claude_work_{}.png', 0.40, (40, 45)),
               'up': ('2026-11-27-agy-work/back-v1/claude_back_{}.png', 1.02, (-4, -3))},
    # Codex：0.65.17 換成使用者定稿的 agy-v5（正面 352×396、背面 352×430，背面沒有電繪板）；以 sitdown_3 頭部對位
    'chatgpt': {'down': ('2026-11-27-agy-work-codex/agy-v5/codex_front_{}.png', 0.57, (16, 17)),
                'up': ('2026-11-27-agy-work-codex/agy-v5/codex_back_{}.png', 0.51, (25, 37))},
    'gemini': {'down': ('2026-11-27-agy-work-gemini/v3/gemini_work_{}.png', 1.03, (-3, 10)),
               'up': ('2026-11-27-agy-work-gemini/back-v3/gemini_back_{}.png', 1.16, (-19, -16))},  # 1.20 對得最準但超過半欄寬（14.53 格），1.17 還是 14.22；1.16 在 14.2 以內、誤差差不多
    # 本地模型位：這次不換工作圖，用原本的坐姿（0.65.10 前複製到 art-inbox，舊檔刪了照樣產得出來）；sit 用原本的 sit_0
    'deepseek': {'down': ('2026-11-27-deepseek-src/full_deepseek_down_type_{}.png', 1.0, (-8, 0)),   # 坐姿 −7、打字 −10 的折衷
                 'up': ('2026-11-27-deepseek-src/full_deepseek_up_type_{}.png', 1.0, (2, -1))},
}
# 去外框（0.65.17）：agy-v5 的 Codex 正面整圈有 6～8 px（原圖）的粗黑外框，像貼紙，放在淺色地板上很突兀。
# 縮放前從外面往裡剝 N 圈「碰到透明、而且很暗（RGB 平均 < PEEL_DARK）」的像素，剩下的細外框照留；不重畫
# 🔴 PEEL、DESPECK 的門檻（圈數、面積、眼睛框、板子上緣）是照 agy-v5 的 Codex 正面量的：換 Codex 正面圖（或改 SETS 的比例、位移）時要重量。
#    MEASURED_FOR 記下量的時候 SETS 是什麼；check_work.py 發現 SETS 改了、這裡沒跟著改，就判不合格（顧問 0.65.18 交代）
PEEL = {'chatgpt': {'down': 5}}
PEEL_DARK = 45
MEASURED_FOR = {'chatgpt': {'down': ('2026-11-27-agy-work-codex/agy-v5/codex_front_{}.png', 0.57, (16, 17))}}
# 清孤立小黑塊（0.65.18，主管、顧問 11-28：剝外框剩下的黑塊用連通塊清，不再多剝幾圈）：
# 剝完以後，深色像素做一次 3×3「開運算」（只留厚度 ≥3 的地方），細外框會消失，留下的是成塊的黑。
# 每一塊（四連通）面積在 [DESPECK_AREA] 之間、外框最短邊 ≥ DESPECK_MIN 的，清成透明；
# 但貼著淺色像素的那一圈留著（當細外框）。避開本來就深的地方：眼睛（DESPECK_KEEP 框）、電繪板（大塊，超過面積上限；板子上緣 y ≥ 295 的也不清）
DESPECK = {'chatgpt': {'down': {'area': (30, 1500), 'min': 5, 'keep': [(115, 125, 235, 165)], 'below': 295}}}
SIT_SRC = {'deepseek': {'down': '2026-11-27-deepseek-src/full_deepseek_down_sit_0.png', 'up': '2026-11-27-deepseek-src/full_deepseek_up_sit_0.png'}}

# 設備（舊 workstation 格式：320×224、錨點 160,176、每場景格 12.8 px＝半尺寸 ×0.5）：
# 遠側錨點在 (cx, 背蓋下緣)＝腳底往上 7 格，近側錨點在 (cx, 螢幕下緣)＝腳底往上約 15.9 格（ctable4、8 換算一致）；再加原本設備表的 [dx, dy]
DEV_SCALE = 0.5
DEVICES = {
    'claude': {'down': [('2026-11-27-agy-work/monitors-v1/claude_monitors_far.png', (0, -2.0625))],
               'up': [('2026-11-27-agy-work/monitors-v1/claude_monitors_near.png', (0, 8.4332))]},
    'deepseek': {'down': [('2026-11-27-workstations/workstation_deepseek_far.png', (0, -1.5938)),
                          ('2026-11-27-workstations/workstation_deepseek_far_over.png', (0, -1.5938))],
                 'up': [('2026-11-27-workstations/workstation_deepseek_near.png', (0, 8.7457))]},
}
# 近側設備有前景（畫在人上面）的：DeepSeek 的近側筆電整台被背擋住，前景蓋上去會在頭髮上多一條黑線，所以不用（試疊圖看到的）
DEV_NEAR_OVER: dict = {}
# 狀態燈（顧問第 11 點：必做）：每種角色、每個方向一個點，半尺寸畫布座標（照試疊圖挑在看得到的設備上）；
# 寫進 manifest 的 work_lights 時換成「以腳底為原點的場景格」，手機和 SVG 共用
LIGHTS = {
    'claude': {'down': (112, 193), 'up': (172, 143)},    # 中間螢幕背面；右螢幕右下角
    'chatgpt': {'down': (184, 195), 'up': (68, 94)},     # 電繪板右上角；背面沒有電繪板（使用者：背面就這樣），燈放在左邊的頭花上（4 格都在同一處）
    'gemini': {'down': (112, 232), 'up': (40, 144)},     # 投影座；左側裝置
    'deepseek': {'down': (112, 200), 'up': (178, 150)},  # 筆電背蓋；近側筆電被背擋住，燈放在頭髮右邊
}
FAR_ANCHOR_UP = 7.0      # 遠側：背蓋下緣在腳底往上 7 格（scene.js geomArt 的 feet＝lid[3]+7）
NEAR_ANCHOR_UP = 24.33   # 近側：螢幕下緣在腳底往上（chair_top+21.2 − (chair_top−scr下緣)×u），ctable8 量 24.335、ctable4 24.30

# 遠側桌面層：切線（半尺寸畫布的 y；由 TABLES 的 geom 算，見 cut_y()）以下、而且在框裡的人物像素
# 框外的腰、腿、翅膀留在人物層（照樣被 _over 蓋住）；None＝桌面層只有設備（DeepSeek：筆電蓋住手，腿不能穿過桌面）
DESK_BOX = {   # (x0, y0, x1, y1)，半尺寸畫布座標，含左上、不含右下
    'claude': (40, 150, 184, H),     # 鍵盤＋手（正面只畫到上半身，沒有腿）
    'chatgpt': (30, 160, 204, 236),  # 電繪板＋手＋筆（0.65.17 agy-v5：板子在 y 188～230，正面只畫到上半身，板子下面沒有腿）
    'gemini': (84, 200, 140, H),     # 投影座（投影光在 holo 層）
    'deepseek': None,
}
# Gemini 投影區域框（每個方向，可以好幾個）：框裡 alpha < HOLO_MAX 的像素才拆成 holo；框外（身體、頭髮的柔邊）照 128 二值化
# 身體本身是 224～254 的近乎不透明，投影是明顯的半透明，所以門檻放在 224
HOLO_MAX = 224
HOLO_BOX = {
    'down': [(34, 106, 66, 144), (158, 106, 190, 144), (86, 202, 138, 226)],   # 兩側面板、投影座上的光
    'up': [(88, 0, 136, 34), (38, 34, 84, 80), (138, 34, 186, 80), (38, 78, 72, 124), (146, 78, 184, 124)],  # 頭上與兩側的圖標、光暈
}

# 坐姿放大時留在原處的設備（0.65.20，主管裁示）：遠側 Gemini 的投影座要貼回桌面，不跟著人放大；
# base＝座子的框、light＝座子往上打的光的框（都是放大前的半尺寸畫布座標）。座子照放大前的位置放；
# 光照放大後的位置開始（接著放大後的投影面板），往下拉長到放大前的下緣（接著座子），看起來是連著的
KEEP_BASE = {'gemini': {'down': {'base': (84, 228, 140, 256), 'light': (86, 202, 138, 226)}}}

MANIFEST_GEOM_KEYS = ('desk_top', 'far_edge_y')
# 整筆換掉的桌型（新圖的 w、h、cols 都不一樣）：geom 照 T4 的 geom.json
NEW_GEOM = ('ctable4',)
# 遠側切線固定（顧問「桌子只有 4 和 8」裁示決定 3）：0.65.10 時最高的是 ctable2（178.2）；拿掉 ctable2、6 以後照算會變成 office2 的 181.38，
# 20 張遠側桌面層要重產。固定下來：178.2 比任何一張桌的桌緣都高，每種桌型都安全，工作圖一張都不變。cut_y() 照舊印出各桌的值給人看
CUT_Y = 178.2


def grow(sp: str, facing: str) -> float:
    """坐姿放大倍率（0.65.20，import_characters.SIT_SCALE）；沒設的 1.0"""
    return SIT_SCALE.get(sp, {}).get(facing, 1.0)


def gp(p: tuple, f: float) -> tuple:
    """點以腳底為中心放大 f 倍"""
    return (FEET[0] + (p[0] - FEET[0]) * f, FEET[1] + (p[1] - FEET[1]) * f)


def gbox(b, f: float):
    """框以腳底為中心放大 f 倍（往外取整：左上 floor、右下 ceil）"""
    if b is None or f == 1:
        return b
    import math
    (x0, y0), (x1, y1) = gp(b[:2], f), gp(b[2:], f)
    return (math.floor(x0), math.floor(y0), math.ceil(x1), math.ceil(y1))


def eff_set(sp: str, facing: str) -> tuple:
    """SETS 乘上坐姿放大倍率：(樣式, 比例, 位移)。原圖 (0,0) 原本放在 off；以腳底為中心放大 f 倍後放在 gp(off, f)"""
    pat, scale, off = SETS[sp][facing]
    f = grow(sp, facing)
    if f == 1:
        return pat, scale, off
    return pat, scale * f, gp(off, f)


def table_u(G: dict, name: str) -> float:
    """桌圖像素 → 場景格（同 build_sheet_v2.py 的 table_u）"""
    U = 80 / 1038
    STD = 395 * U
    g = G[name]
    c = g['cols']
    if len(c) >= 2:
        return STD / ((c[-1]['cx'] - c[0]['cx']) / (len(c) - 1))
    raise ValueError(f'{name}：只有一欄的桌圖不支援（0.65.19 起協作桌只有 4、8 人）')


def cut_y(G: dict) -> tuple:
    """所有桌型、每一欄的遠側桌緣換算到人物畫布（腳底＝lid 下緣＋7 格）；取最高（y 最小）的一條（裁示第 1 點）"""
    out = {}
    for name, g in G.items():
        if 'far_edge_y' not in g:
            continue
        u = table_u(G, name)
        ys = [FEET[1] + ((g['far_edge_y'] - c['lid'][3]) * u - FAR_ANCHOR_UP) * PPU for c in g['cols']]
        out[name] = min(ys)
    return min(out.values()), out


def place(src: Image.Image, scale: float, off: tuple) -> Image.Image:
    im = src.convert('RGBA')
    if scale != 1:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.NEAREST)
    out = Image.new('RGBA', (W, H))
    out.paste(im, (round(off[0]), round(off[1])), im)
    return out


def device(path: Path, dxy: tuple, up: float, f: float = 1.0) -> Image.Image:
    """設備圖放進人物畫布：設備錨點 (160,176) → (腳底 x + dx 格, 腳底 y − up 格 + dy 格)；f＝坐姿放大倍率（人和設備一起以腳底為中心放大，相對位置不變）"""
    im = Image.open(path).convert('RGBA')
    im = im.resize((round(im.width * DEV_SCALE * f), round(im.height * DEV_SCALE * f)), Image.NEAREST)
    ax, ay = FEET[0] + dxy[0] * PPU * f, FEET[1] + (dxy[1] - up) * PPU * f
    out = Image.new('RGBA', (W, H))
    out.paste(im, (round(ax - 160 * DEV_SCALE * f), round(ay - 176 * DEV_SCALE * f)), im)
    return out


def binarize(im: Image.Image) -> Image.Image:
    a = im.getchannel('A').point(lambda v: 255 if v >= ALPHA_MIN else 0)
    out = im.copy()
    out.putalpha(a)
    return Image.composite(out, Image.new('RGBA', im.size), a)


def split_holo(im: Image.Image, boxes: list) -> tuple:
    """框裡 0 < alpha < HOLO_MAX 的像素 → holo（alpha 設 255）；回傳 (其餘, holo, 原 alpha 清單)"""
    px = im.load()
    holo = Image.new('RGBA', im.size)
    hp = holo.load()
    rest = im.copy()
    rp = rest.load()
    alphas = []
    seen = set()
    for x0, y0, x1, y1 in boxes:
        for y in range(max(0, y0), min(H, y1)):
            for x in range(max(0, x0), min(W, x1)):
                if (x, y) in seen:
                    continue
                seen.add((x, y))
                r, g, b, a = px[x, y]
                if 0 < a < HOLO_MAX:
                    hp[x, y] = (r, g, b, 255)
                    rp[x, y] = (0, 0, 0, 0)
                    alphas.append(a)
    return rest, holo, alphas


def desk_cut(person: Image.Image, box, cy: float) -> Image.Image:
    out = Image.new('RGBA', person.size)
    if box is None:
        return out
    x0, y0, x1, y1 = box
    y0 = max(y0, int(-(-cy // 1)))  # 切線以下（含切線那一列以下的整數列）
    region = person.crop((x0, y0, x1, y1))
    out.paste(region, (x0, y0))
    return out


def peel(im: Image.Image, n: int) -> Image.Image:
    """從外面往裡剝 n 圈很暗的外框像素（見 PEEL）"""
    if n <= 0:
        return im
    im = im.copy()
    px = im.load()
    w, h = im.size
    for _ in range(n):
        kill = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if not a or (r + g + b) / 3 >= PEEL_DARK:
                    continue
                if any(not (0 <= x + dx < w and 0 <= y + dy < h) or not px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    kill.append((x, y))
        for x, y in kill:
            px[x, y] = (0, 0, 0, 0)
    return im


def dark_blobs(im: Image.Image, cfg: dict) -> list:
    """成塊的深色碎塊（見 DESPECK）：回傳 [(點列, 外框 (x0,y0,x1,y1))]；check_work.py 也用這支"""
    px = im.load()
    w, h = im.size
    D = [[bool(px[x, y][3]) and sum(px[x, y][:3]) / 3 < PEEL_DARK for x in range(w)] for y in range(h)]
    d = lambda x, y: 0 <= x < w and 0 <= y < h and D[y][x]
    E = [[d(x, y) and all(d(x + a, y + b) for a in (-1, 0, 1) for b in (-1, 0, 1)) for x in range(w)] for y in range(h)]
    O = [[d(x, y) and any(0 <= x + a < w and 0 <= y + b < h and E[y + b][x + a] for a in (-1, 0, 1) for b in (-1, 0, 1)) for x in range(w)] for y in range(h)]
    seen, out = set(), []
    lo, hi = cfg['area']
    for y in range(h):
        for x in range(w):
            if not O[y][x] or (x, y) in seen:
                continue
            q, pts = [(x, y)], []
            seen.add((x, y))
            while q:
                a, b = q.pop()
                pts.append((a, b))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    c, e = a + dx, b + dy
                    if 0 <= c < w and 0 <= e < h and O[e][c] and (c, e) not in seen:
                        seen.add((c, e))
                        q.append((c, e))
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]
            bb = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
            if not lo <= len(pts) <= hi or min(bb[2] - bb[0], bb[3] - bb[1]) < cfg['min'] or bb[1] >= cfg['below']:
                continue
            if any(k[0] <= bb[0] and bb[2] <= k[2] and k[1] <= bb[1] and bb[3] <= k[3] for k in cfg['keep']):
                continue
            out.append((pts, bb))
    return out


def placed_cfg(sp: str, facing: str):
    """DESPECK 的門檻換到半尺寸畫布（照 SETS 的比例、位移）；沒設的回 None"""
    cfg = DESPECK.get(sp, {}).get(facing)
    if not cfg:
        return None
    _, k, (ox, oy) = eff_set(sp, facing)
    box = lambda b: (round(b[0] * k + ox), round(b[1] * k + oy), round(b[2] * k + ox), round(b[3] * k + oy))
    return {'area': (max(1, round(cfg['area'][0] * k * k)), round(cfg['area'][1] * k * k)), 'min': max(2, round(cfg['min'] * k)),
            'keep': [box(b) for b in cfg['keep']], 'below': round(cfg['below'] * k + oy)}


def despeck(im: Image.Image, cfg) -> Image.Image:
    """清孤立小黑塊（見 DESPECK）：成塊的黑清成透明，貼著淺色像素的那一圈留著"""
    if not cfg:
        return im
    im = im.copy()
    px = im.load()
    w, h = im.size
    light = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] and sum(px[x, y][:3]) / 3 >= PEEL_DARK
    kill = [p for pts, _ in dark_blobs(im, cfg) for p in pts
            if not any(light(p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1))]
    for x, y in kill:
        px[x, y] = (0, 0, 0, 0)
    return im


def pin_base(person: Image.Image, unscaled: Image.Image, cfg: dict, f: float) -> Image.Image:
    """KEEP_BASE：座子換回放大前的、光拉長接上座子（見 KEEP_BASE）"""
    out = person.copy()
    bx = cfg['base']
    sx0, sy0, sx1, sy1 = gbox(bx, f)
    out.paste((0, 0, 0, 0), (max(sx0, 0), max(sy0, 0), min(sx1, W), min(sy1, H)))
    out.alpha_composite(unscaled.crop(bx), bx[:2])
    lx0, ly0, lx1, ly1 = gbox(cfg['light'], f)
    lx0, ly0, lx1 = max(lx0, 0), max(ly0, 0), min(lx1, W)
    light = Image.new('RGBA', (lx1 - lx0, ly1 - ly0))
    lp, op = light.load(), out.load()
    for y in range(ly0, min(ly1, H)):
        for x in range(lx0, lx1):
            r, g, b, a = op[x, y]
            if 0 < a < HOLO_MAX:
                lp[x - lx0, y - ly0] = (r, g, b, a)
                op[x, y] = (0, 0, 0, 0)
    bottom = cfg['light'][3]
    if bottom > ly0:
        light = light.resize((light.width, bottom - ly0), Image.NEAREST)
    under = Image.new('RGBA', (W, H))
    under.alpha_composite(light, (lx0, ly0))
    under.alpha_composite(out)
    return under


def build(sp: str, facing: str, frame, cy: float):
    """回傳 {名字: 圖} 與 holo 的原 alpha"""
    pat, scale, off = eff_set(sp, facing)
    f = grow(sp, facing)
    if frame == 'sit' and sp in SIT_SRC:
        src = ART / SIT_SRC[sp][facing]
    else:
        src = ART / pat.format(0 if frame == 'sit' else frame)
    with Image.open(src) as im0:
        im0 = peel(im0.convert('RGBA'), PEEL.get(sp, {}).get(facing, 0))
        im0 = despeck(im0, DESPECK.get(sp, {}).get(facing))
        person = place(im0, scale, off)
        keep = KEEP_BASE.get(sp, {}).get(facing)
        if keep and f != 1:
            _, s0, o0 = SETS[sp][facing]
            person = pin_base(person, place(im0, s0, o0), keep, f)
    # 縮小以後有些地方會變得更暗（混色取到深的那一點），在半尺寸畫布上用換算過的門檻再清一次；check_work 用同一組門檻檢查
    person = despeck(person, placed_cfg(sp, facing))
    alphas = []
    holo = None
    if sp == 'gemini':
        person, holo, alphas = split_holo(person, [gbox(b, f) for b in HOLO_BOX[facing]])
    person = binarize(person)
    up = FAR_ANCHOR_UP if facing == 'down' else NEAR_ANCHOR_UP
    devs = [binarize(device(ART / p, d, up, f)) for p, d in DEVICES.get(sp, {}).get(facing, [])]
    base = f'work_{sp}_{facing}_{frame}'
    out = {}
    if facing == 'up':
        # 近側：設備在人的後面（頭蓋在設備上面），有前景的再蓋在人上面
        layer = Image.new('RGBA', (W, H))
        for d in devs:
            layer.alpha_composite(d)
        layer.alpha_composite(person)
        for p, d in DEV_NEAR_OVER.get(sp, []):
            layer.alpha_composite(binarize(device(ART / p, d, up, f)))
        out[base] = layer
    else:
        out[base] = person
        # 0.65.20（使用者回報「Gemini 正面的手怪怪的」）：座子留在原處的（KEEP_BASE），桌面層只放座子，不再用框切身體：
        # 原本的框會切到一塊方形的身體和一隻手畫在桌面上，放大後更明顯
        keep = KEEP_BASE.get(sp, {}).get(facing)
        desk = desk_cut(person, keep['base'] if keep and f != 1 else gbox(DESK_BOX[sp], f), cy)
        for d in devs:
            desk.alpha_composite(d)  # 設備在手前面（螢幕背面、筆電背蓋擋住手）
        out[f'{base}_desk'] = desk
    if holo is not None:
        out[f'{base}_holo'] = holo
    return out, alphas


def png_bytes(im: Image.Image, noq: bool) -> bytes:
    if noq:
        buf = io.BytesIO()
        im.save(buf, 'PNG', optimize=True)
        return buf.getvalue()
    return quantized(im)


def main() -> None:
    dry = '--dry-run' in sys.argv
    noq = '--no-quantize' in sys.argv
    prev = Path(sys.argv[sys.argv.index('--preview') + 1]) if '--preview' in sys.argv else None
    bad = [f'{n}：找不到 {p}' for n, p in TABLES.items() if not p.exists()]
    G = json.loads((WS / 'geom.json').read_text(encoding='utf-8'))['tables']
    G = {k: v for k, v in G.items() if k not in ('ctable2', 'ctable6')}  # 協作桌只有 4、8（0.65.19）
    G.update(json.loads((T4 / 'geom.json').read_text(encoding='utf-8'))['tables'])  # 新 ctable4 整筆
    for sp, dirs in SETS.items():
        for facing, (pat, _, _) in dirs.items():
            for f in FRAMES:
                if not (ART / pat.format(f)).exists():
                    bad.append(f'{sp} {facing}：找不到 {pat.format(f)}')
    if bad:
        print('驗證沒過：')
        for b in bad:
            print('  -', b)
        sys.exit(1)
    calc, per = cut_y(G)
    cy = CUT_Y
    print(f'遠側切線 CUT_Y＝{cy:.1f}（固定；照現有桌型算是 {calc:.2f}；各桌最高：' + '、'.join(f'{k} {v:.2f}' for k, v in sorted(per.items())) + '）')
    if calc < cy:
        print(f'驗證沒過：有桌型的桌緣比固定切線 {cy} 還高（{calc:.2f}），工作圖會穿過那張桌子')
        sys.exit(1)
    imgs = {}
    alphas = []
    for sp in SETS:
        for facing in ('down', 'up'):
            for f in ['sit', *FRAMES]:
                o, a = build(sp, facing, f, cy)
                imgs.update(o)
                if f != 'sit':
                    alphas += a
    holo_alpha = round(statistics.median(alphas) / 255, 3) if alphas else None
    print(f'工作圖 {len(imgs)} 張（人物層、遠側桌面層、Gemini holo）；HOLO_ALPHA＝{holo_alpha}（投影像素 {len(alphas)} 點的中位數）')
    if prev:
        prev.mkdir(parents=True, exist_ok=True)
        for n, im in imgs.items():
            im.save(prev / f'{n}.png')
    if dry:
        print('（--dry-run：沒有寫檔）')
        return
    sizes = {}
    for n, p in TABLES.items():
        with Image.open(p) as im0:
            im = binarize(im0.convert('RGBA'))
        data = png_bytes(im, noq)
        (DST / f'{n}.png').write_bytes(data)
        sizes[n] = len(data)
    for n, im in imgs.items():
        data = png_bytes(im, noq)
        (DST / f'{n}.png').write_bytes(data)
        sizes[n] = len(data)
    man = DST / 'manifest.json'
    M = json.loads(man.read_text(encoding='utf-8'))
    for n in [*TABLES, *imgs]:
        with Image.open(DST / f'{n}.png') as im:
            M[n] = {'w': im.width, 'h': im.height}
    TG = M.setdefault('tables_geom', {})
    for name in ('ctable2', 'ctable6'):  # 協作桌只有 4、8（0.65.19）：拿掉舊桌型的圖和幾何
        TG.pop(name, None)
        for n in (name, f'{name}_over'):
            M.pop(n, None)
            (DST / f'{n}.png').unlink(missing_ok=True)
    for name in NEW_GEOM:
        TG[name] = G[name]
    for name, g in G.items():
        if name in TG and name not in NEW_GEOM:
            for k in MANIFEST_GEOM_KEYS:
                if k in g:
                    TG[name][k] = g[k]
    if holo_alpha is not None:
        M['work_holo_alpha'] = holo_alpha
    M['work_lights'] = {sp: {f: [round((x - FEET[0]) / PPU, 3), round((y - FEET[1]) / PPU, 3)] for f, (x, y) in ((f, p if KEEP_BASE.get(sp, {}).get(f) else gp(p, grow(sp, f))) for f, p in d.items())} for sp, d in LIGHTS.items()}  # 0.65.20：燈跟著坐姿放大；燈在 KEEP_BASE 座子上的（Gemini 正面）照原處
    man.write_text(json.dumps(M, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    tot = sum(sizes.values())
    print(f'寫入 {len(sizes)} 張，共 {tot / 1e6:.2f} MB；manifest 已更新')


if __name__ == '__main__':
    main()
