<p align="center">
  <img src="public/karka.svg" width="104" height="104" alt="Kili, KARKA’s squirrel companion" />
</p>

<h1 align="center">KARKA</h1>
<p align="center"><strong>Don’t just speak. Learn.</strong></p>

<p align="center">
  Walk through Chennai or Kochi with Kili and practise Tamil or Malayalam by talking to the people you meet in a 3D city.
</p>

<p align="center">
  <a href="https://karka-roan.vercel.app/"><img src="https://img.shields.io/badge/Play_KARKA_Live-ACED85?style=for-the-badge&amp;logo=vercel&amp;logoColor=112D32" alt="Play KARKA Live" /></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#gameplay-gallery">Gameplay gallery</a> ·
  <a href="#how-sarvam-ai-powers-karka">Voice pipeline</a> ·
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

## Explore two cities

| | தமிழ் · Chennai, Tamil Nadu | മലയാളം · Kochi, Kerala |
| --- | --- | --- |
| **Language** | Tamil · `ta-IN` | Malayalam · `ml-IN` |
| **On the street** | Yellow autos, a neighbourhood tea stall, Chennai Central and Marina Beach | Tiled roofs, Broadway Market, the jetty and boats along Marine Drive |
| **1 · Tea** | Order from Mani and choose your sugar | Ask Biju for a strong chai |
| **2 · Auto** | Negotiate a ride to Central with Kumar | Agree on a fare to Ernakulam Station with Ravi |
| **3 · Market** | Buy tomatoes and coriander from Selvi | Bargain with Latha for a kilo of bananas |
| **4 · Bus** | Ask Murugan which bus goes to Marina | Check Nasir’s route to Fort Kochi and buy a ticket |
| **5 · Station** | Ask Revathi for the Coimbatore train platform | Confirm directions to the Thrissur train with Meera |
| **6 · Food** | Order breakfast and filter coffee from Gopal | Ask Jose for a vegetarian meal and extra avial |
| **Optional chats** | Buy sundal from Priya or choose a storybook with Arun | Find a sunset spot with Anu or greet Hari, your new neighbour |

Across the two cities there are **16 learning units, 80 vocabulary entries, 12 story missions and 4 optional conversations**. Each story unlocks the next in its city. Both optional chats in each city are open from the start.

The interface and default explanations are in English. Malayalam learners can also choose Tamil explanations. Change destinations from **Settings** or **Progress** to pick up where you left off.

## Gameplay gallery

