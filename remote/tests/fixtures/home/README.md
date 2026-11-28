# e2e 用的假 HOME（顧問 2026-11-27）

`remote/tests/v2_e2e.js` 的「真資料」段要有人在線才會實際跑到。這份資料夾是一個只有假資料的 HOME：

- 一位在 Gemini App 裡的 agy（`假資料agy`），附兩行假對話紀錄，「真資料」段會點它、開完整對話。
- `remote.json` 只寫 port 8781。

**不放**真的金鑰、路徑、對話。`local-key`、`office-8781.json` 這些由伺服器自己產生。

用法（工程師、測試員同一份）：

```bash
H=$(mktemp -d)
node remote/tests/fixture-home.js "$H" --beat 900 &   # 複製進 $H，把 __HOME__、__NOW__ 換掉；--beat 每 4 秒更新心跳，900 秒後停；PID 寫在 $H/.fixture-beat.pid
# 在隔離 tmux 用 HOME=$H PO_DEV=1 PO_PORT=8781 開伺服器，跑 e2e（開之前先 lsof 看 port 有沒有人用）
node remote/tests/fixture-home.js --stop "$H"         # 跑完：只停自己這一個心跳
node remote/tests/fixture-home.js --clean "$H"        # 再刪掉假 HOME（伺服器把紀錄檔設成只能附加，rm -rf 刪不掉）
```

`--clean` 只在三件都成立時刪：路徑（解開連結後）在暫存區底下、不是真的家目錄或它的 `.claude/pixel-office`、資料夾裡有 `fixture-home.js` 建的記號檔 `.fixture-home`。心跳還在跑就不刪，請先 `--stop`。

**0.65.5 以前開的分支**：那時的 `fixture-home.js` 沒有 `--pidfile`、`--stop`、`--clean`，照上面的寫法打會在 worktree 裡建出一個叫 `--stop` 的資料夾（測試員在 wt-0656 碰過）。那些分支停心跳要自己記下 PID、只 kill 那一個；或先 rebase 到新的 v2-integration。

**不要 `pkill -f fixture-home.js`**：工程師、測試員可能同時在跑，會把別人的心跳一起停掉（2026-11-27 發生過）。

心跳超過 20 秒沒更新，伺服器就當這個人離線，所以 e2e 跑的時候要帶 `--beat`。
