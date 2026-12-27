import type { Course } from '../../supabase/functions/tea/languages.ts'
import { missionsFor, type Turn } from '../../supabase/functions/tea/missions.ts'
import { storyMission, storyOrder, storyPapers } from '../../supabase/functions/tea/story.ts'

export type CityActivity = 'auto' | 'order' | 'bridge' | 'catch' | 'cinema'
export type Picture = 'bus' | 'drink' | 'water' | 'snack' | 'apple' | 'orange'
export type Answer = { label: string; picture?: Picture; count?: number }
export type ScriptLine = { native: string; roman: string; meaning: string }
export type CityRound = {
  prompt: string
  // Only authored options determine the answer. Shuffle a copy for display.
  answers: Answer[]
  clue: string
  example: ScriptLine
  turn?: Turn
}

type Words = {
  bus: [string, string]
  numbers: [string, string, string]
  otherSugar: [string, string]
  fruit: [string, string]
  snackRequest: [string, string]
  snackCount: number
}

// Use the same local snack, quantity and preference as the customer's slip.
// The two sugar distractors exclude that city's correct preference.
export const cityWords: Record<Course, Words> = {
  ta: {
    bus: ['பேருந்து', 'Perundhu'], numbers: ['ஒன்று', 'இரண்டு', 'மூன்று'],
    otherSugar: ['குறைந்த சர்க்கரை', 'அதிக சர்க்கரை'], fruit: ['ஆப்பிள்', 'ஆரஞ்சு'],
    snackRequest: ['ஒரு பாக்கெட் பிஸ்கட் கொடுங்க.', 'Oru paakket biskat kodunga.'], snackCount: 1,
  },
  ml: {
    bus: ['ബസ്', 'Bas'], numbers: ['ഒന്ന്', 'രണ്ട്', 'മൂന്ന്'],
    otherSugar: ['മധുരം വേണ്ട', 'മധുരം കൂടുതൽ'], fruit: ['ആപ്പിൾ', 'ഓറഞ്ച്'],
    snackRequest: ['രണ്ട് പഴംപൊരി തരാമോ?', 'Randu pazhampori tharaamo?'], snackCount: 2,
  },
  hi: {
    bus: ['बस', 'Bas'], numbers: ['एक', 'दो', 'तीन'],
    otherSugar: ['बिना चीनी', 'ज़्यादा चीनी'], fruit: ['सेब', 'संतरा'],
    snackRequest: ['दो समोसे दीजिए।', 'Do samose deejiye.'], snackCount: 2,
  },
  te: {
    bus: ['బస్సు', 'Bassu'], numbers: ['ఒకటి', 'రెండు', 'మూడు'],
    otherSugar: ['చక్కెర లేకుండా', 'చక్కెర ఎక్కువ'], fruit: ['ఆపిల్', 'నారింజ'],
    snackRequest: ['నాలుగు ఉస్మానియా బిస్కెట్లు ఇవ్వండి.', 'Naalugu Usmaaniya bisketlu ivvandi.'], snackCount: 4,
  },
  kn: {
    bus: ['ಬಸ್', 'Bas'], numbers: ['ಒಂದು', 'ಎರಡು', 'ಮೂರು'],
    otherSugar: ['ಕಡಿಮೆ ಸಕ್ಕರೆ', 'ಹೆಚ್ಚು ಸಕ್ಕರೆ'], fruit: ['ಸೇಬು', 'ಕಿತ್ತಳೆ'],
    snackRequest: ['ಎರಡು ಕೋಡುಬಳೆ ಕೊಡಿ.', 'Eradu kodubale kodi.'], snackCount: 2,
  },
  bn: {
    bus: ['বাস', 'Baas'], numbers: ['এক', 'দুই', 'তিন'],
    otherSugar: ['কম চিনি', 'বেশি চিনি'], fruit: ['আপেল', 'কমলা'],
    snackRequest: ['দুটো সিঙাড়া দিন।', 'Duto shingara din.'], snackCount: 2,
  },
  mr: {
    bus: ['बस', 'Bas'], numbers: ['एक', 'दोन', 'तीन'],
    otherSugar: ['साखरेशिवाय', 'जास्त साखर'], fruit: ['सफरचंद', 'संत्रे'],
    snackRequest: ['एक बन मस्का द्या.', 'Ek ban maska dyaa.'], snackCount: 1,
  },
  gu: {
    bus: ['બસ', 'Bas'], numbers: ['એક', 'બે', 'ત્રણ'],
    otherSugar: ['ઓછી ખાંડ', 'વધારે ખાંડ'], fruit: ['સફરજન', 'નારંગી'],
    snackRequest: ['એક પ્લેટ ખમણ આપજો.', 'Ek plate khaman aapjo.'], snackCount: 1,
  },
  pa: {
    bus: ['ਬੱਸ', 'Bass'], numbers: ['ਇੱਕ', 'ਦੋ', 'ਤਿੰਨ'],
    otherSugar: ['ਬਿਨਾਂ ਖੰਡ', 'ਵੱਧ ਖੰਡ'], fruit: ['ਸੇਬ', 'ਸੰਤਰਾ'],
    snackRequest: ['ਤਿੰਨ ਮੱਠੀਆਂ ਦਿਓ ਜੀ।', 'Tinn matthiyaan dio ji.'], snackCount: 3,
  },
  od: {
    bus: ['ବସ୍', 'Bas'], numbers: ['ଏକ', 'ଦୁଇ', 'ତିନି'],
    otherSugar: ['କମ୍ ଚିନି', 'ଅଧିକ ଚିନି'], fruit: ['ସେଓ', 'କମଳା'],
    snackRequest: ['ଦୁଇଟି ବରା ଦିଅନ୍ତୁ।', 'Duiti baraa diantu.'], snackCount: 2,
  },
}

