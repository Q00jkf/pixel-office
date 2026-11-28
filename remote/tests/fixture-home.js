// 用 remote/tests/fixtures/home 建 e2e 的假 HOME（顧問 2026-11-27：工程師、測試員同一份，「真資料」段兩邊條數一樣）
// node remote/tests/fixture-home.js <dest> [--beat <秒>] [--pidfile <檔>]（建好會放一個記號檔 .fixture-home）
//   複製 fixtures/home 到 <dest>，JSON 裡的 "__NOW__" 換成現在的毫秒數、__HOME__ 換成 <dest>；
//   --beat：每 4 秒更新 sessions/*.json 的 updatedAt、hookAt（伺服器 20 秒沒心跳就當離線），跑到秒數到了才停
//   --pidfile：把這支心跳的 PID 寫進檔案（預設 <dest>/.fixture-beat.pid）
// node remote/tests/fixture-home.js --stop <pidfile 或 dest>
//   只停那一個 PID，而且先確認它真的是 fixture-home.js（2026-11-27：不要 pkill -f，會把別人同時在跑的心跳一起停掉）
// node remote/tests/fixture-home.js --clean <dest>
//   刪掉跑完的假 HOME。伺服器啟動時會把 access-log、approve-log 設成 uappnd（只能附加），假 HOME 裡也一樣，直接 rm -rf 刪不掉（smallfix）。
//   只在三件都成立時動手：路徑（解開連結後）在暫存區底下、不是也不包含真的家目錄、目錄裡有這支建的記號檔 .fixture-home；心跳還在跑就不刪（先 --stop）
// 🔴 0.65.5 以前開的分支：那時的 fixture-home.js 沒有 --pidfile／--stop／--clean，照新寫法打會建出一個叫「--stop」的資料夾。
//   那些分支停心跳要記下 PID、只 kill 那一個（不要 pkill -f），或先 rebase 到新的 v2-integration
const fs = require('fs'), path = require('path'), os = require('os')
const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
const MARK = '.fixture-home'
const real = p => { try { return fs.realpathSync(p) } catch { return path.resolve(p) } }
/** 可以刪嗎：回原因（不行），或 undefined（可以）。只看路徑和記號，不動任何東西 */
function cleanWhy(dir, home = os.userInfo().homedir, tmpList = [os.tmpdir(), '/tmp', '/private/tmp', '/var/folders']) {
  if (!dir) return '用法：node remote/tests/fixture-home.js --clean <dest>'
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return `${dir} 不是資料夾`
  const d = real(dir), h = real(home)
  // 暫存區：系統的 /tmp、/var/folders，加上 TMPDIR；但落在真的家目錄底下的一律不算（測試員 smallfix 審：TMPDIR 可能被設到家目錄裡）
  const tmps = [...new Set(tmpList.map(real).filter(Boolean))].filter(t => t !== h && !t.startsWith(h + path.sep))
  if (!tmps.some(t => d.startsWith(t + path.sep))) return `${d} 不在暫存區底下（${tmps.join('、')}），不刪`
  if (d === h || h.startsWith(d + path.sep) || d === path.join(h, '.claude') || d.startsWith(path.join(h, '.claude', 'pixel-office'))) return `${d} 是真的家目錄或在它的辦公室資料夾裡，不刪`
  if (!fs.existsSync(path.join(d, MARK))) return `${d} 裡沒有 ${MARK}（不是 fixture-home.js 建的），不刪`
  return undefined
}
module.exports = { cleanWhy }
if (require.main !== module) return // 測試直接 require 拿 cleanWhy，不跑指令
if (argv[0] === '--clean') {
  const why = cleanWhy(argv[1])
  if (why) { console.error(why); process.exit(2) }
  const d = real(argv[1]), pf = path.join(d, '.fixture-beat.pid')
  if (fs.existsSync(pf)) {
    let cmd = ''
    try { cmd = require('child_process').execFileSync('ps', ['-o', 'command=', '-p', fs.readFileSync(pf, 'utf8').trim()], { encoding: 'utf8' }) } catch {}
    if (cmd.includes('fixture-home.js')) { console.error(`心跳還在跑，先 node remote/tests/fixture-home.js --stop ${d}`); process.exit(2) }
  }
  if (process.platform === 'darwin') { try { require('child_process').execFileSync('chflags', ['-R', 'nouappnd', d]) } catch {} } // 解開伺服器設的只能附加
  fs.rmSync(d, { recursive: true, force: true })
  console.log(`刪了 ${d}`)
  process.exit(0)
}
if (argv[0] === '--stop') {
  // 只停自己那一個：讀 PID 檔，確認那個程序的指令列是 fixture-home.js，才送 SIGTERM
  let f = argv[1]
  if (!f) { console.error('用法：node remote/tests/fixture-home.js --stop <pidfile 或 dest>'); process.exit(2) }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, '.fixture-beat.pid')
  let pid
  try { pid = Number(fs.readFileSync(f, 'utf8').trim()) } catch { console.error(`讀不到 ${f}`); process.exit(2) }
  let cmd = ''
  try { cmd = require('child_process').execFileSync('ps', ['-o', 'command=', '-p', String(pid)], { encoding: 'utf8' }) } catch {}
  if (!cmd.includes('fixture-home.js')) { console.log(`PID ${pid} 已經不在，或不是 fixture-home.js：不停`); try { fs.rmSync(f) } catch {} ; process.exit(0) }
  process.kill(pid, 'SIGTERM'); try { fs.rmSync(f) } catch {}
  console.log(`停了 PID ${pid}`)
  process.exit(0)
}
const dest = argv[0], flag = argv.includes('--beat') ? '--beat' : undefined, secs = opt('--beat')
if (!dest || dest.startsWith('--')) { console.error('用法：node remote/tests/fixture-home.js <dest> [--beat <秒>] [--pidfile <檔>]｜--stop <pidfile 或 dest>｜--clean <dest>'); process.exit(2) }
const src = path.join(__dirname, 'fixtures', 'home')
const home = path.resolve(dest)
function copy(from, to) {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.name === 'README.md' && from === src) continue
    const a = path.join(from, e.name), b = path.join(to, e.name)
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copy(a, b); continue }
    let t = fs.readFileSync(a, 'utf8')
    if (a.endsWith('.json')) t = t.split('"__NOW__"').join(String(Date.now())).split('__HOME__').join(home)
    fs.writeFileSync(b, t)
  }
}
fs.mkdirSync(home, { recursive: true })
copy(src, home)
fs.writeFileSync(path.join(home, MARK), 'pixel-office e2e 假 HOME（remote/tests/fixture-home.js 建的；--clean 認這個記號）\n')
const sessions = path.join(home, '.claude', 'pixel-office', 'sessions')
const beat = () => {
  for (const n of fs.readdirSync(sessions)) {
    if (!n.endsWith('.json')) continue
    const f = path.join(sessions, n)
    try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); const now = Date.now(); j.updatedAt = now; if ('hookAt' in j) j.hookAt = now; fs.writeFileSync(f, JSON.stringify(j)) } catch {}
  }
}
console.log(`假 HOME：${home}`)
if (flag === '--beat') {
  const pidfile = opt('--pidfile') || path.join(home, '.fixture-beat.pid')
  fs.writeFileSync(pidfile, String(process.pid))
  console.log(`心跳 PID ${process.pid}（寫在 ${pidfile}；停：node remote/tests/fixture-home.js --stop ${pidfile}）`)
  const until = Date.now() + (Number(secs) || 900) * 1000
  beat()
  const t = setInterval(() => { if (Date.now() > until) { clearInterval(t); return } beat() }, 4000)
}
