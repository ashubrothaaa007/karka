import { hasUtterance, wrongScript } from '../../supabase/functions/tea/contract'
import { storyMission, storyPapers } from '../../supabase/functions/tea/story'
import type { Course } from '../data/destinations'
import type { Game } from './game'

export type Food = 'dosa' | 'appam' | 'samosa' | 'biscuit' | 'idli' | 'shingara' | 'vada' | 'khaman' |
  'kulcha' | 'bara' | 'tea' | 'coffee' | 'mango' | 'banana'
type Menu = {
  dish: Food
  numbers: [string, string, string]
  names: [string, string, string, string]
  breakfast: [string, string]
  fruit: [string, string]
  join: string
}
// Small spoken menus. Each group includes native and Romanised ways to order.
// A strict vocabulary keeps an unknown or negated sentence from serving food.
const menus: Record<Course, Menu> = {
  ta: {
    dish: 'dosa',
    numbers: ['ஒரு|ஒன்று|ஒன்னு|oru|ondru|onnu', 'இரண்டு|ரெண்டு|irandu|rendu', 'மூன்று|மூணு|moonu|moondru'],
    names: ['தோசை|தோசையும்|தோசைகள்|dosai|dosaiyum|dosa', 'டீ|டீயும்|தேநீர்|tee|tea|teeyum',
      'மாம்பழம்|மாம்பழமும்|maambazham|maambazhamum', 'வாழைப்பழம்|வாழைப்பழமும்|வாழைப்பழங்கள்|vaazhaipazham|vaazhaipazhamum'],
    breakfast: ['எனக்கு இரண்டு தோசையும் ஒரு டீயும் வேண்டும்.', 'Enakku irandu dosaiyum oru teeyum vendum.'],
    fruit: ['ஒரு மாம்பழம், ரெண்டு வாழைப்பழம் கொடுங்க.', 'Oru maambazham, rendu vaazhaipazham kodunga.'],
    join: 'எனக்கு வேண்டும் வேணும் கொடுங்க குடுங்க கொடுங்கள் மற்றும் அண்ணா enakku vendum venum kodunga kudunga kodungal matrum anna',
  },
  ml: {
    dish: 'appam',
    numbers: ['ഒരു|ഒന്ന്|oru|onnu', 'രണ്ട്|രണ്ടു|randu', 'മൂന്ന്|മൂന്നു|moonnu'],
    names: ['അപ്പം|അപ്പവും|appam|appavum', 'ചായ|ചായയും|chaaya|chaayayum', 'മാങ്ങ|മാങ്ങയും|maanga|maangayum', 'പഴം|പഴവും|വാഴപ്പഴം|pazham|pazhavum|vaazhappazham'],
    breakfast: ['രണ്ട് അപ്പവും ഒരു ചായയും തരാമോ?', 'Randu appavum oru chaayayum tharaamo?'],
    fruit: ['ഒരു മാങ്ങയും രണ്ട് പഴവും വേണം.', 'Oru maangayum randu pazhavum venam.'],
    join: 'എനിക്ക് വേണം തരാമോ തരൂ enikku venam tharaamo tharoo',
  },
  hi: {
    dish: 'samosa',
    numbers: ['एक|ek', 'दो|do', 'तीन|teen'],
    names: ['समोसे|समोसा|samose|samosa', 'चाय|chaay|chai', 'आम|aam', 'केले|केला|kele|kela'],
    breakfast: ['दो समोसे और एक चाय दीजिए।', 'Do samose aur ek chaay deejiye.'],
    fruit: ['एक आम और दो केले देना।', 'Ek aam aur do kele dena.'],
    join: 'और मुझे दीजिए दीजिये देना चाहिए कप aur mujhe deejiye dijiye dena chahiye cup',
  },
  te: {
    dish: 'biscuit',
    numbers: ['ఒక|ఒక్క|oka|okka', 'రెండు|rendu', 'మూడు|moodu'],
    names: ['ఉస్మానియా బిస్కెట్లు|బిస్కెట్లు|osmania bisketlu|usmaaniya bisketlu|bisketlu', 'చాయ్|టీ|chaay|chai|tee',
      'మామిడి పండు|మామిడిపండు|maamidi pandu', 'అరటిపండ్లు|అరటి పండ్లు|aratipandlu'],
    breakfast: ['రెండు ఉస్మానియా బిస్కెట్లు, ఒక చాయ్ ఇవ్వండి.', 'Rendu Osmania bisketlu, oka chaay ivvandi.'],
    fruit: ['ఒక మామిడి పండు, రెండు అరటిపండ్లు కావాలి.', 'Oka maamidi pandu, rendu aratipandlu kaavaali.'],
    join: 'నాకు ఇవ్వండి కావాలి ఇంకా మరియు naaku ivvandi kaavaali inkaa mariyu',
  },
  kn: {
    dish: 'idli',
    numbers: ['ಒಂದು|ondu', 'ಎರಡು|eradu', 'ಮೂರು|mooru'],
    names: ['ಇಡ್ಲಿ|ಇಡ್ಲಿಗಳು|idli|idly', 'ಫಿಲ್ಟರ್ ಕಾಫಿ|ಕಾಫಿ|filter kaafi|kaafi|coffee',
      'ಮಾವಿನ ಹಣ್ಣು|ಮಾವಿನಹಣ್ಣು|maavina hannu', 'ಬಾಳೆಹಣ್ಣು|ಬಾಳೆ ಹಣ್ಣು|baalehannu'],
    breakfast: ['ಎರಡು ಇಡ್ಲಿ, ಒಂದು ಫಿಲ್ಟರ್ ಕಾಫಿ ಕೊಡಿ.', 'Eradu idli, ondu filter kaafi kodi.'],
    fruit: ['ಒಂದು ಮಾವಿನ ಹಣ್ಣು, ಎರಡು ಬಾಳೆಹಣ್ಣು ಕೊಡಿ.', 'Ondu maavina hannu, eradu baalehannu kodi.'],
    join: 'ಮತ್ತು ನನಗೆ ಕೊಡಿ ಬೇಕು mattu nanage kodi beku',
  },
  bn: {
    dish: 'shingara',
    numbers: ['এক|একটা|ek|ekta', 'দুই|দুটো|দুটি|dui|duto|duti', 'তিন|তিনটে|tin|tinte'],
    names: ['সিঙাড়া|সিঙ্গাড়া|shingara|singara', 'ভাঁড় চা|চা|bhaanr cha|bhaar cha|cha', 'আম|aam', 'কলা|kola'],
    breakfast: ['দুটো সিঙাড়া আর এক ভাঁড় চা দিন।', 'Duto shingara aar ek bhaanr cha din.'],
    fruit: ['একটা আম আর দুটো কলা দিন।', 'Ekta aam aar duto kola din.'],
    join: 'আর ও দিন আমার চাই কাপ aar o din amar chai cup',
  },
  mr: {
    dish: 'vada',
    numbers: ['एक|ek', 'दोन|don', 'तीन|teen'],
    names: ['वडा पाव|वडापाव|vada paav|vadapav', 'कटिंग चहा|चहा|cutting chahaa|chahaa',
      'आंबा|aamba', 'केळी|केळं|keli'],
    breakfast: ['दोन वडा पाव आणि एक कटिंग चहा द्या.', 'Don vada paav aani ek cutting chahaa dya.'],
    fruit: ['एक आंबा आणि दोन केळी द्या.', 'Ek aamba aani don keli dya.'],
    join: 'मला आणि द्या हवे mala aani dya have',
  },
  gu: {
    dish: 'khaman',
    numbers: ['એક|ek', 'બે|be', 'ત્રણ|tran'],
    names: ['પ્લેટ ખમણ|ખમણ|plate khaman|khaman', 'ચા|chaa', 'કેરી|keri', 'કેળાં|કેળા|kelaa'],
    breakfast: ['બે પ્લેટ ખમણ અને એક ચા આપજો.', 'Be plate khaman ane ek chaa aapjo.'],
    fruit: ['એક કેરી અને બે કેળાં આપજો.', 'Ek keri ane be kelaa aapjo.'],
    join: 'મને અને આપજો આપો mane ane aapjo aapo',
  },
  pa: {
    dish: 'kulcha',
    numbers: ['ਇੱਕ|ਇਕ|ikk|ik', 'ਦੋ|do', 'ਤਿੰਨ|tinn'],
    names: ['ਕੁਲਚੇ|ਕੁਲਚਾ|kulche|kulcha', 'ਚਾਹ|chaah|cha', 'ਅੰਬ|amb', 'ਕੇਲੇ|ਕੇਲਾ|kele|kela'],
    breakfast: ['ਦੋ ਕੁਲਚੇ ਤੇ ਇੱਕ ਚਾਹ ਦਿਓ ਜੀ।', 'Do kulche te ikk chaah dio ji.'],
    fruit: ['ਇੱਕ ਅੰਬ ਤੇ ਦੋ ਕੇਲੇ ਦਿਓ ਜੀ।', 'Ikk amb te do kele dio ji.'],
    join: 'ਮੈਨੂੰ ਤੇ ਅਤੇ ਦਿਓ ਦੇਵੋ ਜੀ mainu te ate dio devo ji',
  },
  od: {
    dish: 'bara',
    numbers: ['ଏକ|ଗୋଟିଏ|ଗୋଟେ|eka|gotie|gote', 'ଦୁଇଟି|ଦୁଇ|duiti|dui', 'ତିନିଟି|ତିନି|tiniti|tini'],
    names: ['ବରା|baraa', 'କପ୍ ଚା|ଚା|kap chaa|chaa', 'ଆମ୍ବ|aamba', 'କଦଳୀ|kadali'],
    breakfast: ['ଦୁଇଟି ବରା ଆଉ ଗୋଟିଏ କପ୍ ଚା ଦିଅନ୍ତୁ।', 'Duiti baraa aau gotie kap chaa diantu.'],
    fruit: ['ଗୋଟିଏ ଆମ୍ବ ଆଉ ଦୁଇଟି କଦଳୀ ଦିଅନ୍ତୁ।', 'Gotie aamba aau duiti kadali diantu.'],
    join: 'ମୋତେ ଆଉ ଓ ଦିଅନ୍ତୁ mote aau o diantu',
  },
}

