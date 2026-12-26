<p align="center">
  <img src="public/karka.svg" width="104" height="104" alt="Kili, KARKA’s squirrel companion" />
</p>

<h1 align="center">KARKA</h1>
<p align="center"><strong>Don’t just speak. Learn.</strong></p>

<p align="center">
  Learn a language by walking through a city. Meet Kili, visit ten Indian destinations and practise everyday conversations with local characters.
</p>

<p align="center">
  <a href="https://karka-roan.vercel.app/"><img src="https://img.shields.io/badge/Play_KARKA_Live-ACED85?style=for-the-badge&amp;logo=vercel&amp;logoColor=112D32" alt="Play KARKA Live" /></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#gameplay-gallery">Gameplay gallery</a> ·
  <a href="#how-sarvam-ai-powers-karka">Sarvam integrations</a> ·
  <a href="#installation-and-local-development">Run locally</a>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-155e75?logo=react" />
  <img alt="TypeScript 6" src="https://img.shields.io/badge/TypeScript-6-2563aa?logo=typescript&amp;logoColor=white" />
  <img alt="Three.js with React Three Fiber" src="https://img.shields.io/badge/Three.js-React_Three_Fiber-123c42?logo=threedotjs" />
  <img alt="Sarvam AI speech and coaching" src="https://img.shields.io/badge/Sarvam_AI-Speech_%26_coaching-f3af40" />
  <img alt="Supabase Edge Functions" src="https://img.shields.io/badge/Supabase-Edge_Functions-17574e?logo=supabase" />
</p>

