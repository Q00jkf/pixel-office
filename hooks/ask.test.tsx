// 0.67.0 office_ask：一輪做完要使用者決定時，模型交「摘要＋一個問題＋1～3 個選項」，手機、面板畫成問題卡，使用者在手機上按一下就能回答
import { test, expect, mock } from 'claude-code/testing'
import { ASK_DONE, ASK_MAX, ROLE_SECTION, askPlan } from './register'
import { askFrom, askReplyText, fromState, tableInfo, waitsForYou } from './serverClient'

const NOW = 1_000_000

test('askPlan: keeps summary, one question and 1-3 options (recommended first), trims spaces and drops repeats', () => {
  const p = askPlan({ summary: '  搬到外接硬碟後重跑，第 3 份找不到模型。\n\n\n\nSSD 上的還在。 ', question: ' 要改回 SSD  再重跑嗎？ ', options: [' 改回並重跑 ', '先不要動', '改回並重跑'] }, NOW, 'k1')
  expect(p).toEqual({ askId: 'k1', summary: '搬到外接硬碟後重跑，第 3 份找不到模型。\n\nSSD 上的還在。', question: '要改回 SSD 再重跑嗎？', options: ['改回並重跑', '先不要動'], at: NOW })
  expect(askPlan({ question: '要繼續嗎？', options: ['繼續'] }, NOW, 'k2')).toMatchObject({ summary: '', options: ['繼續'] })
})

test('askPlan: refuses (never cuts) no question, too long text, no options, more than 3 options or a long option; each error tells the model what to fix', () => {
  const err = (x: Record<string, unknown>) => { const r = askPlan(x, NOW, 'k'); return 'error' in r ? r.error : '' }
  expect(err({ options: ['好'] })).toContain('question is required')
  expect(err({ question: 'x'.repeat(ASK_MAX.question + 1), options: ['好'] })).toContain('question is too long')
  expect(err({ question: '好嗎？', summary: 's'.repeat(ASK_MAX.summary + 1), options: ['好'] })).toContain('summary is too long')
  expect(err({ question: '好嗎？', options: [] })).toContain('give 1 to 3')
  expect(err({ question: '好嗎？', options: ['a', 'b', 'c', 'd'] })).toContain('give 1 to 3')
  expect(err({ question: '好嗎？', options: ['a'.repeat(ASK_MAX.option + 1)] })).toContain('is too long (max 20')
  expect(err({ question: '好嗎？', options: 'a' })).toContain('give 1 to 3')
})

test('the role section tells every session when to call office_ask', () => {
  expect(ROLE_SECTION).toContain('mcp__pixel-office__office_ask')
  expect(ROLE_SECTION).toContain('1-3 short options, recommended first')
})

// 接線：office_ask 寫 asks/<session>.json；手機傳的話送進對話（使用者回了）就清掉
function office(on: any) {
  const clock = mock.clock(on, { now: NOW })
  const files: Record<string, string> = {}
  const key = (path: string) => path.split(/[\\/]/).slice(-2).join('/')
  on('env.get', () => ({ value: '/Users/tester' }))
  on('fs.list', () => ({ value: [] }))
  on('fs.exists', (_$: any, e: any) => ({ value: key(e.path) in files }) as any)
  on('fs.read', (_$: any, e: any) => ({ value: files[key(e.path)] ?? '{}' }))
  on('fs.write', (_$: any, e: any) => { files[key(e.path)] = e.text; return { value: undefined } })
  on('prompt.submit', (_$: any, e: any) => ({ text: e.text }) as any)
  on('turn.complete', () => ({ text: '' }) as any)
  on('command.register', () => ({ value: undefined }) as any)
  on('tool.register', () => ({ value: undefined }) as any)
  on('session.start', (_$: any, e: any) => e)
  on('session.id', () => ({ value: 'aaaa1111' }) as any)
  on('session.cwd', () => ({ value: '/Users/tester/proj' }) as any)
  mock.store(on)
  return { clock, files }
}
const ask = async ($: any, input: Record<string, unknown>) => ((await $.tool.call({ tool: 'mcp__pixel-office__office_ask', ...input } as any)) as any).result as string

test('office_ask writes the card to asks/<session>.json and tells the model to end its turn; a bad card writes nothing', async ($, on) => {
  const o = office(on)
  await ($ as any).session.start({ cwd: '/Users/tester/proj', surface: 'terminal', isInteractive: true })
  expect(await ask($, { question: '好嗎？', options: [] })).toContain('Not posted: options')
  expect(o.files['asks/aaaa1111.json']).toBeUndefined()
  expect(await ask($, { summary: '跑到第 3 份找不到模型', question: '要改回 SSD 再重跑嗎？', options: ['改回並重跑', '先不要動'] })).toBe(ASK_DONE)
  const card = JSON.parse(o.files['asks/aaaa1111.json'])
  expect(card).toMatchObject({ summary: '跑到第 3 份找不到模型', question: '要改回 SSD 再重跑嗎？', options: ['改回並重跑', '先不要動'], at: NOW })
  expect(card.askId).toMatch(/^[0-9a-z]{6,}$/)
})

test('a phone reply delivered into the conversation clears the card (cleared marker; the server treats it as none)', async ($, on) => {
  const o = office(on)
  await ($ as any).session.start({ cwd: '/Users/tester/proj', surface: 'terminal', isInteractive: true })
  await ask($, { question: '要改回 SSD 再重跑嗎？', options: ['改回並重跑'] })
  expect(JSON.parse(o.files['asks/aaaa1111.json']).question).toBe('要改回 SSD 再重跑嗎？')
  o.files['commands/aaaa1111.json'] = JSON.stringify({ nonce: 'n1', text: '回覆你的問題「要改回 SSD 再重跑嗎？」：改回並重跑', at: NOW })
  await o.clock.advance(3000)
  expect(JSON.parse(o.files['asks/aaaa1111.json'])).toEqual({ cleared: expect.any(Number) })
})

// 面板的資料：伺服器的 ask／asking 照型別收，壞的不收
test('panel state: ask and asking are read from /state.json; broken cards are dropped; asking people count as waiting', () => {
  const card = { askId: 'k1', summary: '摘要', question: '要改回嗎？', options: ['改回並重跑', '先不要動', 7, ''], at: NOW }
  const s = fromState({ people: [{ id: 'a', plate: '甲', mode: 'idle', ask: card, asking: true, seat: 't1.0' }, { id: 'b', plate: '乙', mode: 'idle', ask: { question: 'x' } }], tables: [{ id: 1, name: '桌', size: 4, members: ['a', 'b'] }] }, NOW)!
  expect(s.people[0].ask).toEqual({ askId: 'k1', summary: '摘要', question: '要改回嗎？', options: ['改回並重跑', '先不要動'], at: NOW })
  expect(s.people[0].asking).toBe(true)
  expect(s.people[1].ask).toBeUndefined()
  expect(waitsForYou(s.people[0])).toBe(true)
  expect(waitsForYou(s.people[1])).toBe(false)
  expect(waitsForYou({ mode: 'waiting' })).toBe(true)
  expect(tableInfo(s, 1)!.members[0]).toMatchObject({ asking: true, ask: { askId: 'k1' } })
  expect(askFrom({ ...card, options: [] })).toBeUndefined()
  expect(askReplyText(askFrom(card)!, '改回並重跑')).toBe('回覆你的問題「要改回嗎？」：改回並重跑')
  expect(askReplyText({ ...askFrom(card)!, question: '問'.repeat(50) }, '好')).toBe(`回覆你的問題「${'問'.repeat(40)}…」：好`)
})