const names: Record<Food, string> = {
  dosa: 'dosas', appam: 'appams', samosa: 'samosas', biscuit: 'Osmania biscuits', idli: 'idlis',
  shingara: 'shingaras', vada: 'vada pavs', khaman: 'plates of khaman', kulcha: 'kulchas',
  bara: 'lentil fritters', tea: 'tea', coffee: 'filter coffee', mango: 'mango', banana: 'bananas',
}
export function magicOrder(course: Course, fruit: boolean) {
  const menu = menus[course]
  const foods: Food[] = fruit ? ['mango', 'banana'] : [menu.dish, course === 'kn' ? 'coffee' : 'tea']
  const goal = fruit ? [1, 2] : [2, 1]
  const [native, roman] = fruit ? menu.fruit : menu.breakfast
  const terms = menu.names.slice(fruit ? 2 : 0, fruit ? 4 : 2)
  return {
    foods, goal, native, roman, terms,
    request: foods.map((f, i) => goal[i] + ' ' + names[f]).join(' and '),
    guide: foods.map((f, i) => terms[i].split('|')[0] + ' · ' + names[f]).join('   /   '),
  }
}

const clean = (s: string) => s.normalize().toLowerCase().replace(/[\u200b-\u200d]/gu, '')
  .replace(/[.,!?।…]+/gu, ' ').replace(/(a|e|o)\1+/g, '$1').trim().replace(/\s+/g, ' ')
