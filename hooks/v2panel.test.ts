// Desktop 面板 v2 辦公室：座位排法跟手機版同一套、SVG 壓在面板上限內、名牌與主管標示畫得出來
import { expect, test } from 'claude-code/testing'

import { assign, demoPeople, emptyStore, tablesOut } from './officeV2'
import { SVG_MAX } from './scene'
import { LITE_AT, _v2PanelSvgAt, plateLines, v2PanelSvg } from './v2panel'

const MODE = { idle: 'idle', thinking: 'thinking', typing: 'typing', reading: 'reading', waiting: 'waiting', done: 'done', blocked: 'blocked' }
function office(n: number) {
  const S = emptyStore()
  const people = demoPeople(n, MODE, 0)
  const { map } = assign(S, people, 0)
  return { people: people.map(p => ({ ...p, seat: map.get(p.id) })), tables: tablesOut(S, people) }
}

test('v2 panel: teams sit at collaboration tables, everyone else in the office area, SVG stays under the Desktop limit', () => {
  for (const n of [0, 3, 12, 30, 60]) {
    const { people, tables } = office(n)
    expect(people.filter(p => p.team).every(p => /^t\d+\./.test(p.seat!))).toBe(true)
    const { svg } = v2PanelSvg(people, tables, { frame: 0, pxWidth: 900, pxHeight: 700 })
    expect(svg.length).toBeLessThanOrEqual(SVG_MAX)
    for (const p of people.slice(0, 5)) expect(svg).toContain(p.plate.slice(0, 2))
  }
})

test('v2 panel: managers get a gold nameplate and waiting people a pulsing ring', () => {
  const { people, tables } = office(12)
  const { svg } = v2PanelSvg(people, tables, { frame: 0, pxWidth: 600 })
  expect(svg).toContain('★')
  expect(people.some(p => p.mode === 'waiting')).toBe(true)
  expect(svg).toContain('stroke="#ff9a3c"')
})

test('v2 panel budget (art A review ②, 0.64.2): 60 people + 9 mail notices draw everything; the lighter levels start only above 90% of the limit', () => {
  const run = (n: number) => {
    const { people, tables } = office(n)
    const notices = people.slice(0, 9).map(p => ({ id: p.id, start: 0, end: 100 }))
    return v2PanelSvg(people, tables, { frame: 1, pxWidth: 900, pxHeight: 700, notices }).svg
  }
  const s60 = run(60)
  expect(s60.length).toBeLessThanOrEqual(LITE_AT)
  expect(s60).toContain('stroke="#d84315"') // 信封還在
  expect(LITE_AT).toBe(117964)
})

test('0.64.2 shrink: sprites are one <svg> definition each plus short <use>s; typing and the waiting ring are shared CSS animations, no <animate> left', () => {
  const { people, tables } = office(30)
  const { svg } = v2PanelSvg(people, tables, { frame: 0, pxWidth: 1120, pxHeight: 920 })
  expect(svg).not.toContain('<animate')
  expect(svg).toContain('@keyframes po-t')
  expect(svg).toContain('class="w"')
  expect(svg).not.toMatch(/<svg x=/) // 不再有巢狀的素材 <svg>
  const ids = [...svg.matchAll(/<svg id="(s[0-9a-z]+)"/g)].map(m => m[1])
  expect(new Set(ids).size).toBe(ids.length) // 每種素材只定義一次
  for (const m of svg.matchAll(/<use href="#(s[0-9a-z]+)"/g)) expect(ids).toContain(m[1])
})

test('0.64.2 (advisor): at an everyday size (30 people) nothing is left out, the third level never kicks in', () => {
  const { people, tables } = office(30)
  const o = { frame: 0, pxWidth: 1120, pxHeight: 920, planes: [{ fromId: people[0].id, toId: people[3].id, start: 0 }] }
  expect(v2PanelSvg(people, tables, o).svg).toBe(_v2PanelSvgAt(people, tables, o, 0).svg)
})

const worst = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `c-${i}`, plate: `⚡同事${i}號很長的名牌`, mode: i % 3 ? 'typing' : 'waiting', species: ['claude', 'chatgpt', 'gemini'][i % 3], seat: `o${i}`, role: i % 8 ? 'staff' : 'manager' }))
test('0.64.2 target: 80 people (worst case: all ⚡, two thirds typing, one third waiting) and 80 demo people stay at or under 117,964 in the v2 picture', () => {
  const a = v2PanelSvg(worst(80), [], { frame: 0, pxWidth: 1120, pxHeight: 920 }).svg
  const { people, tables } = office(80)
  const b = v2PanelSvg(people, tables, { frame: 0, pxWidth: 1120, pxHeight: 920 }).svg
  console.log(`80 people: worst ${a.length}, demo ${b.length}`)
  for (const s of [a, b]) { expect(s.length).toBeLessThanOrEqual(LITE_AT); expect(s).toContain('data:image/png;base64,') }
})

