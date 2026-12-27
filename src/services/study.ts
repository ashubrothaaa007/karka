import { destinations, type Course } from '../data/destinations'
import { unitsFor, vocabularyFor } from '../data/vocabulary'
import { inStory, missionsFor, routeFor, routeMissions } from '../data/missions'
import { hasUtterance } from '../../supabase/functions/tea/contract'
import { activity, dateKey, logDay, storyCount, unlocked, type Game, type Update, type Word } from './game'

export type StudyProps = {
  game: Game
  update: Update
  track: (mission: number) => void
  onClose: () => void
  review?: (mission: number, step: number) => void
}
export type Kind = 'words' | 'listen' | 'build' | 'speak' | 'npc' | 'challenge' | 'chest' | 'review'
export type PathNode = {
  course: Course
  index: number
  kind: Kind
  title: string
  description: string
  state: 'available' | 'current' | 'progress' | 'completed' | 'mastered' | 'locked' | 'review'
  lock: string
  done: boolean
  step: number
  total: number
}
export type JourneyProps = StudyProps & {
  start: (node: PathNode) => void
  daily: () => void
  initialUnit?: number
}

export const lessonXp = 100
export const lessonCoins = 20
export const dailyXp = 30
export const dailyCoins = 5

export function buildPhrases(index: number, course: Course = 'ml', adventure?: Game['adventure']) {
  const { phrase } = unitsFor(course)[index]
  const turns = routeMissions({course,adventure})[index].turns
  const others = turns.map((_, i) => i).filter((i) => i !== phrase && turns[i].reply.ml.includes(' '))
  return [phrase, ...others.slice(0, 1)]
}

export function dailyGoals(game: Game) {
  const day = game.daily[dateKey()]
  return [
    { id: 'words', label: 'Learn or review words', count: day?.words.length ?? 0, target: 5 },
    { id: 'sentences', label: 'Practise sentences', count: day?.sentences ?? 0, target: game.dailyGoal },
    { id: 'conversations', label: 'Finish a conversation', count: day?.conversations ?? 0, target: 1 },
    { id: 'challenge', label: 'Complete a challenge', count: day?.challenge ?? 0, target: 1 },
  ] as const
}

export function bestStreak(game: Game) {
  let longest = 0,
    run = 0,
    last = -Infinity
  for (const day of Object.keys(game.activity).sort()) {
    if (!game.activity[day]) continue
    // Use UTC for day differences so daylight-saving clock changes don't break a streak.
    const ordinal = Date.parse(day) / 86400000
    run = ordinal === last + 1 ? run + 1 : 1
    last = ordinal
    longest = Math.max(run, longest)
  }
  return longest
}

export function achievements(game: Game) {
  const missions = missionsFor(game.course)
  const records = [game, ...Object.values(game.parked)]
  const cleared = [game.course, ...Object.keys(game.parked) as Course[]].find(id => {
    const saved = id === game.course ? game : game.parked[id]!
    return saved.completed.filter(i => i < storyCount).length === storyCount ||
      saved.adventure?.paused.completed.length === storyCount
  })
  const firstMission = records.some(r => r.completed.length > 0 || !!r.adventure?.paused.completed.length)
  const history = records.flatMap(r => r.history)
  return [
    { label: 'First exchange', earned: history.some(h => h.passed) || firstMission },
    { label: 'First mission', earned: firstMission },
    { label: 'Week streak', earned: bestStreak(game) >= 7 },
    {
      label: '10 voice replies',
      earned: history.filter((h) => h.spoken && hasUtterance(h.reply)).length >= 10,
    },
    { label: 'All locations', earned: records.some(r => r.discovered.length === missions.length) },
    {
      label: destinations[cleared ?? game.course].city + ' stories',
      earned: !!cleared,
    },
    { label: 'First chest', earned: records.some(r => r.lessons.length > 0) },
    { label: 'Word expert', earned: records.some(r => Object.values(r.words).filter(w => w.mastered).length >= 40) },
  ]
}

function checkpoint(index: number, kind: Kind) {
  return index + '.' + kind
}

