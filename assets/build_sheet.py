# 由 2dpig/PixelOfficeAssets.png（家具、寵物、椅子）和手機版 MG1 人物圖產生 Desktop 向量畫面（簡化畫面、舊 Desktop 畫面）用的素材表：
#   assets/office-sheet.png —— 原素材表去掉天空（上 40 列）＋ 4 種角色 × 6 格人物（0.65.4 起，取代 2dPig 的 5 個人 × 9 種上衣）
#   hooks/sheet.ts          —— 上面那張的 base64 與每個圖素的裁切框（vector.ts 用）
# 用法：python assets/build_sheet.py（改了這支或素材就重跑，兩個產物都進 repo；人物格讀 remote/v2/assets/full_*，要先有那批圖）
import base64, io, sys
from pathlib import Path
from PIL import Image

sys.stdout.reconfigure(encoding='utf-8')
HERE = Path(__file__).resolve().parent
SRC = HERE / '2dpig' / 'PixelOfficeAssets.png'
TOP = 40  # 天空不用
CELL_W, CELL_H = 20, 25  # 人物格：腳底貼格底、身體中線在 x=10，頭的中心在 (10, HEAD_Y)

# 原素材表上的圖素（x, y, w, h，原座標；輸出時 y 減 TOP）
SPRITES = {
    'cat': (65, 129, 16, 13), 'corgi': (59, 146, 24, 11),
    'chairRed': (6, 41, 11, 22), 'chairYellow': (19, 41, 11, 22), 'chairGreen': (32, 41, 11, 22),
    'chairBlue': (45, 41, 11, 22), 'chairWhite': (58, 41, 11, 22), 'chairGray': (71, 41, 11, 22),
    'table': (85, 47, 26, 16), 'tableLong': (115, 47, 40, 16),
    'partition': (171, 44, 79, 17), 'panel': (188, 63, 17, 19), 'post': (207, 63, 4, 27),
    'plant': (170, 65, 14, 19), 'wall': (84, 70, 26, 20),
    'window': (59, 96, 26, 21), 'windowNote': (88, 96, 26, 21), 'door': (98, 120, 16, 31),
    'sofaGray': (119, 66, 33, 15), 'sofaBlue': (120, 83, 33, 16), 'sofaGreen': (120, 102, 33, 16), 'sofaOrange': (120, 121, 33, 16),
    'coffee': (159, 91, 7, 11), 'mug': (169, 95, 8, 7), 'calendar': (234, 81, 17, 11),
    'flagIndia': (179, 94, 12, 9), 'flagUK': (193, 94, 12, 9), 'flagUS': (207, 94, 12, 9),
    'picBlue': (222, 94, 6, 8), 'picOrange': (230, 94, 6, 8), 'picSunset': (239, 94, 11, 8),
    'clock': (159, 108, 19, 6), 'paper': (183, 107, 6, 8), 'paper2': (192, 107, 6, 9), 'printer': (200, 107, 9, 9),
    'pc': (233, 106, 15, 19), 'monitorSide': (240, 128, 6, 19), 'keyboard': (233, 135, 5, 12),
    'boxRed': (211, 119, 11, 8), 'boxBlue': (211, 129, 11, 8), 'boxGreen': (211, 140, 11, 8), 'outlet': (211, 151, 10, 6),
    'binGreen': (116, 143, 9, 14), 'binRed': (126, 143, 9, 14), 'binBlue': (136, 143, 9, 14), 'cooler': (147, 140, 9, 17),
    'vending': (159, 123, 24, 34), 'fridge': (184, 126, 24, 31),
}

