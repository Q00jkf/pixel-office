"""工作圖、新桌椅的檢查（顧問 工作台格式-裁示 第 11 點「檢查腳本」、工作圖上線-裁示 其他條件 3）。

檢查：
  1. 遠側桌面層（work_*_down_*_desk）在臉部範圍裡的不透明像素不能高過 mouthY（Gemini 的 _holo 層略過；第 12 點）
  2. 人物層＋桌面層離欄中心最多到「半欄寬減 1 格」（8 人桌 14.2 格）；超過的列出來（EXEMPT 裡的是已知、等裁示的）
  3. 檔名、張數：人物層 40（4 角色×2 方向×sit＋0..3）、桌面層 20、Gemini holo 10；不能有 action_over、down_hand
  4. 工作圖、桌圖、椅子只用 alpha 0／255
  5. remote/v2/assets、assets 底下所有 PNG 不能有 tEXt／iTXt／zTXt／eXIf／iCCP；列出超過 1 MB 的檔
  7. 門檻跟 SETS 對得上（0.65.20，顧問 0.65.18 交代）：import_work.py 的 MEASURED_FOR（PEEL、DESPECK 量的時候的 SETS）跟現在的 SETS 不一樣就不合格
  臉、嘴、手的框（FACE_X、MOUTH_Y、HAND_BOX）是照放大前的坐姿量的；0.65.20 起照 import_work.grow() 以腳底為中心換算（坐姿放大）
  6. 孤立小黑塊（0.65.18，顧問）：import_work.py 的 DESPECK 有設的組，產出的人物層＋桌面層裡還有成塊的深色碎塊就列出來、算不合格
     （同一支 dark_blobs，門檻照縮放比例換算到半尺寸畫布）
用法：python assets/check_work.py   （有不合格就 exit 1）
"""
import struct
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import import_work as IW  # noqa: E402  孤立小黑塊用同一支 dark_blobs、同一組 DESPECK

ROOT = Path(__file__).resolve().parent.parent
A = ROOT / 'remote' / 'v2' / 'assets'
SPECIES = ['claude', 'chatgpt', 'gemini', 'deepseek']
FRAMES = ['sit', '0', '1', '2', '3']
FEET_X, PPU = 112, 6.4
HALF_COL_LIMIT = 14.2  # 8 人桌：半欄寬（30.44÷2）減 1 格
# 臉部範圍與嘴巴下緣（半尺寸畫布 px）：人物美術量的（art-inbox/2026-11-27-workstations/workstations.json 的
# characterFaceSafety.faceX、farMouthSafety.assetY）；工作圖照同一個坐姿對位，臉的位置一樣
FACE_X = {'claude': (59, 168), 'chatgpt': (47, 178), 'gemini': (49, 173), 'deepseek': (44, 182)}
MOUTH_Y = {'claude': 130, 'chatgpt': 130, 'gemini': 143, 'deepseek': 152}
# Codex（顧問補充裁示：採 A，不裁）：翅膀、背面電繪板右端超過半欄寬減 1 格。不用 14.2 判失敗，改成
# 「超出的部分不能蓋到隔壁的臉、頭和手」：同一排由左往右畫（左邊的人在 Codex 下面、右邊的人在 Codex 上面），
# 疊起來以後 Codex 還看得到的像素，落在隔壁的臉頭框（faceX × 0..mouthY）或手的框（桌面區域框）裡就算失敗
WIDE_OK = {('chatgpt', 'down'), ('chatgpt', 'up'),
           ('gemini', 'down'), ('gemini', 'up'), ('deepseek', 'down')}  # 0.65.20 坐姿放大後超寬的三組（主管裁示選 (a)，同 Codex 改查隔壁）
COL_PX = 395 * 80 / 1038 * 6.4  # 8 人桌欄距（30.44 格）換成半尺寸 px＝194.8
# 手的框＝import_work.py 的桌面區域框（遠側）；近側背面看不到手，只檢查臉頭
HAND_BOX = {'claude': (40, 150, 184, 256), 'chatgpt': (30, 160, 204, 236), 'gemini': (84, 200, 140, 256), 'deepseek': None}


def face_x(sp: str, d: str) -> tuple:
    """臉的左右範圍，照坐姿放大倍率以腳底換算（0.65.20）"""
    k = IW.grow(sp, d)
    return (round(IW.FEET[0] + (FACE_X[sp][0] - IW.FEET[0]) * k), round(IW.FEET[0] + (FACE_X[sp][1] - IW.FEET[0]) * k))


