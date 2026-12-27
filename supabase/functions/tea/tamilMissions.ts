import type { Line, Mission } from './missions.ts'

// Chennai dialogue uses conversational Tamil. The learner can answer in a
// more formal register too. Only the live tutor judges free-form replies.
function line(ta: string, roman: string, en: string): Line {
  return { ml: ta, ta, roman, en }
}

export const tamilMissions: Mission[] = [
  {
    title: 'A Cup of Tea', npc: 'Mani', role: 'Tea stall owner', place: 'Mani’s Tea Stall',
    personality: 'A welcoming Chennai tea master. One glass of tea is ₹10. Accept any clear sugar preference, including no sugar.',
    objective: 'Order tea, choose your sugar, ask the price and thank Mani.',
    xp: 120, coins: 50,
    turns: [
      {
        goal: 'Order one tea',
        owner: line('வணக்கம்! என்ன வேணும்?', 'Vanakkam! Enna venum?', 'Hello! What would you like?'),
        reply: line('அண்ணா, ஒரு டீ கொடுங்க.', 'Annaa, oru tea kodunga.', 'One tea, please.'),
        tip: '“Annaa” means older brother, a friendly address at the stall. “Kodunga” is polite. “Tea” is a loanword. Hold the long ee sound.',
        alternatives: ['ஒரு டீ', 'ஒரு டீ வேணும்', 'ஒரு டீ வேண்டும்', 'ஒரு டீ கொடுங்கள்', 'எனக்கு ஒரு டீ வேணும்', 'ஒரு தேநீர் கொடுங்கள்', 'எனக்கு ஒரு தேநீர் வேண்டும்', 'டீ ஒண்ணு கொடுங்க', 'oru tea', 'oru tea venum', 'enakku oru tea venum', 'oru tea kudunga', 'oru theeneer kodungal'],
      },
      {
        goal: 'Say how much sugar you want',
        owner: line('சர்க்கரை எவ்வளவு போடட்டும்?', 'Sarkkarai evvalavu podattum?', 'How much sugar shall I add?'),
        reply: line('சர்க்கரை கொஞ்சம் போதும்.', 'Sarkkarai konjam podhum.', 'Just a little sugar is enough.'),
        tip: '“Konjam” means a little. For tea without sugar, say “sarkkarai vendaam”.',
        alternatives: ['கொஞ்சம் போதும்', 'சர்க்கரை வேண்டாம்', 'சர்க்கரை வேணாம்', 'வேணாம்', 'வேண்டாம்', 'சர்க்கரை குறைவாகப் போடுங்கள்', 'கொஞ்சம் சர்க்கரை போடுங்க', 'ஒரு ஸ்பூன் போதும்', 'கொஞ்சம்', 'konjam podhum', 'konjam pothum', 'sakkarai konjam podhum', 'sarkkarai vendaam', 'sakkarai venam', 'venam', 'vendaam'],
      },
      {
        goal: 'Ask how much the tea costs',
        owner: line('இந்தாங்க, சூடான டீ!', 'Indhaanga, soodaana tea!', 'Here you go, hot tea!'),
        reply: line('எவ்வளவு ஆச்சு?', 'Evvalavu aachu?', 'How much is that?'),
        tip: 'At a counter, “evvalavu aachu?” asks for the total. You may hear the shorter “evlo?” in Chennai.',
        alternatives: ['எவ்வளவு', 'எவ்ளோ', 'எவ்ளோ ஆச்சு', 'எவ்வளவு ரூபாய்', 'டீ எவ்வளவு', 'தேநீரின் விலை என்ன', 'என்ன விலை', 'evlo', 'evlo aachu', 'evvalavu', 'evvalavu roobai', 'tea evlo'],
      },
      {
        goal: 'Thank Mani as you pay ₹10',
        owner: line('பத்து ரூபாய்.', 'Paththu roobaai.', 'Ten rupees.'),
        reply: line('இந்தாங்க பத்து ரூபாய். நன்றி!', 'Indhaanga paththu roobaai. Nandri!', 'Here’s ten rupees. Thank you!'),
        tip: 'Use “indhaanga” when handing someone money. “Nandri” means thank you.',
        alternatives: ['இதோ பத்து ரூபாய் நன்றி', 'இந்தாங்க 10 ரூபாய் நன்றி', 'இந்தாங்க நன்றி', 'நன்றி', 'நன்றி அண்ணா', 'மிக்க நன்றி', 'indhaanga nandri', 'inthaanga pathu roobai nandri', 'nandri anna', 'nandri', 'nanri'],
      },
    ],
    goodbye: line('நன்றி! மறுபடியும் வாங்க!', 'Nandri! Marubadiyum vaanga!', 'Thanks! Come again!'),
  },
  {
    title: 'Catch an Auto', npc: 'Kumar', role: 'Auto driver', place: 'Chennai Auto Stand',
    personality: 'An easygoing driver. Quote ₹180 for Central, accept a polite offer of ₹150. The trip takes twenty minutes in this scene.',
    objective: 'Ask for a ride to Chennai Central and agree on a ₹150 fare.',
    xp: 130, coins: 50,
    turns: [
      {
        goal: 'Ask for a ride to Chennai Central or ask the fare there',
        owner: line('ஆட்டோ வேணுமா? எங்க போகணும்?', 'Auto venumaa? Enga poganum?', 'Need an auto? Where to?'),
        reply: line('சென்ட்ரல் போக எவ்வளவு ஆகும்?', 'Central poga evvalavu aagum?', 'How much to go to Central?'),
        tip: '“Poga” means to go. Hold the o sound. Put the destination first, as in “Central poga”. “Central” keeps the English station name.',
        alternatives: ['சென்ட்ரல் போகணும்', 'சென்ட்ரல் போவீங்களா', 'சென்னை சென்ட்ரலுக்குப் போக வேண்டும்', 'சென்ட்ரல் போக எவ்ளோ', 'சென்னை சென்ட்ரலுக்குச் செல்ல எவ்வளவு ஆகும்', 'சென்ட்ரல் வரீங்களா', 'central poganum', 'central poga evlo', 'central povingala', 'chennai central poganum'],
      },
      {
        goal: 'Politely suggest a fare of ₹150',
        owner: line('நூற்றி எண்பது ரூபாய் ஆகும்.', 'Nootri enbadhu roobaai aagum.', 'It’ll be ₹180.'),
        reply: line('நூற்றி ஐம்பது ரூபாய்க்கு வருவீங்களா?', 'Nootri aimbadhu roobaaikku varuveengalaa?', 'Would you take me for ₹150?'),
        tip: '“Varuveengalaa?” is a polite spoken way to ask if the driver will agree. “-kku” after the amount means for that price.',
        alternatives: ['150 ரூபாய்க்கு வருவீங்களா', 'நூற்றி ஐம்பதுக்கு வருவீங்களா', 'நூற்றைம்பது ரூபாய்க்கு வருவீர்களா', '150 ரூபாய் போதுமா', 'நூற்றி ஐம்பது ரூபாய் போதுமா', '150க்கு வருவீங்களா', '150 ku varuveengala', '150 roobaikku varuveengala', '150 rupa podhuma'],
      },
      {
        goal: 'Ask how long it takes',
        owner: line('சரி, நூற்றி ஐம்பது ரூபாய் கொடுங்க.', 'Sari, nootri aimbadhu roobaai kodunga.', 'All right, ₹150 it is.'),
        reply: line('எவ்வளவு நேரம் ஆகும்?', 'Evvalavu neram aagum?', 'How long will it take?'),
        tip: 'Add “neram” after “evvalavu” to ask about time. Hold the first vowel in “neram”.',
        alternatives: ['எவ்ளோ நேரம் ஆகும்', 'எவ்வளவு நேரமாகும்', 'எவ்வளவு நேரம் எடுக்கும்', 'எத்தனை நிமிடம் ஆகும்', 'evlo neram aagum', 'evvalavu neram edukkum'],
      },
      {
        goal: 'Agree to go',
        owner: line('இருபது நிமிஷம் ஆகும். போகலாமா?', 'Irubadhu nimisham aagum. Pogalaamaa?', 'Twenty minutes. Shall we go?'),
        reply: line('சரி, போலாம்!', 'Sari, polaam!', 'Okay, let’s go!'),
        tip: '“Polaam” is a common spoken form of “pogalaam”, meaning let’s go.',
        alternatives: ['சரி போகலாம்', 'சரி', 'போகலாம்', 'போலாம்', 'சரி கிளம்பலாம்', 'seri polam', 'sari pogalaam', 'polam', 'pogalaam'],
      },
    ],
    goodbye: line('ஏறுங்க, சென்ட்ரல் போலாம்!', 'Erunga, Central polaam!', 'Hop in, let’s head to Central!'),
  },
  {
    title: 'Visit the Market', npc: 'Selvi', role: 'Vegetable seller', place: 'Mylapore Market',
    personality: 'An early-rising vegetable vendor who recommends fresh coriander. Tomatoes cost ₹40 per kilo, coriander ₹10 a bunch.',
    objective: 'Check tomato prices, buy half a kilo and add a bunch of coriander.',
    xp: 140, coins: 55,
    turns: [
      {
        goal: 'Ask the price of a kilo of tomatoes',
        owner: line('வாங்க! என்ன காய்கறி வேணும்?', 'Vaanga! Enna kaaikari venum?', 'Welcome! What vegetables do you need?'),
        reply: line('தக்காளி கிலோ எவ்வளவு?', 'Thakkaali kilo evvalavu?', 'How much is a kilo of tomatoes?'),
        tip: 'In the market, put the vegetable first and its unit next. “Kilo evvalavu?” asks for the price per kilo.',
        alternatives: ['தக்காளி கிலோ எவ்ளோ', 'ஒரு கிலோ தக்காளி என்ன விலை', 'ஒரு கிலோ தக்காளி எவ்வளவு', 'தக்காளி என்ன விலை', 'தக்காளி விலை என்ன', 'thakkali kilo evlo', 'thakkaali enna vilai', 'oru kilo thakkali evlo'],
      },
      {
        goal: 'Order half a kilo of tomatoes',
        owner: line('கிலோ நாற்பது ரூபாய். எவ்வளவு வேணும்?', 'Kilo naarpadhu roobaai. Evvalavu venum?', 'Forty rupees a kilo. How much would you like?'),
        reply: line('அரை கிலோ கொடுங்க.', 'Arai kilo kodunga.', 'Half a kilo, please.'),
        tip: '“Arai” means half. You can use “arai kilo” for any produce sold by weight.',
        alternatives: ['அரை கிலோ', 'அரை கிலோ வேணும்', 'அரை கிலோ கொடுங்கள்', 'அரை கிலோ தக்காளி கொடுங்க', 'தக்காளி அரை கிலோ கொடுங்க', 'அரைக் கிலோ தக்காளி கொடுங்க', 'அரைக் கிலோ தக்காளி வேண்டும்', 'அஞ்சு நூறு கிராம்', 'ஐநூறு கிராம் கொடுங்க', 'arai kilo', 'ara kilo kudunga', 'arai kilo venum'],
      },
      {
        goal: 'Ask for one bunch of coriander too',
        owner: line('கொத்தமல்லி கட்டு பத்து ரூபாய். வேணுமா?', 'Koththamalli kattu paththu roobaai. Venumaa?', 'Coriander is ten rupees a bunch. Want some?'),
        reply: line('ஒரு கட்டு கொத்தமல்லியும் கொடுங்க.', 'Oru kattu koththamalliyum kodunga.', 'One bunch of coriander too, please.'),
        tip: '“Kattu” is a bunch. Adding “-yum” to “koththamalli” asks for coriander as well.',
        alternatives: ['ஒரு கட்டு', 'ஒரு கட்டு கொடுங்க', 'ஒரு கட்டு கொத்தமல்லி கொடுங்க', 'கொத்தமல்லி ஒரு கட்டு வேண்டும்', 'கொத்தமல்லி ஒரு கட்டு கொடுங்க', 'ஒரு கட்டு கொத்தமல்லி கொடுங்கள்', 'ஒரு கட்டு வேணும்', 'oru kattu', 'oru kattu kothamalli kudunga', 'oru kattu kodunga'],
      },
    ],
    goodbye: line('இந்தாங்க! மொத்தம் முப்பது ரூபாய்.', 'Indhaanga! Moththam muppadhu roobaai.', 'Here you go! Thirty rupees in all.'),
  },
  {
    title: 'Find the Right Bus', npc: 'Murugan', role: 'Bus conductor', place: 'MTC Bus Stop',
    personality: 'A busy conductor who helps newcomers. His bus stops near Marina Beach. Offer to call out the stop.',
    objective: 'Find a bus to Marina Beach, get a ticket and ask for a reminder.',
    xp: 150, coins: 60,
    turns: [
      {
        goal: 'Ask which bus goes to Marina Beach',
        owner: line('எங்க போகணும்?', 'Enga poganum?', 'Where do you need to go?'),
        reply: line('மெரினா பீச் போக எந்த பஸ்?', 'Marina Beach poga endha bus?', 'Which bus goes to Marina Beach?'),
        tip: '“Endha” goes before a noun to ask which one. “Perundhu” is the formal word for bus. Hold the first e sound.',
        alternatives: ['எந்த பஸ் மெரினா பீச் போகும்', 'மெரினா கடற்கரைக்கு எந்தப் பேருந்து செல்லும்', 'இந்த பஸ் மெரினா பீச் போகுமா', 'மெரினா போக எந்த பஸ்', 'மெரினா பீச்சுக்கு எந்த பஸ்', 'marina poga endha bus', 'marina beach poga entha bus', 'indha bus marina beach poguma'],
      },
      {
        goal: 'Buy one ticket to Marina',
        owner: line('இந்த பஸ்தான். எத்தனை டிக்கெட்?', 'Indha bus dhaan. Eththanai ticket?', 'This one! How many tickets?'),
        reply: line('மெரினாவுக்கு ஒரு டிக்கெட் கொடுங்க.', 'Marinaavukku oru ticket kodunga.', 'One ticket to Marina, please.'),
        tip: '“Marinaavukku” means to Marina. Say “oru” before “ticket”, an English loanword.',
        alternatives: ['ஒரு டிக்கெட்', 'ஒரு டிக்கெட் கொடுங்க', 'ஒரு டிக்கெட் வேணும்', 'மெரினாவுக்கு ஒரு பயணச்சீட்டு கொடுங்கள்', 'ஒண்ணு', 'oru ticket', 'oru ticket kudunga', 'marinakku oru ticket'],
      },
      {
        goal: 'Ask the conductor to tell you when you reach the stop',
        owner: line('இந்தாங்க டிக்கெட். நிறுத்தம் தெரியுமா?', 'Indhaanga ticket. Niruththam theriyumaa?', 'Here’s your ticket. Do you know the stop?'),
        reply: line('மெரினா வந்ததும் சொல்லுங்க.', 'Marina vandhadhum sollunga.', 'Please let me know when we get to Marina.'),
        tip: '“Vandhadhum” means as soon as we arrive. “Sollunga” asks someone to tell you.',
        alternatives: ['வந்ததும் சொல்லுங்க', 'மெரினா வந்தா சொல்லுங்க', 'நிறுத்தம் வந்ததும் சொல்லுங்க', 'மெரினா வந்தவுடன் சொல்லுங்கள்', 'மெரினா வந்ததும் சொல்வீங்களா', 'marina vandha sollunga', 'marina vanthathum sollunga', 'vandhadhum sollunga'],
      },
    ],
    goodbye: line('கண்டிப்பா சொல்றேன். உட்காருங்க!', 'Kandippaa solren. Utkaarunga!', 'I certainly will. Have a seat!'),
  },
  {
    title: 'Chennai Central', npc: 'Revathi', role: 'Station officer', place: 'Chennai Central',
    personality: 'A calm station officer giving directions in a fictional station scene. The Coimbatore train is at platform one, straight ahead on the left.',
    objective: 'Find the Coimbatore train and check how to reach platform one.',
    xp: 160, coins: 65,
    turns: [
      {
        goal: 'Ask which platform the Coimbatore train leaves from',
        owner: line('எந்த ரயிலைத் தேடுறீங்க?', 'Endha rayilaith thedureenga?', 'Which train are you looking for?'),
        reply: line('கோவை ரயில் எந்த நடைமேடையில் இருக்கு?', 'Kovai rayil endha nadaimedaiyil irukku?', 'Which platform is the Coimbatore train on?'),
        tip: '“Kovai” is another name for Coimbatore. “Nadaimedai” means platform. You’ll also hear “platform” in conversation.',
        alternatives: ['கோயம்புத்தூர் ரயில் எந்த பிளாட்பாரத்தில்', 'கோவை ரயில் எங்க இருக்கு', 'கோவை ரயில் எந்த நடைமேடையில் இருக்கிறது', 'கோவை ட்ரெயின் எந்த பிளாட்பாரம்', 'kovai train endha platform', 'coimbatore train entha platform', 'kovai rayil enga irukku'],
      },
      {
        goal: 'Ask where platform one is',
        owner: line('முதல் நடைமேடையில் இருக்கு.', 'Mudhal nadaimedaiyil irukku.', 'It’s on platform one.'),
        reply: line('முதல் நடைமேடை எங்க இருக்கு?', 'Mudhal nadaimedai enga irukku?', 'Where is the first platform?'),
        tip: '“Enga irukku?” is the spoken form of “enge irukkiradhu?” Use it after the place you’re looking for.',
        alternatives: ['முதல் நடைமேடை எங்கே இருக்கிறது', 'முதல் நடைமேடை எங்கே', 'ஒன்னாவது பிளாட்பாரம் எங்க இருக்கு', 'முதல் நடைமேடைக்கு எப்படிப் போவது', 'அங்க எப்படி போகணும்', 'mudhal nadaimedai enge', 'first platform enga irukku', 'anga eppadi poganum'],
      },
      {
        goal: 'Confirm you should go straight and turn left',
        owner: line('நேரா போய் இடது பக்கம் திரும்புங்க.', 'Neraa poi idadhu pakkam thirumbunga.', 'Go straight, then turn left.'),
        reply: line('நேரா போய் இடது பக்கம், சரியா?', 'Neraa poi idadhu pakkam, sariyaa?', 'Straight ahead and then left, is that correct?'),
        tip: '“Idadhu” means left and “valadhu” means right. Use “sariyaa?” to check that you heard correctly.',
        alternatives: ['நேராகச் சென்று இடதுபுறம் திரும்ப வேண்டும் சரியா', 'நேரா போய் இடது பக்கம் தானே', 'நேரா போய் லெஃப்ட் தானே', 'நேரா போய் இடதுபுறம் சரியா', 'nera poi idathu pakkam sariya', 'nera poi left thaane'],
      },
    ],
    goodbye: line('ஆமாம், சரிதான். நல்ல பயணம்!', 'Aamaam, saridhaan. Nalla payanam!', 'Yes, that’s right. Have a good trip!'),
  },
  {
    title: 'Order Breakfast', npc: 'Gopal', role: 'Tiffin shop owner', place: 'Gopal Tiffin Centre',
    personality: 'Proud of the house filter coffee. Serves idli, dosa and pongal, all with chutney and sambar. Accept any local breakfast dish.',
    objective: 'Order breakfast, ask for extra chutney and finish with filter coffee.',
    xp: 180, coins: 70,
    turns: [
      {
        goal: 'Order dosa, idli or another local breakfast',
        owner: line('இட்லி, தோசை, பொங்கல் இருக்கு. என்ன வேணும்?', 'Idli, dosai, pongal irukku. Enna venum?', 'We have idli, dosa and pongal. What would you like?'),
        reply: line('ஒரு மசாலா தோசை கொடுங்க.', 'Oru masaalaa dosai kodunga.', 'One masala dosa, please.'),
        tip: '“Kodunga” follows the dish. Hold the o sound in “dosai”. For two idlis, try “rendu idli kodunga”.',
        alternatives: ['ஒரு மசாலா தோசை கொடுங்கள்', 'ஒரு தோசை வேணும்', 'ஒரு தோசை கொடுங்க', 'மசாலா தோசை', 'தோசை', 'ரெண்டு இட்லி கொடுங்க', 'இரண்டு இட்லி கொடுங்கள்', 'இட்லி வேணும்', 'இட்லி', 'ஒரு பொங்கல் கொடுங்க', 'பொங்கல்', 'oru masala dosa kudunga', 'oru dosa', 'rendu idli kodunga', 'idli', 'pongal', 'oru pongal kudunga'],
      },
      {
        goal: 'Request some extra chutney',
        owner: line('சட்னி, சாம்பார் வச்சிருக்கேன். போதுமா?', 'Chatni, saambaar vachirukken. Podhumaa?', 'I’ve served chutney and sambar. Is that enough?'),
        reply: line('இன்னும் கொஞ்சம் சட்னி கொடுங்க.', 'Innum konjam chatni kodunga.', 'A little more chutney, please.'),
        tip: '“Innum konjam” means a little more. Put it before the food you’d like topped up.',
        alternatives: ['சட்னி இன்னும் கொஞ்சம் வேணும்', 'கொஞ்சம் சட்னி கொடுங்க', 'இன்னும் கொஞ்சம் சட்னி கொடுங்கள்', 'சட்னி கொஞ்சம் கொடுங்க', 'சட்னி இன்னும் வேணும்', 'innum konjam chutney kudunga', 'konjam chutney kodunga', 'chutney innum venum'],
      },
      {
        goal: 'Order a coffee',
        owner: line('காபி வேணுமா, டீ வேணுமா?', 'Kaapi venumaa, tea venumaa?', 'Would you like coffee or tea?'),
        reply: line('ஒரு ஃபில்டர் காபி வேணும்.', 'Oru filter kaapi venum.', 'I’d like one filter coffee.'),
        tip: '“Venum” is the everyday spoken form of “vendum”, meaning would like or need.',
        alternatives: ['காபி', 'காபி வேணும்', 'ஒரு காபி', 'ஒரு காபி கொடுங்க', 'ஒரு காபி வேண்டும்', 'ஒரு ஃபில்டர் காபி கொடுங்கள்', 'kaapi', 'kaapi venum', 'oru coffee', 'oru filter coffee venum'],
      },
    ],
    goodbye: line('இந்தாங்க, சூடா ஃபில்டர் காபி!', 'Indhaanga, soodaa filter kaapi!', 'Here’s your hot filter coffee!'),
  },
  {
    title: 'Sundal by the Sea', npc: 'Priya', role: 'Beach snack seller', place: 'Marina Beach',
    personality: 'A friendly beach vendor selling sundal, a savoury snack made with legumes. Offer a choice of raw mango on top.',
    objective: 'Buy a packet of sundal and choose whether to add raw mango.',
    xp: 30, coins: 15,
    turns: [
      {
        goal: 'Order one packet of sundal',
        owner: line('சுண்டல் வாங்குறீங்களா?', 'Sundal vaangureengalaa?', 'Would you like some sundal?'),
        reply: line('ஒரு பொட்டலம் சுண்டல் கொடுங்க.', 'Oru pottalam sundal kodunga.', 'One packet of sundal, please.'),
        tip: '“Pottalam” means a small parcel. At the beach, sundal often comes wrapped in paper.',
        alternatives: ['ஒரு சுண்டல்', 'ஒரு பொட்டலம் கொடுங்க', 'சுண்டல் ஒரு பொட்டலம் வேண்டும்', 'சுண்டல் ஒரு பொட்டலம் கொடுங்க', 'ஒரு பொட்டலம் சுண்டல் கொடுங்கள்', 'ஒரு பாக்கெட் சுண்டல் கொடுங்க', 'oru sundal', 'oru packet sundal kudunga', 'oru pottalam kodunga'],
      },
      {
        goal: 'Say whether you want raw mango',
        owner: line('மாங்காய் சேர்க்கட்டுமா?', 'Maangaai serkkattumaa?', 'Shall I add raw mango?'),
        reply: line('மாங்காய் வேண்டாம், நன்றி.', 'Maangaai vendaam, nandri.', 'No raw mango, thank you.'),
        tip: '“Maangaai” is unripe mango. To accept, try “serunga”, meaning please add it.',
        alternatives: ['மாங்காய் வேணாம்', 'வேண்டாம்', 'வேணாம்', 'மாங்காய் சேர்க்க வேண்டாம்', 'மாங்காய் சேருங்க', 'சேருங்க', 'சேருங்கள்', 'மாங்காய் வேண்டும்', 'ஆமாம்', 'venam', 'vendaam', 'maangai venam', 'serunga', 'aamaam'],
      },
    ],
    goodbye: line('சரி, இந்தாங்க. சாப்பிடுங்க!', 'Sari, indhaanga. Saappidunga!', 'All right, here you go. Enjoy!'),
  },
  {
    title: 'A Story to Take Home', npc: 'Arun', role: 'Bookseller', place: 'Tamil Bookshop',
    personality: 'A patient bookseller who recommends a short illustrated Tamil storybook to new readers.',
    objective: 'Ask for a Tamil storybook and choose the illustrated one.',
    xp: 30, coins: 15,
    turns: [
      {
        goal: 'Ask if there is a Tamil storybook',
        owner: line('வணக்கம்! என்ன புத்தகம் தேடுறீங்க?', 'Vanakkam! Enna puththagam thedureenga?', 'Hello! What book are you looking for?'),
        reply: line('தமிழ் கதைப் புத்தகம் இருக்கா?', 'Thamizh kadhaip puththagam irukkaa?', 'Do you have a Tamil storybook?'),
        tip: '“Irukkaa?” checks whether something is available. Use it after the name of the item.',
        alternatives: ['தமிழ் கதைப் புத்தகம் இருக்கிறதா', 'தமிழில் கதைப் புத்தகம் இருக்கிறதா', 'தமிழ் கதை புத்தகம் இருக்கா', 'தமிழ் கதைகள் இருக்கா', 'தமிழில் கதைகள் உள்ளனவா', 'tamil kathai puthagam irukka', 'tamil kadhai book irukka', 'tamil kadhaigal irukka'],
      },
      {
        goal: 'Choose the book with pictures',
        owner: line('இந்தப் புத்தகத்தில் படங்கள் இருக்கு. இதை வாங்குறீங்களா?', 'Indhap puththagaththil padangal irukku. Idhai vaangureengalaa?', 'This book has pictures. Would you like it?'),
        reply: line('ஆமாம், இதை வாங்கிக்கிறேன்.', 'Aamaam, idhai vaangikkiren.', 'Yes, I’ll take this one.'),
        tip: '“Idhai” points to the object you’ve chosen. In everyday speech it often sounds like “idha”.',
        alternatives: ['ஆமாம்', 'ஆமாம் இதை வாங்குகிறேன்', 'இதை வாங்கிக்கிறேன்', 'இதை வாங்குகிறேன்', 'இந்தப் புத்தகம் வேணும்', 'படங்கள் உள்ள புத்தகம் வேண்டும்', 'இதைக் கொடுங்கள்', 'idha vaangikkiren', 'aama', 'indha book venum', 'idhai vaangugiren'],
      },
    ],
    goodbye: line('நல்ல தேர்வு! படிச்சுப் பாருங்க.', 'Nalla thervu! Padichu paarunga.', 'Good choice! Give it a read.'),
  },
]
