import { type KiliLine, type KiliMode } from '../../supabase/functions/tea/kili'
import { type Course } from './destinations'
import { matchesTurn, missionsFor, type Line } from './missions'
import { mentionedIn, unitsFor, vocabularyFor } from './vocabulary'

type Phrase = [native: string, roman: string]
type Local = {
  hello: Phrase; day: Phrase; well: Phrase; where: Phrase; went: [...Phrase, string]
  buy: Phrase; bought: [...Phrase, string]; like: Phrase; yes: Phrase
  skills: Phrase; skill: Phrase; team: Phrase; help: Phrase; learn: Phrase; goal: Phrase
  say: Phrase; bye: Phrase; market: string
}

// Original Kili dialogue, separate from the NPC checkpoint and grade book.
// The English glosses below are shared for structurally equivalent questions.
const local: Record<Course, Local> = {
  ta: {
    hello:['வணக்கம்! எதைப் பற்றிப் பேசலாம்?','Vanakkam! Edhaip pattri pesalaam?'],
    day:['இன்று எப்படி இருந்தது?','Indru eppadi irundhadhu?'], well:['இன்று நல்ல நாளாக இருந்தது.','Indru nalla naalaaga irundhadhu.'],
    where:['இன்று எங்கே போனீங்க?','Indru enge poneenga?'], went:['மயிலாப்பூர் சந்தைக்குப் போனேன்.','Mayilaappoor sandhaikkup ponen.','I went to Mylapore market.'],
    buy:['என்ன வாங்கினீங்க?','Enna vaangineenga?'], bought:['மல்லிகைப் பூ வாங்கினேன்.','Malligaip poo vaanginen.','I bought jasmine flowers.'],
    like:['உங்களுக்குப் பிடித்ததா?','Ungalukkup pidithadhaa?'], yes:['ஆமாம், ரொம்பப் பிடித்தது.','Aamaam, rombap pidithadhu.'],
    skills:['நீங்க எதில் திறமைசாலி?','Neenga edhil thiramaisaali?'], skill:['நான் நன்றாகப் படம் வரைவேன்.','Naan nandraagap padam varaiven.'],
    team:['குழுவுக்கு எப்படி உதவுவீங்க?','Kuzhuvukku eppadi udhavuveenga?'], help:['நான் சுவரொட்டி தயாரிப்பேன்.','Naan suvarotti thayarippen.'],
    learn:['என்ன கற்றுக்கொள்ள விரும்புறீங்க?','Enna katrukkolla virumbureenga?'], goal:['கதை சொல்லக் கற்றுக்கொள்ள விரும்புகிறேன்.','Kadhai sollak katrukkolla virumbugiren.'],
    say:['இதைத் தமிழில் எப்படிச் சொல்வீங்க?','Idhaith Tamizhil eppadich solveenga?'], bye:['மீண்டும் சந்திப்போம்!','Meendum sandhippom!'], market:'சந்தை|கடை|sandhai|kadai',
  },
  ml: {
    hello:['നമസ്കാരം! എന്തിനെക്കുറിച്ച് സംസാരിക്കാം?','Namaskaaram! Enthinekkurich samsaarikkaam?'],
    day:['ഇന്ന് എങ്ങനെയുണ്ടായിരുന്നു?','Innu enganeyundaayirunnu?'], well:['ഇന്ന് നല്ല ദിവസമായിരുന്നു.','Innu nalla divasamaayirunnu.'],
    where:['ഇന്ന് എവിടെ പോയി?','Innu evide poyi?'], went:['മട്ടാഞ്ചേരിയിലെ ചന്തയിൽ പോയി.','Mattaancheriyile chanthayil poyi.','I went to the market in Mattancherry.'],
    buy:['എന്താണ് വാങ്ങിയത്?','Enthaanu vaangiyathu?'], bought:['കുരുമുളക് വാങ്ങി.','Kurumulaku vaangi.','I bought black pepper.'],
    like:['ഇഷ്ടപ്പെട്ടോ?','Ishtappetto?'], yes:['അതെ, ഒരുപാട് ഇഷ്ടപ്പെട്ടു.','Athe, orupaadu ishtappettu.'],
    skills:['നിങ്ങൾക്ക് എന്താണ് നന്നായി ചെയ്യാനറിയുന്നത്?','Ningalkku enthaanu nannaayi cheyyaanariyunnathu?'], skill:['ഞാൻ നന്നായി ചിത്രം വരയ്ക്കും.','Njaan nannaayi chithram varaykkum.'],
    team:['സംഘത്തെ എങ്ങനെ സഹായിക്കും?','Sanghathe engane sahaayikkum?'], help:['ഞാൻ പോസ്റ്റർ തയ്യാറാക്കും.','Njaan poster thayyaaraakkum.'],
    learn:['എന്താണ് പഠിക്കാൻ ആഗ്രഹിക്കുന്നത്?','Enthaanu padikkaan aagrahikkunnathu?'], goal:['കഥ പറയാൻ പഠിക്കണം.','Katha parayaan padikkanam.'],
    say:['ഇത് മലയാളത്തിൽ എങ്ങനെ പറയും?','Ithu Malayaalathil engane parayum?'], bye:['വീണ്ടും കാണാം!','Veendum kaanaam!'], market:'ചന്ത|കടയിൽ|chantha|kadayil',
  },
  hi: {
    hello:['नमस्ते! किस बारे में बात करें?','Namaste! Kis baare mein baat karein?'],
    day:['आज आपका दिन कैसा रहा?','Aaj aapka din kaisa raha?'], well:['आज का दिन अच्छा रहा।','Aaj ka din achchha raha.'],
    where:['आज आप कहाँ गए थे?','Aaj aap kahaan gaye the?'], went:['मैं चाँदनी चौक के बाज़ार गया था।','Main Chaandni Chowk ke bazaar gaya tha.','I went to Chandni Chowk market.'],
    buy:['आपने क्या खरीदा?','Aapne kya khareeda?'], bought:['मैंने एक पतंग खरीदी।','Maine ek patang khareedi.','I bought a kite.'],
    like:['आपको पसंद आया?','Aapko pasand aaya?'], yes:['हाँ, बहुत पसंद आया।','Haan, bahut pasand aaya.'],
    skills:['आप किस काम में अच्छे हैं?','Aap kis kaam mein achchhe hain?'], skill:['मैं अच्छी तस्वीरें बनाता हूँ।','Main achchhi tasveerein banaata hoon.'],
    team:['आप टीम की मदद कैसे करेंगे?','Aap team ki madad kaise karenge?'], help:['मैं पोस्टर बनाऊँगा।','Main poster banaaoonga.'],
    learn:['आप क्या सीखना चाहते हैं?','Aap kya seekhna chaahte hain?'], goal:['मैं कहानी सुनाना सीखना चाहता हूँ।','Main kahaani sunaana seekhna chaahta hoon.'],
    say:['इसे हिन्दी में कैसे कहेंगे?','Ise Hindi mein kaise kahenge?'], bye:['फिर मिलेंगे!','Phir milenge!'], market:'बाज़?ार|मंडी|दुकान|bazaar|dukaan',
  },
  te: {
    hello:['నమస్కారం! దేని గురించి మాట్లాడుకుందాం?','Namaskaaram! Deni gurinchi maatlaadukundaam?'],
    day:['ఈ రోజు ఎలా గడిచింది?','Ee roju elaa gadichindi?'], well:['ఈ రోజు బాగా గడిచింది.','Ee roju baagaa gadichindi.'],
    where:['ఈ రోజు ఎక్కడికి వెళ్లారు?','Ee roju ekkadiki vellaaru?'], went:['లాడ్ బజారుకి వెళ్లాను.','Laad bazaaruki vellaanu.','I went to Laad Bazaar.'],
    buy:['ఏం కొన్నారు?','Em konnaaru?'], bought:['రంగుల గాజులు కొన్నాను.','Rangula gaajulu konnaanu.','I bought colourful bangles.'],
    like:['మీకు నచ్చిందా?','Meeku nachchindaa?'], yes:['అవును, చాలా నచ్చింది.','Avunu, chaalaa nachchindi.'],
    skills:['మీరు ఏ పని బాగా చేస్తారు?','Meeru e pani baagaa chestaaru?'], skill:['నేను బొమ్మలు బాగా వేస్తాను.','Nenu bommalu baagaa vestaanu.'],
    team:['జట్టుకి ఎలా సహాయం చేస్తారు?','Jattuki elaa sahaayam chestaaru?'], help:['నేను పోస్టర్ తయారు చేస్తాను.','Nenu poster tayaaru chestaanu.'],
    learn:['మీరు ఏం నేర్చుకోవాలనుకుంటున్నారు?','Meeru em nerchukovaalanukuntunnaaru?'], goal:['కథ చెప్పడం నేర్చుకోవాలి.','Katha cheppadam nerchukovaali.'],
    say:['దీన్ని తెలుగులో ఎలా చెబుతారు?','Deenni Telugulo elaa chebutaaru?'], bye:['మళ్లీ కలుద్దాం!','Mallee kaluddaam!'], market:'బజార|సంత|షాపు|santa|santha',
  },
  kn: {
    hello:['ನಮಸ್ಕಾರ! ಯಾವುದರ ಬಗ್ಗೆ ಮಾತಾಡೋಣ?','Namaskaara! Yaavudara bagge maataadona?'],
    day:['ಇವತ್ತು ದಿನ ಹೇಗಿತ್ತು?','Ivattu dina hegittu?'], well:['ಇವತ್ತು ಒಳ್ಳೆಯ ದಿನವಾಗಿತ್ತು.','Ivattu olleya dinavaagittu.'],
    where:['ಇವತ್ತು ಎಲ್ಲಿ ಹೋಗಿದ್ರಿ?','Ivattu elli hogidri?'], went:['ಕೆ. ಆರ್. ಮಾರುಕಟ್ಟೆಗೆ ಹೋಗಿದ್ದೆ.','Ke Aar maarukattege hogidde.','I went to KR Market.'],
    buy:['ಏನು ತಗೊಂಡ್ರಿ?','Enu tagondri?'], bought:['ಗುಲಾಬಿ ಹೂ ತಗೊಂಡೆ.','Gulaabi hoo tagonde.','I bought roses.'],
    like:['ನಿಮಗೆ ಇಷ್ಟವಾಯಿತಾ?','Nimage ishtavaayitaa?'], yes:['ಹೌದು, ತುಂಬಾ ಇಷ್ಟವಾಯಿತು.','Haudu, tumbaa ishtavaayitu.'],
    skills:['ನೀವು ಯಾವ ಕೆಲಸ ಚೆನ್ನಾಗಿ ಮಾಡುತ್ತೀರಿ?','Neevu yaava kelasa chennaagi maadutteeri?'], skill:['ನಾನು ಚೆನ್ನಾಗಿ ಚಿತ್ರ ಬಿಡಿಸುತ್ತೇನೆ.','Naanu chennaagi chitra bidisuttene.'],
    team:['ತಂಡಕ್ಕೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡುತ್ತೀರಿ?','Tandakke hege sahaaya maadutteeri?'], help:['ನಾನು ಪೋಸ್ಟರ್ ಮಾಡುತ್ತೇನೆ.','Naanu poster maaduttene.'],
    learn:['ನೀವು ಏನು ಕಲಿಯಲು ಬಯಸುತ್ತೀರಿ?','Neevu enu kaliyalu bayasutteeri?'], goal:['ನಾನು ಕಥೆ ಹೇಳಲು ಕಲಿಯಬೇಕು.','Naanu kathe helalu kaliyabeku.'],
    say:['ಇದನ್ನು ಕನ್ನಡದಲ್ಲಿ ಹೇಗೆ ಹೇಳುತ್ತೀರಿ?','Idannu Kannadadalli hege helutteeri?'], bye:['ಮತ್ತೆ ಸಿಗೋಣ!','Matte sigona!'], market:'ಮಾರುಕಟ್ಟೆ|ಅಂಗಡಿ|maarukatte|angadi',
  },
  bn: {
    hello:['নমস্কার! কী নিয়ে কথা বলব?','Nomoshkar! Ki niye kotha bolbo?'],
    day:['আজ দিনটা কেমন কাটল?','Aaj dinta kemon katlo?'], well:['আজ দিনটা ভালো কাটল।','Aaj dinta bhalo katlo.'],
    where:['আজ কোথায় গিয়েছিলেন?','Aaj kothay giyechhilen?'], went:['গড়িয়াহাট বাজারে গিয়েছিলাম।','Gariahat bajare giyechhilam.','I went to Gariahat market.'],
    buy:['কী কিনলেন?','Ki kinlen?'], bought:['আমি একটা শাড়ি কিনেছি।','Ami ekta shari kinechhi.','I bought a sari.'],
    like:['আপনার ভালো লাগল?','Apnar bhalo laglo?'], yes:['হ্যাঁ, খুব ভালো লাগল।','Hyan, khub bhalo laglo.'],
    skills:['আপনি কোন কাজটা ভালো পারেন?','Apni kon kajta bhalo paren?'], skill:['আমি ভালো ছবি আঁকি।','Ami bhalo chhobi aanki.'],
    team:['দলকে কীভাবে সাহায্য করবেন?','Dolke kibhabe shahajjo korben?'], help:['আমি পোস্টার বানাব।','Ami poster banabo.'],
    learn:['আপনি কী শিখতে চান?','Apni ki shikhte chan?'], goal:['আমি গল্প বলা শিখতে চাই।','Ami golpo bola shikhte chai.'],
    say:['এটা বাংলায় কীভাবে বলবেন?','Eta Banglay kibhabe bolben?'], bye:['আবার দেখা হবে!','Abar dekha hobe!'], market:'বাজার|দোকান|bajar|dokan',
  },
  mr: {
    hello:['नमस्कार! कशाबद्दल बोलूया?','Namaskaar! Kashaabaddal boluya?'],
    day:['आजचा दिवस कसा गेला?','Aajcha divas kasa gela?'], well:['आजचा दिवस छान गेला.','Aajcha divas chhaan gela.'],
    where:['आज कुठे गेलात?','Aaj kuthe gelaat?'], went:['मी दादरच्या बाजारात गेलो.','Mi Dadarchya baajaarat gelo.','I went to Dadar market.'],
    buy:['काय घेतलं?','Kaay ghetla?'], bought:['मी आंबे घेतले.','Mi aambe ghetle.','I bought mangoes.'],
    like:['तुम्हाला आवडलं का?','Tumhaala aavadla ka?'], yes:['हो, खूप आवडलं.','Ho, khoop aavadla.'],
    skills:['तुम्हाला कोणतं काम चांगलं जमतं?','Tumhaala konta kaam chaangla jamta?'], skill:['मी छान चित्र काढतो.','Mi chhaan chitra kaadhto.'],
    team:['तुम्ही संघाला कशी मदत कराल?','Tumhi sanghaala kashi madat karaal?'], help:['मी पोस्टर बनवेन.','Mi poster banaven.'],
    learn:['तुम्हाला काय शिकायचं आहे?','Tumhaala kaay shikaaycha aahe?'], goal:['मला गोष्ट सांगायला शिकायचं आहे.','Mala goshta saangaayla shikaaycha aahe.'],
    say:['हे मराठीत कसं म्हणाल?','He Marathit kasa mhanaal?'], bye:['पुन्हा भेटूया!','Punha bhetuya!'], market:'बाजार|दुकान|baajaar|dukaan',
  },
  gu: {
    hello:['નમસ્તે! શેના વિશે વાત કરીએ?','Namaste! Shena vishe vaat karie?'],
    day:['આજનો દિવસ કેવો રહ્યો?','Aajno divas kevo rahyo?'], well:['આજનો દિવસ સારો રહ્યો.','Aajno divas saaro rahyo.'],
    where:['આજે ક્યાં ગયા હતા?','Aaje kyaan gaya hata?'], went:['માણેક ચોકના બજારમાં ગયો હતો.','Manek Chokna bajaarmaan gayo hato.','I went to Manek Chowk market.'],
    buy:['શું ખરીદ્યું?','Shu kharidyu?'], bought:['મેં મુખવાસ ખરીદ્યો.','Me mukhvaas kharidyo.','I bought a mouth freshener mix.'],
    like:['તમને ગમ્યું?','Tamne gamyu?'], yes:['હા, બહુ ગમ્યું.','Haa, bahu gamyu.'],
    skills:['તમને કયું કામ સારું આવડે છે?','Tamne kayu kaam saaru aavde chhe?'], skill:['હું સરસ ચિત્ર દોરું છું.','Hu saras chitra doru chhu.'],
    team:['ટીમને કેવી રીતે મદદ કરશો?','Teamne kevi rite madad karsho?'], help:['હું પોસ્ટર બનાવીશ.','Hu poster banaavish.'],
    learn:['તમે શું શીખવા માંગો છો?','Tame shu shikhva maango chho?'], goal:['મારે વાર્તા કહેતાં શીખવું છે.','Maare vaarta kehtaa shikhvu chhe.'],
    say:['આને ગુજરાતીમાં શું કહેશો?','Aane Gujarati ma shu kahesho?'], bye:['ફરી મળીશું!','Fari malishu!'], market:'બજાર|દુકાન|bajaar|dukaan',
  },
  pa: {
    hello:['ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਕਿਸ ਬਾਰੇ ਗੱਲ ਕਰੀਏ?','Sat sri akaal! Kis baare gall kariye?'],
    day:['ਅੱਜ ਦਾ ਦਿਨ ਕਿਵੇਂ ਰਿਹਾ?','Ajj da din kiven riha?'], well:['ਅੱਜ ਦਾ ਦਿਨ ਵਧੀਆ ਰਿਹਾ।','Ajj da din vadhiya riha.'],
    where:['ਅੱਜ ਕਿੱਥੇ ਗਏ ਸੀ?','Ajj kithe gaye si?'], went:['ਮੈਂ ਹਾਲ ਬਾਜ਼ਾਰ ਗਿਆ ਸੀ।','Main Hall Bazaar giya si.','I went to Hall Bazaar.'],
    buy:['ਕੀ ਖਰੀਦਿਆ?','Ki khareedya?'], bought:['ਮੈਂ ਫੁਲਕਾਰੀ ਖਰੀਦੀ।','Main phulkaari khareedi.','I bought phulkari embroidery.'],
    like:['ਤੁਹਾਨੂੰ ਚੰਗਾ ਲੱਗਿਆ?','Tuhaanu changa laggya?'], yes:['ਹਾਂ, ਬਹੁਤ ਚੰਗਾ ਲੱਗਿਆ।','Haan, bahut changa laggya.'],
    skills:['ਤੁਸੀਂ ਕਿਹੜਾ ਕੰਮ ਵਧੀਆ ਕਰਦੇ ਹੋ?','Tusi kehra kamm vadhiya karde ho?'], skill:['ਮੈਂ ਵਧੀਆ ਤਸਵੀਰਾਂ ਬਣਾਉਂਦਾ ਹਾਂ।','Main vadhiya tasveeraan banaaunda haan.'],
    team:['ਤੁਸੀਂ ਟੀਮ ਦੀ ਮਦਦ ਕਿਵੇਂ ਕਰੋਗੇ?','Tusi team di madad kiven karoge?'], help:['ਮੈਂ ਪੋਸਟਰ ਬਣਾਵਾਂਗਾ।','Main poster banaavaanga.'],
    learn:['ਤੁਸੀਂ ਕੀ ਸਿੱਖਣਾ ਚਾਹੁੰਦੇ ਹੋ?','Tusi ki sikhna chaahunde ho?'], goal:['ਮੈਂ ਕਹਾਣੀ ਸੁਣਾਉਣੀ ਸਿੱਖਣਾ ਚਾਹੁੰਦਾ ਹਾਂ।','Main kahaani sunaauni sikhna chaahunda haan.'],
    say:['ਇਸ ਨੂੰ ਪੰਜਾਬੀ ਵਿੱਚ ਕੀ ਕਹਿੰਦੇ ਹਨ?','Is nu Punjabi vich ki kehnde han?'], bye:['ਫੇਰ ਮਿਲਾਂਗੇ!','Fer milaange!'], market:'ਬਾਜ਼?ਾਰ|ਦੁਕਾਨ|dukaan',
  },
  od: {
    hello:['ନମସ୍କାର! କେଉଁ ବିଷୟରେ କଥା ହେବା?','Namaskaar! Keun bishayare kathaa hebaa?'],
    day:['ଆଜି ଦିନଟି କେମିତି କଟିଲା?','Aaji dinati kemiti katilaa?'], well:['ଆଜି ଦିନଟି ଭଲରେ କଟିଲା।','Aaji dinati bhalare katilaa.'],
    where:['ଆଜି କୁଆଡ଼େ ଯାଇଥିଲେ?','Aaji kuaade jaaithile?'], went:['ମୁଁ ଏକ ନମ୍ବର ହାଟକୁ ଯାଇଥିଲି।','Mun eka nambar haataku jaaithili.','I went to Unit 1 market.'],
    buy:['କଣ କିଣିଲେ?','Kana kinile?'], bought:['ମୁଁ ଛେନାପୋଡ଼ କିଣିଲି।','Mun chhenapoda kinili.','I bought chhena poda.'],
    like:['ଆପଣଙ୍କୁ ଭଲ ଲାଗିଲା କି?','Aapananku bhala laagilaa ki?'], yes:['ହଁ, ବହୁତ ଭଲ ଲାଗିଲା।','Han, bahuta bhala laagilaa.'],
    skills:['ଆପଣ କେଉଁ କାମ ଭଲ କରନ୍ତି?','Aapana keun kaama bhala karanti?'], skill:['ମୁଁ ଭଲ ଚିତ୍ର ଆଙ୍କେ।','Mun bhala chitra aanke.'],
    team:['ଦଳକୁ କିପରି ସାହାଯ୍ୟ କରିବେ?','Dalaku kipari saahaajya karibe?'], help:['ମୁଁ ପୋଷ୍ଟର ତିଆରି କରିବି।','Mun poster tiaari karibi.'],
    learn:['ଆପଣ କଣ ଶିଖିବାକୁ ଚାହାନ୍ତି?','Aapana kana shikhibaaku chaahanti?'], goal:['ମୁଁ ଗପ କହିବାକୁ ଶିଖିବାକୁ ଚାହେଁ।','Mun gapa kahibaaku shikhibaaku chahen.'],
    say:['ଏହାକୁ ଓଡ଼ିଆରେ କଣ କହିବେ?','Ehaaku Odiaare kana kahibe?'], bye:['ପୁଣି ଦେଖା ହେବା!','Puni dekhaa hebaa!'], market:'ହାଟ|ବଜାର|haata|bajaar',
  },
}

