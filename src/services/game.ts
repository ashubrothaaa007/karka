import { validStickers, type Stickers } from '../data/arcade'
import type { Language } from '../data/tea'
import { courses, type Course } from '../data/destinations'
import { cityRoute, inStory, matchesTurn, missionsFor, routeFor, routeMissions } from '../data/missions'
import { storyOrder } from '../../supabase/functions/tea/story'
import { spawn, spots } from '../world/layout'
import { canStand } from '../world/motion'
import { readProgress, teaReward } from './storage'
import { hasUtterance, validateAssessment, type Assessment } from '../../supabase/functions/tea/contract'

export const avatars = [
  { title: 'Curls', skin: '#884931' },
  { title: 'High bun', skin: '#b66a46' },
  { title: 'Cap', skin: '#a95e35' },
  { title: 'Double buns', skin: '#c17b52' },
] as const
type Day = { words: string[]; sentences: number; conversations: number; challenge: number }

export type HistoryEntry = {
  story?: boolean
  step?: number
  source?: 'conversation' | 'practice'
  assessment?: Assessment
  // Older coaching may quote another script. It can be read in Progress
  // without resubmitting those lines as context for a new live turn.
  archivedAssessment?: Assessment
  transcript?: string
  finished?: boolean
  time: number
  mission: number
  prompt: string
  reply: string
  spoken: boolean
  live: boolean
  passed: boolean
  score?: number
  ratings?: Record<string, number>
  feedback: string
}
export type Word = { attempts: number; correct: number; last: number; mastered: boolean }
// The active course stays at the top level for the v2 save and movement loop.
// Only inactive destinations are parked. No history or balance is duplicated.
export type CourseProgress = Pick<
  Game,
  | 'language'
  | 'path'
  | 'conversations'
  | 'sentences'
  | 'steps'
  | 'completed'
  | 'discovered'
  | 'target'
  | 'history'
  | 'words'
  | 'lessons'
  | 'position'
  | 'phrases'
  | 'adventure'
  | 'stickers'
>
type RouteSave = { steps: number[]; completed: number[]; target: number }
type Adventure = {
  active: boolean
  paused: RouteSave
  order?: ReturnType<typeof storyOrder>
}
export type SavedPhrase = { native: string; meaning: string; roman: string }
export type Game = {
  adventure?: Adventure
  stickers?: Stickers
  arcadeDay?: string
  phrases?: SavedPhrase[]
  course: Course
  parked: Partial<Record<Course, CourseProgress>>
  sentences: number
  profileReady: boolean
  avatar: number
  path: Record<string, number>
  daily: Record<string, Day>
  coinsEarned: number
  conversations: number
  dailyGoal: number
  motivation: string
  simplified: boolean
  name: string
  language: Language
  difficulty: 'Beginner' | 'Guided' | 'Immersive'
  live: boolean
  xp: number
  coins: number
  hints: number
  steps: number[]
  completed: number[]
  discovered: number[]
  target: number
  history: HistoryEntry[]
  activity: Record<string, number>
  words: Record<string, Word>
  lessons: string[]
  owned: string[]
  shirt: string
  bag: string
  scarf: string
  accessory: string
  position: { x: number; z: number; yaw: number }
}
export type Update = (change: (game: Game) => Game) => void

export const storyCount = 6
const slot = 'karka:city:v2'

export function newGame(): Game {
  return {
    name: 'Explorer',
    course: 'ml',
    parked: {},
    sentences: 0,
    avatar: 0,
    profileReady: false,
    daily: {},
    path: {},
    coinsEarned: 0,
    conversations: 0,
    language: 'en',
    difficulty: 'Beginner',
    dailyGoal: 5,
    motivation: 'Everyday conversations',
    simplified: false,
    live: false,
    xp: 0,
    coins: 0,
    hints: 2,
    steps: spots.map(() => 0),
    completed: [],
    discovered: [],
    target: 0,
    history: [],
    activity: {},
    words: {},
    lessons: [],
    owned: ['coral', 'mango', 'teal', 'none'],
    shirt: 'coral',
    bag: 'mango',
    scarf: 'teal',
    accessory: 'none',
    position: { ...spawn, yaw: 0 },
  }
}

