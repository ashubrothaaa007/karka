// Shared metadata only. The eight regional lessons and scenes load independently.
export const languages = {
  ta: {
    name: 'Tamil', native: 'தமிழ்', city: 'Chennai', local: 'சென்னை', region: 'Tamil Nadu', locale: 'ta-IN',
    script: 'Tamil', font: 'Noto Sans Tamil Variable', landmark: 'Marina Beach',
    description: 'Meet a tea master and take a bus to the sea.',
    grammar: 'Recognise colloquial verb endings and respectful -nga forms.',
    menu: ['இட்லி', 'தோசை', 'டீ'],
  },
  ml: {
    name: 'Malayalam', native: 'മലയാളം', city: 'Kochi', local: 'കൊച്ചി', region: 'Kerala', locale: 'ml-IN',
    script: 'Malayalam', font: 'Noto Sans Malayalam Variable', landmark: 'Backwaters',
    description: 'Order strong chai and follow the waterfront.',
    grammar: 'Explain question endings and polite requests with tharaamo.',
    menu: ['അപ്പം', 'പുട്ട്', 'ചായ'],
  },
  hi: {
    name: 'Hindi', native: 'हिन्दी', city: 'Delhi', local: 'दिल्ली', region: 'Delhi', locale: 'hi-IN',
    script: 'Devanagari', font: 'Noto Sans Devanagari Variable', landmark: 'India Gate',
    description: 'Find a metro entrance and try the street snacks.',
    grammar: 'Respect aap agreement, gender, postpositions and polite imperatives. Accept everyday Hindustani.',
    menu: ['पराठा', 'समोसा', 'चाय'],
  },
  te: {
    name: 'Telugu', native: 'తెలుగు', city: 'Hyderabad', local: 'హైదరాబాద్', region: 'Telangana', locale: 'te-IN',
    script: 'Telugu', font: 'Noto Sans Telugu Variable', landmark: 'Charminar',
    description: 'Share Irani chai near the old city markets.',
    grammar: 'Accept Telangana vocabulary. Explain suffixes, verb-final order and respectful -andi endings.',
    menu: ['ఇడ్లీ', 'దోసె', 'టీ'],
  },
  kn: {
    name: 'Kannada', native: 'ಕನ್ನಡ', city: 'Bengaluru', local: 'ಬೆಂಗಳೂರು', region: 'Karnataka', locale: 'kn-IN',
    script: 'Kannada', font: 'Noto Sans Kannada Variable', landmark: 'Garden city',
    description: 'Order filter coffee and explore shaded park lanes.',
    grammar: 'Explain case endings and polite -i or -ri requests. Accept Bengaluru contractions.',
    menu: ['ಇಡ್ಲಿ', 'ದೋಸೆ', 'ಕಾಫಿ'],
  },
  bn: {
    name: 'Bengali', native: 'বাংলা', city: 'Kolkata', local: 'কলকাতা', region: 'West Bengal', locale: 'bn-IN',
    script: 'Bengali', font: 'Noto Sans Bengali Variable', landmark: 'Howrah Bridge',
    description: 'Follow the tram lines to sweet shops by the river.',
    grammar: 'Accept Kolkata colloquial forms. Check pronoun and verb politeness together. Bengali verbs do not agree by gender.',
    menu: ['লুচি', 'সিঙ্গাড়া', 'চা'],
  },
  mr: {
    name: 'Marathi', native: 'मराठी', city: 'Mumbai', local: 'मुंबई', region: 'Maharashtra', locale: 'mr-IN',
    script: 'Devanagari', font: 'Noto Sans Devanagari Variable', landmark: 'Gateway of India',
    description: 'Hail a black-and-yellow cab by the waterfront.',
    grammar: 'Explain respectful tumhi forms and case markers, accepting everyday Mumbai usage and asking politely with dya.',
    menu: ['पोहे', 'वडा पाव', 'चहा'],
  },
  gu: {
    name: 'Gujarati', native: 'ગુજરાતી', city: 'Ahmedabad', local: 'અમદાવાદ', region: 'Gujarat', locale: 'gu-IN',
    script: 'Gujarati', font: 'Noto Sans Gujarati Variable', landmark: 'Sabarmati riverfront',
    description: 'Visit the old market and find a riverside snack.',
    grammar: 'Check gender and number where relevant. Accept tame, colloquial Ahmedabad speech and polite aapjo forms.',
    menu: ['ઢોકળા', 'ખમણ', 'ચા'],
  },
  pa: {
    name: 'Punjabi', native: 'ਪੰਜਾਬੀ', city: 'Amritsar', local: 'ਅੰਮ੍ਰਿਤਸਰ', region: 'Punjab', locale: 'pa-IN',
    script: 'Gurmukhi', font: 'Noto Sans Gurmukhi Variable', landmark: 'Hall Bazaar',
    description: 'Explore a colourful bazaar and order hot kulcha.',
    grammar: 'Use Gurmukhi and everyday Majhi Punjabi. Explain polite ji and respectful verb forms. Accept colloquial contractions.',
    menu: ['ਕੁਲਚਾ', 'ਪਰਾਂਠਾ', 'ਚਾਹ'],
  },
  od: {
    name: 'Odia', native: 'ଓଡ଼ିଆ', city: 'Bhubaneswar', local: 'ଭୁବନେଶ୍ୱର', region: 'Odisha', locale: 'od-IN',
    script: 'Oriya', font: 'Noto Sans Oriya Variable', landmark: 'Old Town',
    description: 'Walk past carved towers and try a local thali.',
    grammar: 'Use Odia script. Explain honorific verb endings and postpositions. Accept spoken Odia and equivalent dotted letters.',
    menu: ['ପଖାଳ', 'ଡାଲମା', 'ଚା'],
  },
} as const
export type Course = keyof typeof languages

// Keep the Unicode Script property and the installed font name separate from the name used in prose.
export function scriptName(course: Course) {
  return course === 'od' ? languages.od.name : languages[course].script
}
