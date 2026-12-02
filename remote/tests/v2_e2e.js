// 手機版 v2 整頁測試（無頭 Chrome）：node remote/tests/v2_e2e.js [網址] [截圖資料夾]
// 要 playwright-core（NODE_PATH 指到有它的 node_modules）；Chrome 用本機的 Google Chrome（或環境變數 CHROME）
// 示意模式：點人進對話、點名牌開卡、人事室、協作桌新增／改人數／改名、換座位、排班／薪水單開得起來、三種寬度沒有橫捲
// 真資料：只看不送（點人開完整對話、Codex 開最後回覆），整段測試不能有任何 POST
// 0.63.56 端點驗證：伺服器要用 PO_DEV=1 開在測試埠 8781／8782（PO_DEV=1 PO_PORT=8782 bun remote/server.ts），不然資料端點都回 401
const { chromium } = require('playwright-core')
;(async () => {
  const base = process.argv[2] || 'http://127.0.0.1:8781'
  const probe = await fetch(base + '/state.json?demo=1').catch(() => null)
  if (!probe || probe.status === 401) { console.log('FAIL 伺服器要用 PO_DEV=1 開在 8781／8782（0.63.56 端點驗證），不然讀不到資料'); process.exit(1) }
  const shots = process.argv[3]
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true })
  const fails = [], log = []
  const ok = (c, m) => { (c ? log : fails).push((c ? 'OK ' : 'FAIL ') + m) }
  async function page(w, h, url, mobile = true) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile })
    p.errs = []; p.on('pageerror', e => p.errs.push(String(e)))
    p.posts = []; p.on('request', r => { if (r.method() !== 'GET') p.posts.push(new URL(r.url()).pathname) })
    await p.goto(base + url); await p.waitForTimeout(2500)
    return p
  }
  const st = p => p.evaluate(() => window.PO.state())
  const noHScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)

  // ---------- 手機 390×844 示意 48 人 ----------
  let p = await page(390, 844, '/?demo=48')
  await p.evaluate(() => window.PO.post('/tables', { op: 'reset' })); await p.reload(); await p.waitForTimeout(2500) // 同一個伺服器連跑：示意座位表回到預設
  let s = await st(p)
  ok(s && s.people.length === 48, `示意 48 人載入（${s && s.people.length}）`)
  ok(s.tables.length >= 2, `團隊自動開協作桌 ${s.tables.length} 張`)
  ok(s.people.filter(x => x.team).every(x => /^t\d+\./.test(x.seat)), '有主管的人都坐協作桌')
  ok(await noHScroll(p), '390 寬沒有橫捲')
  const top = await p.evaluate(() => { const h = document.querySelector('header'), c = document.getElementById('count'); return { theme: document.querySelector('meta[name=theme-color]').content, bg: getComputedStyle(h).borderImageSource, // D-1（0.63.56）起木紋橫條改用 border-image
       plate: getComputedStyle(c).borderImageSource, h: h.getBoundingClientRect().height } })
  ok(top.theme === '#3b2412' && /ui_title_bar/.test(top.bg) && /ui_title_plate/.test(top.plate) && top.h <= 56, '主畫面頂端是木頭招牌（木紋橫條、米白名牌、狀態列深咖啡）' + JSON.stringify({ theme: top.theme, h: top.h }))
  ok(await p.locator('#v2ov .seat:not(.empty)').count() === 48, '48 個有人的座位點擊區')
  // 拉椅子（2026-11-24）：近側起立＝人和椅子一起往後 → 原地站起 → 往左走出椅子；入座倒過來，坐下後一起靠回去
  const pull = await p.evaluate(() => {
    const m = window.PO_SCENE.motion, near = m.seats().filter(k => /^t\d+\.\d*[13579]$/.test(k) && m.entry(k))
    if (near.length < 2) return null
    const tr = { from: near[0], to: near[1], start: 0, speed: 36 }, P = m.plan(tr), at = t => m.pose(tr, t)
    const back = m.seatXY(near[0]).back, a = at(m.CHAIR_MS / 2), r = at(m.CHAIR_MS + 10), s1 = at(P.w0 + 50), end = at(P.end + 1), push = at(P.end - m.CHAIR_MS / 2)
    return { a, r, s1, end, push, slotY: P.eA.slot.y, sitY: m.anchors(near[0]).sit.y, side: P.eA.side.x, backX: back.x, sit2: m.anchors(near[1]).sit }
  })
  ok(pull && pull.a.phase === 'pull' && pull.a.y > pull.sitY && pull.a.y < pull.slotY, '近側起立：先坐著跟椅子一起往後')
  ok(pull && pull.r.phase === 'rise' && Math.abs(pull.r.y - pull.slotY) < 0.01, '近側起立：在拉開的位置原地站起')
  ok(pull && pull.s1.phase === 'step' && pull.s1.facing === 'left' && pull.side < pull.backX, '近側起立：往左走出椅子（不從椅子正後方穿過）')
  ok(pull && pull.push.phase === 'push' && pull.end.pose === 'sit' && !pull.end.phase && Math.abs(pull.end.y - pull.sit2.y) < 0.01, '近側入座：坐下後跟椅子一起靠回桌邊')
  // 四位角色新圖＋遠側獨立椅子（2026-11-24 上線）
  const art = await p.evaluate(async () => {
    const m = window.PO_SCENE.motion, far = m.seats().find(k => /^t\d+\.\d*[02468]$/.test(k)), s = far && m.seatXY(far), e = far && m.entry(far)
    const near = m.seats().find(k => /^t\d+\.\d*[13579]$/.test(k))
    const M = await (await fetch('/v2/assets/manifest.json')).json()
    const names = ['claude', 'chatgpt', 'gemini', 'deepseek'].flatMap(sp => [`full_${sp}_up_rise_0`, `work_${sp}_down_0`, `full_${sp}_left_walk_7`])
    const got = await Promise.all(names.map(n => fetch(`/v2/assets/${n}.png`).then(r => r.ok && !!M[n])))
    return { chair: !!(s && s.chair), dir: e && e.dir, feetFar: s && Math.abs(m.anchors(far).sit.y - s.feet) < 0.01, feetNear: near && Math.abs(m.anchors(near).sit.y - m.seatXY(near).feet) < 0.01, missing: names.filter((n, i) => !got[i]) }
  })
  ok(art.chair && art.dir === -1, '遠側座位用獨立椅子，起立往上拉椅子')
  ok(art.feetFar && art.feetNear, '坐姿錨點＝座位的腳底線（遠側、近側）')
  ok(!art.missing.length, `四位角色起立、打字、側走影格都有登記也載得到（${art.missing.join(',') || '全有'}）`)
  // walk-lane（顧問裁示「設定同一頁與走道」第 5 項）：走道離桌子 8 格；每條路只走水平垂直、不穿過桌子，換排的直走道不穿過別人的頭；
  // 任一座位到任一座位都走得到；照腳的高度排前後，兩個方向都驗
  const wl = await p.evaluate(() => {
    const m = window.PO_SCENE.motion, keys = m.seats(), desks = m.deskRects()
    const heads = desks.map(r => ({ x0: r.x - 1, x1: r.x + r.w + 1, y0: r.y - 22, y1: r.y + r.h + 2 }))
    const hit = (a, b, R) => R.some(r => Math.max(a.x, b.x) > r.x0 + 0.01 && Math.min(a.x, b.x) < r.x1 - 0.01 && Math.max(a.y, b.y) > r.y0 + 0.01 && Math.min(a.y, b.y) < r.y1 - 0.01)
    const deskR = desks.map(r => ({ x0: r.x, x1: r.x + r.w, y0: r.y, y1: r.y + r.h }))
    const lanes = keys.map(k => { const a = m.anchors(k), s = m.seatXY(k); return { d: Math.abs(a.lane - a.stand.y), ok: Math.abs(a.lane - (a.far ? s.gp.y - m.LANE_FAR : s.gp.y + s.H + m.LANE_NEAR)) < 0.01 } })
    let n = 0; const bad = [], diag = [], head = []
    for (const a of keys) for (const b of keys) {
      if (a === b) continue
      n++
      const path = m.seatRoute(a, b), B = m.anchors(b), end = path && path[path.length - 1]
      if (!end || Math.abs(end.x - B.stand.x) > 0.01 || Math.abs(end.y - B.stand.y) > 0.01) { bad.push(`${a}>${b} 沒到`); continue }
      for (let i = 1; i < path.length; i++) {
        const u = path[i - 1], v = path[i]
        if (u.x !== v.x && u.y !== v.y) diag.push(`${a}>${b}`)
        if (hit(u, v, deskR)) bad.push(`${a}>${b} 第 ${i} 段穿過桌子`)
        if (u.x === v.x && i > 1 && i < path.length - 1 && hit(u, v, heads)) head.push(`${a}>${b} 第 ${i} 段`) // 換排的直走道（頭尾兩段是自己座位出入，不算）
      }
    }
    const far = keys.find(k => m.seatXY(k).far), near = keys.find(k => !m.seatXY(k).far), fa = m.anchors(far), na = m.anchors(near)
    const behind = m.occluders(fa.x, fa.lane), front = m.occluders(na.x, na.lane)
    return { far8: m.LANE_FAR === 8 && m.LANE_NEAR === 8, maxD: Math.max(...lanes.map(l => l.d)), lanesOk: lanes.every(l => l.ok), n, bad: bad.slice(0, 5), nbad: bad.length, diag: diag.length, head: head.slice(0, 5), nhead: head.length,
      behind: !!(behind && behind.keys.includes(far)), front: front ? front.keys : null }
  })
  ok(wl.far8 && wl.lanesOk && wl.maxD <= 8, `走道：遠側在桌子上緣 −8、近側在下緣 +8；站的位置到走道最多 ${wl.maxD.toFixed(1)} 格`)
  ok(wl.n > 100 && wl.nbad === 0 && wl.diag === 0, `任一座位到任一座位都走得到（${wl.n} 條），每段水平或垂直、不穿過桌子 ${JSON.stringify(wl.bad)}`)
  ok(wl.nhead === 0, `換排的直走道不穿過別人的頭（含遠側坐著的人頭） ${JSON.stringify(wl.head)}`)
  ok(wl.behind, '照腳的高度排前後：走在遠側走道、在那排坐著的人後面 → 被那位（椅子、人、桌子）擋住')
  ok(wl.front === null, '照腳的高度排前後：走在近側走道、在近側坐著的人前面 → 什麼都不補畫，走路的人蓋在上面')
  // 0.63.1：圖片網址帶內容雜湊；帶對的 v 放一年，沒帶照舊 5 分鐘
  const cache = await p.evaluate(async () => {
    const imgs = performance.getEntriesByType('resource').map(e => new URL(e.name)).filter(u => /^\/v2\/assets\/.+\.(png|json)$/.test(u.pathname))
    const one = imgs.find(u => u.pathname.endsWith('/floor_tile.png'))
    const cc = async q => (await fetch('/v2/assets/floor_tile.png' + q)).headers.get('cache-control')
    const css = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(r => r.cssText) } catch { return [] } }).join('\n')
    return { n: imgs.length, unv: imgs.filter(u => !u.searchParams.get('v')).map(u => u.pathname), good: one && await cc(one.search), bare: await cc(''), bad: await cc('?v=zzz'), css: /assets\/ui_card\.png\?v=\w+/.test(css) }
  })
  ok(cache.n > 20 && !cache.unv.length, `場景載的圖、manifest 網址都帶 v（${cache.n} 個；沒帶：${cache.unv.slice(0, 3).join(',') || '無'}）`)
  // 0.65.2 舊椅子刪除：手機頁不再請求 boss_chair.png、ctableN_chairs.png
  const oldChairs = await p.evaluate(() => performance.getEntriesByType('resource').map(e => new URL(e.name).pathname).filter(n => /\/(boss_chair|ctable\d+_chairs)\.png$/.test(n)))
  ok(!oldChairs.length, `手機頁不再請求舊椅子圖（${oldChairs.join(',') || '無'}）`)
  {
    // far_chair 載不到（素材缺了）：遠側不畫椅子、不退回舊主管椅，畫面照常、沒有錯誤
    const q = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
    const errs = [], reqs = []
    q.on('pageerror', e => errs.push(String(e))); q.on('request', r => reqs.push(new URL(r.url()).pathname))
    await q.route(/\/v2\/assets\/(far_chair|boss_chair_front)\.png/, r => r.abort())
    await q.goto(base + '/?demo=12'); await q.waitForTimeout(2500)
    const drawn = await q.evaluate(() => !!(window.PO_SCENE && window.PO_SCENE.motion.ready()))
    ok(drawn && !errs.length && !reqs.some(n => /\/(boss_chair|ctable\d+_chairs)\.png$/.test(n)), `far_chair 載不到：場景照畫、沒錯誤、不改抓舊椅子（${errs.join(' | ') || '無錯誤'}）`)
    await q.close()
  }
  // 0.65.4 舊人物圖刪除：手機頁不再請求 <角色>_front／_back
  const oldPeople = await p.evaluate(() => performance.getEntriesByType('resource').map(e => new URL(e.name).pathname).filter(n => /\/(claude|chatgpt|gemini|deepseek)_(front|back)\.png$/.test(n)))
  ok(!oldPeople.length, `手機頁不再請求舊人物圖（${oldPeople.join(',') || '無'}）`)
  ok(/immutable/.test(cache.good || '') && cache.bare === 'max-age=300' && cache.bad === 'max-age=300', `帶對的 v 放一年、沒帶或對不上 5 分鐘（${cache.good}／${cache.bare}／${cache.bad}）`)
  ok(cache.css, 'scene.css 裡的選單圖網址帶 v')
  // 0.62.5 自動多開幫手（示意）：上方通知「想加一位幫手…要加嗎？」加／不要；快被關的幫手有「留著」；答過就收起
  ok(await p.locator('#v2help .hask').count() === 2 && (await p.textContent('#v2help')).includes('想加一位幫手'), '幫手請求通知（示意）')
  // 0.63.37 Codex 生圖幫手：通知寫明是 Codex 生圖
  ok((await p.textContent('#v2help [data-ask="demo-ask-art"][data-op="yes"] >> xpath=ancestor::div[contains(@class,"ncard")]')).includes('想加一位 Codex 生圖幫手'), 'Codex 生圖幫手請求通知（示意）')
  ok(await p.locator('#v2help [data-keep]').count() === 1, '閒置幫手快被關的通知有「留著」')
  // 0.62.17：通知列收起＝縮回一行小條（通知還在）；點小條再展開；展開最高 40vh
  await p.click('#v2helpx'); await p.waitForTimeout(300)
  ok(await p.isVisible('#v2helpmini') && !(await p.isVisible('#v2help .hask')), '通知列收起變小條')
  await p.click('#v2helpmini'); await p.waitForTimeout(300)
  ok(await p.isVisible('#v2help .hask') && (await p.$eval('#v2help', e => e.getBoundingClientRect().height)) <= (await p.evaluate(() => innerHeight)) * 0.4 + 1, '點小條展開、高度不超過 40vh')
  await p.locator('#v2help [data-ask="demo-ask"][data-op="yes"]').click(); await p.waitForTimeout(600)
  ok((await p.textContent('#ptoast')).includes('會開一位幫手'), '按「加」（示意）')
  await p.locator('#v2help [data-ask="demo-ask-art"][data-op="yes"]').click()
  ok(await p.waitForFunction(() => (document.querySelector('#ptoast')?.textContent || '').includes('會開一位 Codex 生圖幫手'), null, { timeout: 8000 }).then(() => true, () => false), 'Codex 生圖幫手按「加」（示意）')
  // 0.63.40 Codex 幫手要人工確認：寫明 tmux 名稱、不會自動關；按「知道了」收掉
  ok((await p.textContent('#v2help .hcheck')).includes('一直沒進辦公室名冊') && (await p.textContent('#v2help .hcheck')).includes('tmux po-cxp-demo0001'), 'Codex 幫手人工確認提醒（示意）')
  await p.locator('#v2help [data-hcheck]').click(); await p.waitForTimeout(400)
  ok(await p.locator('#v2help .hcheck').count() === 0, '人工確認提醒按「知道了」收掉')
  // 0.63.41：同一個原因解除後再發生（伺服器給新的開始時間）要再顯示：先讓它消失，再用新的開始時間回來
  const setChecks = async list => { await p.unroute('**/state.json*').catch(() => {}); await p.route('**/state.json*', async route => { const r = await route.fetch(); const j = await r.json(); if (j.helpers) j.helpers.checks = list; await route.fulfill({ response: r, json: j }) }) }
  await setChecks([]); await p.waitForTimeout(1800)
  await setChecks([{ id: 'demo-check', at: 1, name: '（示意）生圖幫手', why: '一直沒進辦公室名冊', retry: false, session: 'po-cxp-demo0001' }])
  ok(await p.waitForFunction(() => document.querySelectorAll('#v2help .hcheck').length === 1, null, { timeout: 8000 }).then(() => true, () => false), '人工確認：解除後同原因再發生會再顯示')
  await setChecks([{ id: 'demo-check', at: 2, name: '（示意）生圖幫手', why: '閒置 30 分鐘，這次自動關閉沒成功', retry: true, session: 'po-cxp-demo0001' }])
  ok(await p.waitForFunction(() => (document.querySelector('#v2help .hcheck')?.textContent || '').includes('下一輪會再試'), null, { timeout: 8000 }).then(() => true, () => false), '人工確認：自動關閉失敗寫「下一輪會再試」')
  await setChecks([]); await p.waitForTimeout(1500); await p.unroute('**/state.json*')
  // 示意原本那件（開始時間沒變）回來了，再收一次，免得擋到後面的點擊
  await p.waitForFunction(() => document.querySelectorAll('#v2help .hcheck').length === 1, null, { timeout: 8000 }).catch(() => {})
  if (await p.locator('#v2help [data-hcheck]').count()) { await p.locator('#v2help [data-hcheck]').click(); await p.waitForTimeout(400) }
  await p.waitForTimeout(400)
  await p.locator('#v2help [data-keep]').click(); await p.waitForTimeout(600)
  // 0.62.8 換主管交接（示意）：原主管沒交接 → 要等還是直接換；換好了的通知 → 知道了
  ok((await p.textContent('#v2help')).includes('要等，還是直接換'), '交接：原主管沒交接時問使用者')
  await p.locator('#v2help [data-hoop="wait"]').click(); await p.waitForTimeout(600)
  ok((await p.textContent('#ptoast')).includes('再等 5 分鐘'), '交接：按「再等 5 分鐘」（示意）')
  ok((await p.textContent('#v2help')).includes('已接任主管'), '交接：換好了的通知')
  await p.locator('#v2help [data-hook]').click(); await p.waitForTimeout(300)
  // 開會拿掉（2026-11-27）：通知列不再有「開完會了」
  ok(!(await p.textContent('#v2help')).includes('開完會了') && await p.locator('#v2help [data-meet]').count() === 0, '通知列沒有「開完會了」（開會拿掉）')
  ok((await p.textContent('#v2help')).includes('卡在電腦上的確認畫面') && (await p.textContent('#v2help')).includes('tmux attach -t po-cxp-1234abcd'), '通知「新員工卡在確認畫面」附 tmux attach')
  ok(await p.locator('#v2help [data-stuckopt]').count() === 3 && (await p.textContent('#v2help .hstuck')).includes('2. Trust all and continue'), '卡住通知列出畫面上的選項')
  await p.locator('#v2help [data-stuckopt="n2"]').click(); await p.waitForTimeout(500)
  ok((await p.textContent('#ptoast')).includes('Trust all and continue'), '點選項送出（示意）')
  await p.locator('#v2help [data-stuckok]').click(); await p.waitForTimeout(300)
  ok(!(await p.textContent('#v2help')).includes('卡在電腦上的確認畫面'), '按「知道了」收掉卡住通知')
  // 0.63.28 Codex 交給 App（示意）：通知「可以在 App 打開「…」接著聊了」，按「知道了」收掉；示意的 at 固定，輪詢不會當成新通知
  ok((await p.textContent('#v2help .hcxh')).includes('可以在 App 打開「（示意）報價小幫手」接著聊了'), 'Codex 交給 App 的通知（示意）')
  await p.locator('#v2help [data-cxhok]').click(); await p.waitForTimeout(1500)
  ok(await p.locator('#v2help .hcxh').count() === 0, '按「知道了」收掉交給 App 通知，輪詢後不再跳回來')
  // 0.63.48 乙案：在 App 裡關掉、沒有座位的 Codex（示意 cxnew）在畫面最下面一條灰卡；有座位的（cxaway）照舊畫在座位上，不進灰卡
  ok(await p.locator('#v2away .awcard').count() === 1 && (await p.textContent('#v2away .awcard')).includes('cxnew') && (await p.textContent('#v2away .awcard')).includes('在 App 裡關了'), '在 App 裡關掉的 Codex 有灰卡（不佔座位）')
  const awb = await p.locator('#v2away .awcard').boundingBox()
  ok(awb && awb.height >= 44 && awb.y + awb.height <= 844, `灰卡按鈕至少 44 px、在畫面內（${awb && Math.round(awb.height)}）`)
  // 第二階段（B③）：點灰卡進完整對話，只能看（輸入框收起、沒有 ⚙），頂端「接回後台」（App 還開著：停用、點了說原因）
  await p.locator('#v2away .awcard').click(); await p.waitForTimeout(600)
  ok(await p.isVisible('#chat') && !(await p.isVisible('#chsay')) && !(await p.isVisible('#chcfg')) && (await p.textContent('#chbtns')).includes('接回後台') && (await p.getAttribute('#chbtns .chip', 'aria-disabled')) === 'true', '點灰卡進完整對話：只能看、頂端接回後台（App 還開著：停用）')
  ok((await p.textContent('#chsent')).includes('只能看'), '灰卡對話底下寫「只能看」')
  await p.click('#chback'); await p.waitForTimeout(400)
  await p.click('#mclose').catch(() => {})
  await p.click('#hrbtn'); await p.waitForTimeout(300)
  ok(await p.isVisible('#hrent-away') && /\d+ 位/.test(await p.textContent('#hrent-away')), '人事室第一層有「在 App 裡的 Codex」入口與人數')
  await p.click('#hrent-away'); await p.waitForTimeout(300)
  ok((await p.textContent('#hrstaff')).includes('cxnew') && (await p.textContent('#hrstaff')).includes('關掉'), '人事室「在 App 裡的 Codex」列出名字與關掉時間')
  await p.locator('#hrstaff .hr-row[data-away]').first().click(); await p.waitForTimeout(600)
  ok(await p.isVisible('#chat') && !(await p.isVisible('#chsay')) && (await p.textContent('#chbtns')).includes('接回後台'), '人事室「在 App 裡的 Codex」點人進唯讀完整對話（頂端接回後台）')
  await p.click('#chback'); await p.waitForTimeout(400)
  ok(await p.isVisible('#hrroom .hr-l2'), '關掉對話回到人事室「在 App 裡的 Codex」頁')
  await p.click('#hrroom .hr-l2back').catch(() => {}); await p.waitForTimeout(300)
  await p.click('#hrroom .hr-back').catch(() => {}); await p.waitForTimeout(200)
  ok(!(await p.isVisible('#v2help')), '答完、留完通知收起來')
  ok((await p.locator('.tplate').first().textContent()).includes('交接中'), '交接中的桌牌寫「交接中」')
  // 0.62.8 招聘：身分（員工／主管）、坐哪（現有的桌／開新桌／辦公區）；主管＋已有主管的桌提示會走交接
  await p.click('#hrbtn'); await p.waitForTimeout(300)
  await p.click('#hrroom .hr-hire'); await p.waitForTimeout(300)
  ok(await p.locator('input[name="hrole"]').count() === 3 && await p.locator('#hseat option[value="new"]').count() === 1 && await p.locator('#hseat option[value="none"]').count() === 1, '招聘有身分（員工／主管／行政）與坐哪')
  // 0.62.20 招 Codex：選 Codex → 主管不能選、提示會花 ChatGPT 的用量；切回 Claude 恢復
  await p.locator('input[name="hagent"][value="codex"]').check(); await p.waitForTimeout(150)
  ok(await p.locator('input[name="hrole"][value="manager"]').isDisabled() && (await p.textContent('#hagentnote')).includes('ChatGPT 的用量'), '招聘選 Codex：主管停用、提示用量')
  ok(!(await p.isVisible('#hchrome')), '選 Codex 時不顯示「操作瀏覽器」')
  // 0.65.0 招 agy：主管停用、提示會花 Google 帳號的用量、智力照 agy 的設定、沒有投入程度／模式、不顯示操作瀏覽器
  await p.locator('input[name="hagent"][value="agy"]').check(); await p.waitForTimeout(150)
  ok(await p.locator('input[name="hrole"][value="manager"]').isDisabled() && (await p.textContent('#hagentnote')).includes('Google 帳號的用量'), '招聘選 agy：主管停用、提示用量')
  ok((await p.textContent('#hmodel')).includes('照 agy 的設定') && !(await p.locator('#heffort, #hperm').count()) && !(await p.isVisible('#hchrome')), '選 agy：智力照 agy、沒有投入程度與模式、不顯示操作瀏覽器')
  await p.locator('input[name="hagent"][value="claude"]').check(); await p.waitForTimeout(150)
  ok(!(await p.locator('input[name="hrole"][value="manager"]').isDisabled()) && !(await p.isVisible('#hagentnote')), '切回 Claude 恢復')
  ok(await p.isVisible('#hchrome'), 'Claude 招聘有「可以操作瀏覽器（--chrome）」')
  const bossT = s.tables.find(t => (t.members || []).some(id => s.people.find(x => x.id === id && x.role === 'manager')))
  await p.selectOption('#hseat', String(bossT.id)); await p.check('input[name="hrole"][value="manager"]'); await p.waitForTimeout(100)
  ok((await p.textContent('#hseatnote')).includes('會走交接'), '主管＋已有主管的桌：提示會走交接')
  await p.check('input[name="hrole"][value="staff"]'); await p.waitForTimeout(100)
  ok((await p.textContent('#hseatnote')).includes('掛在'), '員工＋有主管的桌：提示會掛主管')
  await p.click('#mclose').catch(() => {})
  await p.click('#hrroom .hr-back').catch(() => {}); await p.waitForTimeout(200)
  ok(await p.locator('#v2ov .spot').count() === 0, '家具沒有點擊區（家具選單拿掉了）')
  ok((await p.textContent('#count')).includes('48 人在線'), '標題列中文人數')
  // 11-26 定案 A：點人物直接進完整對話（取代人物卡第一層）；右上 ⚙ 進設定（三頁），返回一路回到完整對話
  const who = s.people.find(x => x.plate === '報價助理')
  await p.locator(`#v2ov .seat[data-seat="${who.seat}"]`).click(); await p.waitForTimeout(500)
  ok(await p.isVisible('#chat') && !(await p.isVisible('#card')), '點「報價助理」直接進完整對話，不開狀態卡')
  ok((await p.textContent('#chname')).includes('報價助理'), '對話標題是報價助理')
  ok((await p.textContent('#chlog')).includes('示意回覆'), '示意對話內容出來')
  ok(/正在|思考|閒著|等你|剛做完|卡住|卡在允許/.test(await p.textContent('#chmode')) && (await p.textContent('#chline')).length > 0, '頂端狀態列：狀態＋模型那一行')
  ok(await p.isVisible('#chchibi') && await p.isVisible('#chsay'), '頂端有 Q 版大頭、底部有輸入框')
  ok(!(await p.isVisible('#v2help')), '完整對話整頁時通知列收起')
  ok((await p.getAttribute('#chmode', 'role')) === 'status' && (await p.getAttribute('#chsent', 'aria-live')) === 'polite', '狀態列、送達狀態是 live region（審查 C-3）')
  ok(await p.evaluate(() => ['chcfg', 'chback'].every(id => { const b = document.getElementById(id).getBoundingClientRect(), x = b.left + b.width / 2; return [b.top - 7, b.bottom + 7].every(y => document.elementFromPoint(x, y) === document.getElementById(id)) })), '⚙、× 上下各多 7px 也點得到（44px 點擊範圍，審查 C-2）')
  ok(await p.evaluate(() => { const q = PO.find(PO.state().people.find(x => x.mode === 'idle')?.id); if (!q) return true; PO.openChat(q); return !/打斷/.test(document.getElementById('chbtns').textContent) }), '閒著的人沒有打斷鍵（審查 C-1）')
  await p.evaluate(id => PO.openChat(PO.find(id)), who.id); await p.waitForTimeout(400)
  ok(await noHScroll(p), '完整對話 390 寬沒有橫捲')
  await p.click('#chcfg'); await p.waitForTimeout(400)
  // 重畫清單第 4 項（顧問裁示）：⚙ 一次就到整頁設定，四段依序：模型與用量（0.66.1 前叫智力與模式）、對話、人事、危險（只有解雇）；沒有首頁、沒有子頁入口
  ok(await p.isVisible('#card') && (await p.textContent('#c2title')) === '設定' && await p.locator('#c2body [data-sub]').count() === 0, '⚙ 設定一次就到整頁（沒有首頁、沒有子頁入口）')
  ok(JSON.stringify(await p.$$eval('#c2body h3.setsec', hs => hs.map(h => h.textContent))) === JSON.stringify(['模型與用量', '對話', '人事', '危險']), '設定四段依序：模型與用量、對話、人事、危險')
  {
    // 0.66.1（使用者 11/29「要按一下會彈出下拉式選單，名稱改成模型與用量」，選「整塊一顆按鈕」）：平常一顆按鈕寫目前設定、沒有三欄；
    // 按了在按鈕下面彈出三欄、蓋在後面的段落上（不推開版面）；點選單外面收起
    const dd = () => p.evaluate(() => { const b = document.querySelector('#c2body [data-cfgsum]'), h = document.querySelector('#c2body h3.setsec[data-sec="1"]'), pop = document.querySelector('#c2body .cfgpop')
      return { btn: b ? b.textContent : null, exp: b && b.getAttribute('aria-expanded'), grid: document.querySelectorAll('#c2body .cfg3').length, h1: h ? Math.round(h.getBoundingClientRect().top) : -1,
        over: pop ? getComputedStyle(pop).position === 'absolute' && pop.getBoundingClientRect().top >= b.getBoundingClientRect().bottom : null } })
    const d0 = await dd()
    ok(d0.btn && d0.btn.length > 2 && !d0.btn.includes('還不知道') && d0.btn.endsWith('▾') && d0.exp === 'false' && d0.grid === 0, `0.66.1 模型與用量平常是一顆按鈕寫目前設定、三欄收著（「${d0.btn}」）`)
    await p.click('#c2body [data-cfgsum]'); await p.waitForTimeout(250)
    const d1 = await dd()
    ok(d1.grid === 1 && d1.exp === 'true' && d1.btn.endsWith('▴') && d1.over && d1.h1 === d0.h1, `0.66.1 按一下在按鈕下面彈出三欄、蓋在後面段落上（對話段標題 ${d0.h1}→${d1.h1}）`)
    await p.click('#c2title'); await p.waitForTimeout(250)
    ok((await dd()).grid === 0, '0.66.1 點選單外面就收起')
    await p.click('#c2body [data-cfgsum]'); await p.waitForTimeout(250)
    const secOf = async sel => p.evaluate(s => { const el = document.querySelector('#c2body ' + s); if (!el) return -1; let n = -1; for (const h of document.querySelectorAll('#c2body h3.setsec')) if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) n = +h.dataset.sec; return n }, sel)
    // 示意的人可能不能按鍵（打斷、清空會灰掉、沒有 data-k）：照字找
    const secText = async t => p.evaluate(t => { const el = [...document.querySelectorAll('#c2body button, #c2body h4, #c2body select')].find(e => e.textContent.includes(t)); if (!el) return -1; let n = -1; for (const h of document.querySelectorAll('#c2body h3.setsec')) if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) n = +h.dataset.sec; return n }, t)
    const where = { 模型: await secText('模型'), 整理記憶: await secText('整理記憶'), 清空: await secText('清空重來'), 調部門: await secText('調部門'), 解雇: await secText('解雇') }
    ok(where.模型 === 0 && where.整理記憶 === 1 && where.清空 === 1 && where.調部門 === 2 && where.解雇 === 3, '模型在模型與用量、整理記憶與清空在對話、調部門在人事、解雇在危險 ' + JSON.stringify(where))
    ok((await p.evaluate(() => document.getElementById('card').scrollTop)) === 0, '開頁捲在最上面')
    // 0.66.0 合併公開版：人事段有「叫他的團隊成員」、危險段有「關掉（之後可以接回來）」，跟解雇分開（只給終端機、背景開的 Claude）
    const mg = { 叫成員: await secText('叫他的團隊成員'), 關掉: await secText('關掉（之後可以接回來）') }
    ok(mg.叫成員 === 2 && mg.關掉 === 3, `叫團隊成員在人事、關掉在危險（${JSON.stringify(mg)}）`)
    // 模型與用量三欄（使用者 11/27 手繪；0.66.1 起在彈出選單裡）：模型寬欄｜投入｜模式；Fable ⚠；投入最高在上、低在下；模式自動在上、手動在下；390 寬不橫捲
    const c3 = await p.evaluate(() => {
      const cols = [...document.querySelectorAll('#c2body .cfg3 .c3col')]
      const names = col => [...col.querySelectorAll('.c3cell b')].map(b => b.textContent)
      const r = cols.map(c => c.getBoundingClientRect())
      return { n: cols.length, heads: cols.map(c => c.querySelector('h4').textContent.replace(/（.*/, '')), m: cols[0] ? names(cols[0]) : [], e: cols[1] ? names(cols[1]) : [], p: cols[2] ? names(cols[2]) : [],
        warn: [...document.querySelectorAll('#c2body .c3col.wide .c3cell')].filter(c => c.querySelector('.c3warn')).map(c => c.querySelector('b').textContent),
        tiers: [...document.querySelectorAll('#c2body .c3col.wide .c3cell')].map(c => ((c.querySelector('.c3tier') || {}).textContent || '') + (c.querySelector('.c3warn') ? '⚠' : '')),
        // 使用者 11/27 回饋：分隔線（標籤左緣）每格同一個 x；三欄上下緣對齊；投入欄比模式欄窄、模型欄最寬
        tierX: [...new Set([...document.querySelectorAll('#c2body .c3col.wide .c3tier')].map(t => Math.round(t.getBoundingClientRect().left)))],
        colTop: [...new Set(cols.map(c => Math.round([...c.querySelectorAll('.c3cell')][0].getBoundingClientRect().top)))],
        colBottom: [...new Set(cols.map(c => Math.round([...c.querySelectorAll('.c3cell')].at(-1).getBoundingClientRect().bottom)))],
        widths: r.map(x => Math.round(x.width)),
        minCell: Math.min(...[...document.querySelectorAll('#c2body .cfg3 .c3cell')].map(c => c.getBoundingClientRect().height)),
        gridH: Math.round(Math.max(...cols.map(c => [...c.querySelectorAll('.c3cell')].at(-1).getBoundingClientRect().bottom)) - Math.min(...cols.map(c => [...c.querySelectorAll('.c3cell')][0].getBoundingClientRect().top))), // 格子區（不含欄標題）
        tierRight: [...document.querySelectorAll('#c2body .c3col.wide .c3cell')].every(c => { const t = c.querySelector('.c3tier'), b = c.querySelector('b'); return t && t.getBoundingClientRect().left >= b.getBoundingClientRect().right - 1 && t.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1 }),
        sideBySide: r.length === 3 && r[0].top === r[1].top && r[1].top === r[2].top && r[0].right <= r[1].left && r[1].right <= r[2].left, wide: r.length === 3 && r[0].width > r[1].width,
        on: [...document.querySelectorAll('#c2body .cfg3 .c3cell.on')].length, noH: document.documentElement.scrollWidth <= innerWidth + 1 }
    })
    ok(c3.n === 3 && c3.heads.join('|') === '模型|投入|模式' && c3.sideBySide && c3.wide, '模型與用量三欄並排（模型最寬）' + JSON.stringify(c3.heads))
    ok(c3.m[0] && c3.m[0].startsWith('Fable') && c3.m.at(-1).startsWith('Haiku') && JSON.stringify(c3.warn) === JSON.stringify([c3.m[0]]), `模型由上到下 Fable…Haiku，只有 Fable 有 ⚠（${c3.m.join('、')}）`)
    ok(JSON.stringify(c3.tiers) === JSON.stringify(['博士後⚠', '大學生', '高中生', '國小生']) && c3.tierRight, `模型格右半是程度標籤（${c3.tiers.join('、')}），在名字右邊、不超出格子`)
    ok(c3.tierX.length === 1, `模型格的分隔線上下對成一直線（x＝${c3.tierX.join('、')}）`)
    ok(c3.colTop.length === 1 && c3.colBottom.length === 1, `三欄上緣、下緣對齊（上 ${c3.colTop.join('、')}；下 ${c3.colBottom.join('、')}）`)
    ok(c3.minCell >= 36 && c3.gridH <= 200, `每一格至少 36px 高（最矮 ${c3.minCell}；使用者 11/27 選的），三欄格子區高 ${c3.gridH}px（約 190）`)
    ok(c3.widths[1] < c3.widths[2] && c3.widths[0] > c3.widths[2], `投入欄最窄、模型欄最寬（${c3.widths.join('／')}）`)
    ok(c3.e[0] === '最高' && c3.e.at(-1) === '低' && c3.e.length === 5, `投入最高在上、低在下（${c3.e.join('、')}）`)
    ok(c3.p[0] === '自動' && c3.p.at(-1) === '手動' && c3.p.length === 4, `模式自動在上、手動在下（${c3.p.join('、')}）`)
    ok(c3.noH && c3.on >= 1, '三欄在 390 寬沒有橫捲，選中的有標出來')
    if (shots) await p.screenshot({ path: `${shots}/settings-claude.png` })
    // 解雇在最底下：按第一下，確認列要捲進畫面
    await p.click('#c2body [data-f="ask"]'); await p.waitForTimeout(400)
    const vis = await p.evaluate(() => { const r = document.querySelector('#c2body .armrow').getBoundingClientRect(), c = document.getElementById('card').getBoundingClientRect(); return r.top >= c.top - 1 && r.bottom <= c.bottom + 1 })
    ok(vis && await p.locator('#c2body [data-f="yes"]').count() === 1, '解雇按第一下：確認列在畫面裡')
    if (shots) await p.screenshot({ path: `${shots}/settings-fire-armed.png` })
    await p.click('#c2body [data-f="no"]'); await p.waitForTimeout(300)
    // 重畫時捲動位置不跳：捲到中間，觸發一次重畫（換資料）
    const y0 = await p.evaluate(() => { const c = document.getElementById('card'); c.scrollTop = 300; return c.scrollTop })
    await p.waitForTimeout(2500) // 等一次輪詢重畫
    const y1 = await p.evaluate(() => document.getElementById('card').scrollTop)
    ok(y0 > 0 && Math.abs(y1 - y0) <= 2, `重畫後捲動位置不跳（${y0} → ${y1}）`)
  }
  await p.click('#c2back'); await p.waitForTimeout(400)
  ok(!(await p.isVisible('#card')) && await p.isVisible('#chat'), '設定返回回到完整對話')
  await p.click('#chback'); await p.waitForTimeout(300)
  ok(!(await p.isVisible('#chat')) && !(await p.isVisible('#card')), '× 關掉後沒有對話、沒有殘留卡片')
  // 點名牌也直接進完整對話
  await p.locator(`#v2ov .tag[data-seat="${who.seat}"]`).click(); await p.waitForTimeout(400)
  ok(await p.isVisible('#chat') && (await p.textContent('#chname')).includes('報價助理'), '點名牌直接進完整對話')
  await p.click('#chback'); await p.waitForTimeout(300)
  // 0.63.54 上線條件：手機核准沒開（本機不是 Access 的手機頁）時，允許卡寫清楚原因、不給允許鍵（示意第二位有一張卡）
  {
    const S0 = await st(p), asker = S0.people.find(x => x.approvalInfo)
    ok(typeof S0.now === 'number' && Math.abs(S0.now - Date.now()) < 60e3, 'state.json 帶伺服器時間 now（手機算倒數用）')
    ok(asker && asker.approvalInfo.options.length === 0 && /手機核准還沒開，請到電腦按/.test(asker.approvalInfo.why) && asker.caps.approve === false, '手機核准沒開：approvalInfo 不給按鈕、why 寫原因、caps.approve false')
    await p.locator(`#v2ov .seat[data-seat="${asker.seat}"]`).click(); await p.waitForTimeout(500)
    ok((await p.textContent('#chask')).includes('手機核准還沒開，請到電腦按') && await p.locator('#chask [data-ak="allow"]').count() === 0 && await p.locator('#chask [data-ak-pc]').count() === 1, '允許卡寫「手機核准還沒開，請到電腦按」、沒有允許鍵、有「到電腦上看」')
    // 0.63.56：允許卡倒數（deadline − state.now，示意卡是 now＋100 秒）；why 已寫「請到電腦按」就不再多一行「請到 … 按」
    ok(/^還有 1:[34]\d，過了交回電腦$/.test(await p.textContent('#chask .askcd') || ''), '允許卡倒數「還有 1:4x，過了交回電腦」' + JSON.stringify(await p.textContent('#chask .askcd')))
    ok(await p.locator('#chask .note').count() === 1, '允許卡沒有重複的「請到 … 按」')
    await p.click('#chback'); await p.waitForTimeout(300)
  }
  // 人物卡第一層（人事室名單還會開，第 C 項再改）：照舊
  await p.evaluate(id => PO.show(PO.find(id)), who.id); await p.waitForTimeout(400)
  ok(await p.isVisible('#card'), '人物卡第一層照舊開得起來')
  const info = await p.textContent('#info')
  ok(/正在|思考|閒著|等你|剛做完|卡住/.test(info) && !/Status|Title/.test(info), '狀態卡的狀態列是中文')
  ok(await p.isVisible('#hr [data-p="chat"]'), '狀態卡有「完整對話」')
  // 2026-11-25 員工卡兩層：三個入口；人事二級從右邊進來、「‹ 返回」回第一層，輸入框的字留著
  ok(await p.locator('#hr [data-sub]').count() === 1 && (await p.textContent('#hr [data-sub]')).includes('⚙ 設定'), '第一層只有一個「⚙ 設定」入口')
  {
    // 0.65.6：電腦（本機金鑰）招的自動模式，狀態卡寫一行；一般人沒有。看完回到原本那位
    const pc = s.people.find(x => x.autoByPC === true)
    ok(!!pc && pc.kind === 'codex', '示意資料有一位「電腦招的・自動模式」（tmux 的 Codex）')
    ok(await p.locator('#hr .pcauto').count() === 0, '一般人的狀態卡沒有「電腦招的・自動模式」')
    if (pc) { await p.evaluate(id => PO.show(PO.find(id)), pc.id); await p.waitForTimeout(400) }
    ok(pc && (await p.textContent('#hr .pcauto').catch(() => '')) === '電腦招的・自動模式', '電腦招的自動模式：狀態卡多一行「電腦招的・自動模式」')
    await p.evaluate(id => PO.show(PO.find(id)), who.id); await p.waitForTimeout(400)
  }
  await p.fill('#text', '還沒送的字'); await p.click('#hr [data-sub]'); await p.waitForTimeout(300)
  ok(await p.isVisible('#c2') && !(await p.isVisible('#c1')) && (await p.textContent('#c2title')) === '設定' && (await p.textContent('#c2body')).includes('調部門') && (await p.textContent('#c2body')).includes('整理記憶'), '整頁設定（調部門、整理記憶都在同一頁）')
  await p.click('#c2back'); await p.waitForTimeout(300)
  ok(await p.isVisible('#c1') && !(await p.isVisible('#c2')) && (await p.inputValue('#text')) === '還沒送的字', '返回第一層、輸入的字還在')
  await p.fill('#text', '')
  await p.click('#close'); await p.waitForTimeout(200)
  // 舊的 sub.kind（home／cfg／hr／talk，例如還沒重整的頁面）：一律開整頁設定，不能是空白卡（顧問條件 1）
  for (const k of ['home', 'cfg', 'hr', 'talk']) {
    await p.evaluate(([id, k]) => { PO.show(PO.find(id)); PO.__openSub(k) }, [who.id, k]); await p.waitForTimeout(250)
    ok((await p.textContent('#c2title')) === '設定' && await p.locator('#c2body h3.setsec').count() === 4, `舊的 sub.kind「${k}」開的是整頁設定`)
    await p.click('#close2'); await p.waitForTimeout(150)
  }
  // 按格子等伺服器確認時（pc-model-effort，測試員 0.65.7 探針）：「確認中…」放三欄下面一行，格子不變高、不擠成兩行；/model、/effort 用假回應，不改伺服器
  {
    // 示意的 Claude 都還沒「載入新外掛」（模型格灰掉）：只在這一頁的名冊把一位標成能換，跑完 unroute
    const cm = (await st(p)).people.find(x => !x.kind)
    const canRoute = async route => { const r = await route.fetch(); const j = await r.json(); const q = (j.people || []).find(x => x.id === cm.id); if (q) { q.can = { ...(q.can || {}), model: true, effort: true, perm: true, key: true, fire: true }; q.ctl = true; delete q.why } await route.fulfill({ response: r, json: j }) }
    if (cm) {
      await p.route(/\/state\.json/, canRoute); await p.waitForTimeout(2500)
      await p.evaluate(id => { PO.show(PO.find(id)); PO.__openSub('all') }, cm.id); await p.waitForTimeout(300)
      const openDD = async () => { if (!(await p.locator('#c2body .cfgpop').count())) { await p.click('#c2body [data-cfgsum]'); await p.waitForTimeout(200) } }
      await openDD()
      const np0 = p.posts.length
      // 示意模式的 /model 在頁面裡直接回假結果（不經網路），「確認中」量不到：模型格直接套上按下時的樣式量版面——程度標籤不超出格子、分隔線還是一直線、名字一行
      const mc = await p.evaluate(() => { const c = document.querySelector('#c2body .c3col.wide .c3cell:not(.on)'); c.classList.add('pending'); const r = c.getBoundingClientRect(), t = c.querySelector('.c3tier'), b = c.querySelector('b')
        const out = { inside: t.getBoundingClientRect().right <= r.right + 1, oneLine: b.getBoundingClientRect().height < 24, xs: [...new Set([...document.querySelectorAll('#c2body .c3col.wide .c3tier')].map(x => Math.round(x.getBoundingClientRect().left)))].length }
        c.classList.remove('pending'); return out })
      ok(mc.inside && mc.oneLine && mc.xs === 1, '模型格按下時的樣式：程度標籤不超出格子、分隔線一直線、名字一行 ' + JSON.stringify(mc))
      for (const [path, sel] of [['/effort', '#c2body [data-ev]:not(.on)'], ['/perm', '#c2body [data-pv]:not(.on):not([data-pv="default"])']]) {
        await openDD() // 0.66.1：上一格回應後選單收起了
        const h0 = await p.locator(sel).first().evaluate(c => c.getBoundingClientRect().height)
        await p.route('**' + path, r => setTimeout(() => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, text: '（e2e 假回應）' }) }), 1500), { times: 1 })
        await p.locator(sel).first().click(); await p.waitForTimeout(300)
        const busy = await p.evaluate(() => { const g = document.querySelector('#c2body .cfg3'), t = document.querySelector('#c2body small.c3busy'), c = document.querySelector('#c2body .c3cell.pending')
          return { below: !!(t && g && g.nextElementSibling === t && t.textContent === '確認中…'), cellClean: !!(c && !c.textContent.includes('確認中')), h: c ? c.getBoundingClientRect().height : 0 } })
        ok(busy.below && busy.cellClean && Math.abs(busy.h - h0) < 1, `${path} 確認中：字在三欄下面一行、按的格子標出來且不變高（${h0}→${busy.h}）`)
        await p.waitForTimeout(1700)
        ok(await p.locator('#c2body small.c3busy, #c2body .c3cell.pending').count() === 0, `${path} 回應後「確認中…」和標示都拿掉`)
        ok(await p.locator('#c2body .cfgpop').count() === 0, `0.66.1 ${path} 選完一格、回應後選單收起`)
      }
      await p.click('#close2'); await p.waitForTimeout(150)
      await p.unroute(/\/state\.json/, canRoute)
      p.posts.splice(np0) // 這段自己按的（假回應）不算進「示意只送出…」那一則
    } else ok(false, '示意資料沒有 Claude，測不到確認中')
  }
  // Codex、只能傳話（App 開的 Codex）的設定頁：截圖給測試員看；只能傳話的人整頁只有說明、調部門
  {
    const S1 = await st(p)
    const cx = S1.people.find(x => x.kind === 'codex' && x.src !== 'app')
    if (cx) {
      await p.evaluate(id => { PO.show(PO.find(id)); PO.__openSub('all') }, cx.id); await p.waitForTimeout(300)
      ok(await p.locator('#c2body h3.setsec').count() === 4, `Codex「${cx.plate}」設定也是四段`)
      if (shots) await p.screenshot({ path: `${shots}/settings-codex.png` })
      // 測試員探針補進來：清空、切到手動按第一下，確認列都捲進畫面、沒有送出；按鈕觸發的真重畫（整段 innerHTML）前後捲動位置不跳
      const inView = () => p.evaluate(() => { const a = document.querySelector('#c2body .armrow'); if (!a) return false; const r = a.getBoundingClientRect(), c = document.getElementById('card').getBoundingClientRect(); return r.top >= c.top - 1 && r.bottom <= c.bottom + 1 })
      const n0 = p.posts.length
      if (await p.locator('#c2body [data-k="clear"]').count()) {
        const y0 = await p.evaluate(() => { document.querySelector('#c2body [data-k="clear"]').scrollIntoView({ block: 'center' }); return document.getElementById('card').scrollTop })
        await p.click('#c2body [data-k="clear"]'); await p.waitForTimeout(300)
        const y1 = await p.evaluate(() => document.getElementById('card').scrollTop)
        ok(await inView() && Math.abs(y1 - y0) <= 2, `清空按第一下：確認列在畫面裡，整段重畫捲動不跳（${y0} → ${y1}）`)
        await p.click('#close2'); await p.waitForTimeout(150); await p.evaluate(id => { PO.show(PO.find(id)); PO.__openSub('all') }, cx.id); await p.waitForTimeout(300)
      } else log.push('（這位 Codex 不能清空，略過清空確認列）')
      await p.click('#c2body [data-cfgsum]'); await p.waitForTimeout(200) // 0.66.1：模型與用量先展開
      if (await p.locator('#c2body [data-pv="default"]:not(.on)').count()) {
        await p.evaluate(() => { document.getElementById('card').scrollTop = 0 })
        await p.click('#c2body [data-pv="default"]'); await p.waitForTimeout(300)
        ok(await inView() && await p.locator('#c2body #pmyes').count() === 1, '切到手動按第一下：警告卡和確定鍵在畫面裡')
        ok(await p.locator('#c2body .cfgpop').count() === 0 && await p.evaluate(() => { const a = document.querySelector('#c2body .armrow'), b = document.querySelector('#c2body [data-cfgsum]'); return !!(a && b && a.getBoundingClientRect().top >= b.getBoundingClientRect().bottom) }), '0.66.1 切到手動：選單收起，警告卡在按鈕下面')
        await p.click('#c2body #pmno'); await p.waitForTimeout(200)
      } else log.push('（這位 Codex 不能切手動，略過手動確認列）')
      ok(p.posts.length === n0, '兩段式只按第一下：沒有送出任何東西')
      await p.click('#close2'); await p.waitForTimeout(150)
    } else log.push('（示意資料沒有 tmux 的 Codex，略過 Codex 設定頁）')
    // 示意資料沒有只能傳話的人：拿一位 Codex，在頁面的名冊裡暫時把五項操作都標成不能（等於 App 開的 Codex），只影響這一頁、下一次輪詢就蓋回去
    const app = S1.people.find(x => x.kind === 'codex' && x.src === 'app') || S1.people.find(x => x.kind === 'codex')
    if (app) {
      // 0.66.1：改成在同一個 evaluate 裡設好、畫完、馬上量（openSub 同步重畫）；原本等 300ms 再量，輪詢剛好落在中間會蓋回真資料（偶發失敗）
      const ta = await p.evaluate(id => { const q = PO.find(id); q.can = { model: false, effort: false, perm: false, key: false, fire: false }; q.why = { all: 'App 裡開的 Codex 要到 App 裡操作' }; q.src = 'app'; PO.show(q); PO.__openSub('all')
        const b = document.getElementById('c2body'); return { secs: b.querySelectorAll('h3.setsec').length, talk: b.textContent.includes('只能傳話'), team: b.querySelectorAll('select[data-team]').length } }, app.id)
      ok(ta.secs === 0 && ta.talk && ta.team === 1, '只能傳話的人：整頁只有說明、調部門')
      await p.waitForTimeout(300)
      if (shots) await p.screenshot({ path: `${shots}/settings-talkonly.png` })
      await p.click('#close2'); await p.waitForTimeout(150)
    } else log.push('（示意資料沒有 App 開的 Codex，略過只能傳話設定頁）')
  }
  // 人事室 → 協作桌 → 新增 4 人桌 → 點桌牌改 8 人 → 改名（協作桌只能 4 或 8 人，11/28）
  await p.click('#hrbtn'); await p.waitForTimeout(400)
  ok(await p.isVisible('#hrroom'), '標題列「人事室」開人事室')
  // 11-26 定案 C：人事室兩層。第一層一頁看完（不捲）；員工在第二層（按位置分組、可收合、搜尋；點人進完整對話）
  {
    const fit = await p.evaluate(() => { const b = document.querySelector('#hrroom .hr-body'); return b.scrollHeight <= b.clientHeight + 1 })
    ok(fit && await noHScroll(p), '人事室第一層 390×844 一頁看完、沒有橫捲')
    ok(await p.locator('#hrwait .hr-row').count() <= 3, '第一層「等你回覆」最多列 3 位')
    // 0.67.2 員工頁拿掉（員工總覽改成關係圖，在頂端）：第一層沒有「員工」入口；協作桌、排班、薪水單、開專案、在 App 裡的 Codex 照舊在第一層
    const ents = await p.evaluate(() => [...document.querySelectorAll('#hrroom .hr-ents .hr-ent b')].map(b => b.textContent))
    ok(!ents.some(t => t.startsWith('員工')) && ['協作桌', '開專案', '排班', '薪水單'].every(t => ents.includes(t)) && !(await p.locator('#hrroom [data-l2="staff"], #hrroom .hr-search').count()), '0.67.2 人事室第一層沒有員工頁入口和搜尋；協作桌、排班、薪水單、開專案都在 ' + JSON.stringify(ents))
    // 0.65.4／0.66.2：人事室頭像用 chibi_<角色>_<24|32|48|144>，圖載得到（員工頁拿掉後看第一層「等你回覆」的列）
    const avs = await p.evaluate(async () => {
      const u = [...document.querySelectorAll('#hrroom .hr-av')].map(e => getComputedStyle(e).backgroundImage)
      const bad = u.filter(x => !/\/v2\/assets\/chibi_(claude|chatgpt|gemini|deepseek)_(24|32|48|144)\.png/.test(x))
      const one = (u[0] || '').match(/url\("?([^")]+)/), ok = one ? (await fetch(one[1])).ok : false
      return { n: u.length, bad: bad.slice(0, 2), ok }
    })
    ok(avs.n > 0 && !avs.bad.length && avs.ok, `人事室頭像用 chibi_*、載得到（${avs.n} 個；不對：${avs.bad.join(',') || '無'}）`)
  }
  await p.click('#hrroom [data-q="shift"]'); await p.waitForTimeout(300)
  ok((await p.textContent('#mtitle')).includes('排班'), '人事室開排班')
  // 0.62.13 整桌排班：對象多整桌、每週幾；開會拿掉（2026-11-27）：整桌只有「各自回報」，只寫一行說明、沒有選項
  ok(await p.locator('#swho option[value^="t:"]').count() > 0, '排班對象有「整桌」')
  ok(!(await p.isVisible('#sact')), '對象是一個人時沒有整桌說明')
  await p.selectOption('#swho', (await p.locator('#swho option[value^="t:"]').first().getAttribute('value')))
  await p.selectOption('#sdays', 'weekly'); await p.waitForTimeout(100)
  ok(await p.isVisible('#sact') && (await p.textContent('#sact')).includes('每人回報主管') && await p.locator('#saction, #mbody [data-v="meet"]').count() === 0 && (await p.textContent('#stextlbl')) === '交代什麼' && await p.isVisible('#sdow'), '整桌排班：只有各自回報（沒有開會）、每週幾')
  ok(!(await p.textContent('#mbody')).includes('開會'), '排班畫面沒有「開會」兩個字')
  if (shots) await p.screenshot({ path: `${shots}/phone-shift-add.png` })
  // 舊的開會排班（伺服器標 gone）：卡片只有「刪除」，沒有「現在跑」「暫停／恢復」（測試員 nomeeting 小地方 1）
  // 輪詢每秒換掉整份 state：用 route 讓這段時間的 /state.json 都帶這筆（只改這個瀏覽器收到的資料），驗完拿掉（之前直接改 PO.state() 偶爾被輪詢蓋掉）
  const GONE = { sid: 'gone1', name: '整桌：示意桌', time: '09:00', days: 'weekly', dow: 1, daysText: '每週一', table: 1, action: 'meet', text: '本週計畫', on: false, gone: '開會功能已拿掉，這筆已停用，可以刪掉' }
  const goneRoute = async r => { const resp = await r.fetch(); const j = await resp.json(); j.shifts = [GONE]; r.fulfill({ response: resp, json: j }) }
  await p.route(/\/state\.json/, goneRoute); await p.waitForTimeout(1500)
  await p.click('#mclose'); await p.click('#hrroom [data-q="shift"]'); await p.waitForTimeout(300)
  const goneOk = await p.locator('#mbody [data-sid="gone1"]').count() === 1 && await p.locator('#mbody [data-s="del"][data-sid="gone1"]').count() === 1 && await p.locator('#mbody [data-s="run"][data-sid="gone1"], #mbody [data-s="toggle"][data-sid="gone1"]').count() === 0 && (await p.textContent('#mbody')).includes('這筆已停用')
  await p.unroute(/\/state\.json/, goneRoute)
  ok(goneOk, '舊的開會排班只剩「刪除」，寫出已停用')
  await p.click('#mclose')
  await p.click('#hrroom [data-q="pay"]'); await p.waitForTimeout(300)
  ok((await p.textContent('#mtitle')).includes('薪水單'), '人事室開薪水單')
  await p.click('#mclose')
  await p.click('#hrroom [data-q="tables"]'); await p.waitForTimeout(300)
  ok((await p.$$eval('#mbody [data-add]', bs => bs.map(b => b.dataset.add).join(','))) === '4,8', '新增協作桌的人數只有 4、8')
  await p.fill('#v2tname', '測試桌'); await p.click('#mbody [data-add="4"]'); await p.click('#v2add'); await p.waitForTimeout(1500) // 參考圖 C1：先選人數再按「建立」
  s = await st(p)
  const t6 = s.tables.find(t => t.name === '測試桌')
  ok(t6 && t6.size === 4, '新增 4 人「測試桌」')
  await p.click('#hrroom .hr-back'); await p.waitForTimeout(400) // 關的動畫 0.18 秒
  ok(!(await p.isVisible('#hrroom')), '人事室返回')
  await p.locator('.tplate', { hasText: '測試桌' }).click(); await p.waitForTimeout(200)
  await p.click('#mbody [data-size="8"]'); await p.waitForTimeout(1500)
  s = await st(p); ok(s.tables.find(t => t.id === t6.id).size === 8, '點桌牌改成 8 人')
  await p.locator('.tplate', { hasText: '測試桌' }).click(); await p.waitForTimeout(200)
  await p.fill('#v2tname', '改名桌'); await p.click('#v2rename'); await p.waitForTimeout(1500)
  s = await st(p); ok(s.tables.some(t => t.id === t6.id && t.name === '改名桌'), '協作桌改名')
  // 0.65.2：人數按鈕照伺服器的 tableSizes；改小有人會被移出 → 第一次只換字（寫出名牌），第二次才改
  {
    s = await st(p)
    const sizes = (s.tableSizes || []).join(',')
    await p.locator('.tplate', { hasText: '改名桌' }).click(); await p.waitForTimeout(200)
    const btns = await p.$$eval('#mbody [data-size]', bs => bs.map(b => b.dataset.size).join(','))
    ok(sizes && btns === sizes, `人數按鈕照 tableSizes（${btns}）`)
    await p.click('#mclose')
    // 協作桌只能 4 或 8：示意資料每隊都不到 5 人，全是 4 人桌。先把一張坐了人的 4 人桌改成 8 人（改大不問），再移一位辦公區的人坐 5 號，8→4 才會有人移出
    let big = s.tables.find(t => t.size === 4 && (t.members || []).length >= 1)
    if (big) {
      await p.evaluate(id => window.PO.post('/tables', { op: 'edit', id, size: 8 }), big.id); await p.waitForTimeout(1200)
      const who = s.people.find(x => /^o\d+$/.test(x.seat || '') && x.role !== 'manager')
      if (who) await p.evaluate(([id, k]) => window.PO.post('/move', { id, seat: k }), [who.id, `t${big.id}.5`])
      await p.waitForTimeout(1500); s = await st(p); big = s.tables.find(t => t.id === big.id)
    }
    if (big) {
      await p.locator(`.tplate[data-table="${big.id}"]`).click(); await p.waitForTimeout(200)
      // 0.65.3：記下 /tables 送出的內容和回覆（第二次要帶 expect＝第一次的 movingIds）
      const tb = [], onTb = async r => { if (r.request().method() === 'POST' && r.url().endsWith('/tables')) tb.push({ body: JSON.parse(r.request().postData() || '{}'), res: await r.json().catch(() => ({})) }) }
      p.on('response', onTb)
      await p.click('#mbody [data-size="4"]'); await p.waitForTimeout(800)
      const lbl = await p.textContent('#mbody [data-size="4"]')
      ok(/^再按一次確定改成 4 人（會移出：.+）$/.test(lbl) && (await st(p)).tables.find(t => t.id === big.id).size === big.size, `示意桌改小：第一次只出確認（${lbl}）`)
      const ids = tb.at(-1)?.res.movingIds
      ok(Array.isArray(ids) && ids.length > 0 && tb.at(-1).body.force === undefined, `第一次回 movingIds（${(ids || []).length} 位），沒帶 force`)
      // 兩次按之間名單變了：伺服器回新的 confirm（這裡用 route 假造一次），畫面換成新名單、不當成功
      await p.route(/\/tables$/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: false, confirm: true, moving: ['新來的人'], movingIds: ids, text: '名單變了：改成 4 人座，新來的人 會移出這桌（改坐別處）。再按一次確定' }) }), { times: 1 })
      await p.click('#mbody [data-size="4"]'); await p.waitForTimeout(800)
      const lbl2 = await p.textContent('#mbody [data-size="4"]')
      ok(lbl2 === '再按一次確定改成 4 人（會移出：新來的人）' && (await st(p)).tables.find(t => t.id === big.id).size === big.size, `名單變了：換成新名單、沒改（${lbl2}）`)
      ok(tb.at(-1).body.force === true && JSON.stringify(tb.at(-1).body.expect) === JSON.stringify(ids), '第二次送出帶 force 與 expect（第一次的 movingIds）')
      await p.click('#mbody [data-size="4"]'); await p.waitForTimeout(1500)
      ok(JSON.stringify(tb.at(-1).body.expect) === JSON.stringify(ids) && tb.at(-1).res.ok === true, '第三次帶新名單的 expect，伺服器名單相同才改')
      p.off('response', onTb)
      ok((await st(p)).tables.find(t => t.id === big.id).size === 4, '示意桌改小：按第二次才改成 4 人')
      // 改回原本人數（改大不問）：後面共用筆記那段要用到這桌的人
      await p.locator(`.tplate[data-table="${big.id}"]`).click(); await p.waitForTimeout(200)
      await p.click(`#mbody [data-size="${big.size}"]`); await p.waitForTimeout(1500)
      ok((await st(p)).tables.find(t => t.id === big.id).size === big.size, `示意桌改回 ${big.size} 人（改大不用確認）`)
    } else ok(false, '示意資料裡找不到有人坐的 8 人桌')
  }
  // 0.62.10 同桌共用筆記（示意）：桌牌選單「📒 共用筆記」有紅點數量；待你決定在最上面；📝 交代
  {
    const nt = (await st(p)).tables.find(t => t.decide > 0)
    await p.locator(`.tplate[data-table="${nt.id}"]`).click(); await p.waitForTimeout(200)
    ok((await p.textContent('#v2notes')).includes(String(nt.decide)), `📒 共用筆記按鈕有待你決定數量（${nt.decide}）`)
    ok((await p.textContent('#v2notes')).includes(`進行中的任務 ${nt.tasks} 件`), '桌牌選單顯示進行中的任務數')
    await p.click('#v2notes'); await p.waitForTimeout(600)
    const secs = await p.locator('#mbody h3.sec').allTextContents()
    ok(secs[0].startsWith('待你決定') && secs.some(x => x.startsWith('分工與進度')) && secs.some(x => x.startsWith('各人做到哪')) && secs.some(x => x.startsWith('使用者交代')) && secs.some(x => x.startsWith('主管寫的')), `共用筆記段落（${secs.join('／')}）`)
    // 0.62.11 任務卡片
    ok((await p.textContent('#mbody')).includes('（示意）報價單') && await p.locator('#mbody .v2task .v2tpart').count() >= 2 && (await p.textContent('#mbody .v2task')).includes('等前面'), '共用筆記的任務卡片（進度、每份狀態）')
    await p.fill('#v2nask', '今天先做報價'); await p.click('#v2naskgo'); await p.waitForTimeout(600)
    ok((await p.textContent('#ptoast')).includes('交代'), '📝 交代（示意）')
    await p.click('#mclose').catch(() => {})
  }
  // 0.62.9 協作桌記協作資料夾
  await p.locator(`.tplate[data-table="${t6.id}"]`).click(); await p.waitForTimeout(200)
  await p.fill('#v2tcollab', '~/.claude/pixel-office/team-v2'); await p.click('#v2tcollabgo'); await p.waitForTimeout(1500)
  s = await st(p); ok(s.tables.find(t => t.id === t6.id).collab === '~/.claude/pixel-office/team-v2', '協作桌設協作資料夾')
  // 0.62.2 同桌第一批：桌牌狀態、同桌名單、📣 傳話給這桌（示意只回報會傳給誰）、紙飛機
  const team = s.tables.find(t => t.count > 1 && t.splitOf === undefined)
  // 0.65.15 分桌（顧問 D3）：主桌按整桌傳話，分桌上的人也收得到。前面改小再改回時，坐不下的組員會先坐分桌，1 分鐘後才收回
  const groupN = team ? team.count + s.tables.filter(t => t.splitOf === team.id).reduce((n, t) => n + (t.count || 0), 0) : 0
  ok(team && typeof team.status === 'string' && (await p.locator(`.tplate[data-table="${team.id}"]`).textContent()).includes(team.handover ? '主管交接中' : team.status), `桌牌寫狀態「${team && (team.handover ? '主管交接中' : team.status)}」`) // 選單美術第二批：交接中的桌牌只寫「主管交接中」
  await p.locator(`.tplate[data-table="${team.id}"]`).click(); await p.waitForTimeout(300)
  ok(await p.locator('#mbody [data-who]').count() === team.count, `桌子選單列同桌 ${team.count} 位`)
  // 2026-11-25 整桌傳照片 → 0.65.1 圖文一起送：🖼 選的圖先放在輸入框上方的縮圖，按送出才送（示意只回報會傳給誰）
  const tinyJpg = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 8; return c.toDataURL('image/jpeg').split(',')[1] }), 'base64')
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#v2sayph')]); await fc.setFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: tinyJpg })
  await p.waitForSelector('#mbody .attbar img', { timeout: 8000 }).catch(() => {})
  ok(await p.locator('#mbody .attbar img').count() === 1, '🖼 整桌：選的圖先出現在輸入框上方的縮圖，還沒送')
  await p.click('#v2saygo')
  await p.waitForFunction(n => (document.getElementById('ptoast').textContent || '').includes(`會嘗試傳給 ${n} 位一張照片`), groupN, { timeout: 8000 }).catch(() => {})
  ok((await p.textContent('#ptoast')).includes(`會嘗試傳給 ${groupN} 位一張照片`), `🖼 整桌圖＋送出（示意）回報會傳給誰（含分桌 ${groupN} 位）`)
  // 審查 photo ①②（0.65.1 版）：圖還在準備（解碼故意放慢）就按送出 → 擋下、不送；換到別張桌子 → 圖不跟過去、不送，也不動別桌的草稿
  {
    const other = s.tables.find(t => t.id !== team.id)
    const says = []; const onReq = r => { if (r.method() === 'POST' && r.url().includes('/table-say')) says.push(r.postData() || '') }
    p.on('request', onReq)
    await p.evaluate(() => { const o = window.createImageBitmap; window.__cib = o; window.createImageBitmap = f => new Promise(r => setTimeout(() => r(o.call(window, f)), 1500)) })
    await p.locator(`.tplate[data-table="${team.id}"]`).click(); await p.waitForTimeout(300)
    await p.fill('#v2say', 'A 桌的話')
    const [fc2] = await Promise.all([p.waitForEvent('filechooser'), p.click('#v2sayph')]); await fc2.setFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: tinyJpg })
    await p.waitForTimeout(200)
    ok((await p.textContent('#mbody .attbar')).includes('準備中'), '🖼 圖準備中：縮圖列寫「準備中」')
    await p.click('#v2saygo'); await p.waitForTimeout(150)
    ok((await p.textContent('#ptoast')).includes('圖片還在準備') && says.length === 0, '🖼 圖還在準備時按送出：擋下、沒有送')
    // 選單蓋著桌牌：照手機上的順序，先關選單再點別張桌牌
    if (other) { await p.evaluate(id => { window.PO.closeSheet(); document.querySelector(`.tplate[data-table="${id}"]`).click() }, other.id); await p.waitForTimeout(200); if (await p.$('#v2say')) await p.fill('#v2say', 'B 桌的草稿') }
    else await p.evaluate(() => window.PO.closeSheet())
    await p.waitForTimeout(2200)
    ok(says.length === 0, `🖼 準備圖時換了選單：沒有送出（${says.length} 筆 /table-say）`)
    if (other && await p.$('#v2say')) {
      ok(await p.locator('#mbody .attbar img').count() === 0, '🖼 換桌：圖不跟過去')
      ok((await p.inputValue('#v2say')) === 'B 桌的草稿', '🖼 換桌：不動新選單的草稿')
    }
    await p.evaluate(() => { window.createImageBitmap = window.__cib })
    // 複驗 ②：送出後（伺服器慢 1.5 秒）又打了新的話：送到時不關選單、新草稿留著；送的是點下去當下的附話和圖
    await p.route('**/table-say', r => setTimeout(() => r.continue(), 1500))
    await p.evaluate(id => { window.PO.closeSheet(); document.querySelector(`.tplate[data-table="${id}"]`).click() }, team.id); await p.waitForTimeout(300)
    await p.fill('#v2say', '第一句')
    const [fc3] = await Promise.all([p.waitForEvent('filechooser'), p.click('#v2sayph')]); await fc3.setFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: tinyJpg })
    await p.waitForSelector('#mbody .attbar img', { timeout: 8000 }).catch(() => {})
    await p.click('#v2saygo'); await p.waitForTimeout(200); await p.fill('#v2say', '又打了新的話')
    await p.waitForTimeout(2500)
    const sent0 = says.length === 1 ? JSON.parse(says[0]) : {}
    ok(says.length === 1 && sent0.text === '第一句' && typeof sent0.data === 'string' && sent0.data.startsWith('/9j/'), '🖼 送的是點下去當下的附話和那張圖（JPEG）')
    ok(await p.evaluate(() => window.PO.isOn(document.getElementById('menu'))) && (await p.inputValue('#v2say')) === '又打了新的話', '🖼 送到時輸入框改過：選單不關、新草稿留著')
    await p.unroute('**/table-say')
    p.off('request', onReq)
    await p.evaluate(() => window.PO.closeSheet()); await p.waitForTimeout(300)
  }
  await p.locator(`.tplate[data-table="${team.id}"]`).click(); await p.waitForTimeout(300)
  await p.fill('#v2say', '大家回報進度'); await p.click('#v2saygo'); await p.waitForTimeout(800)
  ok((await p.textContent('#ptoast')).includes(`會嘗試傳給 ${groupN} 位`), `📣 傳話給這桌（示意）回報會傳給誰（含分桌 ${groupN} 位）`)
  // 0.62.4 桌子聊天室（示意）：桌牌選單 → 💬 聊天室，照時間排，長訊息點了展開
  await p.locator(`.tplate[data-table="${team.id}"]`).click(); await p.waitForTimeout(300)
  await p.click('#v2chat'); await p.waitForTimeout(800)
  ok((await p.textContent('#mtitle')).includes('聊天室') && await p.locator('#mbody .v2msg').count() === 3, '聊天室列出 3 則（示意）')
  const long = p.locator('#mbody .v2msg').nth(1)
  ok(!(await long.locator('.v2full').isVisible()), '長訊息先只顯示第一行')
  await long.click(); await p.waitForTimeout(200)
  ok((await long.locator('.v2full').textContent()).includes('付款條件') && await long.locator('.v2full').isVisible(), '點了展開全文')
  await p.click('#mclose').catch(() => {})
  // 0.62.7 整桌等你回覆（示意）：桌牌選單最上面「🙋 回覆等你的人」→ 卡片（等最久在上）、按允許另列一區；回完收到下面變灰；全部回同一句要按兩次
  s = await st(p)
  const seatOf = new Map(s.people.map(x => [x.id, x.seat]))
  const waitT = s.tables.filter(t => t.team && s.people.filter(x => seatOf.get(x.id)?.startsWith(`t${t.id}.`) && x.mode === 'waiting' && !x.approval).length >= 2)
  ok(waitT.length >= 2, `示意有兩張桌子有人等你回覆（${waitT.length}）`)
  for (const [k, wt] of waitT.slice(0, 2).entries()) {
    const ats = s.people.filter(x => seatOf.get(x.id)?.startsWith(`t${wt.id}.`) && x.mode === 'waiting')
    const asks = ats.filter(x => !x.approval), perms = ats.filter(x => x.approval)
    await p.locator(`.tplate[data-table="${wt.id}"]`).click(); await p.waitForTimeout(300)
    ok((await p.textContent('#v2waitgo')).includes(`（${ats.length}）`), `桌 ${wt.id} 選單最上面「回覆等你的人（${ats.length}）」`)
    await p.click('#v2waitgo'); await p.waitForTimeout(300)
    ok(await p.locator('#mbody .v2wcard[data-id]').count() === asks.length && await p.locator('#mbody .v2wperm').count() === perms.length, `桌 ${wt.id}：${asks.length} 張回覆卡、${perms.length} 位卡在按允許`)
    if (k === 0) {
      const first = p.locator('#mbody .v2wcard[data-id]').first()
      const firstId = await first.getAttribute('data-id')
      await first.locator('.v2wq[data-q="繼續"]').click(); await p.waitForTimeout(600)
      ok((await p.textContent('#ptoast')).includes('會回給'), '快速鍵「繼續」（示意）')
      ok(await p.locator('#mbody .v2wcard.done').count() === 1 && await p.locator('#mbody .v2wcard[data-id]').last().getAttribute('data-id') === firstId, '回完的卡片收到最下面、變灰')
      ok((await p.textContent('#mbody .v2wcard.done')).includes('已回'), '標「已回」')
      for (const c of await p.locator('#mbody .v2wcard[data-id]:not(.done)').all()) { await c.locator('.v2wtext').fill('好，照做'); await c.locator('.v2wsend').click(); await p.waitForTimeout(500) }
    } else {
      await p.fill('#v2wall', '繼續，做完回報'); await p.click('#v2wallgo'); await p.waitForTimeout(200)
      ok(await p.isVisible('#v2wallsure') && (await p.textContent('#v2wallsure')).includes(`要傳給 ${asks.length} 位嗎`), '全部回同一句先確認')
      await p.click('#v2wallgo'); await p.waitForTimeout(600)
    }
    ok((await p.textContent('#mbody')).includes('這桌都回完了'), `桌 ${wt.id}：全部回完寫「這桌都回完了」`)
    await p.click('#mclose').catch(() => {})
  }
  // 開會拿掉（2026-11-27）：沒有「開會中」的桌牌、沒有人帶開會標記；桌牌選單沒有開會、開會中
  {
    const s9 = await st(p)
    ok(!('meetings' in s9) && s9.tables.every(t => !('meeting' in t)) && s9.people.every(x => !('meeting' in x)), '/state.json 沒有開會欄位')
    ok(!(await p.locator('#v2ov').textContent()).includes('開會中') && await p.locator('.tplate.meet').count() === 0, '沒有「開會中」的桌牌')
    const ot = s9.tables.find(t => t.team && (t.members || []).some(id => s9.people.find(x => x.id === id)?.role === 'manager'))
    // 0.66.0 合併公開版 0.64.0：關係頁列出主管與組員（頭像用 face_）；0.67.2 起從頂端「關係」開、× 回辦公室（底部分頁列拿掉）
    ok(await p.locator('#v2tabs, #relbtn').count() === 0 && (await p.locator('#topnav button').allTextContents()).join('|') === '員工總覽|人事室', '0.67.2 頂端兩顆「員工總覽｜人事室」（人事室在最右邊），底部分頁列拿掉了')
    await p.click('#staffbtn'); await p.waitForTimeout(500)
    const rel = await p.evaluate(() => ({ vis: getComputedStyle(document.getElementById('relroom')).display !== 'none', n: document.querySelectorAll('#relroom .rnode').length, face: [...document.querySelectorAll('#relroom .rav')].every(e => /face_/.test(e.style.backgroundImage)), head: document.querySelector('#relroom .rhead b').textContent, aria: document.getElementById('relroom').getAttribute('aria-label'), on: document.getElementById('staffbtn').classList.contains('on') }))
    ok(rel.vis && rel.n > 0 && rel.face && rel.head === '員工總覽' && rel.aria === '員工總覽' && rel.on, `0.67.2 頂端「員工總覽」開關係圖（頁首、aria 叫員工總覽、按鈕亮著），有人、頭像用 face_（${JSON.stringify(rel)}）`)
    if (shots) await p.screenshot({ path: `${shots}/phone-relations.png` })
    ok(await p.evaluate(() => ['v2help', 'v2away'].every(id => { const e = document.getElementById(id); return !e || getComputedStyle(e).display === 'none' })), '0.67.2 員工總覽開著時，辦公室通知列和 Codex 灰卡收起來（不疊在名單上）')
    {
      // 0.67.4（開專案移出員工總覽，改給本地 AI 用 office_project）：標題列沒有「開專案」鈕、副標不再寫長按；長按空白不開任何東西（人事室首頁的開專案照舊，上面驗過）
      const hd = await p.evaluate(() => ({ btn: document.querySelectorAll('#relroom #relproj').length, sub: (document.querySelector('#relroom .rhead small') || {}).textContent }))
      ok(hd.btn === 0 && hd.sub === '誰在誰底下', '0.67.4 員工總覽標題列沒有「開專案」，副標「誰在誰底下」 ' + JSON.stringify(hd))
      const box = await p.evaluate(() => { const r = document.querySelector('#relroom .rwrap').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom - 20 } })
      await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up(); await p.waitForTimeout(300)
      ok(!(await p.isVisible('#menu')), '0.67.4 員工總覽長按空白不再開專案')
    }
    {
      // 0.67.3 收合（人多時每位主管底下的人可以收起來）：預設收起；底下有人的列右邊 ▶，收著時寫「底下 N 人…」，有人等你／卡在允許／卡住標橘色；
      // 按 ▶ 展開（▼），記在本機（po-rel-open），關掉再開還是展開；按主管列其他地方照舊開狀態卡；「沒掛主管」那組也能收
      await p.evaluate(() => { localStorage.removeItem('po-rel-open') }); await p.click('#relroom .rclose'); await p.waitForTimeout(200); await p.click('#staffbtn'); await p.waitForTimeout(500)
      const f0 = await p.evaluate(() => { const fs = [...document.querySelectorAll('#relroom .rtree:not(.flat) > li > .rrow > .rfold')]
        return { n: fs.length, allShut: fs.every(b => b.getAttribute('aria-expanded') === 'false' && b.textContent === '▶'), nested: document.querySelectorAll('#relroom .rtree ul').length,
          sums: [...document.querySelectorAll('#relroom .rsum')].map(e => e.textContent), alerts: document.querySelectorAll('#relroom .rsum.alert').length, foldAlerts: document.querySelectorAll('#relroom .rfold.alert').length } })
      ok(f0.n > 0 && f0.allShut && f0.nested === 0 && f0.sums.some(t => /^(⚠ )?底下 \d+ 人/.test(t)), '0.67.3 員工總覽預設收起：每位主管右邊 ▶，底下的人不列出，寫「底下 N 人…」 ' + JSON.stringify(f0.sums.slice(0, 3)))
      ok(f0.alerts > 0 && f0.foldAlerts > 0 && f0.sums.some(t => t.startsWith('⚠ ') && /位等你|位卡在允許|位卡住/.test(t)), '0.67.3 收著時底下有人等你／卡在允許／卡住：那列和 ▶ 標橘色、寫出來')
      if (shots) await p.screenshot({ path: `${shots}/phone-rel-folded.png` })
      const first = await p.evaluate(() => document.querySelector('#relroom .rtree > li > .rrow > .rfold').dataset.fold)
      await p.click(`#relroom .rfold[data-fold="${first}"]`); await p.waitForTimeout(300)
      const f1 = await p.evaluate(id => { const b = document.querySelector(`#relroom .rfold[data-fold="${id}"]`), li = b.closest('li')
        return { exp: b.getAttribute('aria-expanded'), mark: b.textContent, kids: li.querySelectorAll(':scope > ul > li').length, saved: JSON.parse(localStorage.getItem('po-rel-open') || '[]').includes(id), sum: !!li.querySelector(':scope > .rrow .rsum') } }, first)
      ok(f1.exp === 'true' && f1.mark === '▼' && f1.kids > 0 && f1.saved && !f1.sum, '0.67.3 按 ▶ 展開成 ▼、列出底下的人，記在本機 ' + JSON.stringify(f1))
      if (shots) await p.screenshot({ path: `${shots}/phone-rel-open.png` })
      await p.click('#relroom .rclose'); await p.waitForTimeout(200); await p.click('#staffbtn'); await p.waitForTimeout(500)
      ok(await p.evaluate(id => document.querySelector(`#relroom .rfold[data-fold="${id}"]`).getAttribute('aria-expanded') === 'true', first), '0.67.3 關掉再開，展開的那位還是展開')
      await p.click(`#relroom .rfold[data-fold="${first}"]`); await p.waitForTimeout(300)
      ok(await p.evaluate(id => document.querySelector(`#relroom .rfold[data-fold="${id}"]`).getAttribute('aria-expanded') === 'false' && !document.querySelector(`#relroom .rfold[data-fold="${id}"]`).closest('li').querySelector(':scope > ul'), first), '0.67.3 再按一次收起')
      const lo = await p.evaluate(() => { const b = document.querySelector('#relroom .rfold[data-fold="__loose"]'); return b ? { has: true, shut: b.getAttribute('aria-expanded') === 'false' && !document.querySelector('#relroom .rtree.flat') } : { has: false } })
      if (lo.has) {
        await p.click('#relroom .rfold[data-fold="__loose"]'); await p.waitForTimeout(300)
        ok(lo.shut && await p.locator('#relroom .rtree.flat .rnode').count() > 0, '0.67.3 「沒掛主管」那組預設收起、按了展開')
        await p.click('#relroom .rfold[data-fold="__loose"]'); await p.waitForTimeout(200)
      } else log.push('（示意資料沒有「沒掛主管」的人，略過那組收合）')
      await p.locator('#relroom .rtree > li > .rrow > .rnode').first().click(); await p.waitForTimeout(500)
      ok(await p.isVisible('#card') || await p.isVisible('#chat'), '0.67.3 按主管列（不是 ▶）照舊開他的卡')
      await p.evaluate(() => window.PO.show && window.PO.show()); await p.waitForTimeout(300)
    }
    await p.click('#relroom .rclose'); await p.waitForTimeout(400)
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('relroom')).display === 'none' && !document.getElementById('staffbtn').classList.contains('on')), '0.67.2 員工總覽按 × 回辦公室')
    await p.click('#staffbtn'); await p.waitForTimeout(300)
    await p.click('#staffbtn'); await p.waitForTimeout(300)
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('relroom')).display === 'none'), '0.67.2 再按一次「員工總覽」也回辦公室')
    await p.click('#staffbtn'); await p.waitForTimeout(300)
    await p.click('#hrbtn'); await p.waitForTimeout(400)
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('relroom')).display === 'none' && getComputedStyle(document.getElementById('hrroom')).display !== 'none'), '0.67.2 員工總覽開著按「人事室」：關掉員工總覽、開人事室')
    await p.click('#hrroom .hr-back').catch(() => {}); await p.waitForTimeout(300)
    // 0.67.2 頂端一行放得下：人數和兩顆按鈕同一列、按鈕字都完整、整頁沒有橫捲（320、360、390 寬）
    for (const w of [320, 360, 390]) {
      await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(1500)
      const hd = await p.evaluate(() => { const c = document.getElementById('count').getBoundingClientRect(), bs = [...document.querySelectorAll('#topnav button')].map(b => b.getBoundingClientRect())
        return { row: bs.every(b => Math.abs(b.top - bs[0].top) < 2) && Math.abs((c.top + c.bottom) / 2 - (bs[0].top + bs[0].bottom) / 2) < 4, inView: bs.every(b => b.right <= innerWidth + 0.5 && b.left >= 0), fullText: [...document.querySelectorAll('#topnav button')].every(b => b.scrollWidth <= b.clientWidth + 1), countFits: document.getElementById('count').scrollWidth <= document.getElementById('count').clientWidth + 1, text: document.getElementById('count').textContent, noH: document.documentElement.scrollWidth <= innerWidth + 1 } })
      ok(hd.row && hd.inView && hd.fullText && hd.countFits && hd.noH, `0.67.2 ${w} 寬頂端一行放得下（人數「${hd.text}」）` + JSON.stringify(hd))
      if (shots) await p.screenshot({ path: `${shots}/phone-top-${w}.png`, clip: { x: 0, y: 0, width: w, height: 120 } })
    }
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(500)
    await p.locator(`.tplate[data-table="${ot.id}"]`).click(); await p.waitForTimeout(300)
    ok(await p.locator('#v2meet, #v2meetend').count() === 0 && !(await p.textContent('#mbody')).includes('開會'), '有主管的桌：桌牌選單沒有「開會」')
    if (shots) await p.screenshot({ path: `${shots}/phone-table-menu.png` })
    // 0.63.45 設成一組：剛好一位主管的桌 → 選單一列「設成一組」→ 確認卡列三件事 → 確定（示意）
    await p.click('#mclose').catch(() => {})
    const gt = s9.tables.find(t => (t.members || []).filter(id => s9.people.find(x => x.id === id)?.role === 'manager').length === 1)
    await p.locator(`.tplate[data-table="${gt.id}"]`).click(); await p.waitForTimeout(300)
    ok((await p.textContent('#v2team')).includes('設成一組') && !(await p.locator('#v2team').isDisabled()), '一位主管的桌：選單有「設成一組」')
    // 0.66.0 合併公開版 0.64.2：一位 Claude 主管的桌有「叫角色到這桌」「開一般 session 到這桌」，沒有「開主管到這桌」
    ok(await p.locator('#v2callrole').count() === 1 && await p.locator('#v2callgen').count() === 1 && await p.locator('#v2callboss').count() === 0, '一位主管的桌：選單有叫角色、開一般 session 到這桌')
    await p.click('#v2team'); await p.waitForTimeout(500)
    const card = await p.textContent('#mbody')
    ok(card.includes('會做這三件事') && card.includes('登記身分') && card.includes('collab.md') && card.includes('通知'), '設成一組先出確認卡（登記、協作紀錄、通知）')
    // 審查第 9 列：協作路徑很長、沒有斷點（示意路徑故意這樣）也不能橫向溢出；390 與 320 寬都量
    const noOverflow = () => p.evaluate(() => { const m = document.querySelector('#mbody'); return document.documentElement.scrollWidth <= document.documentElement.clientWidth && [...m.querySelectorAll('.mcard')].every(c => c.scrollWidth <= c.clientWidth + 1) })
    ok(card.includes('very-long-collaboration-folder') && await noOverflow(), '確認卡長路徑 390 寬不橫向溢出')
    const vp = p.viewportSize()
    await p.setViewportSize({ width: 320, height: 568 }); await p.waitForTimeout(300)
    ok(await noOverflow(), '確認卡長路徑 320 寬不橫向溢出')
    // 測試員 BUG-5：320×568 取消／確定鍵至少 44px 高、整顆在畫面與選單裡
    const btn = await p.evaluate(() => ['#v2teamno', '#v2teamgo'].map(q => { const r = document.querySelector(q).getBoundingClientRect(), m = document.querySelector('#mbody').getBoundingClientRect(); return { h: r.height, inside: r.left >= m.left - 0.5 && r.right <= m.right + 0.5 && r.right <= window.innerWidth } }))
    ok(btn.every(b => b.h >= 44 && b.inside), `320×568 取消／確定鍵 ≥44px 高、不超出（${JSON.stringify(btn)}）`)
    await p.setViewportSize(vp); await p.waitForTimeout(300)
    await p.click('#v2teamgo'); await p.waitForTimeout(600)
    ok((await p.textContent('#ptoast')).includes('（示意）會把這桌設成一組'), '確定設成一組（示意）')
    await p.click('#mclose').catch(() => {})
  }
  let flew = false
  for (let i = 0; i < 26 && !flew; i++) { await p.waitForTimeout(1000); flew = await p.evaluate(() => window.PO_SCENE.motion.mail().planes.length > 0) }
  ok(flew, '有人傳話時手機畫紙飛機')
  // 換座位（API；示意只改示意座位表）
  const off = s.people.find(x => /^o\d+$/.test(x.seat))
  const r = await p.evaluate(([id, k]) => window.PO.post('/move', { id, seat: k }), [off.id, `t${t6.id}.0`])
  await p.waitForTimeout(1500)
  s = await st(p)
  ok(r.ok && s.people.find(x => x.id === off.id).seat === `t${t6.id}.0`, `換座位：${off.plate} 到改名桌（${r.text}）`)
  // 0.63.45：沒主管的桌不限人數都能升主管；「設成一組」變灰、提示先指定主管
  await p.locator(`.tplate[data-table="${t6.id}"]`).click(); await p.waitForTimeout(300)
  ok(await p.locator('#mbody [data-boss]').count() === 1, '1 人沒主管的桌也有「升主管」')
  ok(await p.locator('#v2team').isDisabled() && (await p.textContent('#v2team')).includes('先指定主管'), '沒主管：「設成一組」變灰、提示先指定主管')
  ok(await p.locator('#v2callboss').count() === 1 && await p.locator('#v2callrole').count() === 0, '沒主管的桌：選單有「開主管到這桌」（0.66.0 合併公開版 0.64.2）')
  await p.click('#mclose').catch(() => {})
  // 0.62.3 缺主管：再拖 3 位沒主管的人到改名桌（共 4 人）→ 桌牌紅「缺主管」、選單有升主管
  for (const [i, x] of s.people.filter(x => /^o\d+$/.test(x.seat) && x.role !== 'manager').slice(0, 3).entries()) await p.evaluate(([id, k]) => window.PO.post('/move', { id, seat: k }), [x.id, `t${t6.id}.${i + 1}`])
  await p.waitForTimeout(1500)
  s = await st(p)
  ok(s.tables.find(t => t.id === t6.id).noBoss === true, '4 人沒主管的桌子標缺主管')
  ok((await p.locator(`.tplate[data-table="${t6.id}"]`).textContent()).includes('缺主管'), '桌牌寫「缺主管」')
  await p.locator(`.tplate[data-table="${t6.id}"]`).click(); await p.waitForTimeout(300)
  ok(await p.locator('#mbody [data-boss]').count() === 4, '缺主管選單每位都有「升主管」')
  await p.locator('#mbody [data-boss]').first().click(); await p.locator('#mbody [data-boss]').first().click(); await p.waitForTimeout(800)
  ok((await p.textContent('#ptoast')).includes('升主管'), '按兩次升主管（示意）')
  // 0.62.10 建議加行政：再拖 2 位到改名桌（6 人、沒有行政）→ 桌牌「建議加行政」，點了進招聘、身分預設行政
  await p.click('#mclose').catch(() => {})
  for (const [i, x] of (await st(p)).people.filter(x => /^o\d+$/.test(x.seat) && x.role !== 'manager').slice(0, 2).entries()) await p.evaluate(([id, k]) => window.PO.post('/move', { id, seat: k }), [x.id, `t${t6.id}.${i + 4}`])
  await p.waitForTimeout(1500)
  ok(await p.locator(`.tsugbtn[data-sug="${t6.id}"]`).isVisible(), '6 人沒行政：桌牌建議加行政') // 選單美術第三批：建議加行政是桌牌旁邊另一顆小標籤
  await p.locator(`.tsugbtn[data-sug="${t6.id}"]`).click(); await p.waitForTimeout(300)
  ok(await p.locator('input[name="hrole"][value="admin"]').isChecked() && (await p.textContent('#hseatnote')).includes('行政'), '點「建議加行政」進招聘、身分預設行政')
  await p.click('#mclose').catch(() => {})
  // 示意模式送指令要被擋下
  const blocked = await p.evaluate(() => window.PO.post('/command', { id: 'demo-000', text: 'x' }))
  ok(!blocked.ok, '示意模式送指令被擋下')
  ok(p.posts.every(x => x === '/move' || x === '/tables' || x === '/table-say' || x === '/table-reply' || x === '/table-note' || x === '/table-boss' || x === '/table-team' || x === '/helper' || x === '/helper-keep' || x === '/handover' || x === '/stuck'), `示意模式只送出換座位／協作桌／整桌傳話（示意）（${[...new Set(p.posts)].join(',')}）`)
  ok(!p.errs.length, '手機頁面沒有錯誤 ' + p.errs.join(' | '))
  if (shots) await p.screenshot({ path: `${shots}/phone-demo48.png` })
  await p.close()

  // ---------- 平板、電腦：單點最後一位開對話、沒有橫捲 ----------
  for (const [w, h, n, mobile] of [[820, 1180, 60, true], [1440, 900, 12, false]]) {
    p = await page(w, h, `/?demo=${n}`, mobile)
    if (await p.isVisible('#v2helpx')) { await p.click('#v2helpx'); await p.waitForTimeout(200) } // 示意通知列會蓋到人，先收起
    s = await st(p)
    ok(await noHScroll(p), `${w} 寬 demo=${n} 沒有橫捲`)
    const last = s.people[s.people.length - 1]
    await p.locator(`#v2ov .seat[data-seat="${last.seat}"]`).scrollIntoViewIfNeeded()
    await p.locator(`#v2ov .seat[data-seat="${last.seat}"]`).click(); await p.waitForTimeout(400)
    ok(await p.isVisible('#chat') && (await p.textContent('#chname')).includes(last.plate), `${w} 寬點最後一位「${last.plate}」直接進對話`)
    ok(await noHScroll(p), `${w} 寬完整對話沒有橫捲`)
    ok(!p.errs.length, `${w} 寬沒有錯誤 ` + p.errs.join(' | '))
    if (shots) { await p.click('#chback'); await p.waitForTimeout(200); await p.screenshot({ path: `${shots}/w${w}-demo${n}.png` }) }
    await p.close()
  }

  // ---------- 0.65.1 圖文一起送（顧問裁示 team-v2/手機-圖文一起送-裁示-2026-11-27.md）：伺服器用 stub ----------
  // 攔 /state.json（三位：Claude、Codex、agy）、/chat.json、/upload、/command：貼上 PNG → 送出的是 JPEG（長邊 1600）；三種對象各送一次圖＋文字；
  // 失敗時縮圖和文字都留在輸入框；沒圖照舊走 /command；agy 外掛的 Python 不見了：頂端提示
  {
    const sp = await page(390, 844, '/?demo=6') // 先拿示意的人當底（座位、樣子），再換成 stub
    const base0 = (await st(sp)).people.slice(0, 3); await sp.close()
    const IDS = ['im-claude', 'im-codex', 'im-agy'], KIND = [undefined, 'codex', 'agy']
    const ppl = base0.map((x, i) => ({ ...x, id: IDS[i], plate: ['圖甲', '圖乙', '圖丙'][i], kind: KIND[i], host: KIND[i], src: 'tmux', away: false, caps: { send: true, interrupt: false },
      // Codex、agy 帶一筆「上一則指令」（測試員 smallfix2 審）：舊程式每秒重畫時會把完整對話那行換成它，回歸測試才分得出新舊
      ...(i ? { cmd: { text: '前一則指令', state: 'pending', at: Date.now() } } : {}),
      ...(i === 2 ? { agyAuto: true } : {}) })) // 0.66.1：agy 本身自動 → 沒有橫幅，說明在設定頁最上面
    const ip = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
    ip.errs = []; ip.on('pageerror', e => ip.errs.push(String(e)))
    const ups = [], cmds = []
    let fail = false
    await ip.route(/\/state\.json(\?.*)?$/, async r => { const real = await (await fetch(base + '/state.json?demo=6')).json(); r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...real, people: ppl, tables: [], agyPyGone: true }) }) })
    await ip.route(/\/chat\.json/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, sid: 's', start: 0, end: 0, items: [] }) }))
    await ip.route(/\/upload$/, r => { const j = JSON.parse(r.request().postData() || '{}'); ups.push(j); r.fulfill({ status: fail ? 400 : 200, contentType: 'application/json', body: JSON.stringify(fail ? { ok: false, error: '這位已經不在線' } : { ok: true, text: j.id === 'im-codex' ? '照片已排進 圖乙 的對話，已請它打開來看；打不開會在回覆裡說' : '照片已送出，等它接收' }) }) })
    await ip.route(/\/command$/, r => { cmds.push(JSON.parse(r.request().postData() || '{}')); r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true }) }) })
    await ip.goto(base + '/'); await ip.waitForTimeout(2500)
    ok(await ip.isVisible('#agypy') && (await ip.textContent('#agypy')).includes('重跑一次'), '0.65.1 agy 外掛的 Python 不見了：手機頂端提示重跑 install')
    {
      // 0.66.1（使用者 11/29「這個不要用橫幅，標示在agy的設定的最上面就好」）：頂端沒有「agy：本身自動」橫幅，名牌 ⚡ 照舊；
      // 狀態卡不再寫那句；設定頁標題下第一行是醒目說明、沒有關閉鈕；其他人的設定頁沒有
      const SAY = '這位 agy 本身設定為自動執行'
      const top = await ip.evaluate(() => document.body.innerText.split('\n').slice(0, 8).join('\n'))
      ok(!(await ip.locator('#agyautobar').count()) && !(await ip.evaluate(() => document.body.innerText.includes('本身自動：'))) && !top.includes(SAY), '0.66.1 agy 本身自動：頂端沒有橫幅')
      ok(await ip.evaluate(() => window.PO.find('im-agy').plate.startsWith('⚡')), '0.66.1 agy 本身自動：名牌前的 ⚡ 照舊')
      await ip.evaluate(() => window.PO.show(window.PO.find('im-agy'))); await ip.waitForTimeout(300)
      ok(!(await ip.textContent('#card')).includes(SAY), '0.66.1 agy 本身自動：狀態卡上不再寫那句')
      await ip.evaluate(() => window.PO.__openSub('all')); await ip.waitForTimeout(300)
      const first = await ip.evaluate(() => { const e = document.getElementById('c2body').firstElementChild; return e ? { cls: e.className, text: e.textContent, btn: e.querySelectorAll('button').length } : null })
      ok(first && first.cls.includes('agyauto') && first.cls.includes('warn') && first.text.includes(SAY) && first.text.includes('要到 agy 視窗按') && first.btn === 0, '0.66.1 agy 本身自動：設定頁標題下第一行是醒目說明、沒有按鈕')
      await ip.click('#close2').catch(() => {}); await ip.waitForTimeout(150)
      await ip.evaluate(() => { window.PO.show(window.PO.find('im-codex')); window.PO.__openSub('all') }); await ip.waitForTimeout(300)
      ok(!(await ip.locator('#c2body .agyauto').count()), '0.66.1 不是 agy 本身自動的人：設定頁沒有那行')
      await ip.click('#close2').catch(() => {}); await ip.waitForTimeout(150)
    }
    {
      // 0.67.0 問題卡（office_ask，手機上按鈕回答）：有問題卡、閒著的人算等你（頂端人數、人事室「在問你」＋問題）；
      // 完整對話下面出卡（摘要、問題、按鈕，第一顆主色）；按了送 /command（按鈕上的字帶問題、ask、label），回了寫「你回了」不再有按鈕；員工卡也有同一張卡
      const ask = { askId: 'e2eK1', summary: '跑到第 3 份找不到模型。', question: '要改回 SSD 再重跑嗎？', options: ['改回並重跑', '先不要動'], at: Date.now() - 3 * 60e3 }
      let answered = null
      const qp = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
      qp.errs = []; qp.on('pageerror', e => qp.errs.push(String(e)))
      const posts = []
      await qp.route(/\/state\.json(\?.*)?$/, async r => { const real = await (await fetch(base + '/state.json?demo=6')).json()
        const ppl = real.people.slice(0, 3).map((x, i) => ({ ...x, id: ['qa-1', 'qa-2', 'qa-3'][i], plate: ['問甲', '問乙', '問丙'][i], kind: undefined, approval: undefined, approvalInfo: undefined, away: false,
          mode: i === 1 ? 'waiting' : 'idle', reply: { text: '我停在這裡，等你決定。', at: Date.now() - 60e3 },
          ...(i === 0 ? { ask: answered ? { ...ask, answered } : ask, ...(answered ? {} : { asking: true, modeText: '在問你' }) } : {}) }))
        r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...real, people: ppl, tables: [] }) }) })
      await qp.route(/\/chat\.json/, r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, sid: 's', start: 0, end: 0, items: [] }) }))
      await qp.route(/\/command$/, r => { const j = JSON.parse(r.request().postData() || '{}'); posts.push(j); if (j.ask) answered = { text: j.label, at: Date.now() }; r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true }) }) })
      await qp.goto(base + '/'); await qp.waitForTimeout(2500)
      ok((await qp.textContent('#count')).includes('2 位等你'), '0.67.0 有問題卡的閒著的人算進「N 位等你」' + JSON.stringify(await qp.textContent('#count')))
      await qp.click('#hrbtn'); await qp.waitForTimeout(400)
      const row = await qp.evaluate(() => { const r = document.querySelector('#hrwait .hr-row[data-id="qa-1"]'); return r ? r.textContent : '' })
      ok(row.includes('在問你') && row.includes('要改回 SSD 再重跑嗎？'), '0.67.0 人事室「等你回覆」列：寫「在問你」和問題 ' + JSON.stringify(row))
      await qp.evaluate(() => window.PO.openChat(window.PO.find('qa-1'))); await qp.waitForTimeout(800)
      const cq = await qp.evaluate(() => { const box = document.getElementById('chask'), bs = [...box.querySelectorAll('[data-qa]')]
        return { shown: !box.hidden, text: box.textContent, labels: bs.map(b => b.textContent), prim: bs.map(b => b.classList.contains('prim')) } })
      ok((await qp.textContent('#chmode')) === '在問你', '0.67.0 完整對話的狀態寫「在問你」')
      ok(cq.shown && cq.text.includes('他在問你') && cq.text.includes('跑到第 3 份找不到模型。') && cq.text.includes('要改回 SSD 再重跑嗎？') && JSON.stringify(cq.labels) === '["改回並重跑","先不要動"]' && JSON.stringify(cq.prim) === '[true,false]',
        '0.67.0 完整對話下面出問題卡：他在問你、摘要、問題、兩顆按鈕（第一顆主色）')
      if (shots) await qp.screenshot({ path: `${shots}/ask-chat.png` })
      await qp.click('#chask [data-qa="0"]'); await qp.waitForTimeout(400)
      ok(posts.length === 1 && JSON.stringify(posts[0]) === JSON.stringify({ id: 'qa-1', text: '回覆你的問題「要改回 SSD 再重跑嗎？」：改回並重跑', ask: 'e2eK1', label: '改回並重跑' }), '0.67.0 按第一顆：/command 送按鈕上的字（帶問題）、ask、label ' + JSON.stringify(posts[0]))
      await qp.waitForTimeout(1500)
      const after = await qp.evaluate(() => ({ text: document.getElementById('chask').textContent, btns: document.querySelectorAll('#chask [data-qa]').length }))
      ok(after.text.includes('你回了「改回並重跑」') && after.btns === 0, '0.67.0 回了之後：寫「你回了」、沒有按鈕')
      ok((await qp.textContent('#count')).includes('1 位等你'), '0.67.0 回了就不算等你了')
      await qp.click('#chback'); await qp.waitForTimeout(300)
      answered = null; await qp.waitForTimeout(1500)
      await qp.evaluate(() => window.PO.show(window.PO.find('qa-1'))); await qp.waitForTimeout(500)
      const rc = await qp.evaluate(() => { const r = document.getElementById('reply'); const mo = r.querySelector('.more'); return { head: (r.querySelector('.head') || {}).textContent, q: (r.querySelector('.nx .q') || {}).textContent, n: r.querySelectorAll('[data-qa]').length, folded: !!r.querySelector('.md.folded'), more: mo && !mo.hidden ? mo.textContent : '', stat: document.getElementById('info').textContent } })
      ok(rc.head && rc.head.startsWith('他在問你') && rc.q === '要改回 SSD 再重跑嗎？' && rc.n === 2 && rc.folded && rc.more === '▾ 看他完整的回覆' && rc.stat.startsWith('在問你'), '0.67.0 員工卡：他在問你＋問題＋按鈕，完整回覆收起來 ' + JSON.stringify(rc))
      if (shots) await qp.screenshot({ path: `${shots}/ask-card.png` })
      await qp.evaluate(() => window.PO.show(window.PO.find('qa-3'))); await qp.waitForTimeout(400)
      ok(!(await qp.locator('#reply .nx').count()) && (await qp.textContent('#reply .head')).startsWith('最新回覆'), '0.67.0 沒有問題卡的人：員工卡照舊「最新回覆」')
      ok(!qp.errs.length, '0.67.0 問題卡頁面沒有錯誤 ' + qp.errs.join(' | '))
      await qp.context().close()
    }
    // 在頁面裡做一張 3000×1000 的 PNG，貼進輸入框（剪貼簿裡的圖）
    const paste = sel => ip.evaluate(async sel => {
      const c = document.createElement('canvas'); c.width = 3000; c.height = 1000; const g = c.getContext('2d'); g.fillStyle = '#3a7'; g.fillRect(0, 0, 3000, 1000)
      const blob = await new Promise(r => c.toBlob(r, 'image/png'))
      const dt = new DataTransfer(); dt.items.add(new File([blob], 'shot.png', { type: 'image/png' }))
      document.querySelector(sel).dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
    }, sel)
    const jpegSize = d => ip.evaluate(async d => { const r = await fetch('data:image/jpeg;base64,' + d); const bm = await createImageBitmap(await r.blob()); return [bm.width, bm.height] }, d)
    // Claude：卡片，貼上 PNG＋一句話
    await ip.evaluate(() => window.PO.show(window.PO.find('im-claude')))
    await ip.waitForTimeout(300)
    await ip.fill('#text', '看一下這張截圖')
    await paste('#text')
    await ip.waitForSelector('#c1 .attbar img', { timeout: 8000 }).catch(() => {})
    ok(await ip.locator('#c1 .attbar img').count() === 1 && (await ip.inputValue('#text')) === '看一下這張截圖', '貼上 PNG：輸入框上方出現縮圖，文字不動')
    await ip.click('#send')
    // 「照片已送出」裁示 (a)：等那行字出現，不固定等 600ms（每秒輪詢會重畫卡片，固定等會跟重畫搶）
    await ip.waitForFunction(() => document.getElementById('sent').textContent.includes('照片已送出'), null, { timeout: 3000 }).catch(() => {})
    const u1 = ups[0] || {}
    ok(ups.length === 1 && u1.id === 'im-claude' && u1.text === '看一下這張截圖' && String(u1.data).startsWith('/9j/'), '給 Claude：圖＋文字一起走 /upload，貼上的 PNG 送出的是 JPEG')
    const wh = u1.data ? await jpegSize(u1.data) : []
    ok(wh[0] === 1600 && wh[1] === 533, `長邊縮到 1600（${wh.join('×')}）`)
    ok(await ip.locator('#c1 .attbar img').count() === 0 && (await ip.inputValue('#text')) === '' && (await ip.textContent('#sent')).includes('照片已送出'), '送到了：縮圖和文字清掉，提示「照片已送出」')
    await ip.waitForTimeout(1600) // 回歸（裁示 (b)）：過了一次以上的輪詢重畫，那行字還在（成功留 5 秒）
    ok((await ip.textContent('#sent')).includes('照片已送出'), '「照片已送出」過了 1.6 秒（一次以上的每秒重畫）還在，沒被蓋掉')
    // 多張（顧問裁示「更新」段）：一張一張加、最多 4 張（第 5 張提示）、每張有 ✕；多張合成一次 /upload（data 是陣列）
    for (let i = 0; i < 5; i++) { await paste('#text'); await ip.waitForTimeout(400) }
    await ip.waitForFunction(() => document.querySelectorAll('#c1 .attbar img').length === 4, null, { timeout: 8000 }).catch(() => {})
    ok(await ip.locator('#c1 .attbar img').count() === 4 && (await ip.textContent('#ptoast')).includes('最多 4 張'), '多張：最多 4 張，第 5 張提示「最多 4 張」')
    await ip.click('#c1 .attbar .attimg:nth-of-type(2) .attx'); await ip.waitForTimeout(100)
    ok(await ip.locator('#c1 .attbar img').count() === 3, '每張都有 ✕：拿掉一張剩 3 張')
    await ip.fill('#text', '三張一起看'); await ip.click('#send'); await ip.waitForTimeout(800)
    const u3 = ups[1] || {}
    ok(ups.length === 2 && Array.isArray(u3.data) && u3.data.length === 3 && u3.data.every(d => String(d).startsWith('/9j/')) && u3.text === '三張一起看', '多張：一次 /upload，data 是 3 張 JPEG 的陣列（單張照舊送字串）')
    ok(await ip.locator('#c1 .attbar img').count() === 0 && (await ip.inputValue('#text')) === '', '多張送到了：縮圖和文字清掉')
    // 總大小超過 8 MB：提示、不送、不默默丟（在頁面裡直接塞兩張各 5 MB 的假資料）
    await ip.evaluate(() => { const big = '/9j/' + 'A'.repeat(5 * 1024 * 1024 * 4 / 3); window.__bigAtt = big })
    await paste('#text'); await paste('#text'); await ip.waitForFunction(() => document.querySelectorAll('#c1 .attbar img').length === 2, null, { timeout: 8000 }).catch(() => {})
    const nUp = ups.length
    await ip.evaluate(() => { const PO = window.PO; const a = PO.__cardAtt; if (a) a.items.forEach(x => { x.data = window.__bigAtt }) })
    await ip.click('#send'); await ip.waitForTimeout(400)
    ok(ups.length === nUp && (await ip.textContent('#ptoast')).includes('圖太多或太大') && await ip.locator('#c1 .attbar .attimg').count() === 2, '總大小超過 8 MB：提示「圖太多或太大」、不送、圖都還在')
    await ip.evaluate(() => window.PO.__cardAtt.clear())
    await ip.fill('#text', '只有字'); await ip.click('#send'); await ip.waitForTimeout(600)
    ok(cmds.length === 1 && cmds[0].text === '只有字' && ups.length === nUp, '沒圖照舊走 /command')
    // Codex：完整對話，拖進一張圖＋文字
    await ip.evaluate(() => window.PO.openChat(window.PO.find('im-codex'))); await ip.waitForTimeout(800)
    await ip.fill('#chtext', '這張也看看')
    await ip.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 400; c.height = 300; c.getContext('2d').fillRect(0, 0, 400, 300)
      const blob = await new Promise(r => c.toBlob(r, 'image/png'))
      const dt = new DataTransfer(); dt.items.add(new File([blob], 'drag.png', { type: 'image/png' }))
      const box = document.getElementById('chtext')
      box.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }))
      box.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }))
    })
    await ip.waitForSelector('#chat .attbar img', { timeout: 8000 }).catch(() => {})
    ok(await ip.locator('#chat .attbar img').count() === 1, '拖進輸入框：完整對話也出現縮圖（同一個元件）')
    await ip.click('#chsend'); await ip.waitForTimeout(600)
    const u2 = ups[2] || {}
    ok(ups.length === 3 && u2.id === 'im-codex' && u2.text === '這張也看看' && String(u2.data).startsWith('/9j/') && (await ip.textContent('#chsent')).includes('圖乙'), '給 Codex：圖＋文字一起走 /upload，提示照伺服器的話')
    await ip.waitForTimeout(1600)
    ok((await ip.textContent('#chsent')).includes('圖乙'), '完整對話：送出結果過了 1.6 秒還在')
    // agy：完整對話，🖼 選圖＋文字；這次伺服器回失敗 → 縮圖和文字都留著，可以重送
    await ip.evaluate(() => window.PO.openChat(window.PO.find('im-agy'))); await ip.waitForTimeout(800)
    ok(await ip.locator('#chat .attbar img').count() === 0, '換人：上一位的圖不跟過來')
    await ip.fill('#chtext', '給 agy 的圖')
    const [fc4] = await Promise.all([ip.waitForEvent('filechooser'), ip.click('#chphoto')]); await fc4.setFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: tinyJpg })
    await ip.waitForSelector('#chat .attbar img', { timeout: 8000 }).catch(() => {})
    fail = true
    await ip.click('#chsend'); await ip.waitForTimeout(600)
    ok(ups.length === 4 && ups[3].id === 'im-agy' && ups[3].text === '給 agy 的圖', '給 agy：圖＋文字一起走 /upload')
    ok(await ip.locator('#chat .attbar img').count() === 1 && (await ip.inputValue('#chtext')) === '給 agy 的圖' && (await ip.textContent('#chsent')).includes('照片沒送出：這位已經不在線'), '送失敗：縮圖和文字都留在輸入框')
    await ip.waitForTimeout(5600) // 失敗原因留到下一次送出（原本 5 秒就消失）
    ok((await ip.textContent('#chsent')).includes('照片沒送出：這位已經不在線'), '完整對話：失敗原因過了 5.6 秒還在（留到下一次送出）')
    fail = false
    await ip.click('#chsend'); await ip.waitForTimeout(600)
    ok(ups.length === 5 && ups[4].id === 'im-agy' && await ip.locator('#chat .attbar img').count() === 0 && (await ip.inputValue('#chtext')) === '', '失敗後重送：成功才清掉')
    // 員工卡送失敗（裁示 3：用「對象已經不在線」）：原因留著、紅字，過了輪詢和 5 秒都還在；下一次送出成功才換掉
    await ip.click('#chback').catch(() => {}); await ip.waitForTimeout(300); await ip.evaluate(() => window.PO.show(window.PO.find('im-claude'))); await ip.waitForTimeout(300)
    await ip.fill('#text', '卡片送失敗'); await paste('#text'); await ip.waitForSelector('#c1 .attbar img', { timeout: 8000 }).catch(() => {})
    fail = true
    await ip.click('#send')
    await ip.waitForFunction(() => document.getElementById('sent').textContent.includes('照片沒送出'), null, { timeout: 3000 }).catch(() => {})
    ok((await ip.textContent('#sent')).includes('照片沒送出：這位已經不在線') && await ip.locator('#sent.err').count() === 1 && await ip.locator('#c1 .attbar img').count() === 1, '員工卡送失敗：寫出原因（紅字），圖留著')
    await ip.waitForTimeout(5600)
    ok((await ip.textContent('#sent')).includes('照片沒送出：這位已經不在線'), '員工卡：失敗原因過了 5.6 秒（多次每秒重畫）還在')
    fail = false
    await ip.click('#send')
    await ip.waitForFunction(() => document.getElementById('sent').textContent.includes('照片已送出'), null, { timeout: 3000 }).catch(() => {})
    ok((await ip.textContent('#sent')).includes('照片已送出') && await ip.locator('#sent.err').count() === 0, '員工卡：下一次送出成功，失敗原因換成成功的結果')
    ok(!ip.errs.length, '圖文一起送沒有錯誤 ' + ip.errs.join(' | '))
    await ip.close()
  }

  // ---------- 真資料：只看不送 ----------
  p = await page(390, 844, '/')
  s = await st(p)
  // 真資料 0 人（例如空的假 HOME）：這段印「略過」，不算沒過（顧問 11/27，備用；平常用 remote/tests/fixtures/home 建的假 HOME，會有人）
  if (!s || !s.people.length) { log.push('（真資料 0 人，略過真資料這段）'); await p.close(); p = null }
  if (p) {
  ok(s && s.people.length > 0, `真資料 ${s && s.people.length} 人`)
  ok(s.people.every(x => x.seat), '真資料每個人都有座位')
  ok(await noHScroll(p), '真資料 390 寬沒有橫捲')
  // 真資料可能有通知列（開完會、交接、幫手）蓋住場景：先收起（只在這頁收，不送 POST）
  if (await p.isVisible('#v2helpx')) { await p.click('#v2helpx'); await p.waitForTimeout(400) }
  const claude = s.people.find(x => !x.kind)
  if (claude) {
    await p.locator(`#v2ov .seat[data-seat="${claude.seat}"]`).click(); await p.waitForTimeout(2500)
    const n = await p.locator('#chlog .cb, #chlog .ct').count()
    ok(await p.isVisible('#chat') && !(await p.isVisible('#card')) && n > 0, `真資料點「${claude.plate}」直接進完整對話（${n} 則）`)
    await p.click('#chcfg'); await p.waitForTimeout(400)
    ok((await p.textContent('#c2title')) === '設定' && (await p.textContent('#c2body')).includes('模型與用量'), '真資料 ⚙ 設定一次就到整頁設定')
    await p.click('#close2'); await p.waitForTimeout(300)
    await p.click('#chback'); await p.waitForTimeout(200)
  }
  const codex = s.people.find(x => x.kind === 'codex')
  if (codex) {
    await p.locator(`#v2ov .seat[data-seat="${codex.seat}"]`).click(); await p.waitForTimeout(2000)
    // 0.62.19：找得到紀錄檔就是完整對話（有它回的、工具），找不到才退回最後一則回覆
    const n = await p.locator('#chlog .cb, #chlog .ct').count()
    ok(n > 1 || (await p.textContent('#chlog')).includes('Codex 的完整對話在 Codex 那邊'), `Codex「${codex.plate}」開完整對話（${n} 則）`)
    await p.click('#chback')
  } else log.push('（沒有在線的 Codex，略過）')
  // 0.65.0 agy（真資料只看）：Gemini App 的名牌有「・App」、完整對話開得起來（找不到紀錄才退回最後一則回覆，提示寫 agy）
  const agy = s.people.find(x => x.kind === 'agy')
  if (agy) {
    if (agy.surface === 'app') ok(await p.evaluate(() => (window.PO.state().people || []).some(x => x.kind === 'agy' && x.surface === 'app' && /・App$/.test(x.plate))), 'Gemini App 的 agy 名牌有「・App」')
    await p.locator(`#v2ov .seat[data-seat="${agy.seat}"]`).click(); await p.waitForTimeout(2000)
    const n = await p.locator('#chlog .cb, #chlog .ct').count()
    ok(n > 1 || (await p.textContent('#chlog')).includes('agy 的完整對話讀不到'), `agy「${agy.plate}」開完整對話（${n} 則）`)
    await p.click('#chback')
  } else log.push('（沒有在線的 agy，略過）')
  ok(p.posts.length === 0, `真資料整段沒有任何 POST（${p.posts.join(',')}）`)
  ok(!p.errs.length, '真資料沒有錯誤 ' + p.errs.join(' | '))
  if (shots) await p.screenshot({ path: `${shots}/phone-real.png` })
  await p.close()
  }

  // 0.65.4（放最後：另開一頁，不影響前面示意頁的計時）
  {
    // 0.65.10：工作圖（work_*）載不到：場景照畫、沒錯誤、不改抓舊坐姿圖（舊 sit／type 已刪）
    const q = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
    const errs = [], reqs = []
    q.on('pageerror', e => errs.push(String(e))); q.on('request', r => reqs.push(new URL(r.url()).pathname))
    await q.route(/\/v2\/assets\/work_[a-z_0-9]+\.png/, r => r.abort())
    await q.goto(base + '/?demo=12'); await q.waitForTimeout(2500)
    const drawn = await q.evaluate(() => !!(window.PO_SCENE && window.PO_SCENE.motion.ready()))
    ok(drawn && !errs.length && !reqs.some(n => /\/full_[a-z]+_(up|down)_(sit|type)_\d+\.png$/.test(n)), `工作圖載不到：場景照畫、沒錯誤、不抓舊坐姿圖（${errs.join(' | ') || '無錯誤'}）`)
    await q.close()
  }
  {
    // 0.65.10 狀態燈、空位、空桌（顧問條件 3、4、第 11 點）：工作圖和燈只畫在有人坐的位子；工作中（打字、思考、讀檔）燈亮、待機不亮；
    // 拿掉螢幕上色後，空的近側座位原本螢幕的範圍裡沒有螢幕色
    const q = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
    const errs = []; q.on('pageerror', e => errs.push(String(e)))
    await q.goto(base + '/?demo=12'); await q.waitForTimeout(3500)
    const r = await q.evaluate(() => {
      const S = window.PO_SCENE, st = window.PO.state(), log = S.frameLog(), m = S.motion
      const bySeat = new Map(st.people.filter(p => p.seat).map(p => [p.seat, p]))
      const WORK = new Set(['typing', 'thinking', 'reading'])
      const badWork = log.work.filter(k => !bySeat.has(k))
      const badLight = log.lights.filter(l => !bySeat.has(l.seat) || l.on !== WORK.has(bySeat.get(l.seat).mode))
      const onN = log.lights.filter(l => l.on).length, offN = log.lights.filter(l => !l.on).length
      // 空的近側座位：原本螢幕上色的範圍取樣，不能有接近螢幕顏色的像素
      const SCREEN = ['#6fb7e0', '#8fe4ff', '#a9b6ff', '#b5e8c8', '#ffb35c', '#ff7a7a', '#9be59b'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))
      const empty = m.seats().filter(k => /^t\d+\.\d*[13579]$/.test(k) && !bySeat.has(k)).map(k => ({ k, s: m.seatXY(k) })).filter(x => x.s && x.s.scr)
      const cv = document.querySelector('canvas'), K = S.canvasK(), ctx = cv.getContext('2d')
      let hits = 0, sampled = 0
      for (const { s } of empty.slice(0, 3)) {
        const [x0, y0, x1, y1] = s.scr.map(v => Math.round(v * K))
        const d = ctx.getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data
        for (let i = 0; i < d.length; i += 4) { sampled++; if (SCREEN.some(c => Math.abs(c[0] - d[i]) + Math.abs(c[1] - d[i + 1]) + Math.abs(c[2] - d[i + 2]) < 24)) hits++ }
      }
      return { badWork, badLight, onN, offN, work: log.work.length, empty: empty.length, sampled, hits }
    })
    ok(!errs.length && r.work > 0 && !r.badWork.length, `工作圖只畫在有人坐的位子（${r.work} 位；空位畫了：${r.badWork.join(',') || '無'}）`)
    ok(!r.badLight.length && r.onN > 0 && r.offN > 0, `狀態燈：工作中亮 ${r.onN}、待機不亮 ${r.offN}、空位沒有（不對：${JSON.stringify(r.badLight.slice(0, 2))}）`)
    ok(r.empty > 0 && r.sampled > 0 && r.hits === 0, `空的近側座位原本螢幕的範圍沒有螢幕色（取樣 ${r.sampled} 點、空位 ${r.empty} 個、中了 ${r.hits}）`)
    // 思考也播工作動畫（使用者 11/28）：取 1.2 秒內每次重畫的 frameLog，思考中、打字中的人工作圖會換格；待機的人一直是第 0 格（sit）
    const seen = await q.evaluate(async () => {
      const S = window.PO_SCENE, st = window.PO.state(), mode = new Map(st.people.filter(p => p.seat).map(p => [p.seat, p.mode])), fs = new Map()
      for (let i = 0; i < 12; i++) { for (const x of S.frameLog().frames) { if (!fs.has(x.seat)) fs.set(x.seat, new Set()); fs.get(x.seat).add(String(x.f)) }; await new Promise(r => setTimeout(r, 100)) }
      const by = m => [...fs].filter(([k]) => mode.get(k) === m).map(([, v]) => v.size)
      return { thinking: by('thinking'), typing: by('typing'), idle: [...fs].filter(([k]) => mode.get(k) === 'idle').map(([, v]) => [...v].join('/')) }
    })
    ok(seen.thinking.length > 0 && seen.thinking.every(n => n > 1), `思考中的人播工作動畫（每位換了 ${seen.thinking.join('、')} 種格）`)
    ok(seen.typing.length > 0 && seen.typing.every(n => n > 1), `打字中的人照舊播（${seen.typing.join('、')} 種格）`)
    ok(seen.idle.every(v => v === 'sit'), `待機的人停在第 0 格（${[...new Set(seen.idle)].join('、') || '這次沒有待機的人'}）`)
    await q.close()
  }

  // ---------- 0.65.15 團隊分桌（顧問裁示 團隊分桌-裁示-2026-11-28）：示意 bigteam＝一隊 12 人 → 主桌 8 人＋分桌（2）4 人 ----------
  {
    const q = await page(390, 844, '/?demo=24&bigteam=1')
    const s2 = await st(q)
    const sp = (s2.tables || []).find(t => t.splitOf !== undefined), main = sp && s2.tables.find(t => t.id === sp.splitOf)
    ok(!!sp && !!main && main.size === 8 && sp.part === 2 && sp.size === 4 && sp.count === 4 && main.count === 8, `一隊 12 人：主桌 ${main && main.size} 人座坐 ${main && main.count}、分桌（${sp && sp.part}）${sp && sp.size} 人座坐 ${sp && sp.count}`)
    ok(!!sp && sp.name === `${main.name}（2）` && sp.noBoss === false && main.noBoss === false, `分桌桌名「${sp && sp.name}」、不標缺主管`)
    const lay = await q.evaluate(([mid, sid]) => {
      const rects = window.PO_SCENE.motion.deskRects()
      let overlap = 0
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i], c = rects[j]; if (a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h) overlap++ }
      const box = id => { const e = document.querySelector(`.tplate[data-table="${id}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, text: e.textContent } }
      const order = [...document.querySelectorAll('.tplate[data-table]')].map(e => +e.dataset.table)
      return { overlap, n: rects.length, m: box(mid), s: box(sid), order }
    }, [main ? main.id : 0, sp ? sp.id : 0])
    const ix = lay.order.indexOf(main ? main.id : -1)
    ok(lay.overlap === 0 && lay.n > 2, `手機桌子沒有重疊（${lay.n} 張桌、重疊 ${lay.overlap}）`)
    ok(ix >= 0 && lay.order[ix + 1] === (sp && sp.id) && lay.m && lay.s && (lay.s.y > lay.m.y + 5 || lay.s.x > lay.m.x), `分桌緊接在主桌後面（順序 ${lay.order.join(',')}）`)
    ok(!!lay.s && lay.s.text.includes('（2）') && !lay.s.text.includes('缺主管'), `分桌桌牌「${lay.s && lay.s.text}」`)
    ok(await noHScroll(q), '一隊 12 人 390 寬沒有橫捲')
    await q.click(`.tplate[data-table="${sp ? sp.id : 0}"]`); await q.waitForTimeout(400)
    const card = await q.evaluate(() => ({ text: (document.getElementById('mbody') || {}).textContent || '', team: !!document.getElementById('v2team'), boss: document.querySelectorAll('#mbody .pboss').length, main: !!document.getElementById('v2main'), call: document.querySelectorAll('#v2callrole, #v2callgen, #v2callboss').length }))
    ok(card.call === 0, '分桌卡片沒有叫人到這桌（請到主桌，0.66.0）')
    ok(card.main && !card.team && card.boss === 0 && card.text.includes('的分桌') && !card.text.includes('缺主管'), `分桌卡片：沒有設成一組、升主管，有「到主桌」（${card.main}/${card.team}/${card.boss}）`)
    if (card.main) { await q.click('#v2main'); await q.waitForTimeout(400) }
    ok(card.main && (await q.evaluate(() => !!document.getElementById('v2team'))), '分桌卡片按「到主桌」開主桌的卡片（有設成一組）')
    ok(!q.errs.length, '分桌頁面沒有錯誤 ' + q.errs.join(' | '))
    if (shots) await q.screenshot({ path: `${shots}/phone-bigteam.png`, fullPage: true })
    await q.close()
    for (const w of [900, 600]) {
      const svg = await (await fetch(`${base}/panel.svg?demo=24&bigteam=1&w=${w}`)).text()
      ok(!!sp && svg.includes(`${main.name}（2）`) && !svg.includes('缺主管'), `面板 ${w} 寬：分桌桌牌「${main && main.name}（2）」、沒有缺主管（SVG ${svg.length} 字）`)
    }
  }

  {
    // 協作桌只能 4 或 8（顧問條件 2）：新頁面配還沒重開的舊伺服器，送來 6 人、2 人桌：6 畫在 8 人桌圖上、2 畫在 4 人桌圖上，每個座位都有位置
    const q = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
    const errs = []; q.on('pageerror', e => errs.push(String(e)))
    let six, two
    await q.route(/\/state\.json/, async r => {
      const resp = await r.fetch(); const j = await resp.json()
      const fours = (j.tables || []).filter(t => t.size === 4) // 示意資料都是 4 人桌：一張當成 6 人、一張當成 2 人
      if (fours[0]) { fours[0].size = 6; six = fours[0].id } if (fours[1]) { fours[1].size = 2; two = fours[1].id }
      r.fulfill({ response: resp, json: j })
    })
    await q.goto(base + '/?demo=24'); await q.waitForTimeout(3500)
    const r = await q.evaluate(([six, two]) => { const m = window.PO_SCENE.motion; const ok = (id, n) => Array.from({ length: n }, (_, i) => !!m.seatXY(`t${id}.${i}`)); return { six: six ? ok(six, 6) : [], two: two ? ok(two, 2) : [] } }, [six, two])
    ok(!errs.length && r.six.length === 6 && r.six.every(Boolean) && r.two.length === 2 && r.two.every(Boolean), `舊伺服器的 6 人、2 人桌：每個座位都有位置（6 人：${r.six.filter(Boolean).length}／6，2 人：${r.two.filter(Boolean).length}／2）${errs.join(' | ')}`)
    await q.close()
  }

  await b.close()
  console.log(log.join('\n'))
  if (fails.length) { console.log(fails.join('\n')); process.exitCode = 1 }
  console.log(`\n${log.length} 過、${fails.length} 沒過`)
})()