function snapshot(g: CourseProgress): CourseProgress {
  const {
    adventure,
    stickers,
    language,
    phrases = [],
    path,
    conversations,
    sentences,
    steps,
    completed,
    discovered,
    target,
    history,
    words,
    lessons,
    position,
  } = g
  return {
    adventure,
    stickers,
    language,
    phrases,
    path,
    conversations,
    sentences,
    steps,
    completed,
    discovered,
    target,
    history,
    words,
    lessons,
    position,
  }
}

export function progressFor(g: Game, course: Course): CourseProgress {
  if (course === g.course) return snapshot(g)
  if (g.parked[course]) return snapshot(g.parked[course])
  // Follow the selected route on a first visit. Never copy progress across cities.
  const fresh = newGame()
  return snapshot(g.adventure?.active ? toggleAdventure(fresh) : fresh)
}

export function editPhrasebook(g: Game, course: Course, entry: SavedPhrase, remove = false): Game {
  const save = progressFor(g, course)
  const previous = save.phrases ?? []
  const different = (p: SavedPhrase) => p.native.normalize() !== entry.native.normalize() || p.meaning !== entry.meaning
  if (!remove && (previous.length >= 80 || !previous.every(different))) return g
  const phrases = remove ? previous.filter(different) : [entry, ...previous]
  return course === g.course
    ? { ...g, phrases }
    : { ...g, parked: { ...g.parked, [course]: { ...save, phrases } } }
}

export function switchCourse(g: Game, course: Course): Game {
  if (course === g.course) return g
  const next = progressFor(g, course)
  const parked = { ...g.parked, [g.course]: snapshot(g) }
  delete parked[course]
  return { ...g, ...next, course, parked }
}

export const goods = [
  { id: 'coral', type: 'shirt', title: 'Sunset tee', color: '#ff654a', cost: 0 },
  { id: 'mango', type: 'bag', title: 'Mango pack', color: '#ffb42b', cost: 0 },
  { id: 'teal', type: 'scarf', title: 'Lagoon scarf', color: '#16b7a1', cost: 0 },
  { id: 'none', type: 'accessory', title: 'No accessory', color: '#fdf5db', cost: 0 },
  { id: 'lime', type: 'shirt', title: 'Lime tee', color: '#8bd966', cost: 40 },
  { id: 'sky', type: 'bag', title: 'Horizon pack', color: '#58b9ff', cost: 50 },
  { id: 'rose', type: 'scarf', title: 'Hibiscus scarf', color: '#ff6274', cost: 30 },
  { id: 'bloom', type: 'accessory', title: 'Kili’s flower', color: '#ff709c', cost: 35 },
  { id: 'kasavu', type: 'shirt', title: 'Kasavu mundu & kurta', color: '#fff2cc', cost: 80 },
  { id: 'hints', type: 'hints', title: '3 immersive hints', color: '#ffca58', cost: 20 },
] as const
export const tint = (id: string) => goods.find((item) => item.id === id)?.color ?? '#fff2cc'
export function equip(game: Game, id: string): Game {
  const item = goods.find((i) => i.id === id)
  if (!item) return game
  const bought = game.owned.includes(id)
  const coins = game.coins - (bought ? 0 : item.cost)
  if (coins < 0) return game
  if (item.type === 'hints') return { ...game, coins, hints: game.hints + 3 }
  return { ...game, coins, owned: bought ? game.owned : [...game.owned, id], [item.type]: id }
}

function openOnRoute(route: number[], completed: number[], i: number) {
  const pos = route.indexOf(i)
  return pos >= 0 && (pos === 0 || pos >= storyCount || completed.includes(route[pos - 1]))
}
export const unlocked = (g: Game, i: number) => openOnRoute(routeFor(g), g.completed, i)
// A shared wallet pays each stop once. Counts outside a specific itinerary
// must include those receipts even when the player switches routes.
export function completedStops(g: Pick<CourseProgress,'completed'|'adventure'>) {
  return new Set([...g.completed,...(g.adventure?.paused.completed ?? [])]).size
}

export const rewarded = (g: Pick<CourseProgress, 'completed' | 'adventure'>, i: number) =>
  g.completed.includes(i) || !!g.adventure?.paused.completed.includes(i)

