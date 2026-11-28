// 紀錄檔保護（0.64.1，設計稿 team-v2/電腦版-0.64.1-設計-2026-11-26.md 第 4、5 節）：這一支只放可測的流程與純函式，伺服器接線在 0.64.1 做。
// access-log.jsonl、approve-log.jsonl 是唯一的證據：設 chflags uappnd（同使用者能解，但多一道明顯的動作）、變短告警、最近允許清單。
import { closeSync, existsSync, openSync, renameSync, rmSync, statSync, writeSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

// ---------- 附加一行（顧問條件 3）：只在建檔時給 0600，之後只附加、不再 chmod ----------
// 實測（2026-11-26，macOS）：設了 uappnd 的檔 chmod 回 EPERM、append 照常；原本「append 後 chmod」包在同一個 try，錯誤被吞掉

export type AppendFs = { append: (file: string, line: string) => void }
export const realAppend: AppendFs = {
  append: (file, line) => {
    const fd = openSync(file, 'a', 0o600) // 不存在才會用到 0600；存在就照原權限附加
    try { writeSync(fd, line.endsWith('\n') ? line : line + '\n') } finally { closeSync(fd) }
  },
}

// ---------- 換檔（顧問 11/26）：解除 uappnd → 改名 → 新檔設 uappnd；任何一步失敗都把 uappnd 設回去 ----------

export type RotateFs = {
  exists: (f: string) => boolean
  size: (f: string) => number
  setAppendOnly: (f: string, on: boolean) => void // chflags uappnd／nouappnd；失敗就丟例外
  rename: (from: string, to: string) => void
  remove: (f: string) => void
  create: (f: string, firstLine: string) => void // 新檔 0600，寫第一行
}
export type RotateResult = { ok: true; rotated: boolean } | { ok: false; step: 1 | 2 | 3; error: string }

/** 超過 max bytes 才換；留 keep 份（.1～.keep）。回報失敗在第幾步；不論成敗，最後每個還在的檔都設回 uappnd */
export function rotateLog(file: string, fs: RotateFs, o: { max: number; keep: number; now: number }): RotateResult {
  if (!fs.exists(file) || fs.size(file) <= o.max) return { ok: true, rotated: false }
  const names = [file, ...Array.from({ length: o.keep }, (_, i) => `${file}.${i + 1}`)]
  const oldSize = fs.size(file)
  let step: 1 | 2 | 3 = 1
  try {
    for (const f of names) if (fs.exists(f)) fs.setAppendOnly(f, false) // 1. 解除（最舊那份要丟，也要先解）
    step = 2
    const last = names[names.length - 1]
    if (fs.exists(last)) fs.remove(last)
    for (let i = names.length - 2; i >= 0; i--) if (fs.exists(names[i])) fs.rename(names[i], names[i + 1]) // 2. 改名：.2→.3、.1→.2、目前→.1
    step = 3
    fs.create(file, JSON.stringify({ at: o.now, kind: 'rotate', from: `${file.split('/').pop()}.1`, size: oldSize })) // 3. 新檔（第一行記換檔）
    return { ok: true, rotated: true }
  } catch (e) {
    return { ok: false, step, error: String((e as Error)?.message ?? e).slice(0, 200) }
  } finally {
    for (const f of names) if (fs.exists(f)) try { fs.setAppendOnly(f, true) } catch {} // 不論在哪一步失敗都設回去
  }
}

/** 真的檔案系統（macOS 的 /usr/bin/chflags）；其他平台沒有 chflags 就跳過設旗標 */
export const realRotateFs: RotateFs = {
  exists: f => existsSync(f),
  size: f => statSync(f).size,
  setAppendOnly: (f, on) => {
    if (process.platform !== 'darwin') return
    const r = spawnSync('/usr/bin/chflags', [on ? 'uappnd' : 'nouappnd', f])
    if (r.status !== 0) throw new Error(`chflags ${on ? 'uappnd' : 'nouappnd'} failed: ${String(r.stderr ?? '').trim()}`)
  },
  rename: (a, b) => renameSync(a, b),
  remove: f => rmSync(f, { force: true }),
  create: (f, first) => realAppend.append(f, first),
}

// ---------- 變短告警（第 5 節）：同一個 inode 變小、或 inode 換了但不是我們換檔造成的 ----------

export type LogSeen = { size: number; ino: number; at: number }
export function shrinkAlert(name: string, prev: LogSeen | undefined, cur: LogSeen | undefined, rotatedAt?: number): string | undefined {
  if (!prev) return undefined
  if (!cur) return `${name} 不見了（上次 ${prev.size} bytes）`
  if (cur.ino === prev.ino && cur.size < prev.size) return `${name} 被截短（${prev.size} → ${cur.size} bytes）`
  if (cur.ino !== prev.ino && !(rotatedAt !== undefined && rotatedAt >= prev.at)) return `${name} 被換掉（inode 變了，上次 ${prev.size} bytes，現在 ${cur.size} bytes）`
  return undefined
}

// ---------- 最近允許清單（第 4 節）：approve-log 檔尾 → 最近 20 筆 allow ----------

export type RecentAllow = { at: number; name: string; tool: string; text: string; via: string }
/** tail＝檔尾的一段文字（第一行可能被切半，丟掉）；只取 allow；新的在前 */
export function recentAllows(tail: string, limit = 20): RecentAllow[] {
  const out: RecentAllow[] = []
  const lines = tail.split('\n')
  for (let i = lines.length - 1; i >= 0 && out.length < limit; i--) {
    let j: any
    try { j = JSON.parse(lines[i]) } catch { continue }
    if (!j || typeof j.at !== 'number') continue
    if (j.kind === 'adopted') {
      if (j.behavior !== 'allow') continue
      out.push({ at: j.at, name: String(j.name ?? j.id ?? '').slice(0, 40), tool: String(j.tool ?? '').slice(0, 40), text: String(j.text ?? '').replace(/\s+/g, ' ').slice(0, 80), via: String(j.via ?? 'unknown') })
      continue
    }
    // 伺服器記的手機按鍵（0.63.53 的 approveLog）：{ at, id, text: '📱 手機允許了 <名牌> 的 <工具>：<內容>' }
    const m = j.kind === undefined && typeof j.text === 'string' ? /^(📱 手機|🔑 本機程式)允許了 (.+?) 的 (\S+?)：(.*)$/s.exec(j.text) : null
    if (m) out.push({ at: j.at, name: m[2].slice(0, 40), tool: m[3].slice(0, 40), text: m[4].replace(/\s+/g, ' ').slice(0, 80), via: m[1] === '📱 手機' ? 'phone' : 'key' })
  }
  return out
}
