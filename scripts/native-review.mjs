// Build offline review sheets from the same lazily registered courses as the client.
// Existing sheets may contain human comments. Never replace or merge them automatically.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const directory = new URL('../docs/review/native/', import.meta.url)
const create = process.argv.includes('--write')
const columns = [
  'ID', 'Area', 'Context', 'Task', 'Review question',
  'Word or prompt', 'Roman', 'English', 'Tamil bridge',
  'Example or response', 'Example Roman', 'Example English', 'Example Tamil bridge',
  'Tip', 'Authored alternatives',
  'Reviewer', 'Regional variety', 'Decision', 'Suggested wording', 'Suggested Roman', 'Reason or missing answers', 'Review date',
]

// U numbers refer to the Cowork review. The other questions come from the local course reports.
const questions = {
  ta: [
    [/எண்பது|இருபது/, 'U-01 · Does the Roman guide capture the spoken consonants in these numbers?'],
    [/நூற்றி எண்பது/, 'U-02 · How should a beginner learn spoken நூற்றி alongside நூற்று?'],
    [/சேருங்க/, 'Does சேருங்க answer the offer to add raw mango, or would a clearer verb help?'],
    [/சொல்லுங்கள்|உதவுவீங்க/, 'Is the interview register consistent and appropriate?'],
    [/டீ கொடுங்க/, 'Check tea in compounds and the spoken endings கொடுங்க and குடுங்க against கொடுங்கள்.'],
  ],
  ml: [
    [/കടുപ്പത്തിൽ/, 'U-03 · Is the accepted phrase ഒരു കടുപ്പത്തിൽ ചായ natural here? Compare the model.'],
    [/നന്നി/, 'U-04 · Should നന്നി remain an input variant only, with നന്ദി as the model?'],
    [/കുറച്ച്|പത്ത്/, 'Check consonant length in the reading guide and the register of the Tamil meaning.'],
    [/സ്ട്രോങ്|പ്ലാറ്റ്|മിനിറ്റ്/, 'How natural is this loanword and its pronunciation in Kochi?'],
  ],
  hi: [
    [/पसंद आया/, 'Does the verb refer to the outing or the kite? Check agreement after the market reply.'],
    [/गया था|बनाता हूँ/, 'Check first-person agreement and useful alternative endings.'],
    [/कहानियाँ|कहानियों/, 'Is the connection between the headword and the oblique plural clear?'],
    [/बाएँ/, 'Check baayein as a pronunciation aid for the left turn.'],
  ],
  te: [
    [/చార్మినార్|ఇరానీ|బిర్యానీ/, 'Check the local reading of the place, café or dish and the long vowels.'],
    [/అరవై|గాజులు/, 'For the market exchange, is a pair at the ₹60 budget limit clear?'],
    [/పెరుగు పచ్చడి/, 'Check the distinction between yogurt and raita here.'],
  ],
  kn: [
    [/ಬರ್ತೀರಾ/, 'Check the register of this spoken invitation or request for a ride.'],
    [/ಮಸಾಲೆ|ಕೋಡುಬಳೆ/, 'Check the local pronunciation, especially the final vowel and retroflex sounds.'],
    [/ಮೊಳ/, 'Is the traditional measure of jasmine clear in context?'],
  ],
  bn: [
    [/ভাঁড়/, 'Does bhaanr convey the nasal vowel? Check bhar and bhaar as alternate inputs.'],
    [/গড়িয়াহাট|দোকানটায়/, 'Check the place name and whether দোকানে and দোকানটায় both identify the destination.'],
    [/কাঁচালঙ্কা/, 'Check the pronunciation on the card and shopping list.'],
  ],
  mr: [
    [/तिकिटं/, 'U-07 · Is this plural natural in Mumbai? How should tikita show the nasal ending?'],
    [/वेळ|तळलेली/, 'U-08 · Does plain l with a tip distinguish ळ clearly enough from ल?'],
    [/कांदे कितीला/, 'How would a local shopper ask the price per kilo?'],
    [/आवडलं/, 'Does this refer to the outing or the mangoes? Check verb agreement.'],
  ],
  gu: [
    [/છું|ટામેટાં/, 'Check how well the Roman aid conveys nasal vowels.'],
    [/કીટલી/, 'Does this expression for a tea stall suit an Ahmedabad beginner?'],
    [/દવાની દુકાન/, 'V-13 · Is this a natural medicine shop sign?'],
  ],
  pa: [
    [/ਦਿਓਗੇ/, 'U-05 · Check the respectful form when asking Kiran for a photo. Compare the polite imperative.'],
    [/ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ|ਥੋੜ੍ਹੀ/, 'Check greeting style or the thorhi and thodi readings in Amritsar.'],
    [/ਬਣਾਵਾਂਗਾ/, 'Check first-person agreement, including ਬਣਾਵਾਂਗੀ.'],
    [/ਪੀਸ/, 'Is this a natural way to ask for the number of pieces?'],
  ],
  od: [
    [/ବିଡ଼ାଏ/, 'U-06 · Check the everyday expression for one bunch and compare ଗୋଟେ ବିଡ଼ା.'],
    [/ପ୍ଲାଟଫର୍ମ|ଡାଲମା/, 'Check spoken pronunciation against the guide for platform or dalma.'],
    [/ପକେଇବି|ନେଇଯିବେ/, 'Check the colloquial verb and whether the shorter form is equally natural.'],
  ],
}

function csvCell(value) {
  assert.equal(typeof value, 'string')
  // A spreadsheet must treat the supplied lesson text as text.
  const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value
  return '"' + safe.replaceAll('"', '""') + '"'
}