// Preserve the other route's six conversation checkpoints. Optional encounters,
// vocabulary, chests, history and the wallet remain shared within this course.
export function toggleAdventure(g: Game): Game {
  const active = !g.adventure?.active
  const paused = {
    steps: g.steps.slice(0, storyCount),
    completed: g.completed.filter(i => i < storyCount),
    target: g.target,
  }
  const next = g.adventure?.paused ?? { steps: Array(storyCount).fill(0), completed: [], target: cityRoute[0] }
  return {
    ...g,
    adventure: { active, paused, order: g.adventure?.order },
    steps: [...next.steps, ...g.steps.slice(storyCount)],
    completed: [...next.completed, ...g.completed.filter(i => i >= storyCount)],
    target: next.target,
  }
}

// When resuming from a replay or a side quest, guide the learner to the
// next unfinished level without resetting either conversation checkpoint.
export function cityStoryFocus(g: Game) {
  const completed = g.adventure?.active ? g.completed : g.adventure?.paused.completed ?? []
  const level = cityRoute.slice(0, storyCount).findIndex(i => !completed.includes(i))
  return { index: cityRoute[level < 0 ? storyCount - 1 : level], finished: level < 0 }
}

export function followCityStory(g: Game): Game {
  const current = g.adventure?.active ? g : toggleAdventure(g)
  return { ...current, target: cityStoryFocus(current).index }
}
export const level = (g: Game) => 1 + Math.floor(g.xp / 250)

export function dateKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function streak(game: Game) {
  const d = new Date()
  if (!game.activity[dateKey(d)]) d.setDate(d.getDate() - 1)
  let days = 0
  while (game.activity[dateKey(d)]) {
    days++
    d.setDate(d.getDate() - 1)
  }
  return days
}
export function activity(game: Game): Game {
  const day = dateKey()
  return { ...game, activity: { ...game.activity, [day]: (game.activity[day] ?? 0) + 1 } }
}
export function logDay(game: Game, key: keyof Day, word?: string): Game {
  const day = dateKey()
  const value: Day = game.daily[day] ?? { words: [], sentences: 0, conversations: 0, challenge: 0 }
  const changed = { ...value }
  if (key === 'words') {
    if (word && game.course !== 'ml') word = game.course + '/' + word
    if (!word || changed.words.includes(word)) return game
    changed.words = [...changed.words, word]
  } else changed[key]++
  return {
    ...game,
    sentences: game.sentences + (key === 'sentences' ? 1 : 0),
    daily: { ...game.daily, [day]: changed },
  }
}
export function recordAttempt(game: Game, entry: HistoryEntry): Game {
  if (!hasUtterance(entry.reply) || (entry.assessment && !validateAssessment(entry.assessment, game.course)))
    return game
  return { ...logDay(activity(game), 'sentences'), history: [...game.history, entry].slice(-500) }
}

function passedTurn(game: Game, index: number, step: number) {
  const last = game.history.at(-1)
  if (!last?.passed || last.mission !== index || last.source === 'practice' ||
    (last.step !== undefined && last.step !== step) || game.steps[index] !== step ||
    !!last.story !== inStory(game, index) || !hasUtterance(last.reply)) return false
  if (!last.story) return true
  if (last.source !== 'conversation' || last.step !== step) return false
  return last.live
    ? last.assessment?.intent === 'met' && validateAssessment(last.assessment, game.course)
    : matchesTurn(routeMissions(game)[index].turns[step], last.reply)
}

export function continueTurn(game: Game, index: number, step: number): Game {
  if (!unlocked(game, index) || game.history.at(-1)?.finished || !passedTurn(game, index, step) ||
      step + 1 >= routeMissions(game)[index].turns.length) return game
  return { ...game, steps: game.steps.map((v, i) => i === index ? step + 1 : v) }
}