def mouth_y(sp: str, d: str) -> int:
    return round(IW.FEET[1] + (MOUTH_Y[sp] - IW.FEET[1]) * IW.grow(sp, d))


def hand_box(sp: str):
    return IW.gbox(HAND_BOX[sp], IW.grow(sp, 'down'))
META = {b'tEXt', b'iTXt', b'zTXt', b'eXIf', b'iCCP'}


def chunks(p: Path) -> set:
    out = set()
    with open(p, 'rb') as f:
        if f.read(8) != b'\x89PNG\r\n\x1a\n':
            return {b'not-png'}
        while True:
            h = f.read(8)
            if len(h) < 8:
                break
            n, t = struct.unpack('>I4s', h)
            if t in META:
                out.add(t)
            f.seek(n + 4, 1)
            if t == b'IEND':
                break
    return out


def main() -> None:
    bad, notes = [], []
    # 3. 檔名、張數
    person = [f'work_{sp}_{d}_{f}' for sp in SPECIES for d in ('down', 'up') for f in FRAMES]
    desk = [f'work_{sp}_down_{f}_desk' for sp in SPECIES for f in FRAMES]
    holo = [f'work_gemini_{d}_{f}_holo' for d in ('down', 'up') for f in FRAMES]
    have = {p.stem for p in A.glob('work_*.png')}
    for n in person + desk + holo:
        if n not in have:
            bad.append(f'缺 {n}.png')
    extra = sorted(have - set(person + desk + holo))
    if extra:
        bad.append(f'多出不認得的工作圖：{extra[:5]}')
    if any('action_over' in p.name or 'down_hand' in p.name for p in A.glob('*.png')):
        bad.append('素材裡有 action_over／down_hand 檔（第 9 點：不准新增）')
    print(f'檔名張數：人物層 {len(person)}、桌面層 {len(desk)}、holo {len(holo)}')
    # 4. alpha 0／255
    binary = [*person, *desk, *holo, *[f'{t}{s}' for t in ('ctable4', 'ctable8', 'office2', 'desk') for s in ('', '_over')], 'chair_back', 'far_chair', 'boss_chair_front']
    for n in binary:
        p = A / f'{n}.png'
        if not p.exists():
            continue
        h = Image.open(p).convert('RGBA').getchannel('A').histogram()
        if sum(h[1:255]):
            bad.append(f'{n}：有 {sum(h[1:255])} 點半透明')
    # 1. 桌面層 mouthY
    for sp in SPECIES:
        x0, x1 = face_x(sp, 'down')
        for f in FRAMES:
            p = A / f'work_{sp}_down_{f}_desk.png'
            if not p.exists():
                continue
            a = Image.open(p).convert('RGBA').getchannel('A')
            box = a.crop((x0, 0, x1, a.height)).getbbox()
            if box and box[1] < mouth_y(sp, 'down'):
                bad.append(f'{p.stem}：臉部範圍裡最高到 y={box[1]}，高過 mouthY {mouth_y(sp, "down")}')
    print('桌面層 mouthY：查過（Gemini holo 略過）')
    # 2. 半欄寬
    for sp in SPECIES:
        for d in ('down', 'up'):
            worst = 0.0
            for f in FRAMES:
                for suf in ('', '_desk'):
                    p = A / f'work_{sp}_{d}_{f}{suf}.png'
                    if not p.exists():
                        continue
                    bb = Image.open(p).convert('RGBA').getchannel('A').getbbox()
                    if bb:
                        worst = max(worst, (FEET_X - bb[0]) / PPU, (bb[2] - FEET_X) / PPU)
            line = f'{sp} {d}：離欄中心最遠 {worst:.2f} 格（上限 {HALF_COL_LIMIT}）'
            if worst > HALF_COL_LIMIT and (sp, d) in WIDE_OK:
                print('  ' + line + ' — 例外，改查有沒有蓋到隔壁的臉、頭、手（下面）')
            elif worst > HALF_COL_LIMIT:
                bad.append(line + ' — 超過')
            else:
                print('  ' + line)
    # 2b. 超寬的組（WIDE_OK）跟隔壁疊起來：0.65.20 起不只 Codex
    def layer(sp, d, f):
        im = Image.new('RGBA', (224, 256))
        for suf in ('', '_desk'):
            p = A / f'work_{sp}_{d}_{f}{suf}.png'
            if p.exists():
                im.alpha_composite(Image.open(p).convert('RGBA'))
        return im.getchannel('A')
    for wide, d in sorted(WIDE_OK):
      hits = 0
      for f in FRAMES:
            cx = layer(wide, d, f)
            for nb in SPECIES:
                na = layer(nb, d, f)
                fx = face_x(nb, d)
                boxes = [(fx[0], 0, fx[1], mouth_y(nb, d))]
                if d == 'down' and hand_box(nb):
                    boxes.append(hand_box(nb))
                for side in (-1, 1):  # -1：隔壁在 Codex 左邊（Codex 蓋在它上面）；1：隔壁在右邊（隔壁蓋住 Codex）
                    off = side * COL_PX
                    cp, npx = cx.load(), na.load()
                    for x0, y0, x1, y1 in boxes:
                        for y in range(y0, min(y1, 256)):
                            for x in range(x0, x1):
                                cxx = round(x + off)  # 隔壁的 x 在 Codex 畫布裡的位置
                                if not 0 <= cxx < 224 or not cp[cxx, y]:
                                    continue
                                if side == -1 or not npx[x, y]:
                                    hits += 1
                                    if hits <= 5:
                                        bad.append(f'{wide} {d} {f} 蓋到{"左" if side < 0 else "右"}邊 {nb} 的臉頭或手（隔壁畫布 {x},{y}）')
      print(f'{wide} {d} 跟隔壁疊起來：{"沒有蓋到臉、頭、手" if not hits else f"蓋到 {hits} 點"}')
    # 7. PEEL、DESPECK 的門檻是照哪一組 SETS 量的：SETS 改了、門檻沒跟著重量就不合格
    for sp, dirs in {**{k: set(v) for k, v in IW.PEEL.items()}, **{k: set(v) for k, v in IW.DESPECK.items()}}.items():
        for d in dirs:
            got = IW.MEASURED_FOR.get(sp, {}).get(d)
            if got != tuple(IW.SETS[sp][d]):
                bad.append(f'{sp} {d}：SETS 是 {IW.SETS[sp][d]}，但 PEEL／DESPECK 的門檻是照 {got} 量的，換圖或改比例要重量門檻、再改 MEASURED_FOR')
    print('門檻跟 SETS：查過（PEEL、DESPECK）')
    # 6. 孤立小黑塊：DESPECK 的門檻照 SETS 的比例、位移換到半尺寸畫布
    for sp, dirs in IW.DESPECK.items():
        for d, cfg in dirs.items():
            c2 = IW.placed_cfg(sp, d)
            n = 0
            for f in FRAMES:
                im = Image.new('RGBA', (224, 256))
                for suf in ('', '_desk'):
                    p = A / f'work_{sp}_{d}_{f}{suf}.png'
                    if p.exists():
                        im.alpha_composite(Image.open(p).convert('RGBA'))
                for pts, bb in IW.dark_blobs(im, c2):
                    n += 1
                    bad.append(f'work_{sp}_{d}_{f}：孤立小黑塊 {len(pts)} 點，在 {bb}')
            print(f'孤立小黑塊 {sp} {d}：{n} 塊（面積 {c2["area"][0]}～{c2["area"][1]}、最短邊 ≥ {c2["min"]}）')
    # 5. 中繼資料、大小
    big = []
    for base in (A, ROOT / 'assets'):
        for p in sorted(base.rglob('*.png')):
            m = chunks(p)
            if m:
                bad.append(f'{p.relative_to(ROOT)}：有中繼資料 {sorted(x.decode() for x in m)}')
            if p.stat().st_size > 1_000_000:
                big.append(f'{p.relative_to(ROOT)}（{p.stat().st_size / 1e6:.2f} MB）')
    print('中繼資料：查過 remote/v2/assets、assets 的所有 PNG')
    print('超過 1 MB：' + ('、'.join(big) if big else '無'))
    for n in notes:
        print('注意：' + n)
    if bad:
        print('不合格：')
        for b in bad:
            print('  - ' + b)
        sys.exit(1)
    print('全部合格')


if __name__ == '__main__':
    main()
