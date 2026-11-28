// 外掛版本太舊的標示（0.65.1，顧問裁示）：純規則，伺服器（remote/server.ts）和外掛（office_roster、電腦面板）共用，不 import node 模組。
// 兩級：比伺服器（repo）舊＝「舊版」灰字；落在下面的已知問題表＝紅字寫原因和解法。
// 🔴 版本號只寫在 KNOWN_BAD 這張表，其他地方不要寫死版本號

/** 已知有問題的外掛版本：below＝比這個版本舊的都算；why＝會怎樣；fix＝使用者要做什麼。新的問題往後加 */
export const KNOWN_BAD: readonly { below: string; why: string; fix: string }[] = [
  // 0.63.56 修掉：外掛自己送進對話的話，自己的 prompt.submit 掛點聽不到，送達確認從沒成功，佇列卡在第一則（2026-11-27 社團小幫手 0.63.54）
  { below: '0.63.56', why: '傳話收不到（送進對話了卻記不成收到，後面的話排著不送）', fix: '請在那個視窗 /reload-plugins' },
]

/** 版本比較：1.2.10 > 1.2.9；認不得的格式回 NaN（當成沒有版本） */
export function cmpVer(a: string, b: string): number {
  const p = (v: string) => (/^\d+(\.\d+){0,3}$/.test(v) ? v.split('.').map(Number) : undefined)
  const x = p(a), y = p(b)
  if (!x || !y) return NaN
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d) return Math.sign(d)
  }
  return 0
}

export type VerWarn = { level: 'old' | 'bad'; ver: string; text: string }
/**
 * 這位外掛載入的版本 ver，跟伺服器（repo）的版本 current 比：
 * 沒有版本（Codex、agy、0.63.25 以前）或格式不對 → 不標；在已知問題表 → bad；比 current 舊 → old；一樣或較新 → 不標
 */
export function verWarn(ver: unknown, current: string): VerWarn | undefined {
  if (typeof ver !== 'string' || Number.isNaN(cmpVer(ver, '0'))) return undefined
  const bad = KNOWN_BAD.find(k => cmpVer(ver, k.below) < 0)
  if (bad) return { level: 'bad', ver, text: `外掛 ${ver} ${bad.why}，${bad.fix}` }
  if (cmpVer(ver, current) < 0) return { level: 'old', ver, text: `外掛 ${ver} 比辦公室的 ${current} 舊（方便時在那個視窗 /reload-plugins）` }
  return undefined
}
/** 傳話給已知有問題的人：送出結果直接說，不要只顯示「等它收」到過期 */
export const sendWarn = (w: VerWarn | undefined): string | undefined => (w?.level === 'bad' ? `對方外掛太舊（${w.ver}），可能收不到：${KNOWN_BAD.find(k => cmpVer(w.ver, k.below) < 0)?.fix ?? '請在那個視窗 /reload-plugins'}` : undefined)
