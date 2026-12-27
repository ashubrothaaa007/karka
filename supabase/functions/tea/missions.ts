import type { Course } from './languages.ts'
import { tamilMissions } from './tamilMissions.ts'

// The Edge Runtime mounts only this folder. Keeping the scenarios here gives
// the tutor and the offline lesson the same locations, prices and objectives.
// 'ml' is the legacy transcript field for the original line in either course.
export type Line = { ml: string; roman: string; en: string; ta: string }
export type Turn = {
  goal: string
  owner: Line
  reply: Line
  tip: string
  alternatives: string[]
}
export type Mission = {
  title: string
  npc: string
  role: string
  personality: string
  place: string
  objective: string
  xp: number
  coins: number
  turns: Turn[]
  goodbye: Line
}

function line(ml: string, roman: string, en: string, ta: string): Line {
  return { ml, roman, en, ta }
}

export const missions: Mission[] = [
  {
    title: 'One Strong Chai', npc: 'Biju', role: 'Tea shop owner', place: 'Biju’s Tea House',
    personality: 'Welcoming, chatty tea maker. Tea is strong by default and costs ten rupees. Accept any clear sugar preference.',
    objective: 'Order a tea, choose your sugar, ask the price and pay with a thank-you.',
    xp: 120, coins: 50,
    turns: [
      {
        goal: 'Order one tea',
        owner: line('നമസ്കാരം! എന്താ വേണ്ടത്?', 'Namaskaaram! Enthaa vendathu?', 'Hello! What would you like?', 'வணக்கம்! என்ன வேண்டும்?'),
        reply: line('ഒരു കടുപ്പമുള്ള ചായ തരാമോ?', 'Oru kaduppamulla chaaya tharaamo?', 'Could I have one strong tea?', 'ஒரு ஸ்ட்ராங் டீ தர முடியுமா?'),
        tip: '“Kaduppamulla” means strong. Add “tharaamo?” for a polite request.',
        alternatives: ['ഒരു ചായ', 'ഒരു ചായ തരാമോ', 'ഒരു ചായ വേണം', 'എനിക്ക് ഒരു ചായ തരാമോ', 'എനിക്ക് ഒരു ചായ വേണം', 'എനിക്ക് ചായ വേണം', 'ഒരു ചായ മതി', 'ഒരു കടുപ്പത്തിൽ ചായ', 'oru chaaya', 'oru chaya venam', 'oru chaaya tharaamo', 'enikku oru chaaya venam', 'enikku chaaya venam', 'enikku oru chaaya tharaamo', 'oru chaaya mathi'],
      },
      {
        goal: 'Say how much sugar you want',
        owner: line('പഞ്ചസാര എത്ര വേണം?', 'Panchasaara ethra venam?', 'How much sugar would you like?', 'எவ்வளவு சர்க்கரை வேண்டும்?'),
        reply: line('പഞ്ചസാര കുറച്ച് മതി.', 'Panchasaara kurachu mathi.', 'Just a little sugar, please.', 'சர்க்கரை கொஞ்சம் போதும்.'),
        tip: '“Kurachu” means a little. “Venda” means you don’t want any.',
        alternatives: ['പഞ്ചസാര വേണ്ട', 'പഞ്ചസാര കുറച്ചു മതി', 'കുറച്ച് മതി', 'കുറച്ചു മതി', 'വേണ്ട', 'മധുരം കുറച്ച് മതി', 'ഒരു സ്പൂൺ മതി', 'മധുരം വേണ്ട', 'panchasara venda', 'kurachu mathi', 'kurach mathi', 'madhuram venda', 'venda', 'oru spoon mathi', 'kurachu venam'],
      },
      {
        goal: 'Ask how much the tea costs',
        owner: line('ഇതാ ചായ. ചൂടുണ്ട്!', 'Ithaa chaaya. Choodundu!', 'Here’s the tea. It’s hot!', 'இதோ டீ. சூடாக இருக்கிறது!'),
        reply: line('എത്ര രൂപയായി?', 'Ethra roopayaayi?', 'How much is it?', 'எவ்வளவு ரூபாய்?'),
        tip: '“Ethra” asks about amount. “Ethrayaayi?” works on its own at the counter.',
        alternatives: ['എത്ര രൂപ', 'എത്രയായി', 'എത്രയാ', 'ചായയ്ക്ക് എത്രയാണ്', 'വില എത്ര', 'എത്ര', 'ethra roopa', 'ethra rupayaayi', 'ethrayaayi', 'ethra', 'vila ethra'],
      },
      {
        goal: 'Hand over ₹10 and thank Biju',
        owner: line('പത്ത് രൂപ.', 'Pathu roopa.', 'Ten rupees.', 'பத்து ரூபாய்.'),
        reply: line('ഇതാ പത്ത് രൂപ. നന്ദി!', 'Ithaa pathu roopa. Nandi!', 'Here’s ten rupees. Thank you!', 'இதோ பத்து ரூபாய். நன்றி!'),
        tip: '“Ithaa” is a natural way to say “here you are” when handing something over.',
        alternatives: ['ഇതാ നന്ദി', 'ഇതാ പത്തു രൂപ നന്ദി', 'ഇതാ 10 രൂപ നന്ദി', 'ഇതാ പണം നന്ദി', 'ithaa nandi', 'itha pathu rupa nandi', 'itha 10 roopa nandi', 'itha pathu roopa nanni'],
      },
    ],
    goodbye: line('നന്ദി! വീണ്ടും വരണം.', 'Nandi! Veendum varanam.', 'Thanks! Come again.', 'நன்றி! மீண்டும் வாருங்கள்.'),
  },
  {
    title: 'Catch an Auto', npc: 'Ravi', role: 'Auto driver', place: 'Kochi Auto Stand',
    personality: 'A brisk, good-humoured driver. Quote ₹150, settle for ₹120 when asked politely. The ride takes fifteen minutes.',
    objective: 'Get a ride to Ernakulam Station and negotiate the fare from ₹150 to ₹120.',
    xp: 130, coins: 50,
    turns: [
      {
        goal: 'Ask for a ride to Ernakulam railway station',
        owner: line('എങ്ങോട്ടാ പോകേണ്ടത്?', 'Engottaa pokendathu?', 'Where are you headed?', 'எங்கே போக வேண்டும்?'),
        reply: line('എറണാകുളം റെയിൽവേ സ്റ്റേഷനിലേക്ക് പോകണം.', 'Ernakulam railway stationilekku pokanam.', 'I need to go to Ernakulam railway station.', 'எர்ணாகுளம் ரயில் நிலையத்திற்குச் செல்ல வேண்டும்.'),
        tip: 'Add “-ilekku” to mark the destination. Hold the o in “pokanam” (need to go) and “pokaam” (let’s go).',
        alternatives: ['എറണാകുളം സ്റ്റേഷനിലേക്ക്', 'റെയിൽവേ സ്റ്റേഷനിൽ പോകണം', 'ernakulam stationilekku', 'railway stationilekku pokanam', 'ernakulam stationil pokanam'],
      },
      {
        goal: 'Ask if ₹120 is enough',
        owner: line('നൂറ്റമ്പത് രൂപയാകും.', 'Noottambathu roopayaakum.', 'It’ll be ₹150.', 'நூற்றைம்பது ரூபாய் ஆகும்.'),
        reply: line('നൂറ്റിയിരുപത് രൂപ മതിയോ?', 'Noottiyirupathu roopa mathiyo?', 'Would ₹120 be enough?', 'நூற்று இருபது ரூபாய் போதுமா?'),
        tip: '“Mathiyo?” sounds friendlier than just stating a lower number.',
        alternatives: ['120 രൂപ മതിയോ', '120 രൂപയ്ക്ക് പോകാമോ', '120 roopa mathiyo', '120 rupa mathiyo', '120 roopakku pokaamo'],
      },
      {
        goal: 'Ask how long the trip will take',
        owner: line('ശരി, നൂറ്റിയിരുപത് മതി. കയറൂ.', 'Shari, noottiyirupathu mathi. Kayaroo.', 'All right, ₹120 is fine. Hop in.', 'சரி, நூற்று இருபது போதும். ஏறுங்கள்.'),
        reply: line('എത്ര സമയം എടുക്കും?', 'Ethra samayam edukkum?', 'How long will it take?', 'எவ்வளவு நேரம் ஆகும்?'),
        tip: 'Use “samayam” for time in a question about the length of a journey.',
        alternatives: ['എത്ര നേരം എടുക്കും', 'എത്ര സമയം വേണം', 'എത്ര സമയമെടുക്കും', 'ethra neram edukkum', 'ethra samayam venam'],
      },
      {
        goal: 'Confirm the trip and say let’s go',
        owner: line('പതിനഞ്ച് മിനിറ്റ്. സ്റ്റേഷനിലേക്കല്ലേ?', 'Pathinanju minute. Stationilekkalle?', 'Fifteen minutes. To the station, right?', 'பதினைந்து நிமிடம். ரயில் நிலையத்திற்குத்தானே?'),
        reply: line('ശരി, പോകാം. നന്ദി!', 'Shari, pokaam. Nandi!', 'Okay, let’s go. Thanks!', 'சரி, போகலாம். நன்றி!'),
        tip: 'The “-aam” ending turns “poka” into an invitation to go together.',
        alternatives: ['ശരി പോകാം', 'പോകാം', 'പോകാം നന്ദി', 'shari pokaam', 'pokaam', 'pokaam nandi'],
      },
    ],
    goodbye: line('ശരി, പോകാം!', 'Shari, pokaam!', 'Great, let’s go!', 'சரி, போகலாம்!'),
  },
  {
    title: 'Visit the Market', npc: 'Latha', role: 'Fruit seller', place: 'Broadway Market',
    personality: 'Proud of her ripe fruit. Brisk but generous. One kilo of bananas is ₹60, willing to accept ₹50.',
    objective: 'Find bananas, order a kilo, then bargain politely for ₹50.',
    xp: 140, coins: 55,
    turns: [
      {
        goal: 'Ask whether bananas are available',
        owner: line('എന്ത് പഴമാണ് വേണ്ടത്?', 'Enthu pazhamaanu vendathu?', 'Which fruit would you like?', 'என்ன பழம் வேண்டும்?'),
        reply: line('വാഴപ്പഴം ഉണ്ടോ?', 'Vaazhappazham undo?', 'Do you have bananas?', 'வாழைப்பழம் இருக்கிறதா?'),
        tip: 'Add “undo?” after an item to ask if a shop has it.',
        alternatives: ['പഴം ഉണ്ടോ', 'നേന്ത്രപ്പഴം ഉണ്ടോ', 'വാഴപ്പഴമുണ്ടോ', 'pazham undo', 'nenthrappazham undo', 'vaazhappazhamundo'],
      },
      {
        goal: 'Order a kilo and ask the price',
        owner: line('ഉണ്ട്. എത്ര വേണം?', 'Undu. Ethra venam?', 'Yes. How much do you need?', 'இருக்கிறது. எவ்வளவு வேண்டும்?'),
        reply: line('ഒരു കിലോ വേണം. വില എത്ര?', 'Oru kilo venam. Vila ethra?', 'I’d like a kilo. How much is it?', 'ஒரு கிலோ வேண்டும். என்ன விலை?'),
        tip: '“Vila” means price. A kilo is “oru kilo”.',
        alternatives: ['ഒരു കിലോ എത്രയാണ്', 'ഒരു കിലോയ്ക്ക് എത്ര', 'ഒരു കിലോയ്ക്ക് എന്താ വില', 'oru kilo ethra', 'oru kiloykku ethra', 'oru kilo ethrayaanu'],
      },
      {
        goal: 'Ask for a lower price of ₹50',
        owner: line('ഒരു കിലോയ്ക്ക് അറുപത് രൂപ.', 'Oru kiloykku arupathu roopa.', 'It’s ₹60 per kilo.', 'ஒரு கிலோ அறுபது ரூபாய்.'),
        reply: line('അമ്പത് രൂപയ്ക്ക് തരാമോ?', 'Ambathu roopaykku tharaamo?', 'Could you give it to me for ₹50?', 'ஐம்பது ரூபாய்க்குத் தர முடியுமா?'),
        tip: '“Roopaykku” means “for … rupees”. A question keeps the offer polite.',
        alternatives: ['50 രൂപയ്ക്ക് തരാമോ', 'അമ്പത് രൂപ മതിയോ', '50 രൂപ മതിയോ', '50 roopaykku tharaamo', 'ambathu roopa mathiyo', '50 roopa mathiyo'],
      },
    ],
    goodbye: line('ശരി, അമ്പത് മതി. ഇതാ!', 'Shari, ambathu mathi. Ithaa!', 'All right, ₹50 will do. Here you go!', 'சரி, ஐம்பது போதும். இதோ!'),
  },
  {
    title: 'Bus to Fort Kochi', npc: 'Nasir', role: 'Bus conductor', place: 'Jetty Bus Stop',
    personality: 'Efficient, calls out the destination clearly. This bus goes to Fort Kochi. A single ticket is ₹20.',
    objective: 'Check the route to Fort Kochi and buy one bus ticket.',
    xp: 150, coins: 60,
    turns: [
      {
        goal: 'Check if this bus goes to Fort Kochi',
        owner: line('എവിടേക്കാണ്?', 'Evidekkaanu?', 'Where are you going?', 'எங்கே செல்கிறீர்கள்?'),
        reply: line('ഈ ബസ് ഫോർട്ട് കൊച്ചിക്ക് പോകുമോ?', 'Ee bus Fort Kochikku pokumo?', 'Does this bus go to Fort Kochi?', 'இந்தப் பேருந்து ஃபோர்ட் கொச்சிக்குப் போகுமா?'),
        tip: '“Pokumo?” asks if something will go there. “Ee” means this.',
        alternatives: ['ഫോർട്ട് കൊച്ചിക്ക് പോകുമോ', 'ഫോർട്ട് കൊച്ചിയിലേക്ക് പോകുമോ', 'fort kochikku pokumo', 'fort kochiyilekku pokumo'],
      },
      {
        goal: 'Ask for one ticket',
        owner: line('പോകും. എത്ര ടിക്കറ്റ് വേണം?', 'Pokum. Ethra ticket venam?', 'Yes. How many tickets?', 'போகும். எத்தனை டிக்கெட் வேண்டும்?'),
        reply: line('ഒരു ടിക്കറ്റ് തരാമോ?', 'Oru ticket tharaamo?', 'Could I have one ticket?', 'ஒரு டிக்கெட் தர முடியுமா?'),
        tip: '“Oru” comes before the noun. “Onnu” is one on its own.',
        alternatives: ['ഒരു ടിക്കറ്റ്', 'ഒരു ടിക്കറ്റ് മതി', 'ഒരു ടിക്കറ്റ് വേണം', 'ഒന്ന്', 'oru ticket', 'oru ticket mathi', 'oru ticket venam', 'onnu'],
      },
      {
        goal: 'Pay ₹20 for your ticket',
        owner: line('ഇരുപത് രൂപ തരൂ.', 'Irupathu roopa tharoo.', 'That’s ₹20, please.', 'இருபது ரூபாய் கொடுங்கள்.'),
        reply: line('ഇതാ ഇരുപത് രൂപ.', 'Ithaa irupathu roopa.', 'Here’s twenty rupees.', 'இதோ இருபது ரூபாய்.'),
        tip: 'Listen for the difference between “irupathu” (20) and “irunooru” (200).',
        alternatives: ['ഇതാ 20 രൂപ', 'ഇതാ ഇരുപത് രൂപ നന്ദി', 'itha 20 roopa', 'itha irupathu rupa', 'itha irupathu roopa nandi'],
      },
    ],
    goodbye: line('ഇതാ ടിക്കറ്റ്. നല്ല യാത്ര!', 'Ithaa ticket. Nalla yaathra!', 'Here’s your ticket. Have a good trip!', 'இதோ டிக்கெட். இனிய பயணம்!'),
  },
  {
    title: 'Find the Railway Platform', npc: 'Meera', role: 'Station officer', place: 'Ernakulam Station',
    personality: 'Patient and precise. The Thrissur train leaves from platform two, accessible across the footbridge.',
    objective: 'Find the Thrissur train and confirm how to reach its platform.',
    xp: 160, coins: 65,
    turns: [
      {
        goal: 'Ask which platform the Thrissur train leaves from',
        owner: line('ഏത് ട്രെയിനാണ് നോക്കുന്നത്?', 'Ethu train aanu nokkunnathu?', 'Which train are you looking for?', 'எந்த ரயிலைத் தேடுகிறீர்கள்?'),
        reply: line('തൃശ്ശൂരിലേക്കുള്ള ട്രെയിൻ ഏത് പ്ലാറ്റ്‌ഫോമിലാണ്?', 'Thrissurilekkulla train ethu platformilaanu?', 'Which platform is the train to Thrissur on?', 'திருச்சூருக்குச் செல்லும் ரயில் எந்த நடைமேடையில் இருக்கிறது?'),
        tip: '“Ethu” asks which one. “Evide” asks where.',
        alternatives: ['തൃശ്ശൂർ ട്രെയിൻ ഏത് പ്ലാറ്റ്ഫോമിൽ', 'തൃശ്ശൂർ ട്രെയിൻ എവിടെയാണ്', 'thrissur train ethu platformil', 'thrissur train evide'],
      },
      {
        goal: 'Ask how to get there',
        owner: line('രണ്ടാം പ്ലാറ്റ്‌ഫോമിലാണ്.', 'Randaam platformilaanu.', 'It’s on platform two.', 'இரண்டாவது நடைமேடையில் இருக்கிறது.'),
        reply: line('അവിടെ എങ്ങനെ പോകാം?', 'Avide engane pokaam?', 'How can I get there?', 'அங்கே எப்படிப் போகலாம்?'),
        tip: '“Engane” asks how to do something. “Avide” refers back to that place.',
        alternatives: ['എങ്ങനെ പോകാം', 'അങ്ങോട്ട് എങ്ങനെ പോകാം', 'engane pokaam', 'angottu engane pokaam'],
      },
      {
        goal: 'Confirm that you should cross the bridge to platform two',
        owner: line('മേൽപ്പാലം കടന്ന് വലത്തോട്ട് തിരിയൂ.', 'Melppaalam kadannu valathottu thiriyoo.', 'Cross the footbridge and turn right.', 'மேம்பாலத்தைக் கடந்து வலதுபுறம் திரும்புங்கள்.'),
        reply: line('പാലം കടന്നാൽ രണ്ടാം പ്ലാറ്റ്‌ഫോം, അല്ലേ?', 'Paalam kadannaal randaam platform, alle?', 'Across the bridge to platform two, right?', 'பாலத்தைக் கடந்தால் இரண்டாவது நடைமேடை, அல்லவா?'),
        tip: 'Finish with “alle?” to check you understood correctly.',
        alternatives: ['പാലം കടന്ന് രണ്ടാം പ്ലാറ്റ്ഫോം അല്ലേ', 'paalam kadannu randaam platform alle', 'bridge kadannu randaam platform alle'],
      },
    ],
    goodbye: line('അതെ, ശരിയാണ്. ശുഭയാത്ര!', 'Athe, shariyaanu. Shubhayaathra!', 'That’s right. Safe travels!', 'ஆம், சரிதான். இனிய பயணம்!'),
  },
  {
    title: 'Order a Kerala Meal', npc: 'Jose', role: 'Restaurant owner', place: 'Hotel Malabar',
    personality: 'A proud cook who enjoys explaining his menu. Vegetarian rice meals come with avial, sambar and papadam.',
    objective: 'Ask about the vegetarian lunch, order a meal and request extra avial.',
    xp: 180, coins: 70,
    turns: [
      {
        goal: 'Ask if a vegetarian meal is available',
        owner: line('സ്വാഗതം! ഉച്ചയ്ക്ക് എന്താ വേണ്ടത്?', 'Swaagatham! Uchakku enthaa vendathu?', 'Welcome! What would you like for lunch?', 'வரவேற்கிறோம்! மதிய உணவுக்கு என்ன வேண்டும்?'),
        reply: line('വെജിറ്റേറിയൻ ഊണ് ഉണ്ടോ?', 'Vegetarian oonu undo?', 'Do you have a vegetarian meal?', 'சைவச் சாப்பாடு இருக்கிறதா?'),
        tip: '“Oonu” usually refers to a rice meal with side dishes.',
        alternatives: ['വെജ് ഊണ് ഉണ്ടോ', 'വെജ് മീൽസ് ഉണ്ടോ', 'veg meals undo', 'veg oonu undo', 'vegetarian meals undo'],
      },
      {
        goal: 'Order one meal',
        owner: line('ഉണ്ട്. അവിയലും സാമ്പാറും പപ്പടവും ഉണ്ട്.', 'Undu. Aviyalum saambaarum pappadavum undu.', 'Yes. It comes with avial, sambar and papadam.', 'ஆம். அவியல், சாம்பார், அப்பளம் உண்டு.'),
        reply: line('ഒരു ഊണ് തരൂ.', 'Oru oonu tharoo.', 'One meal, please.', 'ஒரு சாப்பாடு கொடுங்கள்.'),
        tip: 'Listen for “-um” on each dish in a list. It links the items together.',
        alternatives: ['ഒരു ഊണ് വേണം', 'ഒരു ഊണ് മതി', 'ഒരു ഊണ് തരാമോ', 'ഒരു മീൽസ്', 'oru oonu venam', 'oru oonu mathi', 'oru oonu tharaamo', 'oru meals'],
      },
      {
        goal: 'Request a little more avial',
        owner: line('വേറെ എന്തെങ്കിലും വേണോ?', 'Vere enthenkilum veno?', 'Would you like anything else?', 'வேறு ஏதாவது வேண்டுமா?'),
        reply: line('കുറച്ച് അവിയൽ കൂടി തരാമോ?', 'Kurachu aviyal koodi tharaamo?', 'Could I have a little more avial?', 'இன்னும் கொஞ்சம் அவியல் தர முடியுமா?'),
        tip: '“Koodi” after the dish means more. “Kurachu” keeps the amount small.',
        alternatives: ['അവിയൽ കൂടി വേണം', 'അവിയൽ കൂടി തരൂ', 'അവിയൽ കൂടി തരാമോ', 'aviyal koodi venam', 'aviyal koodi tharoo', 'aviyal koodi tharaamo'],
      },
    ],
    goodbye: line('തീർച്ചയായും! ഇതാ അവിയൽ.', 'Theerchayaayum! Ithaa aviyal.', 'Of course! Here’s the avial.', 'நிச்சயமாக! இதோ அவியல்.'),
  },
  {
    title: 'A Sunset Walk', npc: 'Anu', role: 'Local photographer', place: 'Marine Drive',
    personality: 'An enthusiastic photographer who recommends the waterfront for sunset.',
    objective: 'Ask for a sunset spot and thank Anu for the tip.',
    xp: 30, coins: 15,
    turns: [
      {
        goal: 'Ask where to see the sunset',
        owner: line('എന്താണ് അന്വേഷിക്കുന്നത്?', 'Enthaanu anveshikkunnathu?', 'What are you looking for?', 'எதைத் தேடுகிறீர்கள்?'),
        reply: line('സൂര്യാസ്തമയം എവിടെ കാണാം?', 'Sooryaasthamayam evide kaanaam?', 'Where can I see the sunset?', 'சூரிய அஸ்தமனத்தை எங்கே பார்க்கலாம்?'),
        tip: '“Kaanaam” means can see. Place “evide” before it to ask where.',
        alternatives: ['സൂര്യാസ്തമയം എവിടെയാണ് കാണാൻ പറ്റുക', 'sunset evide kaanaam', 'sooryasthamayam evide kaanam'],
      },
      {
        goal: 'Thank Anu for her advice',
        owner: line('കായൽക്കരയിൽ നിന്ന് കാണാം.', 'Kaayalkkarayil ninnu kaanaam.', 'You can see it from the waterfront.', 'காயல் கரையிலிருந்து பார்க்கலாம்.'),
        reply: line('വളരെ നന്ദി!', 'Valare nandi!', 'Thank you very much!', 'மிக்க நன்றி!'),
        tip: 'Add “valare” to make your thanks warmer.',
        alternatives: ['നന്ദി', 'നന്നി', 'nandi', 'nanni', 'valare nanni'],
      },
    ],
    goodbye: line('സന്തോഷം!', 'Santhosham!', 'My pleasure!', 'மகிழ்ச்சி!'),
  },
  {
    title: 'A New Neighbour', npc: 'Hari', role: 'Neighbour', place: 'Lotus Lane',
    personality: 'Curious and sociable. Lives on Lotus Lane and greets newcomers.',
    objective: 'Greet Hari and ask how he is doing.',
    xp: 30, coins: 15,
    turns: [
      {
        goal: 'Greet your new neighbour',
        owner: line('ഹലോ! ഞാൻ ഹരി.', 'Hello! Njaan Hari.', 'Hello! I’m Hari.', 'வணக்கம்! நான் ஹரி.'),
        reply: line('നമസ്കാരം, ഹരി!', 'Namaskaaram, Hari!', 'Hello, Hari!', 'வணக்கம், ஹரி!'),
        tip: '“Namaskaaram” is a respectful greeting at any time of day.',
        alternatives: ['നമസ്കാരം', 'ഹലോ ഹരി', 'namaskaaram', 'hello hari'],
      },
      {
        goal: 'Ask how Hari is doing',
        owner: line('കണ്ടതിൽ സന്തോഷം!', 'Kandathil santhosham!', 'Nice to meet you!', 'உங்களைச் சந்தித்ததில் மகிழ்ச்சி!'),
        reply: line('സുഖമാണോ?', 'Sukhamaano?', 'How are you?', 'நலமாக இருக்கிறீர்களா?'),
        tip: '“Sukham” means well-being. “Aano?” turns a statement into a question.',
        alternatives: ['എന്തൊക്കെ ഉണ്ട്', 'സുഖമല്ലേ', 'sugamaano', 'sukhamalle', 'enthokke undu'],
      },
    ],
    goodbye: line('സുഖമാണ്. നന്ദി!', 'Sukhamaanu. Nandi!', 'I’m well, thank you!', 'நன்றாக இருக்கிறேன். நன்றி!'),
  },
]

// Keep "missions" for legacy Kochi clients and saved lesson indices.
const courses: Partial<Record<Course, Mission[]>> = { ml: missions, ta: tamilMissions }

export function registerMissions(course: Course, scenes: Mission[]) {
  courses[course] = scenes
}
export function missionsFor(course: Course): Mission[] {
  const found = courses[course]
  if (!found) throw Error('Destination must be loaded before use')
  return found
}
