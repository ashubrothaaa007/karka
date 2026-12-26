import type { Line, Mission, Turn } from '../missions.ts'

type Phrase = [native: string, roman: string, english: string]
type Exchange = [goal: string, prompt: Phrase, answer: Phrase, tip: string, alternatives: string[]]
type Lesson = Pick<Mission, 'title' | 'npc' | 'role' | 'place' | 'objective' | 'personality'> & {
  unit: string
  phrase?: number
  words: Phrase[]
  turns: Exchange[]
  goodbye: Phrase
}

// The v2 client uses "ml" for the target script. Only Malayalam has a Tamil
// explanation mode. All other courses explain the target line in English.
function line([native, roman, en]: Phrase): Line {
  return { ml: native, ta: native, roman, en }
}

// A word card always plays an actual line from this scene. Prefer a complete
// token, then allow a stem used in a longer inflected form.
function exampleFor(turns: Turn[], word: string): Line {
  const lines = [...turns.map(t => t.reply), ...turns.map(t => t.owner)]
  const example = lines.find(l => l.ml.split(/[\s\p{P}]+/u).includes(word))
    ?? lines.find(l => l.ml.includes(word))
  if (!example) throw new Error('Missing example in vocabulary pack for ' + word)
  return example
}

const rewards = [[120, 50], [130, 50], [140, 55], [150, 60], [160, 65], [180, 70], [30, 15], [30, 15]]

export function pack(code: string, lessons: Lesson[]) {
  const missions: Mission[] = lessons.map((lesson, i) => {
    const { title, npc, role, place, personality, objective } = lesson
    const [xp, coins] = rewards[i]
    return {
      title, npc, role, place, personality, objective, xp, coins,
      turns: lesson.turns.map(([goal, prompt, answer, tip, alternatives]) => ({
        goal, owner: line(prompt), reply: line(answer), tip, alternatives,
      })),
      goodbye: line(lesson.goodbye),
    }
  })
  const units = lessons.map(({ unit: title, phrase = 0, words }, mission) => {
    const id = code + '-' + mission
    return {
      id, mission, title, phrase,
      words: words.map((word, i) => ({
        id: id + '-' + i, mission, ...line(word), example: exampleFor(missions[mission].turns, word[0]),
      })),
    }
  })
  return { missions, units }
}
