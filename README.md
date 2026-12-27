<p align="center">
  <img src="public/karka.svg" width="88" height="88" alt="Kili, KARKA’s squirrel companion" />
</p>

<h1 align="center">KARKA</h1>
<p align="center"><strong>Don’t just speak. Learn.</strong></p>

<p align="center">
  <a href="https://karka-roan.vercel.app/"><strong>Play KARKA</strong></a> ·
  <a href="#quick-start">First mission</a> ·
  <a href="#explore-ten-cities">Languages</a> ·
  <a href="#sarvam-integrations">Sarvam integrations</a> ·
  <a href="#installation-and-local-development">Run locally</a>
</p>

KARKA is a 3D language-learning game set in ten Indian cities. In Chennai, ask Kumar for a ride, agree on a fare and pick up an order slip. When you reach Mani’s tea stall, you’ll need to remember what the team asked for. Each conversation gives you a reason to understand the next one.

[![Kili and a learner face Mani’s tea stall in Chennai. The first City Story mission is to ask Kumar for a ride.](docs/gameplay/chennai.png)](https://karka-roan.vercel.app/)

**Public release** · Play as a guest with the built-in lessons, scripted conversations and games. No account, microphone or API key is required. **Offline practice** means the course checks your answers without a paid service. You still need an internet connection to load the hosted app and its assets. Paid Sarvam requests and real-time calls are disabled.

## Quick start

1. [Open KARKA](https://karka-roan.vercel.app/), enter a display name, choose a city and select **Beginner** for translations and sample replies.
2. Open **Story Mode** and choose **Walk with Kili** or follow the mint marker to the driver. On a phone, open the menu at the top left.
3. Press **E** or tap the nearby character. Type a reply in the course script or Roman letters. **Use example** fills an editable draft. Send it to take your turn.
4. Finish the ride and follow the next objective. Keep the order slip handy. The details matter at the counter.

Returning to an older save? Select **Start City Story** or **Continue City Story** from the objective card, **Missions** or **Learning Path**. **Missions → Original route** restores the earlier checkpoints. Both routes share the same first-completion rewards.

[City Story walkthrough](docs/CITY_STORY.md) · [Two-minute demo script](docs/DEMO_SCRIPT.md) · [Controls](#controls)

## Explore ten cities

Each course has six connected story missions, two optional conversations and eight learning units with five vocabulary cards each. Across the ten courses that adds up to **60 story missions, 20 optional conversations, 80 units and 400 cards**.

![Ten illustrated city cards with the language, native script, local landmark and course progress](docs/gameplay/destinations.jpg)

| Language | City | A scene to explore |
| --- | --- | --- |
| Tamil · தமிழ் | Chennai | Mani’s tea stall and the route to Marina Beach |
| Malayalam · മലയാളം | Kochi | The waterfront and Broadway Market |
| Hindi · हिन्दी | Delhi | India Gate and a metro entrance |
| Telugu · తెలుగు | Hyderabad | Irani chai near the old city markets |
| Kannada · ಕನ್ನಡ | Bengaluru | Filter coffee and shaded park lanes |
| Bengali · বাংলা | Kolkata | Trams and sweet shops by the river |
| Marathi · मराठी | Mumbai | A black-and-yellow cab along the waterfront |
| Gujarati · ગુજરાતી | Ahmedabad | The old market and Sabarmati riverfront |
| Punjabi · ਪੰਜਾਬੀ | Amritsar | Hall Bazaar and a kulcha stop |
| Odia · ଓଡ଼ିଆ | Bhubaneswar | The carved towers of Old Town |

Explanations are in English by default. The Malayalam course also offers Tamil explanations. Switch destinations in **Settings** or **Progress** to resume another city.

## How to play

- **Explore** on foot with a minimap, guided walking, local signs and directional sound. Choose automatic graphics quality or a manual preset. The overhead map keeps navigation available if WebGL 2 is unavailable.
- **Learning Path** takes you from five new words to listening, sentence building, speaking rehearsal and a conversation. Change between Beginner, Guided and Immersive help. Save useful lines in your Phrasebook and revisit words due for review.
- **Mini Games** includes Kili’s Auto Run, Fix the Order, Magic Microphone, Break the Glass, Secret Detective, Translation Bridge and Listen and Catch. Try a printed ticket with offline clues or build an order by typing. Skip an activity to return to your chapter or lesson.
- **Talk with Kili** offers eight ungraded modes across all ten languages. Choose Free Talk, Daily Conversation, Shopping Practice, Travel Practice, Restaurant Practice, Interview Practice, Vocabulary Revision or Tell Kili About Your Day. Course-only practice is unlimited.
- **Story Cinema** unlocks after the sixth chapter in each city. Watch the illustrated story with captions and answer the recall questions.
- **Progress** tracks vocabulary, conversation history, goals and achievements. Earn XP, coins, stickers and chests. Each city keeps its own checkpoints while your avatar, wallet and streak travel with you.

### Gameplay gallery

| Order tea in Amritsar | Choose a game | Ask the driver for a ride |
| --- | --- | --- |
| ![Gurmeet opens a Punjabi conversation with a pronunciation guide, meaning and editable reply](docs/gameplay/amritsar.jpg) | ![Mini Games showing Auto Run, Fix the Order and Magic Microphone](docs/gameplay/mini-games.png) | ![Kili’s Auto Run asks which Tamil phrase requests a ride to the tea shop](docs/gameplay/auto-run.png) |

All screenshots on this page come from local browser walkthroughs of course practice. The portrait views use Chrome touch emulation.

### Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk and look around | WASD or arrow keys, drag the scene | Joystick, drag the scene |
| Sprint and jump | Hold Shift, press Space | Hold the footprints button, tap the jump arrow |
| Talk nearby | E | Tap the character prompt |
| Map and missions | M and J | Minimap or menu |
| Inventory | I | Menu → Inventory |
| Get a hint | Click Kili | Tap Kili |
| Pause or close | Escape | Pause or close button |

## Sarvam integrations

The first eight services have [earlier provider checks on selected inputs](docs/INTEGRATIONS.md). The release tests use simulated provider responses. **No paid service is enabled in the public game.** A successful fixture checks how the game handles a response. It cannot establish recognition quality or current provider availability.

| Product | Role in KARKA | Evidence and limits |
| --- | --- | --- |
| Sarvam 105B | Character dialogue, corrections and structured assessment | Selected Tamil, Malayalam and Telugu turns. Invalid replies can fail validation. |
| Saaras v4 | Speech-to-text with an editable transcript | Selected recordings, including synthetic speech. Recognition across accents needs human testing. |
| Bulbul v4 Flash | Spoken lines, examples and replay | Selected generated clips. Local listening depends on available device voices. |
| Mayura / Sarvam Translate | Contextual translation and reviewed document lines | Selected bidirectional translations. A previous Hindi example mistranslated ginger tea. |
| Document AI | Extract a printed page, review it and practise a reply | Earlier Telugu extraction was partial. Sample documents retain an offline reading path. |
| Sarvam Prism | Select a retry clue from a public lesson objective | A Tamil sample identified quantity. The learner’s private reply stays out of this classifier. |
| Token Factory embeddings | Rank related phrases from the course | Tamil and Malayalam examples returned course references. |
| Dictate | Draft an order or diary note from a consented clip | Synthetic Tamil sample. Typed notes stay available locally. |
| Voice Agents | Separate real-time, ungraded conversation pilot | Committed v3 shows Simran AI Companion. The SDK rehearsal used simulated signing and audio. No live KARKA conversation has been verified. |
| Content Studio | Authoring and optional Chennai welcome narration | English and revised Tamil tracks were tested privately. Public distribution is on hold pending free-minute licensing, voice, background and attribution clearance. Story Cinema remains separate. |
| Indus Cowork | Editorial review of a hosted GitHub snapshot | A supplied audit informed local corrections. It covered an earlier snapshot, with no native-speaker sign-off for this release. |

### Voice practice

The original speaking assessment works independently of the Voice Agents pilot. In a provisioned environment, the learner records a short clip, reviews and edits the transcript, then submits the answer. A typed answer can skip transcription. The server validates the tutor’s response and calculates a score for the submitted words.

| Intent and meaning | Grammar | Vocabulary | Context | Naturalness and politeness | Total |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 30 | 20 | 20 | 15 | 15 | 100 |

The rubric does not measure accent or pronunciation. Silence and failed requests leave the objective open. Scripted practice checks authored variants without issuing an AI score. [Scoring contract](supabase/functions/tea/contract.ts) · [Speaking pipeline](docs/API_INTEGRATION.md) · [Kili sessions](docs/KILI.md#daily-voice-limit)

## System architecture

| Layer | Implementation |
| --- | --- |
| Browser | React 19, TypeScript, Vite and Tailwind CSS. The [course loader](src/data/loadCourse.ts) loads the selected curriculum and font. |
| City and audio | Three.js, React Three Fiber and Web Audio. [Districts](src/world/town.ts) load separately. [Audio focus](src/audio/focus.ts) coordinates ambience, playback and microphone capture. |
| Learning | The [story engine](supabase/functions/tea/story.ts) connects dialogue, route and order details. Course progress stays in browser storage. Optional manual cloud saves use Supabase Auth and PostgreSQL row-level security. |
| Optional online services | A same-origin [Vercel gateway](api/tea.ts) fronts the [private Supabase Edge Function](supabase/functions/tea/server.ts). A separate [issuer](api/voice-agent.ts) controls live calls. Both Kili paths share account admission. |

[Architecture and data flow](docs/ARCHITECTURE.md) · [Audio design and credits](docs/SOUND.md) · [Database model](docs/DATABASE.md)

## Installation and local development

Use Node.js 24 or newer and the pnpm version pinned in [package.json](package.json). A recent WebGL 2 browser supports the 3D view.

```sh
git clone https://github.com/ashubrothaaa007/karka.git
cd karka
pnpm install --frozen-lockfile
pnpm dev
```

Open the address printed by Vite. Guest play requires no environment file, database or Docker. Run `pnpm build` to create `dist` and `pnpm preview` to inspect the built frontend.

### Optional configuration

- **Cloud saves** use `VITE_SUPABASE_SYNC_ENABLED`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the same project. Only public values belong in the browser. Keep development loopback settings out of production.
- **Online lessons** require a secured gateway, private Edge Function, fresh provider credentials, request limits and a trusted shared ledger. [Release controls](supabase/functions/tea/release.ts) keep paid operations off even if old environment settings are present. See [deployment prerequisites](docs/DEPLOYMENT.md) and [spending controls](docs/SARVAM_BUDGET.md).
- **Live calls** stay disabled. The [pilot checklist](docs/VOICE_AGENTS.md) covers verified sign-in, an allowlisted account, the provider-approved browser WebSocket hostname, a provider-enforced duration limit, budget accounting and separate runtime verification.

## Security and privacy

- **Guest data** stays in this browser profile and origin. Clearing site data removes local progress. Cloud saves require a separate sign-in and explicit save or restore. Diary entries stay on the device. Avoid personal information in practice replies and documents.
- **Recording** requires a user action and browser permission. Vocabulary **Record & compare** keeps the clip on the device until you leave the card. In online Kili practice, consent for one transcription is separate from optional sharing for the current topic. A live call has its own notice and consent.
- **Account quota** allows three Kili voice sessions per verified user per day across languages, modes and live calls. Later turns in one admitted session reuse its slot. The count resets at midnight in India. Course practice and the original speaking assessment are separate.
- **Spending** is capped at 1,000 cumulative credits for KARKA’s billable operations across all users. The server reserves an upper bound under a database lock before dispatch. Missing or rejected reservations block spending. The ledger was tested locally. Production spending remains disabled.
- **Secrets** belong in private server settings. Never put provider keys, service credentials or gateway tokens in browser variables, screenshots, logs or source control.

## Verification

Run these checks from the repository root. The browser suites use Chrome or Playwright Chromium and exercise local fixtures.

```sh
pnpm test
pnpm typecheck
pnpm build
node scripts/check-release.mjs
node scripts/test-chennai-intro.mjs --public
pnpm test:regions
pnpm test:arcade
pnpm test:kili
node scripts/test-global-voice.mjs --isolated
node scripts/test-tamil-pilot.mjs
```

For isolated PostgreSQL tests with Docker and the cached test image, run `node scripts/test-kili-quota.mjs` and `node scripts/test-sarvam-credits.mjs`. The live voice smoke test is billable and excluded from the offline workflow.

## Known limitations

Scripted practice recognises a finite set of answers. Native speakers still need to review regional wording, pronunciation guides and translations. City layouts, fares and timetables are fictional. Physical phone performance, microphone echo and speaker quality vary by device.

Built by [@ashubrothaaa007](https://github.com/ashubrothaaa007) for the **Sarvam Year-End Hackathon** · Resolution 04 — Learn a New Skill.