// 0.65.10：面板素材表換成工作圖後小了約 1.9 萬字（66,484 → 47,404），第三級從 100 人延到 120 人才開
test('0.64.2 (advisor), 0.65.10 numbers: the 120-person demo office (teams at tables) turns on the third level and still draws the v2 picture under the limit, waiting still orange', () => {
  const { people, tables } = office(120)
  const o = { frame: 0, pxWidth: 1120, pxHeight: 920 }
  expect(_v2PanelSvgAt(people, tables, o, 2).svg.length).toBeGreaterThan(LITE_AT) // 前兩級省完還超過九成
  const { svg } = v2PanelSvg(people, tables, o)
  expect(svg).toBe(_v2PanelSvgAt(people, tables, o, 3).svg)
  expect(svg.length).toBeLessThanOrEqual(SVG_MAX)
  expect(svg).not.toContain('@keyframes')
  expect(svg).toContain('fill="#ff9a3c"')
})

test('0.64.2 (advisor) third level: when it is on, typing and the ring stop moving, but the waiting colour, hand icon and nameplates still show', () => {
  const ppl = worst(30)
  const still = _v2PanelSvgAt(ppl as any, [], { frame: 0, pxWidth: 1120, pxHeight: 920 }, 3).svg
  expect(still).not.toContain('@keyframes')
  expect(still).not.toMatch(/class="(a0|a1|b0|b1|w)"/)
  expect(still).toContain('stroke="#ff9a3c"') // 閃圈停住，但還在
  expect(still).toContain('fill="#ff9a3c"') // 等你回覆的橘色名牌
  expect(still).toContain('同事1號')
  const moving = _v2PanelSvgAt(ppl as any, [], { frame: 0, pxWidth: 1120, pxHeight: 920 }, 0).svg
  expect(moving).toContain('class="a0"')
})

test('v2 panel table plate (art A review ③): the head count always stays; a long name shrinks, then wraps to two lines, never cut before the count', () => {
  const short = plateLines('簡報團隊', '（4人）')
  expect(short.lines).toEqual(['簡報團隊（4人）'])
  const long = plateLines('資料整理主管團隊的超長協作桌名字一定要換行才放得下', '（6人）')
  expect(long.lines.length).toBe(2)
  expect(long.lines[1].endsWith('（6人）')).toBe(true)
  expect(long.lines.join('')).toBe('資料整理主管團隊的超長協作桌名字一定要換行才放得下（6人）') // 沒有被截
  const huge = plateLines('一'.repeat(80), '（8人）')
  expect(huge.lines[1].endsWith('…（8人）')).toBe(true) // 真的太長：只截桌名，人數留著
  const { people, tables } = office(12)
  tables[0] = { ...tables[0], name: '資料整理主管團隊的超長協作桌名字一定要換行才放得下' }
  const { svg } = v2PanelSvg(people, tables, { frame: 0, pxWidth: 900, pxHeight: 700 })
  expect(svg).toContain(`（${tables[0].size}人）`)
})

// 0.65.2 舊椅子刪除：boss_chair.png、ctableN_chairs.png 刪了，退路也拿掉；素材表裡沒有 far_chair 時遠側不畫椅子（不退回舊主管椅）
import { V2_SPRITES } from './sheetV2'
test('0.65.2 far chairs: drawn from far_chair/boss_chair_front only; without far_chair in the sheet no far chair at all (no old boss_chair fallback)', () => {
  expect(V2_SPRITES.boss_chair).toBeUndefined() // 舊主管椅不在素材表
  const vb = (n: string) => `viewBox="${V2_SPRITES[n].slice(0, 4).join(' ')}"`
  const { people, tables } = office(30)
  const on = v2PanelSvg(people, tables, { frame: 0, pxWidth: 900, pxHeight: 700 }).svg
  expect(on).toContain(vb('far_chair'))
  const keep = { far: V2_SPRITES.far_chair, boss: V2_SPRITES.boss_chair_front }
  const bossVb = vb('boss_chair_front'), farVb = vb('far_chair')
  try {
    delete (V2_SPRITES as any).far_chair; delete (V2_SPRITES as any).boss_chair_front
    const off = v2PanelSvg(people, tables, { frame: 0, pxWidth: 900, pxHeight: 700 })
    expect(off.svg).not.toContain(farVb)
    expect(off.svg).not.toContain(bossVb)
    expect(off.svg.length).toBeLessThan(on.length) // 少了椅子，其他照畫
    for (const p of people.slice(0, 5)) expect(off.svg).toContain(p.plate.slice(0, 2))
  } finally { V2_SPRITES.far_chair = keep.far; V2_SPRITES.boss_chair_front = keep.boss }
})