type Check = [frame: number, question: string, correct: string, other: string, another: string]
type ShortFilm = {
  title: string
  scene: string
  prop: 'tea' | 'ticket' | 'arrow' | 'bangles' | 'flowers' | 'ride' | 'meal'
  mission: number
  story?: boolean
  checks: [Check, Check, Check]
}

// Each comprehension check points to the exact line that supports its answer.
// Kili plays the learner's part in the city's published conversation.
const films: Record<Course, ShortFilm> = {
  ta: {
    title: 'Tea for the early shift', mission: 0, story: true, prop: 'tea',
    scene: 'Mani has found a breakfast slip. Can Kili get the order right before the crew arrives?',
    checks: [
      [1, 'How many teas did Kili order?', 'Two', 'Three', 'One'],
      [3, 'How sweet should they be?', 'No sugar', 'Extra sugar', 'A little sugar'],
      [4, 'What came with the teas?', 'A packet of biscuits', 'A bun', 'Two bananas'],
    ],
  },
  ml: {
    title: 'The bus by the jetty', mission: 3, story: true, prop: 'ticket',
    scene: 'A bus pulls up beside the jetty. Kili has just enough change for a trip across town.',
    checks: [
      [1, 'Where is Kili heading?', 'Fort Kochi', 'Thrissur', 'Munnar'],
      [3, 'How many tickets does Kili ask for?', 'One', 'Two', 'Three'],
      [5, 'How much does Kili pay?', '₹20', '₹30', '₹10'],
    ],
  },
  hi: {
    title: 'The right exit', mission: 4, prop: 'arrow',
    scene: 'The metro station has so many exits! Kili needs Neha’s help to find the way out.',
    checks: [
      [1, 'Where is Kili going?', 'The market', 'The park', 'The library'],
      [2, 'Which gate does Neha recommend?', 'Gate two', 'Gate one', 'Gate three'],
      [4, 'What comes after the stairs?', 'Turn left', 'Turn right', 'Go down the ramp'],
    ],
  },
  te: {
    title: 'A gift from Laad Bazaar', mission: 2, story: true, prop: 'bangles',
    scene: 'Kili wants to surprise a friend. Lakshmi has a whole rainbow of bangles to choose from.',
    checks: [
      [1, 'Which colour does Kili want?', 'Green', 'Red', 'Blue'],
      [4, 'How much is a pair?', '₹60', '₹30', '₹90'],
      [5, 'How many pairs does Kili buy?', 'One', 'Two', 'Three'],
    ],
  },
  kn: {
    title: 'Flowers at first light', mission: 2, story: true, prop: 'flowers',
    scene: 'A sweet scent leads Kili to Shobha’s stall. The garlands are measured by hand.',
    checks: [
      [1, 'Which flowers does Kili ask for?', 'Jasmine', 'Roses', 'Marigolds'],
      [3, 'How are the flowers measured?', 'By forearm length', 'By weight', 'By the dozen'],
      [6, 'What does Kili owe Shobha?', '₹60', '₹30', '₹90'],
    ],
  },
  bn: {
    title: 'A short walk for a book', mission: 4, prop: 'arrow',
    scene: 'Kili wants to explore the bookshops. At the tram stop, Rina knows a shortcut on foot.',
    checks: [
      [1, 'Which street does Kili ask about?', 'College Street', 'Park Street', 'The Strand'],
      [2, 'After going straight, which way should Kili turn?', 'Right', 'Left', 'Back'],
      [6, 'How long is the walk?', 'Five minutes', 'Ten minutes', 'Half an hour'],
    ],
  },
  mr: {
    title: 'A change at Churchgate', mission: 4, prop: 'ticket',
    scene: 'A train is about to leave. Kili checks with Aarti before jumping aboard.',
    checks: [
      [1, 'Which train does Kili ask about?', 'The Borivali local', 'The airport express', 'The Pune train'],
      [2, 'Which platform does Aarti name?', 'Platform two', 'Platform three', 'Platform one'],
      [6, 'When does the next local leave?', 'In ten minutes', 'In five minutes', 'In an hour'],
    ],
  },
  gu: {
    title: 'The ride to Manek Chowk', mission: 1, story: true, prop: 'ride',
    scene: 'Kili is meeting friends for tea. Can Paresh and Kili agree on a fare?',
    checks: [
      [1, 'Which shop is Kili going to?', 'A tea stall', 'A sweet shop', 'A kite shop'],
      [2, 'What fare does Paresh first quote?', '₹100', '₹80', '₹60'],
      [4, 'What fare do they agree on?', '₹80', '₹100', '₹70'],
    ],
  },
  pa: {
    title: 'A pause at the dhaba', mission: 5, prop: 'meal',
    scene: 'After a long walk, Kili finds a table at Baljit’s dhaba and orders a local favourite.',
    checks: [
      [1, 'What does Kili order first?', 'Amritsari kulcha', 'Rice', 'A sandwich'],
      [3, 'What goes with the bread?', 'Chickpeas', 'Potatoes', 'Spinach'],
      [5, 'Which drink does Kili choose?', 'Sweet lassi', 'Salted lassi', 'Tea'],
    ],
  },
  od: {
    title: 'A cool lunch', mission: 5, prop: 'meal',
    scene: 'It’s a warm afternoon in Bhubaneswar. Kili hopes Prakash has a refreshing rice dish left.',
    checks: [
      [1, 'Which dish does Kili ask about?', 'Pakhala', 'Biryani', 'Dosa'],
      [3, 'What does Kili want with it?', 'Dalma', 'Pickles', 'Chutney'],
      [5, 'What else does Kili ask for?', 'A glass of water', 'A cup of tea', 'A mango'],
    ],
  },
}

