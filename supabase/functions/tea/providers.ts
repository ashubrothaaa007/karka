import { otherPhrases, parseIndices, parseTopic, topics, type Topic } from './assistance.ts'
import type { Mission, Turn } from './missions.ts'
import type { Course } from './languages.ts'

type RequestModel = (path: string, body: object) => Promise<unknown>

const criteria: Record<Topic, string> = {
  quantity: 'The learner should say how many or how much of an item is needed.',
  direction: 'They need a destination, stop, platform or route.',
  price: 'They are asking about cost, negotiating, paying or checking change.',
  time: 'They are asking about the time or duration.',
  preference: 'They need to specify a preference, such as sugar or spice.',
  courtesy: 'They are greeting someone, thanking them or ending the conversation.',
  other: 'A different skill is needed.',
}

function prismTopic(raw: unknown): Topic {
  const result = raw as { model: string; answers: { hint: {
    type: string; choice: string; confidence: number; probabilities: Record<string, number>
  } } }
  const hint = result?.answers?.hint
  if (result?.model !== 'sarvam-prism' || hint?.type !== 'choice' || !Number.isFinite(hint.confidence)
    || hint.confidence < 0 || hint.confidence > 1) throw Error('Invalid decision')
  const choice = parseTopic(hint.choice)
  const probabilities = topics.map(topic => hint.probabilities[topic])
  if (Object.keys(hint.probabilities).length !== topics.length
    || probabilities.some(p => !Number.isFinite(p) || p < 0 || p > 1)
    || Math.abs(probabilities.reduce((a,b) => a + b, 0) - 1) > .01
    || hint.probabilities[choice] !== Math.max(...probabilities)) throw Error('Invalid probabilities')
  // Sarvam calibrates choice probabilities, not the rescaled confidence field.
  return hint.probabilities[choice] >= .9 && hint.confidence >= .8 ? choice : 'other'
}

function vectors(raw: unknown, count: number): number[][] {
  const result = raw as { model: string; data: Array<{ index: number; embedding: number[] }> }
  if (result?.model !== 'embeddinggemma-2' || !Array.isArray(result.data) || result.data.length !== count)
    throw Error('Missing embeddings')
  return result.data.map(({ index, embedding }, i) => {
    if (index !== i || !Array.isArray(embedding) || embedding.length !== 768
      || !embedding.every(Number.isFinite) || Math.abs(Math.hypot(...embedding) - 1) > .01)
      throw Error('Invalid embedding')
    return embedding
  })
}

// Every key is derived from the finite, server-owned curriculum. Never cache
// user input, tutor results, private phrasebook entries or diary recordings.
export function courseAssistance() {
  const decisions = new Map<string, Topic>()
  const corpus = new Map<string, number[][]>()
  const rankings = new Map<string, number[]>()
  return {
    async classify(request: RequestModel, turn: Turn) {
      const { goal, owner, reply } = turn
      const state = { objective: goal, prompt: owner.en, example: reply.en }
      const id = JSON.stringify(state)
      const cached = decisions.get(id)
      if (cached) return cached
      const topic = prismTopic(await request('v2/systemone', {
        model: 'sarvam-prism', state, questions: { hint: {
          type: 'choice', instructions: 'Which skill should a tutor remind someone about for this speaking task?', criteria,
        } },
      }))
      decisions.set(id, topic)
      return topic
    },
    async rank(request: RequestModel, target: Course, story: boolean, scenes: Mission[], mission: number, step: number) {
      const courseId = target + '/' + story
      const id = courseId + '/' + mission + '/' + step
      const cached = rankings.get(id)
      if (cached) return cached
      const scene = scenes[mission]
      const turn = scene.turns[step]
      const turns = scenes.flatMap(m => m.turns)
      const docs = corpus.get(courseId)
      const query = 'task: search result | query: ' + [scene.place, scene.objective, turn.goal].join('. ')
      const input = docs ? [query] : [query, ...turns.map(t => 'title: none | text: ' + t.goal + '. ' + t.reply.en)]
      const [q, ...fresh] = vectors(await request('v2/embeddings', {
        model: 'embeddinggemma-2', input, encoding_format: 'float',
      }), input.length)
      if (!docs) corpus.set(courseId, fresh)
      // The API returns unit vectors. Their dot product is cosine similarity.
      const ranked = (docs ?? fresh).map((doc, index) => ({
        index, similarity: doc.reduce((sum, value, i) => sum + value * q[i], 0),
      })).sort((a,b) => b.similarity - a.similarity).map(r => r.index)
      const indices = parseIndices(otherPhrases(turns.map(t => t.reply.ml), turn.reply.ml, ranked))
      rankings.set(id, indices)
      return indices
    },
  }
}