export function pathNodes(game: Game) {
  const { course } = game
  const missions = routeMissions(game)
  const route = routeFor(game)
  const units = unitsFor(course)
  const due = dueWords(game)
  let picked = false
  return units.map(({ mission: index, words, id }) => {
    const mission = missions[index]
    const review = due.filter((w) => w.mission === index).length
    const mastered = words.every((w) => game.words[w.id]?.mastered)
    const result: PathNode[] = []
    const rewarded = game.lessons.includes(id)
    const locationLock = unlocked(game, index)
      ? ''
      : 'Complete “' + missions[route[route.indexOf(index) - 1]].title + '” to unlock this stop.'
    const add = (kind: Kind, title: string, description: string, total: number, prerequisite?: PathNode) => {
      // Legacy lessons already covered words, listening, sentence building and speaking.
      const saved = game.path[checkpoint(index, kind)]
      const step =
        kind === 'npc'
          ? game.completed.includes(index)
            ? total
            : game.steps[index]
          : kind === 'chest'
            ? Number(rewarded)
            : rewarded && kind !== 'challenge' && kind !== 'review'
              ? total
              : Math.min(total, saved ?? 0)
      const done = step >= total
      const lock =
        done || kind === 'review'
          ? ''
          : locationLock ||
            (prerequisite && !prerequisite.done ? 'Finish “' + prerequisite.title + '” first.' : '')
      const state: PathNode['state'] = done
        ? mastered && (kind === 'words' || kind === 'listen')
          ? 'mastered'
          : 'completed'
        : lock
          ? 'locked'
          : kind === 'review'
            ? 'review'
            : step || saved !== undefined
              ? 'progress'
              : !picked
                ? 'current'
                : 'available'
      if (!lock && !done && kind !== 'review') picked = true
      const node = { course, index, kind, title, description, step, total, state, lock, done }
      result.push(node)
      return node
    }
    const cards = add(
      'words',
      'Learn five words',
      inStory(game, index)
        ? 'City vocabulary · ' + units[index].title + '. These examples come from the original lesson.'
        : 'Explore useful words and hear them in context.',
      words.length,
    )
    const listen = add(
      'listen',
      'Listen and understand',
      'Match each ' + destinations[course].name + ' word to its meaning.',
      words.length,
      cards,
    )
    const build = add(
      'build',
      'Build sentences',
      'Put the words in order for a real conversation.',
      buildPhrases(index, course, game.adventure).length,
      listen,
    )
    const speak = add('speak', 'Practise speaking', mission.turns[units[index].phrase].goal + '.', 1, build)
    const npc = add('npc', 'Meet ' + mission.npc, mission.objective, mission.turns.length)
    const challenge = add(
      'challenge',
      'Conversation challenge',
      'Choose a natural reply for each turn.',
      mission.turns.length,
      !speak.done ? speak : npc,
    )
    add('chest', 'Collect reward', '+' + lessonXp + ' XP and ' + lessonCoins + ' coins', 1,
      [cards, listen, build, speak, npc, challenge].find(node => !node.done))
    if (review)
      add('review', 'Review weak words', 'Revisit ' + review + (review === 1 ? ' word.' : ' words.'), review)
    return result
  })
}

export function recommended(game: Game) {
  const nodes = pathNodes(game).flat()
  return (
    nodes.find((n) => n.kind === 'chest' && !n.done && !n.lock) ??
    nodes.find((n) => n.state === 'progress') ??
    nodes.find((n) => n.state === 'current') ??
    nodes.find((n) => n.state === 'review') ??
    nodes.find((n) => n.kind === 'speak' && n.index === game.target) ??
    nodes[0]
  )
}

export function dailyMission(game: Game) {
  const units = unitsFor(game.course)
  const open = units.filter((u) => unlocked(game, u.mission))
  const saved = game.path['daily.' + dateKey()]
  if (saved !== undefined && units[saved] && unlocked(game, saved)) return saved
  return open[Math.floor(Date.parse(dateKey()) / 86400000) % open.length].mission
}

export function dailyNode(game: Game): PathNode {
  const index = dailyMission(game)
  const total = routeMissions(game)[index].turns.length
  const prior = game.path['daily.' + dateKey()]
  const step = prior !== undefined && prior !== index ? 0 : Math.min(game.path['quiz.' + dateKey()] ?? 0, total)
  return {
    course: game.course,
    index,
    total,
    step,
    done: step === total,
    kind: 'challenge',
    state: step === total ? 'completed' : step ? 'progress' : 'available',
    title: 'Daily challenge',
    description: 'Pick the reply that fits each question.',
    lock: '',
  }
}