function scriptLine({ ml, roman, en }: Turn['reply']): ScriptLine {
  return { native: ml, roman, meaning: en }
}

export function shortFilm(course: Course) {
  const film = films[course]
  const scene = film.story ? storyMission(course, film.mission) : missionsFor(course)[film.mission]
  const npc = scene.npc
  const frames = scene.turns.flatMap(turn => [
    { speaker: npc, ...scriptLine(turn.owner) },
    { speaker: 'Kili', ...scriptLine(turn.reply) },
  ])
  frames.push({ speaker: npc, ...scriptLine(scene.goodbye) })
  return { ...film, frames, place: scene.place, npc }
}

const options = (labels: string[]) => labels.map(label => ({ label }))
const countNames = ['', 'One', 'Two', 'Three', 'Four']

export function cityRounds(course: Course, id: CityActivity): CityRound[] {
  if (id === 'cinema') {
    const { frames, checks } = shortFilm(course)
    return checks.map(([frame, prompt, ...labels]) => ({
      prompt, answers: options(labels), example: frames[frame],
      clue: 'Remember what ' + frames[frame].speaker + ' said in scene ' + (frame + 1) + '.',
    }))
  }
  if (id === 'auto' || id === 'bridge') {
    const turns = storyMission(course, id === 'auto' ? 1 : 3).turns.slice(0, 3)
    return turns.map(turn => ({
      prompt: id === 'auto' ? turn.goal : turn.reply.en,
      answers: options([turn, ...turns.filter(t => t !== turn)].map(t => t.reply.ml)),
      clue: turn.tip, turn, example: scriptLine(turn.reply),
    }))
  }
  const { numbers, otherSugar, fruit, bus, snackRequest, snackCount } = cityWords[course]
  const { quantity } = storyOrder(course)
  const [drink, sugar, snack] = storyPapers(course)[4]!.lines
  if (id === 'order') {
    const prompts = ['How many cups belong on the tray?', 'How much sugar should go in?', 'Which snack belongs on the tray?']
    const count = numbers[quantity - 1]
    const trays = [[count, ...numbers.filter(n => n !== count)], [sugar.native, ...otherSugar], [snack.native, ...fruit]]
    return storyMission(course, 4).turns.map((turn, step) => ({
      prompt: prompts[step], answers: options(trays[step]), clue: turn.tip,
      example: [drink, sugar, snack][step],
    }))
  }
  const cups = [quantity, ...[2, 3, 4].filter(n => n !== quantity)]
  const fruitLabel = (name: string) => countNames[snackCount] + ' ' + name + (snackCount === 1 ? '' : 's')
  return [
    {
      prompt: 'Catch the word', clue: 'Look for a way to travel.',
      example: { native: bus[0], roman: bus[1], meaning: 'Bus' },
      answers: [{ label: 'Bus', picture: 'bus' }, { label: 'Water', picture: 'water' },
        { label: course === 'kn' ? 'Coffee' : 'Tea', picture: 'drink' }],
    },
    {
      prompt: 'Count the drinks', clue: 'The first word tells you how many cups.', example: drink,
      answers: cups.map(count => ({
        label: drink.meaning.replace(/^\S+/, countNames[count]), picture: 'drink', count,
      })),
    },
    {
      prompt: 'Follow Kili’s request', clue: 'Kili is asking for a prepared snack.',
      example: { native: snackRequest[0], roman: snackRequest[1], meaning: snack.meaning + ', please.' },
      answers: [{ label: snack.meaning, picture: 'snack', count: snackCount },
        { label: fruitLabel('apple'), picture: 'apple', count: snackCount },
        { label: fruitLabel('orange'), picture: 'orange', count: snackCount }],
    },
  ]
}