# 人物（0.65.4）：MG1 四種角色的手機版人物圖（224×256，腳底在 (112, 250)、臉的中心約在 (112, 86)）裁 MG1_BOX 再縮成 1/10 → 20×25 一格。
# 縮完 alpha 只留全透明／全不透明（像素畫不要半透明毛邊）；腳底在格子第 24 列、身體中線 x=10、臉的中心 y≈7.6
SPECIES = ['claude', 'chatgpt', 'gemini', 'deepseek']  # 順序＝vector.ts 的 SPECIES
MG1 = HERE.parent / 'remote' / 'v2' / 'assets'
MG1_BOX = (12, 10, 212, 260)
HEAD_Y = 7.6
# 每格的來源：'' 正面站、a／b 正面走（左右腳各抬一次）、la／lb 側走（朝左，往右走時整張翻面）、k 背面站
FRAMES = {'': 'down_stand_0', 'a': 'down_walk_2', 'b': 'down_walk_6', 'la': 'left_walk_2', 'lb': 'left_walk_6', 'k': 'up_stand_0'}

# 自己畫的寵物（2dPig 素材沒有）：跟素材的黑貓、柯基同一種畫法 —— 1 像素 #1a1c2c 描邊、Sweetie 16 色、朝左（往右走時翻面）
PET_COLORS = {
    'k': '1a1c2c', 'w': 'f4f4f4', 'g': '94b0c2', 'd': '333c57', 'o': 'ef7d57', 'r': 'b13e53',
    's': 'ffcd75', 'c': 'ef7d57', 'h': '5d275d', 'u': '41a6f6', 'U': '3b5dc9',
}
PETS = {
    # 山雀（シマエナガ風）：白圓身、背上黑翅、長尾、小黑眼
    'birdSit': [
        '......kkkk......',
        '....kkwwwwkk....',
        '...kwwwwwwwwk...',
        '..kwkwwwwwwwwk..',
        '.kkwwwwwwwggdk..',
        '..kwwowwwwgdddkkk',
        '..kwwwwwwwdddddddk',
        '..kgwwwwwwwdddkkkk',
        '...kgwwwwwwwgk....',
        '....kkkkkkkkk.....',
        '......k...k.......',
    ],
    'birdFly': [
        '.........kk.......',
        '........kddk......',
        '......kkkdddk.....',
        '....kkwwwkddk.....',
        '...kwwwwwwkdk.....',
        '..kwkwwwwwwwk.....',
        '.kkwwwwwwwggk.....',
        '..kwwowwwwgddkkk..',
        '..kgwwwwwwddddddk.',
        '...kgwwwwwwgkkkkk.',
        '....kkkkkkkk......',
        '..................',
        '..................',
    ],
    # 翅膀往下拍（跟 birdFly 同大小 18×13、身體高 1 像素＝下拍時身體往上）：飛的時候兩格快速交替才像在拍翅
    'birdFlap': [
        '..................',
        '..................',
        '....kkkkkkk.......',
        '...kwwwwwwwk......',
        '..kwkwwwwwwwk.....',
        '.kkwwwwwwwggk.....',
        '..kwwowwwwgddkkk..',
        '..kgwwwwkdddddddk.',
        '...kgwwkdddkkkkk..',
        '....kkkddddk......',
        '.......kdddk......',
        '........kddk......',
        '.........kk.......',
    ],
    # 寶寶：藍色連身衣、白尿布
    'babySit': [
        '....kkkk.....',
        '...khhhhk....',
        '..kssssssk...',
        '.kssssssssk..',
        '.kskssssksk..',
        '.kcssssssck..',
        '..kssrrssk...',
        '...kkkkkk....',
        '..kuuuuuuk...',
        '.ksuuuuuusk..',
        '.kkUuuuuUkk..',
        '..kwwwwwwk...',
        '.kssk..kssk..',
        '..kk....kk...',
    ],
    'babyCrawl': [
        '....kkkk..........',
        '...khhhhk.........',
        '..kssssssk........',
        '.kssssssssk.......',
        '.kskssssksk.......',
        '.kcssssssck.kkkkk.',
        '..kssrrssk.kuuuuuk',
        '...kkkkkkkkuuuuwwk',
        '....kuuuuuuuuuwwwk',
        '....kuuuuuuUUUwwwk',
        '....kssk.kUUk.kssk',
        '.....kk...kk...kk.',
    ],
}

