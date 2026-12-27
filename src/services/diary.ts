import type { Course } from '../data/destinations'
import { isText } from '../../supabase/functions/tea/contract'

// Device notes have their own storage. Nothing here enters a Game, a cloud
// snapshot, a phrase search, a tutor request or the learner's score.
const key = (target: Course) => 'karka:diary:v1:' + target
export const noteLength = 800
export const noteLimit = 40
type Note = { time: number; text: string }

export function readDiary(target: Course): Note[] | null {
  try {
    const notes = JSON.parse(localStorage.getItem(key(target)) ?? '[]')
    if (Array.isArray(notes) && notes.length <= noteLimit &&
      notes.every(n => Number.isSafeInteger(n?.time) && n.time > 0 && n.time < 8640000000000000 &&
        isText(n.text, noteLength)) &&
      new Set(notes.map(n => n.time)).size === notes.length) {
      return notes.map(({time, text}) => ({time, text}))
    }
  } catch { /* Keep unreadable data untouched. */ }
  return null
}

export function changeDiary(target: Course, change: { add: string } | { remove: number }): Note[] | null {
  const notes = readDiary(target)
  if (!notes) return null
  if ('add' in change) {
    if (!isText(change.add, noteLength) || notes.length >= noteLimit) return null
    let time = Date.now()
    while (notes.some(n => n.time === time)) time++
    notes.unshift({ time, text: change.add.trim() })
  } else {
    const index = notes.findIndex(n => n.time === change.remove)
    if (index < 0) return null
    notes.splice(index, 1)
  }
  try {
    if (notes.length) localStorage.setItem(key(target), JSON.stringify(notes))
    else localStorage.removeItem(key(target))
    return notes
  } catch {
    return null
  }
}
