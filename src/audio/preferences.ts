// Audio is device-specific. Keep it out of course saves and cloud snapshots.
const key = 'karka:sound:v1'
export const defaultLevels = Object.freeze({
  master: 70,
  environment: 25,
  vehicles: 30,
  character: 35,
  effects: 40,
  mascot: 25,
  voice: 100,
})
export type Channel = keyof typeof defaultLevels
export type Sound = Readonly<Record<Channel, number> & { muted: boolean }>
const defaults: Sound = Object.freeze({ ...defaultLevels, muted: false })
const channels = Object.keys(defaultLevels) as Channel[]
const listeners = new Set<() => void>()

function parse(value: unknown, base: Sound): Sound {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return base
  const raw = value as Partial<Sound>
  const next = { ...base }
  if (typeof raw.muted === 'boolean') next.muted = raw.muted
  for (const id of channels) {
    const n = raw[id]
    if (typeof n === 'number' && Number.isFinite(n)) next[id] = Math.max(0, Math.min(100, Math.round(n)))
  }
  return Object.freeze(next)
}

function load(): Sound {
  try {
    return parse(JSON.parse(localStorage.getItem(key) ?? 'null'), defaults)
  } catch {
    return defaults
  }
}

let current = load()

export function getSound(): Sound {
  return current
}

function publish(next: Sound) {
  current = next
  listeners.forEach((listener) => listener())
}

export function setSound(changes: Partial<Sound>): boolean {
  const next = parse(changes, current)
  if (next.muted === current.muted && channels.every((id) => next[id] === current[id])) return true
  let saved = true
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    // Browsers that block storage still support muting for this session.
    saved = false
  }
  publish(next)
  return saved
}

function storageChanged(event: StorageEvent) {
  if (event.key === key || event.key === null) publish(load())
}

export function subscribeSound(listener: () => void): () => void {
  if (!listeners.size && typeof window !== 'undefined') window.addEventListener('storage', storageChanged)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (!listeners.size && typeof window !== 'undefined')
      window.removeEventListener('storage', storageChanged)
  }
}
