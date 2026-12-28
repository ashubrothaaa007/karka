<p align="center">
  <img src="public/karka.svg" width="88" height="88" alt="Kili, KARKA’s squirrel guide" />
</p>

<h1 align="center">KARKA · கற்க</h1>
<p align="center"><strong>Don’t just speak. Learn.</strong></p>
<p align="center">
  <a href="https://karka-roan.vercel.app/"><img alt="Play KARKA live" src="https://img.shields.io/badge/Play_KARKA_Live-A8ED82?style=for-the-badge&amp;logo=vercel&amp;logoColor=103F3F" /></a>
</p>
<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#gameplay-gallery">Screenshots</a> ·
  <a href="#system-architecture">Architecture</a> ·
  <a href="#sarvam-integrations">Sarvam AI</a> ·
  <a href="#installation-and-local-development">Run locally</a>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-155E75?logo=react" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" />
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-102C32?logo=threedotjs" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-17574E?logo=supabase" />
  <img alt="Sarvam AI" src="https://img.shields.io/badge/Sarvam_AI-F4AE44" />
</p>

**KARKA is a 3D language-learning game set in ten Indian cities.** You may know the Tamil word for tea. Can you ask a driver to take you to the tea shop, negotiate the fare and remember how your friends want their tea?

Kili, your squirrel guide, walks the route with you. Each conversation gives you a detail you need at the next stop. [Play in your browser](https://karka-roan.vercel.app/) or [run it locally](#installation-and-local-development).

[![Chennai in KARKA. Kili stands by the tea stall while the objective points to Kumar at the auto stand.](docs/gameplay/chennai.png)](https://karka-roan.vercel.app/)

<p align="center"><strong>10 languages · 10 cities · 60 story chapters · 20 optional conversations · 400 vocabulary cards</strong></p>

## Quick start

[Open KARKA](https://karka-roan.vercel.app/) on a phone or desktop. Choose how you want to play.

| Start with | What happens |
| --- | --- |
| **Practise offline** | Explore the city, type replies and play course activities without email or a microphone. The hosted game still needs a connection to load its files. |
| **Email sign-in** | Enter your email, then the one-time code from your inbox. New players choose a display name. Sign in for online lessons, hints, phrase suggestions, dictation, translation, scanning and manual cloud saves. |

### Your first conversation

1. Choose **Tamil · Chennai** and **Beginner**. Start **City Story** and follow the marker to the auto stand, or choose **Walk with Kili**.
2. Press **E** or tap **Speak with Kumar**. Type in Tamil or Roman letters. **Use example** fills a reply you can edit.
3. Agree on ₹150 and ask how long the ride takes. Next, read Revathi’s order slip at Chennai Central. At Mani’s stall, remember both teas should be sugar-free.

> **Kumar** · எங்க போகணும்?<br>
> *Where do you want to go?*
>
> **You** · டீ கடைக்குக் கூட்டிட்டுப் போங்க.<br>
> *Please take me to the tea shop.*

[Six-stop walkthrough](docs/CITY_STORY.md) · [Two-minute demo](docs/DEMO_SCRIPT.md) · [Controls](#controls)

## System architecture

The browser can check a typed reply against the course on its own. For online coaching, the Vercel gateway validates the request and the Supabase Edge Function reserves credits before contacting Sarvam.

```mermaid
flowchart TD
    UI["KARKA in the browser<br/>React · TypeScript · Vite"]
    UI --> World["3D city or overhead map<br/>React Three Fiber<br/>Three.js · Web Audio"]
    UI --> Engine["Mission state<br/>Local answer checks"]
    Engine <--> Local[("Device progress")]
    UI <-->|"Email and code"| Auth["Supabase Auth"]
    UI <-->|"Save or restore"| Saves[("Postgres saves<br/>Row-level security")]
    UI -->|"Online requests"| Gate["Vercel /api/tea<br/>Firewall and validation"]
    Gate -->|"Verify tool users"| Auth
    Gate -->|"Check Kili account<br/>and session"| Quota[("Daily account quota")]
    Gate -->|"Private request"| Edge["Supabase tea function"]
    Edge <-->|"Reserve before dispatch"| Budget[("Shared credit ledger")]
    Edge -->|"Speech and coaching"| Voice["Saaras · Sarvam 105B<br/>Bulbul"]
    Edge -->|"Translation and reading"| Tools["Mayura<br/>Document AI Parse"]
    Edge -->|"Retry hints, phrases and voice notes"| Assist["Prism · Token Factory<br/>Dictate"]
    classDef app fill:#123e40,stroke:#0d3032,color:#fffdf2
    classDef check fill:#e2f5d8,stroke:#307759,color:#123e40
    classDef provider fill:#fff2d7,stroke:#b06d30,color:#512900
    class UI,Edge app
    class Gate,Budget,Quota check
    class Voice,Tools,Assist provider
```

| Follow a request | Where to look |
| --- | --- |
| Load a language and enter the city | [Course loader](src/data/loadCourse.ts) · [Districts](src/world/town.ts) · [Audio focus](src/audio/focus.ts) |
| Connect a reply to the next objective | [Story rules](supabase/functions/tea/story.ts) · [Game state](src/services/game.ts) |
| Verify a user and admit an online session | [Email sign-in](src/components/AccountGate.tsx) · [Gateway](api/tea.ts) · [Kili quota](api/_lib/kiliQuota.ts) |
| Reserve credits and call a provider | [Edge entry point](supabase/functions/tea/index.ts) · [Reservations](supabase/functions/tea/credits.ts) · [Request handler](supabase/functions/tea/server.ts) |

[Architecture notes](docs/ARCHITECTURE.md) · [Database model](docs/DATABASE.md) · [Audio design and credits](docs/SOUND.md)

## Gameplay gallery

| Find your next Hindi lesson | Practise an order in Malayalam |
| --- | --- |
| ![Delhi learning path with linked Hindi activities](docs/gallery/delhi-path.webp) | ![Biju replies to a tea order in Malayalam and suggests what to say next](docs/gallery/malayalam-evaluation.webp) |
| **Ask for tea in Tamil** | **Read a Telugu menu** |
| ![Instant Translate turns an English request for tea into Tamil](docs/gallery/translate.webp) | ![Scan and Learn shows a Telugu sample page and asks for consent](docs/gallery/menu.webp) |

<details>
<summary><strong>More screenshots · City walks, study tools and transcript review</strong></summary>

| Walk the Kolkata riverfront | Explore Bhubaneswar |
| --- | --- |
| ![Truss bridge over the river in Kolkata](docs/gallery/kolkata.webp) | ![Temple towers in Bhubaneswar](docs/gallery/bhubaneswar.webp) |
| **Walk with Kili in Bengaluru** | **Visit Marina Beach in Chennai** |
| ![Kili and the player face a filter coffee stall in Bengaluru](docs/gallery/bengaluru.webp) | ![Beach path with fishing boats and a lighthouse in Chennai](docs/gallery/marina.webp) |
| **Find Biju’s tea house in Kochi** | **Ask Kili for a hint** |
| ![Kili walks through Kochi towards the tea house](docs/gallery/kochi.webp) | ![Kili suggests directions and a Malayalam phrase to practise](docs/gallery/kili.webp) |
| **Practise an Odia word** | **Turn a scan into a lesson** |
| ![Odia vocabulary card with an example sentence](docs/gallery/odia.webp) | ![Extracted vocabulary, a quiz and a practice reply](docs/gallery/scan-study.webp) |

**Check the transcript before sending your reply**

![Editable Tamil transcript of a tea order](docs/gallery/tamil-transcript.webp)

</details>

### On a phone

| Order tea in Punjabi | Choose a mini-game | Play Kili’s Auto Run |
| --- | --- | --- |
| ![Gurmeet greets the player in Punjabi with an English translation and a suggested reply](docs/gameplay/amritsar.jpg) | ![Mini Games menu with Fix the Order and Magic Microphone](docs/gameplay/mini-games.png) | ![Pick the Tamil phrase that asks for a ride to the tea shop](docs/gameplay/auto-run.png) |

<p align="center">
  <img width="30%" src="docs/gallery/atlas-mobile.webp" alt="City and language picker in portrait orientation" />
  <img width="30%" src="docs/gallery/delhi-mobile.webp" alt="Touch joystick and movement controls in Delhi" />
  <img width="30%" src="docs/gallery/phrasebook.webp" alt="Saved Phrasebook in a phone-sized viewport" />
</p>

<details>
<summary><strong>First lesson, rewards and mobile controls</strong></summary>

| Meet Kili | Start the Tamil trail |
| --- | --- |
| ![Kili asks for a display name](docs/gallery/onboarding.webp) | ![Tamil trail beginning with the Learn five words activity](docs/gallery/tamil-path.webp) |
| **Finish a mission** | **Review city progress** |
| ![Mission summary with four completed objectives and rewards](docs/gallery/reward.webp) | ![City progress after earning 120 XP and 50 coins in Kochi](docs/gallery/both-progress.webp) |

<p align="center">
  <img width="31%" src="docs/gallery/mobile.webp" alt="Joystick, sprint and jump controls on a Kochi street" />
  <img width="31%" src="docs/gallery/mobile-tamil.webp" alt="Tamil lesson path in a portrait viewport" />
</p>

</details>

These screenshots show browser walkthroughs with a test profile. Phone layouts use touch emulation. The translation, scan lesson and Tamil transcript use sample responses.

## Explore ten cities

Each city has six connected story chapters, two optional conversations and eight learning units. Each unit introduces five words. Switch cities through **Settings** or **Progress** to pick up where you left off.

![KARKA destination picker with ten languages, local scripts and separate city progress](docs/gameplay/destinations.jpg)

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

English explanations are available across the courses. Malayalam learners can also choose Tamil explanations.

## How to play

### Follow the order slip

In Chennai, each conversation gives you something to use later. Other cities adapt the route to their own languages and local settings.

| Stop | Your task | Language skill |
| --- | --- | --- |
| 1 · Kumar’s auto stand | Ask for a ride, negotiate the fare and check how long it takes. | Requests and numbers |
| 2 · Chennai Central | Read the order slip with Revathi and repeat the order. | Reading and quantities |
| 3 · Mani’s tea stall | Remember the sugar preference, ask the total and pay ₹30. | Recall and polite corrections |
| 4 · MTC bus stop | Confirm the bus to Marina Beach and ask for a reminder. | Directions and time |
| 5 · Mylapore Market | Ask Selvi for half a kilo of tomatoes and a bunch of coriander. | Measurements and prices |
| 6 · Gopal Tiffin Centre | Read the menu, order breakfast and ask how to reach the bus stop. | Combining earlier skills |

After the sixth chapter, **Story Cinema** unlocks an illustrated recap with captions and recall questions. Returning players can select **Continue City Story** or open **Missions → Original route** to revisit earlier checkpoints.

### Practise between missions

- **Learning Path** takes you from five words through listening, sentence building and speaking rehearsal to a conversation. Choose Beginner, Guided or Immersive support.
- **Talk with Kili** offers ungraded, turn-based practice. In online mode you send one reply at a time and hear Kili’s answer. Try Free Talk, Daily Conversation, Shopping Practice, Travel Practice, Restaurant Practice, Interview Practice, Vocabulary Revision or Tell Kili About Your Day.
- **Instant Translate** works in either direction between English and your learning language. Check the wording before saving a phrase.
- **Scan & Learn** turns a printed page into text you can review, translate and practise. Try the sample menu first. Only upload a page you have permission to share.
- **Saved Phrasebook** keeps useful lines for later. **Progress** tracks goals, vocabulary and conversation history. Your avatar and rewards travel between cities.

<details>
<summary><strong>Seven mini-games</strong></summary>

Try **Kili’s Auto Run**, **Fix the Order**, **Magic Microphone**, **Break the Glass**, **Secret Detective**, **Translation Bridge** and **Listen and Catch**. You can skip a game and return to the lesson.

</details>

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

If WebGL 2 is unavailable, the overhead map keeps the city playable. Adjust graphics quality, sound and learning support in **Settings**.

<a name="how-sarvam-ai-powers-karka"></a>

## Sarvam integrations

KARKA enables **eight Sarvam services** in production. The table also covers a live-call pilot and two tools used to prepare content.

| Product | What it does | Release status |
| --- | --- | --- |
| **Saaras v4** | Transcribes a short recording so the learner can correct what the system heard. | Enabled for online lessons |
| **Sarvam 105B** | Generates character replies, feedback and structured judgments that the server validates. | Enabled for online lessons |
| **Bulbul v4 Flash** | Reads character lines and examples aloud. | Enabled for online lessons |
| **Mayura / Sarvam Translate** | Translates between English and the selected language, including reviewed lines from a document. | Enabled for verified accounts |
| **Document AI Parse** | Extracts text from a single printed page after the learner agrees to upload it. | Enabled for verified accounts |
| **Sarvam Prism** | Selects a retry clue from the lesson objective without sending the learner’s private reply to the classifier. | Enabled for verified accounts |
| **Token Factory embeddings** | Ranks related phrases from the course for the current situation. | Enabled for verified accounts |
| **Dictate** | Drafts an editable order or diary note from a recording the learner chooses to share. | Enabled for verified accounts |
| **Voice Agents** | Supports a separate real-time conversation pilot with Kili. | Simulated pilot, live calls disabled |
| **Content Studio** | Provided English and Tamil welcome narration for Chennai. | Tested locally. The public build uses text pending clearance for the free-minute export, voices, background audio and attribution. |
| **Indus Cowork** | Reviewed a GitHub snapshot and identified language issues, including a colloquial Tamil request. | Editorial review of 40 files from an earlier snapshot |

**Try the three learning tools after signing in**

- **Prism** · In an online City Story, ask Kili for a hint in English after a missed reply.
- **Token Factory** · Choose **Useful phrases** in a conversation, or open **Saved Phrasebook → Find phrases for this stop**.
- **Dictate** · Open **Language tools → Saved Phrasebook → Learning diary → Record note**. Listen to your clip and decide whether to send it. You can edit the text before saving.

[Release configuration](docs/EMAIL_AND_TOOLS.md) · [Earlier integration tests](docs/INTEGRATIONS.md) · [Voice Agents pilot](docs/VOICE_AGENTS.md) · [Language review](docs/AUTHORING.md#indus-cowork)

### Voice practice

The original speaking assessment works independently of the Voice Agents pilot. Record a short reply, check the transcript and correct any misheard words. You can also type directly. The server checks the feedback format before it calculates the score for a graded conversation.

| Intent and meaning | Grammar | Vocabulary | Context | Naturalness and politeness | Total |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 30 | 20 | 20 | 15 | 15 | **100** |

KARKA scores the **words you submit**, including any edits you make to the transcript. Accent and pronunciation are outside the rubric. Silence or a failed request leaves the objective open. Offline practice checks authored alternatives and awards no AI score.

[Scoring contract](supabase/functions/tea/contract.ts) · [Speaking pipeline](docs/API_INTEGRATION.md) · [Kili session rules](docs/KILI.md#daily-voice-limit)

## Installation and local development

Use **Node.js 24 or newer** and **pnpm 12.23.0** as specified in [package.json](package.json). A fresh checkout supports local course practice without a Supabase project, API keys or Docker.

```sh
git clone https://github.com/ashubrothaaa007/karka.git
cd karka
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Run `pnpm build` to create `dist/` and `pnpm preview` to preview the frontend.

### Optional configuration

| Capability | Setup |
| --- | --- |
| Email and cloud saves | Set `VITE_SUPABASE_SYNC_ENABLED=true`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the same project in the build environment. Set up email delivery, both OTP templates and exact redirect URLs. |
| Online lessons | Use a secured Vercel gateway and a private Supabase Edge Function with the shared spending ledger, server credentials and rate limits. Keep private values out of all `VITE_` variables. |
| Translation and document tools | Both servers must opt in. Each request requires a verified account. Use the [email and tools guide](docs/EMAIL_AND_TOOLS.md) and [lesson voice guide](docs/LESSON_VOICE.md) before configuring a hosted build. |

## Security and privacy

- **Account and saves.** View your email or sign out under **Settings → Account**. Choose **Progress → Cloud saves** to save or restore. Cloud saves include recent conversation text and scores and exclude audio. Local progress and diary notes stay in this browser profile. Anyone using the same profile can access local data. Clearing site data can erase it.
- **Microphone.** Recording requires a player action and browser permission. For online transcription, Sarvam receives the clip when you stop recording. You can edit the transcript before submitting your reply. **Record & compare** on vocabulary cards keeps audio local.
- **Sharing with Kili.** **Agree and record** sends one clip for transcription. **Use Sarvam voice** is a separate opt-in for the current topic. It shares clips, replies and up to four previous online turns with Sarvam for coaching and playback.
- **Documents.** Each upload requires consent. Remove personal information and photo metadata first. Sarvam [documents a 45-day default](https://docs.sarvam.ai/doc-ai/resources/data-retention) for uploaded documents and results, subject to the applicable agreement.
- **Kili allowance.** Each verified account can start **three Kili voice sessions per day** across all cities and modes. The first online request the server admits for a topic counts, even a greeting or typed reply. Further turns in that session use the same slot. The count resets at midnight IST. Offline practice is unlimited.
- **Shared budget.** All users share one cumulative **1,000-credit** limit for KARKA requests to Sarvam. The server reserves an upper bound before each billable request. Concurrent requests draw from the same locked balance. If a reservation fails, the request stops. Reservations stand even if the provider fails. The budget never resets automatically.

The December release [pauses metered requests](supabase/functions/tea/credits.ts) on **1 January 2027 at 00:00 IST** pending a pricing review. See [how reservations work](docs/SARVAM_BUDGET.md#how-admission-works).

## Verification

The [`f6064f7` release](https://github.com/ashubrothaaa007/karka/commit/f6064f7a117c1a27ace27634ae3a86f94e2936d8) passed **789 of 789 automated tests** in Vitest. Release checks covered all ten courses, account switching, cloud restore and upload consent. Separate browser checks covered mobile layouts and WebGL recovery. Isolated PostgreSQL tests exercised concurrent quota and budget reservations.

| Check | What was verified |
| --- | --- |
| Hosted deployment | The public site returned HTTP 200. The gateway reported `ready: true` and `languageTools: true` at release. |
| Email login | The release check confirmed the production redirect, SMTP settings and both email templates. Browser tests simulated sign-in. No real email was sent during those checks. |
| Sarvam responses | Automated tests used simulated responses. The production health check verifies configuration only. Live speech, translation and document extraction require separate provider checks. |

Run the core checks from the repository root.

```sh
pnpm test
pnpm typecheck
pnpm build
node scripts/check-release.mjs
```

<details>
<summary><strong>Browser and database checks</strong></summary>

Run `pnpm build` before the browser walkthroughs. Use Chrome or Playwright Chromium. The [email test instructions](docs/EMAIL_AND_TOOLS.md#offline-verification) require a separate disposable build with mock settings.

```sh
node scripts/test-lesson-ui.mjs
node scripts/test-chennai-intro.mjs --public
pnpm test:regions
pnpm test:arcade
pnpm test:kili
node scripts/test-global-voice.mjs --isolated
node scripts/test-tamil-pilot.mjs
```

With Docker and the isolated PostgreSQL test image available locally, run the database checks separately.

```sh
node scripts/test-kili-quota.mjs
node scripts/test-sarvam-credits.mjs
```

See [testing notes](docs/TESTING.md) for individual suites and historical runs. Keep live provider tests separate because they can consume credits.

</details>

## Known limitations

Offline replies cover a finite list of accepted variants. Regional wording still needs native-speaker review. Check names, numbers and prices after translation or scanning. City layouts, fares and timetables are fictional. Graphics performance and microphone quality vary by device.

---

Built by [@ashubrothaaa007](https://github.com/ashubrothaaa007) for the **Sarvam Year-End Hackathon** · Resolution 04 — Learn a New Skill.

[Play KARKA](https://karka-roan.vercel.app/) · [Quick start](#quick-start) · [Gameplay gallery](#gameplay-gallery) · [System architecture](#system-architecture)