export function complete(game: Game, index: number): Game {
  if (!unlocked(game, index)) return game
  const missions = routeMissions(game)
  const last = game.history.at(-1)!
  if (!passedTurn(game, index, missions[index].turns.length - 1)) return game
  const steps = game.steps.map((s, i) => (index === i ? 0 : s))
  if (last.finished) return { ...game, steps }
  const replay = rewarded(game, index)
  const completed = game.completed.includes(index) ? game.completed : [...game.completed, index]
  const next = routeFor(game).find(i => !completed.includes(i))
  return {
    ...logDay(game, 'conversations'),
    adventure: game.adventure?.active && index === 4
      ? { ...game.adventure, order: storyOrder(game.course) }
      : game.adventure,
    conversations: game.conversations + 1,
    history: [...game.history.slice(0, -1), { ...last, finished: true }],
    completed,
    steps,
    target: next ?? index,
    xp: game.xp + (replay ? 0 : missions[index].xp),
    coins: game.coins + (replay ? 0 : missions[index].coins),
    coinsEarned: game.coinsEarned + (replay ? 0 : missions[index].coins),
  }
}

export function validGame(data: unknown): data is Game {
  if (!data || typeof data !== 'object') return false
  const g = data as Game
  if (!courses.includes(g.course) || !g.parked || typeof g.parked !== 'object' || Array.isArray(g.parked))
    return false
  if (g.arcadeDay !== undefined && (typeof g.arcadeDay !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(g.arcadeDay))) return false
  if (!validActive(g)) return false
  for (const key of Object.keys(g.parked)) {
    const course = key as Course
    const saved = g.parked[course]
    if (!saved || !courses.includes(course) || course === g.course) return false
    if (!validActive({ ...g, ...snapshot(saved), course })) return false
  }
  return true
}

