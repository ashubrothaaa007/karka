// Each example is taken from its actual turn. Indexing the speaker too lets
// learners hear words used by a vendor or conductor before replying.
type Entry = [native: string, roman: string, meaning: string, turn: number, speaker?: 'owner' | 'reply']
type Lesson = [title: string, rehearsalTurn: number, words: Entry[]]

export const tamilVocabulary: Lesson[] = [
  ['At the tea stall', 0, [
    ['டீ', 'tea', 'tea', 0],
    ['சர்க்கரை', 'sarkkarai', 'sugar', 1],
    ['கொஞ்சம்', 'konjam', 'a little', 1],
    ['எவ்வளவு', 'evvalavu', 'how much', 2],
    ['நன்றி', 'nandri', 'thank you', 3],
  ]],
  ['Negotiating a fare', 1, [
    ['சென்ட்ரல்', 'Central', 'Central station', 0],
    ['போக', 'poga', 'to go', 0],
    ['ரூபாய்', 'roobaai', 'rupees', 1, 'owner'],
    ['நேரம்', 'neram', 'time', 2],
    ['போலாம்', 'polaam', 'let’s go', 3],
  ]],
  ['Weighing vegetables', 0, [
    ['தக்காளி', 'thakkaali', 'tomato', 0],
    ['கிலோ', 'kilo', 'kilogram', 0],
    ['அரை', 'arai', 'half', 1],
    ['கொத்தமல்லி', 'koththamalli', 'coriander', 2, 'owner'],
    ['கட்டு', 'kattu', 'bunch', 2],
  ]],
  ['A bus to the beach', 0, [
    ['எந்த', 'endha', 'which', 0],
    ['பஸ்', 'bus', 'bus', 0],
    ['டிக்கெட்', 'ticket', 'ticket', 1],
    ['நிறுத்தம்', 'niruththam', 'stop', 2, 'owner'],
    ['சொல்லுங்க', 'sollunga', 'please tell me', 2],
  ]],
  ['Finding a platform', 1, [
    ['ரயில்', 'rayil', 'train', 0],
    ['முதல்', 'mudhal', 'first', 1],
    ['நடைமேடை', 'nadaimedai', 'platform', 1],
    ['எங்க', 'enga', 'where', 1],
    ['இடது', 'idadhu', 'left', 2],
  ]],
  ['Breakfast & filter coffee', 0, [
    ['இட்லி', 'idli', 'steamed rice cake', 0, 'owner'],
    ['தோசை', 'dosai', 'rice and lentil crêpe', 0],
    ['சட்னி', 'chatni', 'chutney', 1],
    ['சாம்பார்', 'saambaar', 'lentil and vegetable stew', 1, 'owner'],
    ['காபி', 'kaapi', 'coffee', 2],
  ]],
  ['Snacks at Marina', 1, [
    ['சுண்டல்', 'sundal', 'seasoned legumes', 0],
    ['பொட்டலம்', 'pottalam', 'packet', 0],
    ['கொடுங்க', 'kodunga', 'please give', 0],
    ['மாங்காய்', 'maangaai', 'raw mango', 1],
    ['வேண்டாம்', 'vendaam', 'don’t want', 1],
  ]],
  ['Choosing a storybook', 0, [
    ['வணக்கம்', 'vanakkam', 'hello', 0, 'owner'],
    ['புத்தகம்', 'puththagam', 'book', 0],
    ['இருக்கா', 'irukkaa', 'do you have?', 0],
    ['படங்கள்', 'padangal', 'pictures', 1, 'owner'],
    ['இதை', 'idhai', 'this one', 1],
  ]],
]
