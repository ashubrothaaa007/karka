import { mkdtempSync, rmdirSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { createGuestQuota } from '../scripts/guest-quota'

const guest = '00000000-0000-4000-8000-000000000001'
const other = '00000000-0000-4000-8000-000000000002'
const session = (n: number, day = '2026-12-26') => day + '/10000000-0000-4000-8000-00000000000' + n
const noon = Date.parse('2026-12-26T12:00:00+05:30')

test('one guest gets three conversations across courses, connections and restarts', () => {
  const directory = mkdtempSync(join(tmpdir(), 'karka-guest-'))
  const path = join(directory, 'quota.sqlite')
  const first = createGuestQuota(path, () => noon)
  const second = createGuestQuota(path, () => noon)
  try {
    expect(first.check(guest, 'status', '', '', '')).toBe(3)
    expect(first.check(guest, 'turn', session(1), 'ta', 'free')).toBe(2)
    expect(second.check(guest, 'turn', session(1), 'ta', 'free')).toBe(2)
    expect(second.check(guest, 'turn', session(1), 'ml', 'free')).toBe(-2)
    expect(first.check(guest, 'turn', session(1), 'ta', 'day')).toBe(-2)
    expect(second.check(guest, 'turn', session(2), 'ml', 'day')).toBe(1)
    expect(first.check(guest, 'turn', session(3), 'od', 'daily')).toBe(0)
    expect(second.check(guest, 'turn', session(4), 'ta', 'free')).toBe(-1)
    expect(first.check(guest, 'turn', session(3), 'od', 'daily')).toBe(0)
    expect(first.check(other, 'turn', session(1), 'ta', 'free')).toBe(2)
    first.close()
    second.close()
    const restarted = createGuestQuota(path, () => noon)
    try {
      expect(restarted.check(guest, 'status', '', '', '')).toBe(0)
      expect(restarted.check(guest, 'turn', session(4), 'ta', 'free')).toBe(-1)
    } finally { restarted.close() }
  } finally {
    first.close()
    second.close()
    unlinkSync(path)
    rmdirSync(directory)
  }
})

test('end, timeout and stale dates block reuse without refund or auto-renewal', () => {
  let time = noon
  const store = createGuestQuota(':memory:', () => time)
  const check = (id: string, action: 'turn' | 'end' | 'status' = 'turn') => store.check(guest, action, id, 'ta', 'free')
  try {
    expect(check(session(1), 'end')).toBe(-2)
    expect(check('2026-12-26/bad')).toBe(-2)
    expect(check(session(1, '2026-12-27'))).toBe(-2)
    expect(check(session(1))).toBe(2)
    expect(check(session(1), 'end')).toBe(2)
    expect(check(session(1), 'end')).toBe(2)
    expect(check(session(1))).toBe(-2)
    expect(check(session(2))).toBe(1)
    time += 30 * 60_000 - 1
    expect(check(session(2))).toBe(1)
    time++
    expect(check(session(2))).toBe(-2)
    time = Date.parse('2026-12-26T18:29:59.999Z')
    expect(check(session(3))).toBe(0)
    time++
    expect(check(session(3))).toBe(-2)
    expect(check('', 'status')).toBe(3)
    expect(check(session(1, '2026-12-27'))).toBe(2)
  } finally { store.close() }
})
