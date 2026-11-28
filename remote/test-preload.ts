// bun test 一開始就跑（bunfig.toml 的 [test] preload）：0.65.0 測試防護（11/26 事故：測試在使用者真的 tmux 開了 agy、用真 HOME）。
// - HOME 是真家目錄：直接停、不跑（Bun 的 os.homedir() 只在啟動時讀 HOME，實測改環境變數、蓋 os.homedir 都沒用；
//   preload 拿不到完整的 bun test 參數，也沒辦法帶假 HOME 重跑）
// - TMUX_TMPDIR 一律指到新建的暫存資料夾（一定先建好：不存在的 TMUX_TMPDIR 會退回主伺服器，見 tmux-iso.ts），拿掉 TMUX、TMUX_PANE
// - PO_TEST＝1：hr.ts testGuard 在這之下才放行 tmux、招聘、解雇
// 跑完收掉這個暫存 tmux 上可能留下的伺服器（只認這個資料夾裡的 socket）
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { homedir, tmpdir, userInfo } from 'node:os'
import { join } from 'node:path'
import { realHome } from './realHome'

const real = realHome()
if (!real || homedir() === real || process.env.HOME === real || !process.env.HOME) { // 查不到真家目錄也不跑（寧可擋）
  console.error('[test-preload] 🔴 HOME 是真的家目錄，不跑測試（0.65.0 測試防護）。請用假 HOME：HOME=$(mktemp -d) bun test …')
  process.exit(1)
}
const iso = mkdtempSync(join(tmpdir(), 'po-tmux-'))
process.env.TMUX_TMPDIR = iso
delete process.env.TMUX
delete process.env.TMUX_PANE
process.env.PO_TEST = '1'
process.on('exit', () => {
  const sock = join(iso, `tmux-${userInfo().uid}`, 'default')
  const tm = Bun.which('tmux')
  if (tm && existsSync(sock)) Bun.spawnSync([tm, '-S', sock, 'kill-server'], { stdout: 'ignore', stderr: 'ignore', timeout: 3000 })
  try { rmSync(iso, { recursive: true, force: true }) } catch {}
})