async function save(course, rows) {
  const file = new URL(course + '.csv', directory)
  const data = '\ufeff' + [columns, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
  if (create) {
    try {
      await writeFile(file, data, { flag: 'wx' })
      return 'created'
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
  }
  const existing = await readFile(file, 'utf8')
  return existing.replaceAll('\r\n', '\n') === data.replaceAll('\r\n', '\n') ? 'unchanged' : 'differs, preserved'
}

const server = await createServer({
  configFile: false, envDir: false, envPrefix: 'KARKA_TEST_PUBLIC_ONLY_',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
try {
  const load = path => server.ssrLoadModule('/' + path + '.ts')
  const { courses, destinations } = await load('src/data/destinations')
  const { loadCourse } = await load('src/data/loadCourse')
  const { unitsFor } = await load('src/data/vocabulary')
  const { missionsFor, cityRoute } = await load('src/data/missions')
  const { storyCount } = await load('src/services/game')
  const { storyMission, storyPapers, storyLead } = await load('supabase/functions/tea/story')
  const { kiliModes } = await load('supabase/functions/tea/kili')
  const { kiliCues } = await load('src/data/kili')
  const { shortFilm } = await load('src/data/cityArcade')
  const sheets = new Map()
  const codes = new Set()
  for (const course of courses) {
    await loadCourse(course)
    const rows = []
    const fields = line => line
      ? [line.ml ?? line.native, line.roman, line.en ?? line.meaning, course === 'ml' ? line.ta ?? '' : '']
      : ['', '', '', '']
    function add(id, area, context, task, first, second, tip = '', variants = []) {
      const source = [...fields(first), ...fields(second), tip, variants.join(' | ')]
      const text = source.join(' ').normalize('NFC')
      const flags = questions[course].filter(([pattern]) => pattern.test(text)).map(([, prompt]) => prompt)
      for (const flag of flags) if (flag.startsWith('U-')) codes.add(flag.slice(0, 4))
      const row = [course + '.' + id, area, context, task, flags.join(' / '), ...source]
      assert.ok(source[0] && source[2], row[0])
      assert.ok(source[1] || area === 'Sign', row[0])
      if (second) assert.ok(source[4] && source[5] && source[6], row[0])
      rows.push(row.concat(Array(columns.length - row.length).fill('')))
    }
    const originals = missionsFor(course)
    for (const unit of unitsFor(course)) {
      for (const word of unit.words) {
        add('card.' + word.id, 'Card', unit.title, originals[unit.mission].title, word, word.example)
      }
    }
    function scene(mission, index, chapter) {
      const area = chapter ? 'Story' : 'Original'
      const id = area.toLowerCase() + '.' + (index + 1)
      const context = [chapter ? 'Chapter ' + chapter : 'Unit ' + (index + 1), mission.title, mission.npc, mission.place,
        chapter ? storyLead(course, index) : ''].filter(Boolean).join(' · ')
      mission.turns.forEach((turn, i) => add(id + '.' + (i + 1), area, context, turn.goal,
        turn.owner, turn.reply, turn.tip, turn.alternatives))
      add(id + '.end', area + ' closing', context, mission.objective, mission.goodbye)
    }
    originals.forEach((mission, i) => scene(mission, i))
    const papers = storyPapers(course)
    cityRoute.slice(0, storyCount).forEach((index, position) => {
      scene(storyMission(course, index), index, position + 1)
      const paper = papers[index]
      paper?.lines.forEach((line, i) => add('paper.' + (index + 1) + '.' + (i + 1),
        'Paper', paper.title, line.question ?? paper.question, line))
    })
    for (const [mode, title] of Object.entries(kiliModes)) {
      kiliCues(course, mode).forEach((cue, i) => add('kili.' + mode + '.' + (i + 1), 'Kili',
        title, 'Default turn ' + (i + 1), cue.line, cue.example, cue.note))
    }
    const market = kiliCues(course, 'free', ['market'])
    market.slice(1).forEach((cue, i) => add('market.' + (i + 2), 'Kili market',
      'Free Talk after visiting the market', 'Follow-up ' + (i + 1), cue.line, cue.example, cue.note))
    const film = shortFilm(course)
    film.frames.forEach((frame, i) => {
      const check = film.checks.find(([position]) => position === i)
      add('film.' + (i + 1), 'Cinema', film.title + ' · ' + frame.speaker,
        check ? check[1] + ' — ' + check[2] : 'Subtitle', frame)
    })
    if (course === 'gu') {
      const { default: district } = await load('src/world/regions/ahmedabad')
      const [en, native] = district.labels.find(([name]) => name === 'MEDICINES')
      add('sign.medicines', 'Sign', destinations.gu.city, 'Shop sign', { native, en, roman: '' })
    }
    assert.equal(new Set(rows.map(row => row[0])).size, rows.length)
    assert.equal(rows.filter(row => row[1] === 'Card').length, 40)
    assert.equal(rows.filter(row => row[1] === 'Original closing').length, 8)
    assert.equal(rows.filter(row => row[1] === 'Story closing').length, 6)
    assert.ok(rows.some(row => row[4]))
    sheets.set(course, rows)
  }
  assert.equal(sheets.size, 10)
  assert.equal(codes.size, 8, 'Every U item needs a matching review row')
  if (create) await mkdir(directory, { recursive: true })
  for (const [course, rows] of sheets) {
    const result = await save(course, rows)
    console.log(course, rows.length, 'rows,', rows.filter(row => row[4]).length, 'flagged,', result)
    if (result.startsWith('differs')) process.exitCode = 1
  }
} finally {
  await server.close()
}
