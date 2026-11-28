// 自動允許（0.64.1，設計稿 team-v2/電腦版-0.64.1-設計-2026-11-26.md 第 3 節）：這一支只放純函式，伺服器與外掛接線在 0.64.1 做。
// 原則（顧問 11/26 改版裁示）：不擋使用者，只負責「看得見」「查得到」；自動允許預設關、讀不到就當關（fail closed），
// 有長期效果的選項、動到紀錄檔／金鑰／自動允許設定／別人權限的指令，一律照常詢問。
import { createHash } from 'node:crypto'

// ---------- 設定：auto-allow-<port>.json ----------

export type AutoSource = { via: 'jwt' | 'key' | 'panel'; email?: string; exe?: string; parent?: string; pid?: number }
export type AutoAllow = { all: boolean; ids: Record<string, { on: true; at: number; by: AutoSource }> }
export const AUTO_OFF: AutoAllow = { all: false, ids: {} }

/** 讀設定檔：不在、壞掉、格式不對 → 全部關（fail closed）；ids 只留 on===true 的 */
export function parseAutoAllow(text: string | undefined): AutoAllow {
  try {
    const j = JSON.parse(String(text))
    if (!j || typeof j !== 'object' || Array.isArray(j)) return AUTO_OFF
    const ids: AutoAllow['ids'] = {}
    if (j.ids && typeof j.ids === 'object' && !Array.isArray(j.ids))
      for (const [id, v] of Object.entries(j.ids as Record<string, any>)) if (v && v.on === true && typeof v.at === 'number') ids[id] = { on: true, at: v.at, by: v.by && typeof v.by === 'object' ? v.by : { via: 'key' } }
    return { all: j.all === true, ids }
  } catch {
    return AUTO_OFF
  }
}

export const autoOn = (s: AutoAllow, id: string): boolean => s.all || s.ids[id]?.on === true

/** 改設定（POST /auto-allow）：id 或 all；關 all 時一併清掉每個人的（「全部關閉」鈕）。回新設定＋一筆變更紀錄 */
export function setAutoAllow(s: AutoAllow, b: { id?: string; all?: boolean; on: boolean }, by: AutoSource, now: number): { next: AutoAllow; change: { at: number; target: string; on: boolean; by: AutoSource } } | { error: string } {
  if (typeof b.on !== 'boolean') return { error: 'on 要是 true 或 false' }
  if (b.all === true) return { next: b.on ? { all: true, ids: { ...s.ids } } : { all: false, ids: {} }, change: { at: now, target: '*', on: b.on, by } }
  if (typeof b.id !== 'string' || !b.id) return { error: '要給 id 或 all' }
  const ids = { ...s.ids }
  if (b.on) ids[b.id] = { on: true, at: now, by }
  else delete ids[b.id]
  return { next: { all: s.all, ids }, change: { at: now, target: b.id, on: b.on, by } }
}

// 排除清單、autoPick 是純函式，放 hooks/autoRules.ts：伺服器和外掛的等待端共用（外掛環境不載 node:crypto）
export { autoExcluded, autoKnownTool, autoPick, type ExcludeWhy, type StuckLike } from '../hooks/autoRules'
import type { StuckLike } from '../hooks/autoRules'

/** 詢問的指紋：工具、內容、選項文字。判斷時算一次，送鍵前重新擷取畫面再算，一樣才送（顧問條件 1） */
export function stuckPrint(o: { tool?: string; desc?: string; options: StuckLike[] }): string {
  return createHash('sha256').update(JSON.stringify([o.tool ?? '', o.desc ?? '', o.options.map(x => [x.id, x.label])])).digest('hex').slice(0, 32)
}
export const samePrompt = (before: string, again: { tool?: string; desc?: string; options: StuckLike[] } | undefined): boolean => !!again && stuckPrint(again) === before

// ---------- approve-log 的一筆（3.2，顧問條件 4：每筆帶指令前 200 字） ----------

export function autoEntry(o: { at: number; id: string; name: string; tool: string; text: string; how: 'hook' | 'stuck'; pick?: string }): string {
  return JSON.stringify({ at: o.at, kind: 'adopted', id: o.id, name: o.name, tool: o.tool, text: o.text.slice(0, 200), behavior: 'allow', via: 'auto', how: o.how, ...(o.pick ? { pick: o.pick.slice(0, 80) } : {}) })
}
