export type Language = 'en' | 'ta'

type Line = {
  ml: string
  roman: string
  en: string
  ta: string
}

type Turn = {
  goal: string
  owner: Line
  reply: Line
  alternatives: string[]
  tip: string
}

export const tea: Turn[] = [
  {
    goal: 'Greet the shopkeeper and order one tea',
    owner: { ml: 'നമസ്കാരം! എന്താ വേണ്ടത്?', roman: 'Namaskaaram! Enthaa vendathu?', en: 'Hello! What would you like?', ta: 'வணக்கம்! என்ன வேண்டும்?' },
    reply: { ml: 'നമസ്കാരം! ഒരു ചായ തരാമോ?', roman: 'Namaskaaram! Oru chaaya tharaamo?', en: 'Hello! Could I have one tea?', ta: 'வணக்கம்! ஒரு டீ தர முடியுமா?' },
    alternatives: ['oru chaaya', 'oru chaya', 'oru chaaya venam', 'enikku oru chaaya tharaamo', 'ഒരു ചായ', 'ഒരു ചായ വേണം', 'എനിക്ക് ഒരു ചായ തരാമോ'],
    tip: 'Adding “tharaamo?” turns an order into a polite request.',
  },
  {
    goal: 'Ask for less sugar',
    owner: { ml: 'പഞ്ചസാര എത്ര വേണം?', roman: 'Panchasaara ethra venam?', en: 'How much sugar would you like?', ta: 'எவ்வளவு சர்க்கரை வேண்டும்?' },
    reply: { ml: 'പഞ്ചസാര കുറച്ച് മതി.', roman: 'Panchasaara kurachu mathi.', en: 'Just a little sugar, please.', ta: 'சர்க்கரை கொஞ்சம் போதும்.' },
    alternatives: ['panchasara kurachu mathi', 'kurachu mathi', 'കുറച്ച് മതി', 'പഞ്ചസാര കുറച്ചു മതി'],
    tip: '“Kurachu” means a little. “Mathi” means enough.',
  },
  {
    goal: 'Ask how much the tea costs',
    owner: { ml: 'ഇതാ ചായ.', roman: 'Ithaa chaaya.', en: 'Here is your tea.', ta: 'இதோ உங்கள் டீ.' },
    reply: { ml: 'എത്ര രൂപയായി?', roman: 'Ethra roopayaayi?', en: 'How much is it?', ta: 'எவ்வளவு ரூபாய்?' },
    alternatives: ['ethra roopa', 'ethra rupayaayi', 'ethrayaayi', 'എത്ര രൂപ', 'എത്രയായി'],
    tip: 'Use “ethra” to ask how much or how many.',
  },
  {
    goal: 'Thank the shopkeeper',
    owner: { ml: 'പത്ത് രൂപ.', roman: 'Pathu roopa.', en: 'Ten rupees.', ta: 'பத்து ரூபாய்.' },
    reply: { ml: 'നന്ദി!', roman: 'Nandi!', en: 'Thank you!', ta: 'நன்றி!' },
    alternatives: ['nanni', 'valare nandi', 'വളരെ നന്ദി'],
    tip: 'Say “valare nandi” for “thank you very much”.',
  },
]

function normalize(text: string) {
  return text.normalize('NFC').toLowerCase().replace(/[.!?,]/g, ' ').trim().replace(/\s+/g, ' ')
}

export function matchesReply(turn: Turn, input: string) {
  const response = normalize(input)
  return [turn.reply.ml, turn.reply.roman, ...turn.alternatives].some((phrase) =>
    [phrase, 'നമസ്കാരം ' + phrase, 'namaskaaram ' + phrase].some((form) => normalize(form) === response),
  )
}
