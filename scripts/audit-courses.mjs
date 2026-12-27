// Offline inventory of the same registered content the player uses.
// Does not start a listener, read project environment files or call a provider.
import { createServer } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const server = await createServer({
  configFile: false, envDir: false, envPrefix: 'KARKA_TEST_PUBLIC_ONLY_',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
try {
  const load = path => server.ssrLoadModule('/' + path + '.ts')
  const { courses, destinations } = await load('src/data/destinations')
  const { loadCourse } = await load('src/data/loadCourse')
  const { unitsFor, vocabularyFor } = await load('src/data/vocabulary')
  const { routeMissions, routeFor } = await load('src/data/missions')
  const { newGame, storyCount } = await load('src/services/game')
  const { pathNodes } = await load('src/services/study')
  const { storyPapers } = await load('supabase/functions/tea/story')
  const { kiliModes } = await load('supabase/functions/tea/kili')
  const { kiliCues } = await load('src/data/kili')
  const { shortFilm } = await load('src/data/cityArcade')
  const summary = [], sections = []
  const row = cells => '| ' + cells.join(' | ') + ' |'
  const turns = scenes => scenes.reduce((n, s) => n + s.turns.length, 0)
  const unique = values => new Set(values).size
  for (const course of courses) {
    await loadCourse(course)
    const game = { ...newGame(), course }
    const adventure = { ...game, adventure: { active: true } }
    const original = routeMissions(game)
    const story = routeMissions(adventure)
    const route = routeFor(adventure).slice(0, storyCount)
    const chapters = route.map(i => story[i])
    const { name, city } = destinations[course]
    const units = unitsFor(course), words = vocabularyFor(course)
    const nodes = pathNodes(game).flat()
    const sheets = Object.values(storyPapers(course))
    const film = shortFilm(course)
    const cues = Object.keys(kiliModes).flatMap(mode => kiliCues(course, mode))
    assert.deepEqual(words, units.flatMap(u => u.words))
    assert.equal(unique(words.map(w => w.id)), words.length)
    assert.equal(unique(units.map(u => u.id)), units.length)
    const totals = [units.length, nodes.length, words.length, unique(words.map(w => w.ml.normalize())),
      original.length, turns(original), chapters.length, turns(chapters),
      sheets.flatMap(s => s.lines).length, cues.length, film.frames.length, film.checks.length]
    summary.push([name, city, ...totals])
    sections.push('## ' + name + ' · ' + city + ' (' + course + ')', '',
      row(['Unit', 'Path topic', 'Original dialogue', 'Speaker', 'Cards', 'Turns', 'Story level', 'Story turns']),
      '| --- | --- | --- | --- | ---: | ---: | ---: | ---: |')
    for (const i of routeFor(game)) {
      const u = units[i], m = original[i], level = route.indexOf(i) + 1
      assert.equal(i, u.mission)
      const lines = m.turns.flatMap(t => [t.owner, t.reply])
      for (const w of u.words) {
        assert.equal(w.mission, i)
        assert.ok(lines.includes(w.example), 'Unlinked card example ' + w.id)
        assert.ok(w.example.ml.normalize().includes(w.ml.normalize()), 'Check example ' + w.id)
      }
      sections.push(row([i + 1, u.title, m.title, m.npc, u.words.length, m.turns.length,
        level || 'Side', level ? story[i].turns.length : '—']))
    }
    sections.push('', 'Story route · ' + chapters.map(m => m.title).join(' → '), '',
      'Documents · ' + route.filter(i => storyPapers(course)[i]).map(i => storyPapers(course)[i].title).join(' → '), '',
      'Cinema · ' + film.title + ' · ' + (film.story ? 'Story level ' + (route.indexOf(film.mission) + 1) : 'Original unit ' + (film.mission + 1)), '')
  }
  const total = summary[0].slice(2).map((_, i) => summary.reduce((sum, s) => sum + s[i + 2], 0))
  const columns = ['Language', 'City', 'Units', 'Nodes', 'Cards', 'Headwords', 'Original scenes', 'Turns', 'Chapters', 'Story turns', 'Paper rows', 'Kili pairs', 'Frames', 'Quiz items']
  const result = [
    '# Playable course inventory', '',
    'Generated locally by `node scripts/audit-courses.mjs --write`. Run without the flag to check for drift.', '',
    'One turn is one NPC prompt with a learner reply. Each scene has one additional closing line. Story slots, Kili cues and Cinema reuse dialogue. The counts indicate placements, including repetition. The last two original scenes remain side encounters. A headword is counted once per course after NFC normalization. This measures spelling, not distinct meanings.', '',
    'Nodes are counted on a fresh path before any optional reviews. Kili pairs use the eight default local modes before conditional follow-ups. This report checks structure and example links only.', '',
    row(columns), row(columns.map(() => '---')), ...summary.map(row), row(['Total', 'All', ...total]), '', ...sections,
  ].join('\n')
  const file = new URL('../docs/review/INVENTORY.md', import.meta.url)
  if (process.argv.includes('--write')) await writeFile(file, result)
  else assert.ok((await readFile(file, 'utf8')).replaceAll('\r\n', '\n') === result, 'Inventory differs. Review and regenerate if intended.')
  console.log(row(columns))
  console.log(row(['Total', 'All', ...total]))
} finally {
  await server.close()
}