function validActive(g: Game) {
  if (!validStickers(g.stickers)) return false
  // Save checks must never need to load inactive destinations.
  const sizes = g.course === 'ml' || g.course === 'ta'
    ? missionsFor(g.course).map(m => m.turns.length)
    : [4, 3, 3, 3, 3, 3, 2, 2]
  // The connected restaurant scene adds a final question about directions.
  const turnCount = (i: number, story?: boolean) => sizes[i] + Number(!!story && i === 5)
  const count = (n: number) => Number.isSafeInteger(n) && n >= 0
  const list = (ids: number[]) =>
    Array.isArray(ids) && ids.every((i) => count(i) && !!spots[i]) && new Set(ids).size === ids.length
  const record = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
  if (g.adventure !== undefined) {
    const a = g.adventure
    if (!record(a) || typeof a.active !== 'boolean' || !record(a.paused)) return false
    const { completed, steps, target } = a.paused
    const route = a.active ? routeFor({}) : cityRoute
    if (!list(completed) || !completed.every(i => i < storyCount && openOnRoute(route, completed, i)) ||
        !Array.isArray(steps) || steps.length !== storyCount || !steps.every((s, i) => count(s) && s < turnCount(i, !a.active)) ||
        !openOnRoute(route, completed, target)) return false
    const hasSlip = (a.active ? g.completed : completed)
    if (!list(hasSlip) || hasSlip.includes(4) !== !!a.order) return false
    if (a.order !== undefined) {
      const expected = storyOrder(g.course)
      if (!record(a.order) || Object.keys(a.order).length !== 4 ||
          a.order.quantity !== expected.quantity || a.order.item !== expected.item ||
          a.order.sugar !== expected.sugar || a.order.extra !== expected.extra) return false
    }
  }
  return (
    typeof g.name === 'string' &&
    typeof g.profileReady === 'boolean' &&
    count(g.avatar) &&
    !!avatars[g.avatar] &&
    count(g.coinsEarned) &&
    count(g.conversations) &&
    count(g.sentences) &&
    (g.course === 'ml' || g.language === 'en') &&
    (g.phrases === undefined || (Array.isArray(g.phrases) && g.phrases.length <= 80 &&
      g.phrases.every(p => p && [p.native, p.meaning, p.roman].every(t => typeof t === 'string' && t.length <= 2000)))) &&
    record(g.path) &&
    Object.values(g.path).every(count) &&
    record(g.daily) &&
    Object.values(g.daily).every(
      (d) =>
        d &&
        Array.isArray(d.words) &&
        d.words.every((w) => typeof w === 'string') &&
        [d.sentences, d.conversations, d.challenge].every(count),
    ) &&
    typeof g.motivation === 'string' &&
    ['en', 'ta'].includes(g.language) &&
    ['Beginner', 'Guided', 'Immersive'].includes(g.difficulty) &&
    typeof g.live === 'boolean' &&
    typeof g.simplified === 'boolean' &&
    [g.xp, g.coins, g.hints, g.dailyGoal].every(count) &&
    g.dailyGoal > 0 &&
    list(g.completed) &&
    list(g.discovered) &&
    g.completed.every((i) => unlocked(g, i)) &&
    count(g.target) &&
    unlocked(g, g.target) &&
    Array.isArray(g.steps) &&
    g.steps.length === sizes.length &&
    g.steps.every((s, i) => count(s) && s < turnCount(i, g.adventure?.active)) &&
    Array.isArray(g.history) &&
    g.history.length <= 500 &&
    g.history.every(
      (e) =>
        e &&
        count(e.time) &&
        Number.isInteger(e.mission) &&
        !!sizes[e.mission] &&
        typeof e.passed === 'boolean' &&
        typeof e.spoken === 'boolean' &&
        typeof e.live === 'boolean' &&
        (e.story === undefined || (typeof e.story === 'boolean' && (!e.story || e.mission < storyCount))) &&
        (e.step === undefined || (count(e.step) && e.step < turnCount(e.mission, e.story))) &&
        (e.transcript === undefined || typeof e.transcript === 'string') &&
        (e.assessment === undefined || validateAssessment(e.assessment, g.course)) &&
        (e.archivedAssessment === undefined ||
          (e.assessment === undefined && legacyAssessment(e.archivedAssessment, g.course))) &&
        [e.reply, e.prompt, e.feedback].every((s) => typeof s === 'string') &&
        (e.score === undefined || (Number.isFinite(e.score) && e.score >= 0 && e.score <= 100)) &&
        (!e.ratings || Object.values(e.ratings).every(Number.isFinite)),
    ) &&
    record(g.activity) &&
    Object.values(g.activity).every(count) &&
    record(g.words) &&
    Object.values(g.words).every(
      (w) => w && [w.attempts, w.correct, w.last].every(count) && typeof w.mastered === 'boolean',
    ) &&
    [g.lessons, g.owned].every(
      (items) => Array.isArray(items) && items.every((i) => typeof i === 'string'),
    ) &&
    (['bag', 'scarf', 'shirt', 'accessory'] as const).every(
      (type) => g.owned.includes(g[type]) && goods.some((item) => item.type === type && item.id === g[type]),
    ) &&
    g.position != null &&
    [g.position.x, g.position.z, g.position.yaw].every(Number.isFinite) &&
    canStand(g.position)
  )
}
// Before the regional expansion the Tamil and Malayalam validators checked
// only for leakage between those two scripts. Check the old record against
// the same rubric, target and field bounds, ignoring only other scripts for
// this validation pass. Never use the masked text for display or playback.
function legacyAssessment(value: Assessment, course: Course) {
  if (course !== 'ml' && course !== 'ta') return false
  const other = /(?![\p{Script=Tamil}\p{Script=Malayalam}\p{Script=Latin}])\p{L}/gu
  let changed = false
  const checked = JSON.stringify(value, (_, field) => {
    if (typeof field !== 'string') return field
    return field.replace(other, (letter) => {
      changed = true
      return 'x'.repeat(letter.length)
    })
  })
  return changed && validateAssessment(JSON.parse(checked), course)
}

function recoverHistory(history: HistoryEntry[], course: Course) {
  if (!Array.isArray(history) || history.length > 500) return history
  return history.map((entry) => {
    if (!entry?.assessment || entry.archivedAssessment || validateAssessment(entry.assessment, course)) return entry
    const { assessment, ...rest } = entry
    return legacyAssessment(assessment, course) ? { ...rest, archivedAssessment: assessment } : entry
  })
}

