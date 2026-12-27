// Save public course content before an edit, then replay it against the current matcher.
// A pre-existing baseline must never be replaced during verification.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import offline from './offline.config.mjs'

const freeze = process.argv.includes('--freeze')
const file = 'tmp/karka-pre-audit-1227.json'
const baseline = freeze ? {} : JSON.parse(await readFile(file, 'utf8'))
const server = await createServer({
  configFile: false, envDir: offline.envDir, envPrefix: offline.envPrefix,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
try {
  const load = path => server.ssrLoadModule('/' + path + '.ts')
  const { courses } = await load('src/data/destinations')
  const { loadCourse } = await load('src/data/loadCourse')
  const { cityRoute, matchesTurn, missionsFor } = await load('src/data/missions')
  const { storyMission } = await load('supabase/functions/tea/story')
  const { kiliCues } = await load('src/data/kili')
  const { kiliModes } = await load('supabase/functions/tea/kili')
  const { vocabularyFor } = await load('src/data/vocabulary')
  let checked = 0, alternatives = 0, cards = 0
  for (const id of courses) {
    await loadCourse(id)
    const missions = missionsFor(id)
    const story = cityRoute.slice(0, 6).map(i => storyMission(id, i))
    const kili = Object.fromEntries(Object.keys(kiliModes).map(mode => [mode, kiliCues(id, mode)]))
    const ids = vocabularyFor(id).map(w => w.id)
    if (freeze) baseline[id] = { missions, story, kili, ids }
    const old = baseline[id]
    assert.deepEqual(old.ids, ids)
    cards += ids.length
    for (const [key, scenes] of Object.entries({ missions, story })) {
      for (const [i, m] of old[key].entries()) {
        for (const [j, t] of m.turns.entries()) {
          if (key === 'missions') alternatives += t.alternatives.length
          for (const response of [t.reply.ml, t.reply.roman, ...t.alternatives]) {
            assert(matchesTurn(scenes[i].turns[j], response), [id, key, i, j, response].join(' '))
            checked++
          }
        }
      }
    }
    for (const [mode, list] of Object.entries(old.kili)) {
      for (const [j, t] of list.entries()) {
        for (const response of [t.example.native, t.example.roman]) {
          assert(kili[mode][j].matches(response), [id, mode, j, response].join(' '))
          checked++
        }
      }
    }
  }
  assert.deepEqual(Object.keys(baseline).sort(), [...courses].sort())
  assert.equal(courses.length, 10)
  assert.equal(cards, 400)
  if (freeze) {
    await mkdir('tmp', { recursive: true })
    await writeFile(file, JSON.stringify(baseline), { flag: 'wx' })
  }
  console.log(freeze ? 'Frozen' : 'Replayed', checked, 'responses including', alternatives, 'original alternatives and checked', cards, 'card IDs')
} finally {
  await server.close()
}
