import { expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { _hrDeps, editShift, initHr, shifts, type Person } from './hr'

test('manual shifts preserve the recipient on ambiguity or delivery failure', () => {
  const saved = _hrDeps()
  const base = mkdtempSync(join(tmpdir(), 'po-shift-'))
  let people: Person[] = [{ id: 'original', name: 'LINE' }]
  const sent: string[] = []
  let error: string | undefined
  try {
    initHr({ base, port: () => 8781, people: () => people, hireDirs: () => [], hireConfigDir: () => undefined,
      sendCommand(id) { sent.push(id); return error } })
    expect(editShift({ op: 'add', id: 'original', time: '09:00', text: '回報' }).ok).toBe(true)
    const run = () => editShift({ op: 'run', sid: shifts()[0].sid })
    people = [{ id: 'a', name: 'LINE' }, { id: 'b', name: 'LINE' }]
    expect(run().ok).toBe(false)
    expect(sent).toEqual([])
    expect(shifts()[0].who.id).toBe('original')
    people = [people[1]]
    error = '收件匣已滿'
    expect(run()).toEqual({ ok: false, text: 'LINE：收件匣已滿' })
    expect(shifts()[0].who.id).toBe('original')
    error = undefined
    expect(run().ok).toBe(true)
    expect(shifts()[0].who.id).toBe('b')
  } finally {
    if (saved) initHr(saved)
    rmSync(base, { recursive: true, force: true })
  }
})
