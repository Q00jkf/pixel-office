// 0.65.10 新桌椅＋工作圖（顧問 team-v2/工作圖上線-裁示-2026-11-27.md）：中繼資料、檔名張數、狀態燈座標、桌後緣。像素層面的檢查在 assets/check_work.py
import { expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '..')
const A = join(ROOT, 'remote', 'v2', 'assets')
const M = JSON.parse(readFileSync(join(A, 'manifest.json'), 'utf8'))
const SP = ['claude', 'chatgpt', 'gemini', 'deepseek']
const FR = ['sit', '0', '1', '2', '3']

function pngs(dir: string): string[] {
  const out: string[] = []
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...pngs(p))
    else if (e.name.endsWith('.png')) out.push(p)
  }
  return out
}
/** PNG 的 chunk 名稱（不解碼影像） */
function chunks(p: string): string[] {
  const b = readFileSync(p), out: string[] = []
  if (b.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return ['not-png']
  for (let i = 8; i + 8 <= b.length;) {
    const n = b.readUInt32BE(i), t = b.subarray(i + 4, i + 8).toString('latin1')
    out.push(t)
    i += 12 + n
    if (t === 'IEND') break
  }
  return out
}

test('public release (advisor condition 3): no PNG under remote/v2/assets or assets carries tEXt, iTXt, zTXt, eXIf or iCCP; files over 1 MB are listed', () => {
  const bad: string[] = [], big: string[] = []
  for (const p of [...pngs(A), ...pngs(join(ROOT, 'assets'))]) {
    const meta = chunks(p).filter(t => ['tEXt', 'iTXt', 'zTXt', 'eXIf', 'iCCP'].includes(t))
    if (meta.length) bad.push(`${p.slice(ROOT.length + 1)} ${meta.join(',')}`)
    if (statSync(p).size > 1_000_000) big.push(p.slice(ROOT.length + 1))
  }
  if (big.length) console.log(`over 1 MB: ${big.join(', ')}`)
  expect(bad).toEqual([])
})

test('work images: 40 person layers, 20 far desk layers, 10 Gemini projection layers, all registered; the old sit/type images and any action_over/down_hand are gone', () => {
  const person = SP.flatMap(sp => ['down', 'up'].flatMap(d => FR.map(f => `work_${sp}_${d}_${f}`)))
  const desk = SP.flatMap(sp => FR.map(f => `work_${sp}_down_${f}_desk`))
  const holo = ['down', 'up'].flatMap(d => FR.map(f => `work_gemini_${d}_${f}_holo`))
  const files = new Set(readdirSync(A).filter(n => n.endsWith('.png')).map(n => n.slice(0, -4)))
  for (const n of [...person, ...desk, ...holo]) {
    expect(files.has(n)).toBe(true)
    expect(M[n]).toEqual({ w: 224, h: 256 })
  }
  expect([...files].filter(n => n.startsWith('work_')).length).toBe(70)
  expect([...files].filter(n => /^full_[a-z]+_(up|down)_(sit|type)_\d+$/.test(n))).toEqual([])
  expect(Object.keys(M).filter(n => /^full_[a-z]+_(up|down)_(sit|type)_\d+$/.test(n))).toEqual([])
  expect([...files].filter(n => /action_over|down_hand/.test(n))).toEqual([])
})

test('status lights: every species and direction has a point (feet origin, scene units) shared by phone and panel; projection alpha is one constant', () => {
  for (const sp of SP) for (const d of ['down', 'up']) {
    const L = M.work_lights?.[sp]?.[d]
    expect(Array.isArray(L) && L.length === 2 && L.every((v: unknown) => typeof v === 'number')).toBe(true)
    expect(Math.abs(L[0])).toBeLessThan(14.2) // 在這一欄裡
    expect(L[1]).toBeLessThan(0) // 在腳底上面
  }
  expect(typeof M.work_holo_alpha).toBe('number')
  expect(M.work_holo_alpha).toBeGreaterThan(0)
  expect(M.work_holo_alpha).toBeLessThan(1)
  const panel = readFileSync(join(ROOT, 'hooks', 'sheetV2.ts'), 'utf8')
  expect(panel).toContain(`V2_HOLO_ALPHA: number | undefined = ${M.work_holo_alpha}`)
})

test('new tables: far edge pushed down 28 px (far_edge_y) in tables_geom; screens are no longer coloured (scene.js and v2panel.ts have no scr fill)', () => {
  for (const t of ['ctable4', 'ctable8', 'office2']) expect(typeof M.tables_geom[t].far_edge_y).toBe('number')
  expect(M.tables_geom.ctable8.far_edge_y).toBe(111)
  expect(M.tables_geom.ctable4.far_edge_y).toBe(111) // 0.65.19 新 ctable4＝8 人桌中間兩欄

  const js = readFileSync(join(A, '..', 'scene.js'), 'utf8'), ts = readFileSync(join(ROOT, 'hooks', 'v2panel.ts'), 'utf8')
  expect(js).not.toMatch(/SCREEN\[p\.mode\]/)
  expect(ts).not.toMatch(/SCREEN\[p\.mode\]/)
})

// 0.65.19 協作桌只能 4 或 8（顧問「桌子只有 4 和 8」裁示）：新 ctable4 整筆換掉、ctable2／6 拿掉、遠側切線固定 178.2
test('tables 4/8: the new ctable4 (450×396, two columns 186 px apart) replaces the old one; ctable2 and ctable6 are gone from the manifest, the sheet and the folder; CUT_Y stays 178.2', () => {
  const g = M.tables_geom.ctable4
  expect([g.w, g.h, g.desk_top, g.far_edge_y]).toEqual([450, 396, 119, 111])
  expect(g.cols.map((c: any) => c.cx)).toEqual([131.5, 317.5])
  expect([M.ctable4, M.ctable4_over]).toEqual([{ w: 450, h: 396 }, { w: 450, h: 396 }])
  for (const n of ['ctable2', 'ctable6']) {
    expect(M.tables_geom[n]).toBeUndefined()
    expect(M[n]).toBeUndefined()
    expect(existsSync(join(A, `${n}.png`))).toBe(false)
    expect(existsSync(join(A, `${n}_over.png`))).toBe(false)
  }
  const sheet = readFileSync(join(ROOT, 'hooks', 'sheetV2.ts'), 'utf8')
  expect(sheet).not.toMatch(/"ctable[26]/)
  expect(readFileSync(join(ROOT, 'assets', 'import_work.py'), 'utf8')).toMatch(/^CUT_Y = 178\.2$/m)
})

test('tables 4/8 (condition 3): the three chairs keep their 0.65.18 size in the panel sheet (u4 fixed to the old 4-seat table)', () => {
  const sheet = readFileSync(join(ROOT, 'hooks', 'sheetV2.ts'), 'utf8')
  const sp = JSON.parse(/V2_SPRITES[^=]*=\s*(\{.*?\})\n/.exec(sheet)![1])
  expect(sp.chair_back.slice(2)).toEqual([22, 25, 18.092, 21.223])
  expect(sp.far_chair.slice(2)).toEqual([37, 37, 30.617, 30.617])
  expect(sp.boss_chair_front.slice(2)).toEqual([37, 37, 30.617, 30.617])
})