export type Cue = {
  line: KiliLine; example: KiliLine; note: string; matches: (value: string) => boolean
}
const convert = ({ml,roman,en}: Line): KiliLine => ({native:ml,roman,en})
const phrase = ([native,roman]: Phrase, en: string): KiliLine => ({native,roman,en})
const same = (value: string) => value.normalize().toLowerCase().replace(/[\p{P}\p{S}\s]+/gu, '')
function cue(line: KiliLine, example: KiliLine, note: string, variants: string[] = []): Cue {
  const accepted = [example.native, example.roman, ...variants].map(same)
  return { line, example, note, matches: value => accepted.includes(same(value)) }
}

// The example is one possible speaker. Also accept feminine first-person
// agreement in the offline interview without inferring the learner's gender.
const interviewVariants: Partial<Record<Course, Partial<Record<'skill' | 'help' | 'goal', Phrase>>>> = {
  hi: {
    skill: ['मैं अच्छी तस्वीरें बनाती हूँ।', 'Main achchhi tasveerein banaati hoon.'],
    help: ['मैं पोस्टर बनाऊँगी।', 'Main poster banaaoongi.'],
    goal: ['मैं कहानी सुनाना सीखना चाहती हूँ।', 'Main kahaani sunaana seekhna chaahti hoon.'],
  },
  mr: { skill: ['मी छान चित्र काढते.', 'Mi chhaan chitra kaadhte.'] },
  pa: {
    skill: ['ਮੈਂ ਵਧੀਆ ਤਸਵੀਰਾਂ ਬਣਾਉਂਦੀ ਹਾਂ।', 'Main vadhiya tasveeraan banaaundi haan.'],
    help: ['ਮੈਂ ਪੋਸਟਰ ਬਣਾਵਾਂਗੀ।', 'Main poster banaavaangi.'],
    goal: ['ਮੈਂ ਕਹਾਣੀ ਸੁਣਾਉਣੀ ਸਿੱਖਣਾ ਚਾਹੁੰਦੀ ਹਾਂ।', 'Main kahaani sunaauni sikhna chaahundi haan.'],
  },
}