[![Kili and a learner face Mani’s tea stall across a Chennai street, with the first Tamil mission and minimap visible](docs/gallery/chennai.webp)](https://karka-roan.vercel.app/)

## Quick start

[Open KARKA at https://karka-roan.vercel.app](https://karka-roan.vercel.app/) in a recent browser with sound enabled. No installation or sign-in is required.

**Play as a guest.** Enter your name, pick a city and choose **Beginner** for the most help. Walk straight ahead to the tea counter and press **E** or tap **Talk**. Try one of these opening lines.

| City | Ask for tea | Say it aloud |
| --- | --- | --- |
| Chennai | அண்ணா, ஒரு டீ கொடுங்க. | *Annaa, oru tea kodunga.* |
| Kochi | ഒരു ചായ തരാമോ? | *Oru chaaya tharaamo?* |

Choose **Record** to speak or type your reply. Kili can help with the next phrase. [Finish the four-turn order](#how-to-play) or [start a local game](#installation-and-local-development).

## The problem

You recognise the word for tea. Then the shopkeeper asks how much sugar you want. You have to understand a new voice, find the right words and answer politely while someone waits. It is hard to rehearse that second turn with a vocabulary list.

## The solution

KARKA gives each conversation a place and a purpose. Ask a driver for a fare, order half a kilo of tomatoes or find the right bus. The person you meet responds to your request, and the next turn builds on it. Check what the game heard, see why an answer worked, then try another way to say it. The same encounter advances the city's learning path and unlocks a new task.

## Hackathon

**Sarvam Year-End Hackathon · Resolution 04 — Learn a New Skill**

The skill is carrying a conversation through to a practical outcome. A learner can start with a suggested reply, switch to a hint and eventually complete the same exchange independently.

## Explore ten cities

![Illustrated language cards with city names, landmarks and individual progress](docs/gallery/atlas.webp)

| Language | City | Look for | Practise |
| --- | --- | --- | --- |
| Tamil · தமிழ் | Chennai | Marina Beach and Central station | Ordering tea and finding a bus to the beach |
| Malayalam · മലയാളം | Kochi | Backwaters and tiled roofs | Bargaining for bananas at Broadway Market |
| Hindi · हिन्दी | Delhi | India Gate and a metro entrance | Asking for ginger tea and less sugar |
| Telugu · తెలుగు | Hyderabad | Charminar and Irani cafés | Visiting a tea stall and buying a ticket |
| Kannada · ಕನ್ನಡ | Bengaluru | Shaded avenues and gardens | Ordering filter coffee |
| Bengali · বাংলা | Kolkata | Trams, yellow taxis and the bridge | Asking prices in a local market |
| Marathi · मराठी | Mumbai | Waterfront and gateway arch | Agreeing on a ride |
| Gujarati · ગુજરાતી | Ahmedabad | Sabarmati riverfront | Shopping and ordering local food |
| Punjabi · ਪੰਜਾਬੀ | Amritsar | Hall Bazaar and dhabas | Ordering kulcha and choosing a gift |
| Odia · ଓଡ଼ିଆ | Bhubaneswar | Old Town and carved towers | Asking for pakhala with dalma |

The ten courses contain **80 units, 400 vocabulary cards, 60 story missions and 20 optional conversations**. Each story unlocks the next in its city. Two side conversations per city are available from the start.

The interface and default explanations are in English. Malayalam learners can also choose Tamil explanations. Change destinations from **Settings** or **Progress** to pick up where you left off.

## Gameplay gallery

These captures come from the local production build. The street and lesson views use scripted practice. Language tools use deterministic provider fixtures in this gallery. Mobile captures use Chrome touch emulation.

| Kolkata · waterfront | Bhubaneswar · Old Town |
| --- | --- |
| ![Waterfront and the truss bridge](docs/gallery/kolkata.webp) | ![Clay-coloured temple towers](docs/gallery/bhubaneswar.webp) |
| **Bengaluru · on the street** | **Delhi · daily path** |
| ![Kili by the avenue](docs/gallery/bengaluru.webp) | ![The Hindi course trail](docs/gallery/delhi-path.webp) |
| **Amritsar · ask for tea** | **Bhubaneswar · rehearse a word** |
| ![Punjabi dialogue at the chai stall](docs/gallery/amritsar.webp) | ![Odia vocabulary with an example](docs/gallery/odia.webp) |

### Kili’s language tools

Open the grid beside the clock, or start from a word, a lesson or feedback. Choosing another language here keeps you in the same city.

1. **Instant Translate** works in both directions between English and a course language. Swap directions, copy the result or listen. For exact course matches, compare the translation with the lesson meaning and pronunciation.
2. **Scan & Learn** starts with a sample menu for any of the ten cities. You can also select an image, take a photo on supported devices or choose a simple single-page PDF. Read the processing notice before sending. Check the extracted text. If a sample line is missing, compare the image and choose **Use printed sample text**. For a personal page, type any corrections yourself. Then choose **Translate & learn**. Find an item on the page, answer a question and practise a reply.
3. **Saved Phrasebook** keeps selected translations, vocabulary and replies by language. Hide the text and try saying the phrase from its meaning. Record yourself locally, reveal the phrase and compare your recording to the target voice.

| Instant Translate | Scan & Learn |
| --- | --- |
| ![Tamil request and course gloss](docs/gallery/translate.webp) | ![Telugu sample with consent before sending](docs/gallery/menu.webp) |

![A document lesson with source vocabulary, a quiz and a reply to practise](docs/gallery/scan-study.webp)

<p align="center">
  <img width="29%" src="docs/gallery/atlas-mobile.webp" alt="Destination cards on a phone" />
  <img width="29%" src="docs/gallery/delhi-mobile.webp" alt="Delhi with touch controls" />
  <img width="29%" src="docs/gallery/phrasebook.webp" alt="Saved phrases on mobile" />
</p>

## Core features

- **Learn in the world.** Walk, sprint, jump, turn the camera and follow a route on the minimap. Start a conversation when you reach a character. A visit counts on the learning path even if you started in the street.
- **Practise in stages.** Each unit introduces five words with examples, listening exercises, sentence building, speaking practice, a local conversation, a challenge and a reward chest. Words due for review return to the trail.
- **Choose how much help you want.** Beginner shows translations and sample replies. Guided lets you reveal a hint. Immersive asks you to respond independently. Kili offers directions, slow playback and coaching.
- **See progress across sessions.** Review your conversation history, vocabulary mastery, skill breakdown, daily goals and recent activity. The dashboard separates unedited spoken replies from typed or edited replies.
- **Earn rewards.** Collect a unit chest once for 100 XP and 20 coins. The first qualifying challenge each local day pays 30 XP and 5 coins across all cities. Spend coins on optional outfits and hints. Replaying a mission pays no additional mission reward.
- **Hear your surroundings.** Turn towards a passing auto or walk from a tea stall to the shore. Positional audio follows the camera, nearby activity and walking surfaces. The speaker beside the clock mutes all output. **Settings → Sound Settings** has seven independent levels. [Sound design and asset credits](docs/SOUND.md)

## How Sarvam AI powers KARKA

| Product | Model | What it does in the game | Implementation |
| --- | --- | --- | --- |
| Saaras v4 | `saaras:v4` | Transcribes a recording in the selected course language for the learner to review before sending. | [Capture and WAV encoding](src/services/recording.ts) · [Transcription client](src/services/voice.ts) · [Speech handler](supabase/functions/tea/server.ts) |
| Sarvam 105B | `sarvam-105b` | Uses the character, place, objective and recent exchanges to generate a reply, corrections, explanations and Kili’s tips. | [Tamil scenes](supabase/functions/tea/tamilMissions.ts) · [Malayalam scenes](supabase/functions/tea/missions.ts) · [Tutor instructions](supabase/functions/tea/server.ts) · [Validation and scoring](supabase/functions/tea/contract.ts) |
| Bulbul v4 Flash | `bulbul:v4-flash` | Voices dialogue, vocabulary, examples and suggested replies in the selected language. Learners can replay a phrase slowly. | [Synthesis handler](supabase/functions/tea/server.ts) · [Playback](src/components/StudyAudio.tsx) · [Audio focus](src/audio/focus.ts) |
| Mayura | `mayura:v1` | Translates between English and each learning language, including reviewed text from a page. | [Translation and language checks](src/services/tools.ts) |
| Document AI | Printed document digitisation | Extracts a page through a private, asynchronous job. The tutor uses the reviewed source to prepare a quiz and conversation. | [Upload validation and job handling](supabase/functions/tea/documents.ts) · [Interactive lesson](src/components/Tools.tsx) |

### One spoken turn

1. **Speak.** The browser captures up to 15 seconds and converts the clip to mono 16 kHz PCM WAV. Saaras transcribes it in the selected language.
2. **Review.** Check the transcript, edit it if needed and send it. A typed reply in native script or Roman letters skips transcription.
3. **Evaluate.** Sarvam 105B responds in character and explains its assessment. KARKA validates the structured result and calculates a score from five judgments.
4. **Listen and retry.** Bulbul speaks the character’s response. Review the meaning, suggested phrasing and feedback. Retry the same objective or continue once it is met.

| Intent and meaning | Grammar | Vocabulary | Context | Naturalness and politeness |
| ---: | ---: | ---: | ---: | ---: |
| 30 | 20 | 20 | 15 | 15 |

The **100-point score evaluates the submitted words**. It cannot measure accent or pronunciation. A silent recording, failed request or invalid assessment does not become a zero or advance the mission. **Offline practice** checks authored variants and awards no AI score. [Voice contract and recovery behaviour](docs/API_INTEGRATION.md)

## System architecture

```mermaid
flowchart TB
    V["Vercel · Vite build"] --> UI["React + TypeScript"]
    UI <--> City["Three.js + React Three Fiber · selected district"]
    City --> Mixer["Web Audio · positional effects"]
    UI <--> Lessons["Learning path + mission state"]
    Lessons <--> Device["Browser storage · guest progress"]
    Lessons <-->|Optional manual sync| DB["Supabase Auth + Postgres · owner-only rows"]
    UI <-->|Audio, text or a consented document| API["Vercel gateway · POST /api/tea"]
    API <-->|Private gateway token| Edge["Supabase Edge Function · tea"]
    UI <--> Tools["Translator, scanner and phrasebook"]
    Tools <--> Device
    Edge <-->|Translation| MT["Mayura"]
    Edge <-->|Jobs and page text| Doc["Document AI"]
    Edge <-->|Speech to text| STT["Saaras v4"]
    Edge <-->|Conversation + evaluation| Tutor["Sarvam 105B"]
    Edge <-->|Text to speech| TTS["Bulbul v4 Flash"]
```

The browser uses one API route for all ten cities. [The gateway](api/tea.ts) checks the request before forwarding it to [the Edge Function](supabase/functions/tea/index.ts). The same-origin development runner provides that route locally. The city loads its own [district artwork](src/world/town.ts) while the destinations share movement and interaction code. [Architecture guide](docs/ARCHITECTURE.md)

## How to play

### Finish your first conversation

1. Select **Let’s explore**, choose a city and press **Continue**. Pick an avatar, support level and daily goal, then **Start exploring**.
2. Follow the mint arrow and diamond to the tea counter. Press **E** or tap the character’s name. Wait until the greeting finishes.
3. Select **Record**, allow microphone access, speak and stop. Review the transcript before pressing **Send**. You can also type or choose **Use example** in Beginner.
4. Try the phrases below. After each successful reply, choose **Continue conversation**. If you need help, choose **Ask Kili**.
5. Select **Finish mission**. Your first completed tea order earns **120 XP and 50 coins** and unlocks an auto ride. Choose **Keep exploring** and open **Learning Path** to see the completed conversation stop.

| Goal | Tamil with Mani | Malayalam with Biju |
| --- | --- | --- |
| Order tea | அண்ணா, ஒரு டீ கொடுங்க. | ഒരു കടുപ്പമുള്ള ചായ തരാമോ? |
| Ask for a little sugar | சர்க்கரை கொஞ்சம் போதும். | പഞ്ചസാര കുറച്ച് മതി. |
| Ask the price | எவ்வளவு ஆச்சு? | എത്ര രൂപയായി? |
| Pay and thank the owner | இந்தாங்க பத்து ரூபாய். நன்றி! | ഇതാ പത്ത് രൂപ. നന്ദി! |

### Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk and look around | WASD or arrow keys, drag the scene | Joystick, drag the scene |
| Sprint and jump | Hold Shift, press Space | Hold the footprints button, tap the jump arrow |
| Talk nearby | E | Tap **Talk** |
| Map and missions | M and J | Minimap or menu |
| Inventory | I | Menu → Inventory |
| Get a hint | Click Kili | Tap Kili |
| Pause or close | Escape | Pause or close button |

## Installation and local development

### Prerequisites

Use Node.js **24** or newer and **pnpm 12.23.0** as specified in [package.json](package.json). A WebGL 2 browser supports the 3D view. Docker with Linux containers is required for the local voice server. Guest practice works without Docker, a database or API credentials.

```sh
git clone https://github.com/ashubrothaaa007/karka.git
cd karka
pnpm install --frozen-lockfile
pnpm dev
```

Open the address printed by Vite. This starts the frontend with scripted practice. Audio in this mode depends on an installed device voice for the selected language. For a containerised local game, see [Docker setup](docs/DEPLOYMENT.md#offline-practice-with-docker).

### Voice practice

1. Stop the frontend-only server and start Docker.
2. Set `SARVAM_API_KEY` privately in the server environment or in the ignored file `supabase/functions/.env`. Keep it out of frontend variables.
3. Run `pnpm dev:voice`. The runner starts the Supabase Edge Runtime in Docker, generates a temporary gateway token, checks readiness and starts Vite. No hosted Supabase project is required for this local flow.
4. Open [127.0.0.1:5173](http://127.0.0.1:5173). If that port is busy, use `pnpm dev:voice --alternate` and [127.0.0.1:5174](http://127.0.0.1:5174). Restart the runner after changing the function or server environment.

Live transcription, dialogue, hints, synthesis, translation and document processing can consume Sarvam credits. The health check only checks configuration and routing.

### Optional account sync

For a separate development Supabase project, review and apply the [progress migration](supabase/migrations/20261226074701_karka_progress.sql), enable email sign-in and allow the app’s Auth redirect origin. Configure the public variables below, restart Vite and use **Progress → Save to cloud** or **Restore**. [Database setup and isolation checks](docs/DATABASE.md)

## Security and privacy

- **Server credentials.** Only the Edge Function needs the Sarvam key. The production gateway checks the canonical origin, request size and rate limit and authenticates to the function with a separate private token. Keep secrets out of `VITE_` variables and version control.
- **Pages.** KARKA does not save your original upload. Sarvam reports an eight-day retention period for document jobs. Remove names, ticket IDs and embedded file metadata before consenting. Only explicitly saved phrases enter your progress.
- **Microphone.** Recording starts with a user action. City effects fall silent during microphone capture. Live practice sends the recording for transcription and the submitted text for coaching. **Record & compare** on vocabulary cards keeps the clip on the device and discards it when you leave the card.
- **Guest saves.** Progress stays in `karka:city:v2` on the current browser and origin. Each course retains its location, missions, vocabulary, up to 80 saved phrases and up to 500 recent replies, including transcripts and feedback. The avatar, XP, coins, inventory and daily streak are shared. Sound preferences live separately in `karka:sound:v1`.
- **History and sync.** Saves exclude raw audio. **Clear history** removes the active course’s local replies. Cloud sync requires a signed-in user and an explicit save or restore. Save again to replace an older cloud copy. Large snapshots can omit older replies. Row-level security restricts each account to its own row.

## Testing

The [recorded local checks](docs/TESTING.md) include **170 passing automated tests across 20 files**, a production build, a ten-city WebGL walkthrough on desktop and emulated touch, and a scripted walkthrough of all 16 original conversations. A repeated mission or chest awarded no duplicate payout. Simulated microphone failures and a failed assessment preserved the current objective.

The new browser checks cover ten sample menus, OCR correction, quizzes, phrase saving, replay and restoration with mocked responses. A live server check used a synthesized Odia request for tea to test Bulbul, Saaras and the 105B tutor. Bidirectional Mayura requests succeeded for Hindi and Odia. A Hindi ginger tea order came back as ginger ale. The translator includes a lesson gloss for exact curriculum matches.

In the original hosted release, Saaras transcribed synthetic Tamil and Malayalam orders, Sarvam 105B evaluated the requests, and Bulbul generated both vendors’ replies and individual vocabulary words. A Tamil order for coffee during the tea task received a correction and stayed on the same step. The [release checks](docs/TESTING.md#hosted-release) distinguish live calls from replayed browser tests. Human speech recognition, physical phone performance and speaker echo need hands-on checks.

### Reproduce the checks

Run the following from the project root. The Playwright checks use local Chrome or Chromium. If needed, install the browser with `pnpm exec playwright install chromium`.

```sh
pnpm typecheck
pnpm test
pnpm build
node scripts/check-release.mjs
pnpm test:game
pnpm test:destinations
pnpm test:regions
pnpm test:tools
pnpm test:journey
pnpm test:sound
pnpm test:acoustics
```

The build runs TypeScript and writes `dist`. Use `pnpm preview` to inspect the static build. Browser gameplay tests isolate provider requests. The acoustics check measures stereo positioning, distance and microphone isolation with local audio.

**Billable voice checks** require the voice runner in another terminal. Run `pnpm test:voice` for Malayalam or `pnpm test:voice --tamil` for Tamil. Append `--alternate` if the runner uses port 5174. Each check synthesizes one order, transcribes it, evaluates it and synthesizes the reply.

## Deployment

Deploy the frontend and same-origin gateway together. Hosting only `dist` provides scripted practice.

| Scope | Configuration |
| --- | --- |
| Supabase Edge Function | `SARVAM_API_KEY`, `KARKA_GATEWAY_TOKEN` |
| Vercel server | `KARKA_GATEWAY_TOKEN`, `KARKA_SUPABASE_PROJECT_REF`, `KARKA_APP_ORIGIN` |
| Optional browser sync | `VITE_SUPABASE_SYNC_ENABLED`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, optionally `VITE_SUPABASE_GOOGLE` |

1. Connect the repository root to Vercel. Use **main**, the Vite preset, Node.js 24 and the pinned installation and build commands in [vercel.json](vercel.json). Keep the `api` directory alongside the frontend.
2. Generate a private 32-byte random token encoded as 64 hexadecimal characters. Store the same `KARKA_GATEWAY_TOKEN` on Supabase and Vercel. Set `SARVAM_API_KEY` only in Supabase Edge Function secrets.
3. Deploy [the tea function](supabase/functions/tea) to the intended Supabase project using [the repository configuration](supabase/config.toml). Its handler checks the private gateway token on every request, including health checks. Optional progress sync uses the separate database setup above.
4. Set the Vercel project reference and canonical HTTPS origin without a trailing slash. Configure the Vercel Firewall SDK rule `karka-voice` with a per-IP fixed window. Verify the limit before enabling public voice traffic. The gateway refuses live calls when it cannot verify enforcement.
5. Deploy and open the HTTPS site in a fresh guest browser. Check each city, confirm the same-origin health request succeeds, then verify real transcription, feedback and audio separately. Confirm malformed and cross-origin requests are rejected. Follow the [deployment checks](docs/DEPLOYMENT.md).

## Known limitations

- Native speakers should review the new courses for regional usage. Machine translations, scan results and AI explanations can be wrong. Review the source before relying on a price, time or direction.
- This release uses turn-based conversations. Voice Agents needs a provisioned agent and authenticated streaming setup.

- The ten districts are compact, stylised places. Travel times, fares and platform directions belong to the practice scenarios.
- Devices without WebGL 2 can use the overhead map. Three-dimensional rendering and sustained frame rates vary by device.
- A model can misunderstand accents or regional wording. Review the transcript and coaching before retrying. Scripted practice recognises a limited set of expressions.
- Guest progress belongs to one browser origin. Changing browsers, clearing local data or moving between a local and hosted site requires a separate save or restore to carry progress over.

## Author

Built by [@ashubrothaaa007](https://github.com/ashubrothaaa007) for the Sarvam Year-End Hackathon.
