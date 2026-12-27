import type { Course } from './destinations'
import { missionsFor } from './missions'
import { tamilVocabulary } from './tamilVocabulary'

type Entry = [string, string, string, string, number, ('owner' | 'reply')?]

function unit(mission: number, title: string, phrase: number, entries: Entry[], course: Course = 'ml') {
  const turns = missionsFor(course)[mission].turns
  return {
    mission, title, phrase, id: (course === 'ta' ? 'chennai-' : 'kochi-') + mission,
    words: entries.map(([ml, roman, en, ta, turn, speaker = 'reply']) => ({
      id: roman, ml, roman, en, ta, mission,
      example: turns[turn][speaker],
    })),
  }
}

// The examples are the actual lines a learner encounters in the city.
export const units = [
  unit(0, 'Tea & requests', 0, [
    ['ചായ', 'chaaya', 'tea', 'தேநீர்', 0],
    ['ഒരു', 'oru', 'one', 'ஒரு', 0],
    ['പഞ്ചസാര', 'panchasaara', 'sugar', 'சர்க்கரை', 1],
    ['കുറച്ച്', 'kurachu', 'a little', 'கொஞ்சம்', 1],
    ['എത്ര', 'ethra', 'how much', 'எவ்வளவு', 2],
  ]),
  unit(1, 'Getting a ride', 1, [
    ['എങ്ങോട്ടാ', 'engottaa', 'where to', 'எங்கே', 0, 'owner'],
    ['പോകണം', 'pokanam', 'need to go', 'போக வேண்டும்', 0],
    ['രൂപ', 'roopa', 'rupees', 'ரூபாய்', 1],
    ['മതിയോ', 'mathiyo', 'is it enough?', 'போதுமா?', 1],
    ['പോകാം', 'pokaam', 'let’s go', 'போகலாம்', 3],
  ]),
  unit(2, 'Prices & quantities', 1, [
    ['വാഴപ്പഴം', 'vaazhappazham', 'banana', 'வாழைப்பழம்', 0],
    ['ഉണ്ടോ', 'undo', 'do you have?', 'இருக்கிறதா?', 0],
    ['കിലോ', 'kilo', 'kilogram', 'கிலோ', 1],
    ['വില', 'vila', 'price', 'விலை', 1],
    ['അമ്പത്', 'ambathu', 'fifty', 'ஐம்பது', 2],
  ]),
  unit(3, 'Routes & tickets', 0, [
    ['ഈ', 'ee', 'this', 'இந்த', 0],
    ['ബസ്', 'bus', 'bus', 'பேருந்து', 0],
    ['പോകുമോ', 'pokumo', 'will it go?', 'போகுமா?', 0],
    ['ടിക്കറ്റ്', 'ticket', 'ticket', 'சீட்டு', 1],
    ['ഇരുപത്', 'irupathu', 'twenty', 'இருபது', 2],
  ]),
  unit(4, 'Asking for directions', 2, [
    ['ഏത്', 'ethu', 'which', 'எந்த', 0],
    ['അവിടെ', 'avide', 'there', 'அங்கே', 1],
    ['എങ്ങനെ', 'engane', 'how', 'எப்படி', 1],
    ['പാലം', 'paalam', 'bridge', 'பாலம்', 2],
    ['രണ്ടാം', 'randaam', 'second', 'இரண்டாவது', 2],
  ]),
  unit(5, 'Ordering lunch', 2, [
    ['ഊണ്', 'oonu', 'rice meal', 'சாப்பாடு', 0],
    ['തരൂ', 'tharoo', 'please give', 'கொடுங்கள்', 1],
    ['അവിയൽ', 'aviyal', 'mixed vegetable dish', 'அவியல்', 2],
    ['കൂടി', 'koodi', 'more', 'இன்னும்', 2],
    ['തരാമോ', 'tharaamo', 'could you give?', 'தர முடியுமா?', 2],
  ]),
  unit(6, 'Out with friends', 0, [
    ['സൂര്യാസ്തമയം', 'sooryaasthamayam', 'sunset', 'சூரிய அஸ்தமனம்', 0],
    ['എവിടെ', 'evide', 'where', 'எங்கே', 0],
    ['കാണാം', 'kaanaam', 'can see', 'பார்க்கலாம்', 0],
    ['വളരെ', 'valare', 'very much', 'மிகவும்', 1],
    ['നന്ദി', 'nandi', 'thank you', 'நன்றி', 1],
  ]),
  unit(7, 'Meeting people', 0, [
    ['ഹലോ', 'hello', 'hello', 'ஹலோ', 0, 'owner'],
    ['ഞാൻ', 'njaan', 'I', 'நான்', 0, 'owner'],
    ['നമസ്കാരം', 'namaskaaram', 'greetings', 'வணக்கம்', 0],
    ['സുഖമാണോ', 'sukhamaano', 'how are you?', 'நலமாக இருக்கிறீர்களா?', 1],
    ['സന്തോഷം', 'santhosham', 'joy', 'மகிழ்ச்சி', 1, 'owner'],
  ]),
]

export const vocabulary = units.flatMap(u => u.words)
export type Vocab = typeof vocabulary[number]

const chennai = tamilVocabulary.map(([title, phrase, words], mission) =>
  unit(mission, title, phrase, words.map(([ta, roman, en, turn, speaker]) =>
    [ta, roman, en, ta, turn, speaker]), 'ta'))

const lessons: Partial<Record<Course, typeof units>> = { ml: units, ta: chennai }
const words: Partial<Record<Course, Vocab[]>> = { ml: vocabulary, ta: chennai.flatMap(u => u.words) }

export function registerLessons(course: Course, data: typeof units) {
  lessons[course] = data
  words[course] = data.flatMap(u => u.words)
}

export function unitsFor(course: Course) {
  return lessons[course]!
}

export function vocabularyFor(course: Course) {
  return words[course]!
}

// Preserve combining marks. A short word (e.g. Telugu ఏ, Roman "e")
// must never match the middle of an unrelated word.
function phraseText(text: string) {
  return text.normalize().toLowerCase().replace(/[\u200b-\u200d]/gu, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
}

export function mentionedIn(text: string) {
  const input = ' ' + phraseText(text) + ' '
  const has = (term: string) => !!term && input.includes(' ' + term + ' ')
  return (word: Vocab) => {
    const native = phraseText(word.ml)
    if (has(native) || has(phraseText(word.roman))) return true
    // A few cards teach a stem through an inflected example. Limit extra
    // forms to that exact authored token, e.g. बाजार in बाजारात.
    const example = phraseText(word.example.ml).split(' ')
    return !example.includes(native) && example.some(t => t.startsWith(native) && has(t))
  }
}