# 正面／背面椅（素材只有側面椅）：a 描邊、b 主色、c 暗色、d 椅腳，顏色從同色側面椅取；同一個像素大小
# 正面：人坐在椅子前面、面向畫面（員工座位、會議室上排）；背面：椅背擋住背對畫面的人（會議室下排、主管）
CHAIR_FRONT = [
    '....aaaaaaa....',
    '...abbbbbbba...',
    '...abbbbbbba...',
    '...abbbbbbba...',
    '...acccccccа...'.replace('а', 'a'),
    '....aaaaaaa....',
    '......aca......',
    '.aaaaaaaaaaaaa.',
    '.abbbbbbbbbbba.',
    '.accccccccccca.',
    '.aaaaaaaaaaaaa.',
    '..ad.......da..',
    '..ad.......da..',
    '..ad.......da..',
    '..aa.......aa..',
    '...............',
]
CHAIR_BACK = [
    '...aaaaaaaaa...',
    '..abbbbbbbbba..',
    '..acccccccccа..'.replace('а', 'a'),
    '..accccccccca..',
    '..accccccccca..',
    '...aaaaaaaaa...',
    '......aca......',
    '.aaaaaaaaaaaaa.',
    '.accccccccccca.',
    '.aaaaaaaaaaaaa.',
    '..ad.......da..',
    '..aa.......aa..',
]
# 桌子 T1（jacky 2026-10-27 選）：素材的橘桌換成白桌面、淺灰邊、灰腳；只換桌子的框，人物膚色也有 #ef7d57
DESK_COLORS = {(0xef, 0x7d, 0x57): (0xf4, 0xf7, 0xfa), (0xb1, 0x3e, 0x53): (0xc3, 0xcf, 0xdc), (0x5d, 0x27, 0x5d): (0x56, 0x6c, 0x86)}
DESKS = ['table', 'tableLong']


def recolor_desks(body: Image.Image):
    px = body.load()
    for k in DESKS:
        x, y, w, h = SPRITES[k]
        for j in range(y - TOP, y - TOP + h):
            for i in range(x, x + w):
                r, g, b, a = px[i, j]
                if a and (r, g, b) in DESK_COLORS:
                    px[i, j] = DESK_COLORS[(r, g, b)] + (a,)


# 中華民國國旗（jacky 2026-10-27：國旗用台灣）：跟素材國旗同大小 12×9、同一種 #333c57 描邊
FLAG_TW = [
    'aaaaaaaaaaaa',
    'aUUwUUddddda',
    'aUwwwUddddda',
    'aUUwUUddddda',
    'aUUUUUddddda',
    'adddddddddda',
    'adddddddddda',
    'adddddddddda',
    'aaaaaaaaaaaa',
]
FLAG_COLORS = {'a': '333c57', 'U': '3b5dc9', 'w': 'f4f4f4', 'd': 'b13e53'}


CHAIR_COLORS = ['Gray']  # 椅子統一灰色（jacky 2026-10-27）


def chair_image(rows, src: Image.Image, color: str):
    x, y, _, _ = SPRITES[f'chair{color}']
    pal = {'a': src.getpixel((x, y + 8)), 'b': src.getpixel((x + 4, y + 9)), 'c': src.getpixel((x + 1, y + 9)), 'd': src.getpixel((x + 1, y + 18))}
    im = Image.new('RGBA', (len(rows[0]), len(rows)))
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in pal:
                im.putpixel((i, j), pal[ch])
    return im


def pet_image(rows):
    w = max(len(r) for r in rows)
    im = Image.new('RGBA', (w, len(rows)))
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in PET_COLORS:
                im.putpixel((i, j), rgb(PET_COLORS[ch]) + (255,))
    return im


def rgb(h: str):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def person(sp: str, frame: str) -> Image.Image:
    im = Image.open(MG1 / f'full_{sp}_{FRAMES[frame]}.png').convert('RGBA').crop(MG1_BOX)
    im = im.resize((CELL_W, CELL_H), Image.LANCZOS)
    a = im.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
    im.putalpha(a)
    clear = Image.new('RGBA', im.size)
    return Image.composite(im, clear, a)


