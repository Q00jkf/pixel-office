// 真的家目錄（0.65.0 測試防護用）：Bun 的 os.homedir()、os.userInfo().homedir 都照 HOME 環境變數回（實測），
// 所以問系統帳號資料（shell 的 ~使用者名稱 走 getpwnam）；查不到回 undefined
let cached: string | undefined | null = null
export function realHome(): string | undefined {
  if (cached !== null) return cached
  try {
    const r = Bun.spawnSync(['/bin/sh', '-c', 'eval echo "~$(id -un)"'], { env: { PATH: '/usr/bin:/bin' }, stdout: 'pipe', stderr: 'ignore', timeout: 3000 })
    const v = r.exitCode === 0 ? r.stdout.toString().trim() : ''
    cached = v.startsWith('/') && !v.includes('~') ? v : undefined
  } catch { cached = undefined }
  return cached
}
