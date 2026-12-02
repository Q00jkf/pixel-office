// 0.67.4 office_project：本地 AI 列出、開專案主管（員工總覽不再有開專案；改留一個工具給本地 AI 用）
import { test, expect } from 'claude-code/testing'
import { PROJECT_PERMS, pickProjectCard, projectCardsFrom, projectOpenBody, projectsText } from './register'

const J = { ok: true, cards: [
  { code: 'a1b2c3', name: '主管', desc: '帶團隊做報價', group: '報價系統', managers: ['主管'] },
  { code: 'd4e5f6', name: '主管', desc: '', group: '知識庫', online: '甲' },
  { code: '778899', name: '總編', desc: '排版', group: '知識庫' },
  { name: '缺代號', group: 'x' }, 7,
] }

test('projectCardsFrom keeps only well-formed cards; projectsText groups by project, shows code, short description and who is already online, never paths', () => {
  const cards = projectCardsFrom(J)
  expect(cards.map(c => c.code)).toEqual(['a1b2c3', 'd4e5f6', '778899'])
  const t = projectsText(cards)
  expect(t).toContain('3 manager card(s) in 2 project(s)')
  expect(t).toContain('## 報價系統\n- 主管 (code a1b2c3): 帶團隊做報價')
  expect(t).toContain('- 主管 (code d4e5f6) — already online as 甲; message them instead of opening')
  expect(t).not.toMatch(/\/Users|\.md/)
  expect(projectsText([])).toContain('No project has a manager card yet')
})

test('pickProjectCard: code first; else role + project (case-insensitive, project may be a part of the name); none or several give the candidates', () => {
  const cards = projectCardsFrom(J)
  expect(pickProjectCard(cards, { code: '778899' })).toEqual({ card: cards[2] })
  expect('error' in pickProjectCard(cards, { code: 'zzz' })).toBe(true)
  expect(pickProjectCard(cards, { project: '報價系統', role: '主管' })).toEqual({ card: cards[0] })
  expect(pickProjectCard(cards, { project: '報價', role: '主管' })).toEqual({ card: cards[0] })
  const two = pickProjectCard(cards, { role: '主管' }) as { error: string }
  expect(two.error).toContain('More than one card matches')
  expect(two.error).toContain('知識庫 / 主管 (code d4e5f6)')
  expect((pickProjectCard(cards, { role: '不存在' }) as { error: string }).error).toContain('No manager card matches')
  expect((pickProjectCard(cards, {}) as { error: string }).error).toContain('open needs role')
})

test('projectOpenBody: mode defaults to default (manual); only default, plan, read-only, auto; model checked; body is kind=project + code only', () => {
  const c = projectCardsFrom(J)[0]
  expect(projectOpenBody(c, {})).toEqual({ body: { kind: 'project', code: 'a1b2c3', perm: 'default' } })
  for (const perm of PROJECT_PERMS) expect(projectOpenBody(c, { perm, model: 'sonnet' })).toEqual({ body: { kind: 'project', code: 'a1b2c3', perm, model: 'sonnet' } })
  for (const perm of ['acceptEdits', 'bypassPermissions', 'dontAsk']) expect((projectOpenBody(c, { perm }) as { error: string }).error).toContain('not allowed here')
  expect((projectOpenBody(c, { model: 'gpt' }) as { error: string }).error).toContain('model must be one of')
})