// 0.65.10（顧問 Codex 補充裁示第 2 點）：同一排由左往右畫（超出欄寬的 Codex 電繪板、翅膀尖被右邊的人蓋住）。
// 畫的順序只看座位，不看名冊順序：名冊倒過來，畫出來一模一樣（手機 scene.js 同一個排序）
test('0.65.10: people are drawn left to right by seat, so the panel picture does not depend on roster order', () => {
  const { people, tables } = office(30)
  const o = { frame: 0, pxWidth: 1120, pxHeight: 920 }
  const a = v2PanelSvg(people, tables, o).svg
  const b = v2PanelSvg([...people].reverse(), tables, o).svg
  expect(b).toBe(a)
})

test('think-anim (user 11/28): thinking plays the same work animation as typing (frames 0 and 2), idle stays on frame 0; the status light blinks only when typing', () => {
  const { people, tables } = office(20)
  const o = { frame: 0, pxWidth: 1120, pxHeight: 920 }
  const as = (mode: string) => v2PanelSvg(people.map(p => ({ ...p, mode })), tables, o).svg
  const typing = as('typing'), thinking = as('thinking'), idle = as('idle')
  const swaps = (svg: string) => (svg.match(/<use class="a1"/g) || []).length
  expect(swaps(typing)).toBeGreaterThan(0)
  expect(swaps(thinking)).toBe(swaps(typing)) // 思考跟打字播同樣多的第 2 格
  expect(swaps(idle)).toBe(0)
  const blinks = (svg: string) => (svg.match(/<g class="a0"><circle/g) || []).length
  expect(blinks(typing)).toBeGreaterThan(0)
  expect(blinks(thinking)).toBe(0) // 思考：燈亮著不閃
  expect((thinking.match(/fill="#4ade80"/g) || []).length).toBe((typing.match(/fill="#4ade80"/g) || []).length) // 亮燈數一樣
})

// 0.65.15 團隊分桌（顧問裁示）：面板跟手機一樣，分桌接在主桌後面；桌子不重疊、不超出場景寬；分桌不標缺主管
import { plan } from './v2panel'
test('v2 panel 0.65.15 split: the split table follows its main table, no tables overlap, label 〈main〉（2）, never 缺主管', () => {
  const S = emptyStore()
  const people = [...demoPeople(24, MODE, 0, 12)]
  const { map } = assign(S, people, 0)
  const tables = tablesOut(S, people, map)
  const sp = tables.find(t => 'splitOf' in t)!, main = tables.find(t => t.id === (sp as any).splitOf)!
  expect(main.size).toBe(8)
  expect(sp.size).toBe(4)
  for (const w of [360, 600, 900, 1400]) {
    const P = plan(w, tables as any, 20)
    const ids = P.tables.map(t => t.id)
    expect(ids.indexOf(sp.id)).toBe(ids.indexOf(main.id) + 1)
    for (let i = 0; i < P.tables.length; i++) {
      const a = P.tables[i]
      expect(a.x).toBeGreaterThanOrEqual(0)
      expect(a.x + a.w).toBeLessThanOrEqual(P.w)
      for (let j = i + 1; j < P.tables.length; j++) { const c = P.tables[j]; expect(a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h).toBe(false) }
    }
  }
  const { svg } = v2PanelSvg(people.map(p => ({ ...p, seat: map.get(p.id) })), tables, { frame: 0, pxWidth: 900, pxHeight: 700 })
  expect(svg).toContain(`${main.name}（2）`)
  expect(svg).not.toContain('缺主管')
  // 分桌接在主桌後面：就算分桌 id 比別張桌小也一樣（主桌 id 大）
  const P2 = plan(900, [{ id: 9, name: 'a', size: 8 }, { id: 2, name: 'a（2）', size: 4, splitOf: 9, part: 2 }, { id: 5, name: 'b', size: 4 }] as any, 4)
  expect(P2.tables.map(t => t.id)).toEqual([5, 9, 2])
})

test('tables 4/8 (condition 2): a new plugin talking to an old server that still sends a 6-seat table with 6 people draws all 6 (on the 8-seat art); a 2-seat table draws on the 4-seat art', () => {
  const S = emptyStore()
  S.tables.push({ id: 1, name: '舊六人桌', size: 6 } as any, { id: 2, name: '舊二人桌', size: 2 } as any)
  S.nextId = 3
  const P = (i: number, seat: string) => ({ id: `p${i}`, plate: `人${i}號`, name: `n${i}`, role: 'staff', mode: 'idle', seat })
  const people = [...Array.from({ length: 6 }, (_, i) => P(i, `t1.${i}`)), P(6, 't2.0'), P(7, 't2.1')]
  const tables = tablesOut(S, people as any) // 不跑 assign：模擬舊伺服器原樣送來的 2、6 人桌
  const svg = v2PanelSvg(people as any, tables, { frame: 0, pxWidth: 1120, pxHeight: 920 }).svg
  for (const p of people) expect([p.plate, svg.includes(p.plate)]).toEqual([p.plate, true]) // 每個人的名牌都畫出來
})