The Chennai and Kochi street views come from the [hosted game](https://karka-roan.vercel.app/). The other captures show local sessions, including live Sarvam responses to synthetic microphone input. The mobile views use Chrome touch emulation.

| Meet Kili | Pick a destination |
| --- | --- |
| [![Kili greets the learner and asks for a display name](docs/gallery/onboarding.webp)](docs/onboarding.png) | [![Illustrated Chennai and Kochi destination cards](docs/gallery/destinations.webp)](docs/destinations.png) |
| **Chennai · Marina Beach** | **Kochi · Biju’s Tea House** |
| [![Following the beach path past a lighthouse and fishing boats towards Priya](docs/gallery/marina.webp)](docs/marina.png) | [![Walking with Kili towards Biju’s tea house in Kochi](docs/gallery/kochi.webp)](docs/gallery/kochi.webp) |
| **Get a hint** | **Follow the learning path** |
| [![Kili offers directions and a Malayalam phrase to practise slowly](docs/gallery/kili.webp)](docs/kili.png) | [![The Tamil trail starts at the tea stall with five words and daily goals](docs/gallery/tamil-path.webp)](docs/tamil-path.png) |
| **Speak with Mani** | **Review an answer with Biju** |
| [![A Tamil tea order transcribed by Saaras and ready to review before sending](docs/gallery/tamil-transcript.webp)](docs/tamil-transcript.png) | [![A Malayalam tea order with Biju’s spoken response, suggested phrasing and five assessment reasons](docs/gallery/malayalam-evaluation.webp)](docs/malayalam-evaluation.png) |
| **Finish a mission** | **Track both destinations** |
| [![The One Strong Chai summary with four completed objectives, coins and XP](docs/gallery/reward.webp)](docs/reward.png) | [![Progress shows both course records, shared rewards and daily goals](docs/gallery/both-progress.webp)](docs/both-progress.png) |

<details>
<summary><strong>Mobile experience</strong> · Destination picker, touch controls and Tamil trail</summary>

<p align="center">
  <a href="docs/mobile-destinations.png"><img width="29%" src="docs/gallery/mobile-destinations.webp" alt="Chennai and Kochi cards stacked on a phone screen" /></a>
  <a href="docs/mobile.png"><img width="29%" src="docs/gallery/mobile.webp" alt="Kochi street scene with a touch joystick, sprint and jump controls" /></a>
  <a href="docs/mobile-tamil.png"><img width="29%" src="docs/gallery/mobile-tamil.webp" alt="A winding Tamil lesson path with Kili next to the first word activity" /></a>
</p>
</details>

## Core features

- **Learn in the world.** Walk, sprint, jump, turn the camera and follow a route on the minimap. Start a conversation when you reach a character. A visit counts on the learning path even if you started in the street.
- **Practise in stages.** Each unit introduces five words with examples, listening exercises, sentence building, speaking practice, a local conversation, a challenge and a reward chest. Words due for review return to the trail.
- **Choose how much help you want.** Beginner shows translations and sample replies. Guided lets you reveal a hint. Immersive asks you to respond independently. Kili offers directions, slow playback and coaching.
- **See progress across sessions.** Review your conversation history, vocabulary mastery, skill breakdown, daily goals and recent activity. The dashboard separates unedited spoken replies from typed or edited replies.
- **Earn rewards.** Collect a unit chest once for 100 XP and 20 coins. The first qualifying challenge each local day pays 30 XP and 5 coins across both cities. Spend coins on optional outfits and hints. Replaying a mission pays no additional mission reward.
- **Hear your surroundings.** Turn towards a passing auto or walk from a tea stall to the shore. Positional audio follows the camera, nearby activity and walking surfaces. The speaker beside the clock mutes all output. **Settings → Sound Settings** has seven independent levels. [Sound design and asset credits](docs/SOUND.md)

## How Sarvam AI powers KARKA

| Product | Model | What it does in the game | Implementation |
| --- | --- | --- | --- |
| Saaras v4 | `saaras:v4` | Transcribes a Tamil or Malayalam recording for the learner to review before sending. | [Capture and WAV encoding](src/services/recording.ts) · [Transcription client](src/services/voice.ts) · [Speech handler](supabase/functions/tea/server.ts) |
| Sarvam 105B | `sarvam-105b` | Uses the character, place, objective and recent exchanges to generate a reply, corrections, explanations and Kili’s tips. | [Tamil scenes](supabase/functions/tea/tamilMissions.ts) · [Malayalam scenes](supabase/functions/tea/missions.ts) · [Tutor instructions](supabase/functions/tea/server.ts) · [Validation and scoring](supabase/functions/tea/contract.ts) |
| Bulbul v4 Flash | `bulbul:v4-flash` | Voices dialogue, vocabulary, examples and suggested replies in the selected language. Learners can replay a phrase slowly. | [Synthesis handler](supabase/functions/tea/server.ts) · [Playback](src/components/StudyAudio.tsx) · [Audio focus](src/audio/focus.ts) |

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
    UI <--> City["Three.js + React Three Fiber · Chennai or Kochi"]
    City --> Mixer["Web Audio · positional effects"]
    UI <--> Lessons["Learning path + mission state"]
    Lessons <--> Device["Browser storage · guest progress"]
    Lessons <-->|Optional manual sync| DB["Supabase Auth + Postgres · owner-only rows"]
    UI <-->|Audio or text| API["Vercel voice gateway · POST /api/tea"]
    API <-->|Private gateway token| Edge["Supabase Edge Function · tea"]
    Edge <-->|Speech to text| STT["Saaras v4"]
    Edge <-->|Conversation + evaluation| Tutor["Sarvam 105B"]
    Edge <-->|Text to speech| TTS["Bulbul v4 Flash"]
```

The browser uses one voice route for both cities. [The gateway](api/tea.ts) checks the request before forwarding it to [the Edge Function](supabase/functions/tea/index.ts). The same-origin development runner provides that route locally. The city loads its own [district artwork](src/world/town.ts) while both destinations share movement and interaction code. [Architecture guide](docs/ARCHITECTURE.md)

## How to play

### Finish your first conversation

1. Select **Let’s explore**, choose Tamil or Malayalam and press **Continue**. Pick an avatar, support level and daily goal, then **Start exploring**.
2. Follow the mint arrow and diamond to the tea counter. Press **E** or tap the character’s name. Wait until the greeting finishes.
3. Select **Record**, allow microphone access, speak and stop. Review the transcript before pressing **Send**. You can also type or choose **Use example** in Beginner.
4. Try the phrases below. After each successful reply, choose **Continue conversation**. If you need help, choose **Ask Kili**.
5. Select **Finish mission**. Your first completed tea order earns **120 XP and 50 coins** and unlocks **Catch an Auto**. Choose **Keep exploring** and open **Learning Path** to see the completed conversation stop.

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

Live transcription, dialogue, hints and synthesis can consume Sarvam credits. The health check only checks configuration and routing.

### Optional account sync

For a separate development Supabase project, review and apply the [progress migration](supabase/migrations/20261226074701_karka_progress.sql), enable email sign-in and allow the app’s Auth redirect origin. Configure the public variables below, restart Vite and use **Progress → Save to cloud** or **Restore**. [Database setup and isolation checks](docs/DATABASE.md)

## Security and privacy

- **Server credentials.** Only the Edge Function needs the Sarvam key. The production gateway checks the canonical origin, request size and rate limit and authenticates to the function with a separate private token. Keep secrets out of `VITE_` variables and version control.
- **Microphone.** Recording starts with a user action. City effects fall silent during microphone capture. Live practice sends the recording for transcription and the submitted text for coaching. **Record & compare** on vocabulary cards keeps the clip on the device and discards it when you leave the card.
- **Guest saves.** Progress stays in `karka:city:v2` on the current browser and origin. Each course retains its location, missions, vocabulary and up to 500 recent replies, including transcripts and feedback. The avatar, XP, coins, inventory and daily streak are shared. Sound preferences live separately in `karka:sound:v1`.
- **History and sync.** Saves exclude raw audio. **Clear history** removes the active course’s local replies. Cloud sync requires a signed-in user and an explicit save or restore. Save again to replace an older cloud copy. Large snapshots can omit older replies. Row-level security restricts each account to its own row.

## Testing

The [recorded local checks](docs/TESTING.md) include **101 passing automated tests across 15 files**, a production build, both cities’ first units on desktop and emulated touch, and a scripted walkthrough of all 16 conversations. A repeated mission or chest awarded no duplicate payout. Simulated microphone failures and a failed assessment preserved the current objective.

On the hosted gateway, Saaras transcribed synthetic Tamil and Malayalam orders, Sarvam 105B evaluated the requests, and Bulbul generated both vendors’ replies and individual vocabulary words. A Tamil order for coffee during the tea task received a correction and stayed on the same step. The [release checks](docs/TESTING.md#hosted-release) distinguish live calls from replayed browser tests. Human speech recognition, physical phone performance and speaker echo need hands-on checks.

### Reproduce the checks

Run the following from the project root. The Playwright checks use local Chrome or Chromium. If needed, install the browser with `pnpm exec playwright install chromium`.

```sh
pnpm typecheck
pnpm test
pnpm build
node scripts/check-release.mjs
pnpm test:game
pnpm test:destinations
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
5. Deploy and open the HTTPS site in a fresh guest browser. Check both cities, confirm the same-origin health request succeeds, then verify real transcription, feedback and audio separately. Confirm malformed and cross-origin requests are rejected. Follow the [deployment checks](docs/DEPLOYMENT.md).

## Known limitations

- Both districts are compact, stylised places. Travel times, fares and platform directions belong to the practice scenarios.
- Devices without WebGL 2 can use the overhead map. Three-dimensional rendering and sustained frame rates vary by device.
- A model can misunderstand accents or regional wording. Review the transcript and coaching before retrying. Scripted practice recognises a limited set of expressions.
- Guest progress belongs to one browser origin. Changing browsers, clearing local data or moving between a local and hosted site requires a separate save or restore to carry progress over.

## Author

Built by [@ashubrothaaa007](https://github.com/ashubrothaaa007) for the Sarvam Year-End Hackathon.
