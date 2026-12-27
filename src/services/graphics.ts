export const levels = ['low','medium','high'] as const
export type Detail = typeof levels[number]
export type Graphics = 'auto' | Detail
const key = 'karka:graphics:v1'

export function graphics(): Graphics {
  try {
    const level = localStorage.getItem(key)
    if (level === 'low' || level === 'medium' || level === 'high') return level
  } catch { /* Private browsing can deny storage. */ }
  return 'auto'
}
export function saveGraphics(value: Graphics) {
  try { localStorage.setItem(key, value) } catch { /* Retain this session's setting. */ }
}

export function initialDetail(mode: Graphics, width: number, cores: number, memory?: number): Detail {
  if (mode !== 'auto') return mode
  if (width <= 800 || cores <= 4 || (memory && memory <= 4)) return 'low'
  return 'medium'
}
export const scale = { low: .82, medium: 1, high: 1.5 }

// Separate windows for upgrades and downgrades. Ignore navigation, shader
// warmup and background-tab gaps. No automatic changes in manual modes.
export function governor() {
  let time = 0, count = 0, fast = 0, slow = 0, hold = 1
  return (detail: Detail, delta: number): Detail => {
    if (delta <= 0 || delta > .4) return detail
    if (hold > 0) { hold -= delta; return detail }
    time += delta
    count++
    if (time < 2) return detail
    const fps = count / time
    time = count = 0
    slow = fps < (detail === 'high' ? 48 : 33) ? slow + 1 : 0
    fast = fps > (detail === 'low' ? 55 : 74) ? fast + 1 : 0
    const i = levels.indexOf(detail)
    const next = (slow >= 2 ? levels[i - 1] : fast >= 4 ? levels[i + 1] : undefined) ?? detail
    if (next !== detail) { fast = slow = 0; hold = 18 }
    return next
  }
}
