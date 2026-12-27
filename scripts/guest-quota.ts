import { DatabaseSync } from 'node:sqlite'

const limit = 3
const lifetime = 30 * 60_000
const indiaOffset = 330 * 60_000
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i

// A local guest represents one browser. Keep only the identifiers and timing
// needed to recognise a continued conversation.
export function createGuestQuota(path: string, now: () => number = Date.now) {
  const db = new DatabaseSync(path, { timeout: 2000 })
  db.exec(`CREATE TABLE IF NOT EXISTS kili_guest_sessions (
    day TEXT NOT NULL, guest TEXT NOT NULL, session TEXT NOT NULL,
    course TEXT NOT NULL, mode TEXT NOT NULL, started INTEGER NOT NULL,
    ended INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, guest, session)
  ) WITHOUT ROWID`)
  const prune = db.prepare('DELETE FROM kili_guest_sessions WHERE day < ?')
  const list = db.prepare('SELECT * FROM kili_guest_sessions WHERE day = ? AND guest = ?')
  const insert = db.prepare('INSERT INTO kili_guest_sessions VALUES (?, ?, ?, ?, ?, ?, 0)')
  const end = db.prepare('UPDATE kili_guest_sessions SET ended = 1 WHERE day = ? AND guest = ? AND session = ?')

  function apply(guest: string, action: 'turn' | 'end' | 'status', session: string, course: string, mode: string) {
    const time = now()
    const day = new Date(time + indiaOffset).toISOString().slice(0, 10)
    prune.run(day)
    const rows = list.all(day, guest)
    const remaining = limit - rows.length
    if (action === 'status') return remaining
    if (!session.startsWith(day + '/') || !uuid.test(session.slice(11))) return -2

    const row = rows.find(item => item.session === session)
    if (row) {
      if (row.course !== course || row.mode !== mode) return -2
      if (action === 'end') end.run(day, guest, session)
      else if (row.ended || time >= Number(row.started) + lifetime) return -2
      return remaining
    }
    if (action !== 'turn') return -2
    if (remaining <= 0) return -1
    insert.run(day, guest, session, course, mode, time)
    return remaining - 1
  }

  function check(...args: Parameters<typeof apply>) {
    // Acquire the write lock before counting, including across local runners.
    db.exec('BEGIN IMMEDIATE')
    try {
      const remaining = apply(...args)
      db.exec('COMMIT')
      return remaining
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  return { check, close: () => { if (db.isOpen) db.close() } }
}