const variants = (s: string) => s.split('|').map(clean)
const digits = ['1१১੧૧୧௧౧೧൧', '2२২੨૨୨௨౨೨൨', '3३৩੩૩୩௩౩೩൩']

// Read two quantities independently. Fail closed on duplicate items, missing
// counts, negation, unknown instructions and unsupported quantities.
export function interpretOrder(course: Course, fruit: boolean, text: string) {
  if (!hasUtterance(text) || wrongScript(text, course)) return
  const menu = menus[course]
  const { terms, goal } = magicOrder(course, fruit)
  const words = clean(text).split(' ')
  const items = terms.map(variants)
  const numbers = menu.numbers.map(variants)
  const polite = new Set(clean(menu.join).split(' '))
  const amounts = [0, 0]
  while (words.length) {
    const token = words.shift()!
    if (polite.has(token)) continue
    const n = numbers.findIndex((list, i) => list.includes(token) || (token.length === 1 && digits[i].includes(token))) + 1
    if (!n) return
    const rest = words.join(' ') + ' '
    const index = items.findIndex(list => list.some(item => rest.startsWith(item + ' ')))
    if (index < 0 || amounts[index]) return
    const match = items[index].find(item => rest.startsWith(item + ' '))!
    words.splice(0, match.split(' ').length)
    amounts[index] = n
  }
  if (!amounts.some(Boolean)) return
  return { amounts, correct: amounts.every((n, i) => n === goal[i]) }
}

export function crystal(course: Course, difficulty: Game['difficulty'], round: number) {
  const mission = (difficulty === 'Beginner' ? [0, 3] : difficulty === 'Guided' ? [2, 5] : [1, 5])[round]
  const step = difficulty === 'Immersive' ? (round ? 3 : 1) : 0
  const scene = storyMission(course, mission)
  return { mission, step, turn: scene.turns[step], place: scene.place }
}

// Each question is tied to one printed, reviewed line. Never grade machine
// translations or arbitrary OCR output. Local steps work without a scan.
export function detectiveClue(course: Course, round: number) {
  const rows = storyPapers(course)[3]!.lines
  const row = [0, rows.length - 1, rows.length - 2][round]
  const line = rows[row]
  const fare = line.meaning.match(/₹(\d+)/)
  const times = line.meaning.match(/\d+:\d\d/g)
  let question = round ? 'What does the highlighted line tell Kili?' : 'Where is the bus going?'
  let correct = line.meaning
  let others = round ? ['No stops on this route', 'Tickets sold out'] : ['Market Square', 'Central Library']
  if (fare) {
    question = 'How much should Kili pay for one ticket?'
    correct = fare[0]
    others = ['₹' + (+fare[1] + 5), '₹' + (+fare[1] - 5)]
  } else if (times) {
    question = 'When does the first bus leave?'
    correct = times[0]
    const [h, m] = correct.split(':').map(Number)
    others = [h + 1 + ':' + String(m).padStart(2, '0'), h + ':' + ((m + 10) % 60).toString().padStart(2, '0')]
  }
  const choices = [...others]
  choices.splice((line.native.length + round) % 3, 0, correct)
  return { row, line, question, correct, choices }
}