export function goodbye(course: Course) {
  return phrase(local[course].bye,'See you again!')
}
export function saysGoodbye(course: Course, value: string) {
  return ['bye','goodbye','bye bye',...local[course].bye].some(s => same(s) === same(value))
}

const introduction: Record<Course,Phrase> = {
  ta:['உங்களைப் பற்றி கொஞ்சம் சொல்லுங்கள்.','Ungalaip pattri konjam sollungal.'],
  ml:['നിങ്ങളെക്കുറിച്ച് അൽപ്പം പറയാമോ?','Ningalekkurichu alpam parayaamo?'],
  hi:['अपने बारे में थोड़ा बताइए।','Apne baare mein thoda bataaiye.'],
  te:['మీ గురించి కొంచెం చెప్పండి.','Mee gurinchi konchem cheppandi.'],
  kn:['ನಿಮ್ಮ ಬಗ್ಗೆ ಸ್ವಲ್ಪ ಹೇಳಿ.','Nimma bagge swalpa heli.'],
  bn:['আপনার সম্পর্কে একটু বলুন।','Apnar shomporke ektu bolun.'],
  mr:['तुमच्याबद्दल थोडं सांगा.','Tumchyabaddal thodam sanga.'],
  gu:['તમારા વિશે થોડું કહો.','Tamara vishe thodun kaho.'],
  pa:['ਆਪਣੇ ਬਾਰੇ ਥੋੜ੍ਹਾ ਦੱਸੋ।','Aapne baare thoda dasso.'],
  od:['ନିଜ ବିଷୟରେ ଟିକେ କୁହନ୍ତୁ।','Nija bishayare tike kuhantu.'],
}
const interviewWord: Record<Course,Phrase> = {
  ta:['படம்','padam'], ml:['ചിത്രം','chithram'], hi:['तस्वीरें','tasveerein'],
  te:['బొమ్మలు','bommalu'], kn:['ಚಿತ್ರ','chitra'], bn:['ছবি','chhobi'],
  mr:['चित्र','chitra'], gu:['ચિત્ર','chitra'], pa:['ਤਸਵੀਰਾਂ','tasveeraan'], od:['ଚିତ୍ର','chitra'],
}
export function usefulWords(course: Course, mode: KiliMode, transcript: string): KiliLine[] {
  const vocabulary = vocabularyFor(course).filter(mentionedIn(transcript))
    .sort((a,b)=>b.ml.length-a.ml.length)
    .map(({ml:native,roman,en})=>({native,roman,en}))
  if (mode==='interview') {
    const noun = ['hi','te','pa'].includes(course) ? 'pictures' : 'picture'
    if (transcript.includes(interviewWord[course][0])) vocabulary.unshift(phrase(interviewWord[course],noun))
  }
  if (!vocabulary.length && mode === 'interview') {
    vocabulary.push(phrase(local[course].skills,'What are you good at?'))
  }
  if (!vocabulary.length) {
    const {ml:native,roman,en} = unitsFor(course)[0].words[0]
    vocabulary.push({native,roman,en})
  }
  return vocabulary.filter((word,i)=>vocabulary.findIndex(w=>w.native===word.native)===i).slice(0,3)
}