def main():
    src = Image.open(SRC).convert('RGBA')
    body = src.crop((0, TOP, src.width, src.height))
    recolor_desks(body)
    per_row = src.width // CELL_W
    cells = [(sp, f) for sp in SPECIES for f in FRAMES]
    rows = -(-len(cells) // per_row)
    people = Image.new("RGBA", (src.width, body.height + rows * CELL_H))
    people.alpha_composite(body, (0, 0))
    boxes = {k: (x, y - TOP, w, h) for k, (x, y, w, h) in SPRITES.items()}
    for n, (sp, f) in enumerate(cells):
        px, py = (n % per_row) * CELL_W, body.height + (n // per_row) * CELL_H
        people.alpha_composite(person(sp, f), (px, py))
        boxes[f'p{sp}{f}'] = (px, py, CELL_W, CELL_H)
    # 寵物、正背面椅接在人物格最後一列的空位後面，放不下就另起一列
    extras = {k: pet_image(v) for k, v in PETS.items()}
    flag = Image.new('RGBA', (len(FLAG_TW[0]), len(FLAG_TW)))
    for j, r in enumerate(FLAG_TW):
        for i, ch in enumerate(r):
            flag.putpixel((i, j), rgb(FLAG_COLORS[ch]) + (255,))
    extras['flagTW'] = flag
    for color in CHAIR_COLORS:
        extras[f'chairFront{color}'] = chair_image(CHAIR_FRONT, src, color)
        extras[f'chairBack{color}'] = chair_image(CHAIR_BACK, src, color)
    px, py = (len(cells) % per_row) * CELL_W + 2, body.height + (len(cells) // per_row) * CELL_H
    spots = {}
    for k, im in extras.items():
        if px + im.width > src.width:
            px, py = 2, py + CELL_H
        spots[k] = (px, py + CELL_H - im.height)
        px += im.width + 2
    sheet = Image.new('RGBA', (src.width, py + CELL_H))
    sheet.alpha_composite(people, (0, 0))
    for k, im in extras.items():
        sheet.alpha_composite(im, spots[k])
        boxes[k] = (*spots[k], im.width, im.height)
    out = io.BytesIO()
    # MG1 人物格顏色多：轉 256 色調色盤（像素畫不抖色）再存，base64 才不會變大（簡化畫面整張 Svg 有字數上限）
    sheet.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(out, 'PNG', optimize=True)
    png = out.getvalue()
    (HERE / 'office-sheet.png').write_bytes(png)
    entries = ',\n'.join(f'  {k}: [{x}, {y}, {w}, {h}]' for k, (x, y, w, h) in boxes.items())
    ts = (
        '// 由 assets/build_sheet.py 產生，不要手改。素材：2dPig「Pixel Office」（CC0）https://2dpig.itch.io/pixel-office；人物格是手機版 MG1 人物圖縮圖\n'
        f'export const SHEET_W = {sheet.width}\nexport const SHEET_H = {sheet.height}\n'
        f"export const SPECIES = {SPECIES!r} as const // 人物格 p<角色><格>，格見 build_sheet.py 的 FRAMES\n"
        f'export const CELL = {{ w: {CELL_W}, h: {CELL_H}, headX: 10, headY: {HEAD_Y} }}\n'
        f'export const SPRITES = {{\n{entries},\n}} as const\n'
        'export type SpriteId = keyof typeof SPRITES\n'
        f"export const SHEET_PNG = '{base64.b64encode(png).decode()}'\n"
    )
    (HERE.parent / 'hooks' / 'sheet.ts').write_text(ts, encoding='utf-8', newline='\n')
    print(f'office-sheet.png {sheet.width}x{sheet.height}，{len(png)} bytes，base64 {len(base64.b64encode(png))} 字元')


main()