// Keep the original slot so a returning guest retains the active objective,
// cosmetics, vocabulary and history. Missing profile fields never reset a save.
export function upgradeGame(data: unknown): Game | null {
  if (!data || typeof data !== 'object') return null
  const old = data as Partial<Game>
  const spent = goods.reduce(
    (sum, item) => sum + (Array.isArray(old.owned) && old.owned.includes(item.id) ? item.cost : 0),
    0,
  )
  const migrated = {
    course: 'ml' as Course,
    parked: {},
    sentences: 0,
    path: {},
    daily: {},
    avatar: 0,
    coinsEarned: (old.coins ?? 0) + spent,
    conversations: old.completed?.length ?? 0,
    profileReady: typeof old.name === 'string' && !!old.name.trim() && old.name !== 'Explorer',
    ...old,
  }
  if (!validGame(migrated)) {
    if (!migrated.parked || Array.isArray(migrated.parked) || typeof migrated.parked !== 'object') return null
    if (migrated.history) migrated.history = recoverHistory(migrated.history, migrated.course)
    migrated.parked = { ...migrated.parked }
    for (const course of ['ml', 'ta'] as const) {
      const saved = migrated.parked[course]
      if (saved) migrated.parked[course] = { ...saved, history: recoverHistory(saved.history, course) }
    }
    if (!validGame(migrated)) return null
  }
  if (!old.daily) {
    for (const entry of migrated.history) {
      if (!hasUtterance(entry.reply)) continue
      const day = dateKey(new Date(entry.time))
      const prior = migrated.daily[day] ?? { sentences: 0, words: [], challenge: 0, conversations: 0 }
      migrated.daily[day] = { ...prior, sentences: prior.sentences + 1 }
    }
  }
  if (old.sentences === undefined) {
    migrated.sentences = Object.values(migrated.daily as Game['daily']).reduce((n, d) => n + d.sentences, 0)
  }
  return migrated
}
// Authenticated profiles never fall back to another player's browser save.
// Existing device progress stays in its original slot until someone chooses
// to copy it. Signing in never uploads a copy to the cloud.
const profileSlot = (owner?: string) => owner ? slot + ':user:' + owner : slot
const claimed = slot + ':imported'

// A device save already claimed for import must never be opened or replaced
// from the fallback screen. The separate practice slot cannot match a user UUID.
export function offlineOwner() {
  try { if (localStorage.getItem(claimed) === null) return undefined } catch { /* Reserve a separate slot. */ }
  return 'device-practice'
}

export function deviceSaveAvailable(owner: string) {
  try {
    const target = profileSlot(owner)
    if (!owner || localStorage.getItem(target) !== null) return false
    const reserved = localStorage.getItem(claimed)
    if (reserved !== null && reserved !== target) return false
    return readGame().returning
  } catch { return false }
}

export function copyDeviceSave(owner: string) {
  if (!deviceSaveAvailable(owner)) return false
  try {
    const raw = localStorage.getItem(slot)
    if (!raw || !upgradeGame(JSON.parse(raw))) return false
    // Reserve before copying. If the larger write fails, only this account
    // may retry. Older, unscoped claim markers remain closed to everyone.
    const target = profileSlot(owner)
    localStorage.setItem(claimed, target)
    if (localStorage.getItem(claimed) !== target || localStorage.getItem(target) !== null) return false
    localStorage.setItem(target, raw)
    return localStorage.getItem(target) === raw
  } catch { return false }
}

export function readGame(owner?: string): { game: Game; returning: boolean } {
  try {
    const data = upgradeGame(JSON.parse(localStorage.getItem(profileSlot(owner)) ?? 'null'))
    if (data) return { game: data, returning: true }
  } catch {
    /* Private storage may be unavailable. */
  }
  if (owner) return { game: followCityStory(newGame()), returning: false }
  const old = readProgress()
  const game = newGame()
  game.language = old.language
  game.simplified = old.simplified
  if (old.completed) {
    game.completed = [0]
    game.conversations = 1
    game.target = 1
    game.xp = teaReward
  } else game.steps[0] = Math.min(old.step, missionsFor('ml')[0].turns.length - 1)
  // Existing city saves returned above keep their selected route. A legacy
  // tea lesson with progress must also resume on its own original turn.
  return { game: old.completed || old.step ? game : followCityStory(game), returning: false }
}
// Another tab can save a different destination while the pack loads.
export async function prepareSavedCourse(
  load: (course: Course) => Promise<void>,
  preparing?: (game: Game) => void,
  owner?: string,
) {
  let snapshot = readGame(owner)
  for (;;) {
    const { game } = snapshot
    preparing?.(game)
    await load(game.course)
    snapshot = readGame(owner)
    if (snapshot.game.course === game.course) return snapshot
  }
}

export function saveGame(game: Game, owner?: string) {
  try {
    localStorage.setItem(profileSlot(owner), JSON.stringify(game))
    return true
  } catch {
    return false
  }
}