export function kiliCues(course: Course, mode: KiliMode, replies: string[] = []): Cue[] {
  const s = local[course]
  if (mode === 'interview') return [
    cue(phrase(introduction[course],'Tell me a little about yourself.'), phrase(s.skill,'I draw well.'),'Describe a skill using a verb and the word for “well”.', interviewVariants[course]?.skill),
    cue(phrase(s.team,'How will you help the team?'), phrase(s.help,'I’ll make a poster.'),'Try the future tense for something you plan to do.', interviewVariants[course]?.help),
    cue(phrase(s.learn,'What would you like to learn?'), phrase(s.goal,'I want to learn to tell stories.'),'Use the expression for wanting to learn a new skill.', interviewVariants[course]?.goal),
  ]
  if (mode === 'free' || mode === 'day') {
    const where = cue(phrase(s.where,'Where did you go today?'), phrase([s.went[0],s.went[1]],s.went[2]),'Try a place name with the past tense of “go”.')
    const buy = cue(phrase(s.buy,'What did you buy?'), phrase([s.bought[0],s.bought[1]],s.bought[2]),'Pair the item with the past tense of “buy”.',
      course === 'mr' ? ['Mi aambee ghetle.'] : [])
    const like = cue(phrase(s.like,'Did you like it?'),phrase(s.yes,'Yes, I liked it a lot.'),'Add emphasis with the word for “a lot”.')
    const today = cue(phrase(s.day,'How was your day?'),phrase(s.well,'It was a good day.'),'Add a word that describes your day.')
    const market = new RegExp('market|bazaar|shopping|'+s.market,'iu')
    const first = mode === 'free' ? { ...where, line:phrase(s.hello,'Hello! What shall we talk about?') } : today
    if (market.test(replies[0] ?? '')) return [first,buy,like]
    return [first,where,market.test(replies[1] ?? '') ? buy : like]
  }
  if (mode === 'revision') {
    return [0,2,3].map(i=>{
      const {ml,roman,en,example} = unitsFor(course)[i].words[0]
      const prompt = phrase(s.say,'How would you say this word?')
      const word = ' “'+en+'”'
      return cue({ native:prompt.native+word, roman:prompt.roman+word, en:prompt.en+word },
        {native:ml,roman,en}, 'In a sentence · '+example.en, course === 'bn' && ml === 'ভাঁড়' ? ['bhaar', 'bhar'] : [])
    })
  }
  const mission = { daily:0, shopping:2, travel:3, restaurant:5 }[mode]
  return missionsFor(course)[mission].turns.slice(0,3).map(turn=>({
    line:convert(turn.owner), example:convert(turn.reply), note:turn.tip, matches:value=>matchesTurn(turn,value),
  }))
}
