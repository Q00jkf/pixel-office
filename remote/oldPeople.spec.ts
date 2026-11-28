// 0.65.4 舊人物圖刪除：手機 assets 不再有 <角色>_front／_back（8 張），清單頭像改用 face_<角色>（從 MG1 正面站姿裁臉）
import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const DIR = join(import.meta.dir, 'v2', 'assets')
const M = JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8'))
const SP = ['claude', 'chatgpt', 'gemini', 'deepseek']

test('manifest and assets folder no longer carry the old <species>_front/_back images', () => {
  const old = Object.keys(M).filter(k => /_(front|back)$/.test(k) && !['chair_back', 'boss_chair_front'].includes(k))
  expect(old).toEqual([])
  for (const sp of SP) for (const d of ['front', 'back']) expect(existsSync(join(DIR, `${sp}_${d}.png`))).toBe(false)
})

test('face_<species> avatars exist for all four species, are registered square, and stay small', () => {
  for (const sp of SP) {
    const n = `face_${sp}`
    expect(M[n]).toEqual({ w: 128, h: 128 })
    const b = readFileSync(join(DIR, n + '.png'))
    expect(b.length).toBeLessThan(24_000)
  }
})

test('scene.js no longer names the old images and uses face_ for avatars', () => {
  const js = readFileSync(join(import.meta.dir, 'v2', 'scene.js'), 'utf8')
  expect(js).not.toMatch(/(claude|chatgpt|gemini|deepseek)_(front|back)|_front`|_back`|'_front'|\+ '_front'/)
  expect((js.match(/src\('face_' \+ faceOf\(p\)\)/g) || []).length).toBe(4) // 同桌名單、等你回覆、人事室、關係圖（0.66.0 合進公開版的關係分頁；0.65.5 拿掉開會後，開會的參與者名單不在了）
})