// Only a verified correct step may advance a checkpoint. The caller supplies the
// displayed step so a rapid second click can't skip the next prompt or pay twice.
export function advanceNode(game: Game, node: PathNode, step: number, daily = false): Game {
  if (node.course !== game.course) return game
  const { index, kind } = node
  const current = daily ? dailyNode(game) : pathNodes(game)[index]?.find((n) => n.kind === kind)
  if (
    !current ||
    current.index !== index ||
    current.kind !== kind ||
    current.lock ||
    current.done ||
    current.step !== step ||
    ['npc', 'chest', 'review'].includes(kind)
  )
    return game
  const next = step + 1
  const path = daily
    ? { ...game.path, ['daily.' + dateKey()]: index, ['quiz.' + dateKey()]: next }
    : { ...game.path, [checkpoint(index, kind)]: next }
  let g = { ...game, path }
  if (kind === 'build') g = activity(logDay(g, 'sentences'))
  if (kind !== 'challenge') return g
  g = activity(g)
  if (next < current.total || g.daily[dateKey()]?.challenge) return g
  return {
    ...logDay(g, 'challenge'),
    xp: g.xp + dailyXp,
    coins: g.coins + dailyCoins,
    coinsEarned: g.coinsEarned + dailyCoins,
  }
}

export function finishLesson(game: Game, mission: number): Game {
  const unit = unitsFor(game.course)[mission]
  if (
    !unit ||
    game.lessons.includes(unit.id) ||
    unit.words.some((w) => !game.words[w.id]?.correct) ||
    pathNodes(game)[mission].some((n) => !n.done && n.kind !== 'chest' && n.kind !== 'review')
  )
    return game
  return {
    ...game,
    xp: game.xp + lessonXp,
    coins: game.coins + lessonCoins,
    coinsEarned: game.coinsEarned + lessonCoins,
    lessons: [...game.lessons, unit.id],
  }
}

export function studyWord(game: Game, id: string, hit?: boolean, now = Date.now()): Game {
  if (!vocabularyFor(game.course).some((word) => word.id === id)) return game
  const previous = game.words[id]
  if (previous && hit === undefined) return game
  const attempts = (previous?.attempts ?? 0) + Number(hit !== undefined)
  const correct = (previous?.correct ?? 0) + Number(hit === true)
  const word = {
    attempts,
    correct,
    last: now,
    mastered: !!hit && correct >= 2 && correct * 3 >= attempts * 2,
  }
  return { ...(hit ? logDay(game, 'words', id) : game), words: { ...game.words, [id]: word } }
}

export function nextReview(word: Word) {
  const days = word.mastered
    ? Math.min(14, 2 ** (word.correct - 1))
    : word.correct === word.attempts && word.correct
      ? 1
      : 0
  return word.last + days * 86400000
}

export function status(word?: Word, now = Date.now()) {
  if (!word?.attempts) return 'New'
  if (nextReview(word) <= now) return 'Review'
  return word.mastered ? 'Mastered' : 'Learning'
}

export function dueWords(game: Game, now = Date.now()) {
  return vocabularyFor(game.course)
    .filter((w) => status(game.words[w.id], now) === 'Review')
    .sort((a, b) => nextReview(game.words[a.id]) - nextReview(game.words[b.id]))
}

// Reuse the existing history locally. A subsequent clean attempt retires the
// suggestion, even if it was made in rehearsal. Never infer a miss from silence.
export function speakingReview(game: Game) {
  const scenes = routeMissions(game)
  const seen = new Set<string>()
  for (const entry of game.history.slice().reverse()) {
    const { step, mission } = entry
    if (step === undefined || !!entry.story !== inStory(game, mission) ||
        !hasUtterance(entry.reply) || !unlocked(game, mission)) continue
    const key = mission + '/' + step
    if (seen.has(key)) continue
    seen.add(key)
    const turn = scenes[mission].turns[step]
    if (turn && (!entry.passed || entry.assessment?.parts.some(part => part.issue !== 'none')))
      return { mission, step, goal: turn.goal, npc: scenes[mission].npc }
  }
}

export function recentDays(activity: Game['activity'], today = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today)
    day.setDate(day.getDate() - 6 + i)
    const key = dateKey(day)
    return { key, label: day.toLocaleDateString('en', { weekday: 'short' }), count: activity[key] ?? 0 }
  })
}

export function skills(history: Game['history']) {
  return ['intent', 'grammar', 'vocabulary', 'context', 'politeness']
    .flatMap((skill) => {
      const ratings = history
        .filter((h) => h.live && hasUtterance(h.reply))
        .map((h) => h.ratings?.[skill])
        .filter((n): n is number => n !== undefined && n >= 0 && n <= 2)
      if (!ratings.length) return []
      return [
        { skill, score: Math.round((50 * ratings.reduce((total, n) => total + n, 0)) / ratings.length) },
      ]
    })
    .sort((a, b) => a.score - b.score)
}

export function shuffle<T>(items: T[]) {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const item = out[j]
    out[j] = out[i]
    out[i] = item
  }
  return out
}
