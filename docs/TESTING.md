# Verification notes

## Current public build

Use the [release checks](../README.md#verification) for the public, text-only build. Paid operations are disabled. The rest of this document records earlier work on specific versions. Test counts, private audio checks and historical provider responses apply only to the runs they describe.

## Tamil pilot follow-up

The [preflight](VOICE_AGENTS.md) blocked real signing before any expenditure. **691/691 tests across 38 files** passed with a 5,000 ms Vitest timeout. The 105 voice tests include the 40-second pilot boundary, the unchanged 120-second normal limit, three simultaneous distinct IDs, replay after restart, no remaining quota and an uncertain signing failure. TypeScript, production build, SDK smoke, dialog and `node scripts/test-tamil-pilot.mjs` passed. The latter uses the real KiliTalk and installed SDK with fake browser microphone input and simulated services. No provider conversation was attempted.

## Local integration pass

**687 tests passed in 38 files**, up from a fresh **639 in 35** before edits. Both suites ran with Vitest’s default **5,000 ms per test** and three workers. See [pilot controls](VOICE_AGENTS.md) and [integration status](INTEGRATIONS.md) for current limits. Earlier sections below describe other builds and timeouts.

### Repeat without provider configuration

Use Windows PowerShell in the repository, with the installed Node 24 toolchain, project dependencies and local Chrome or Playwright Chromium. Run the browser suites separately to limit contention. No dependency install, development voice server, login, provider credential or dotenv file is needed. Commands below use Node directly.

```powershell
node node_modules/vitest/vitest.mjs run --config scripts/offline.config.mjs --maxWorkers=3
node node_modules/typescript/bin/tsc --noEmit --pretty false

node scripts/test-agent-sdk.mjs
node scripts/test-agent-dialog.mjs
node scripts/test-kili.mjs --isolated

node scripts/test-acoustics.mjs

node scripts/review-local.mjs
```

The compatibility replay used a private pre-edit fixture. A fresh checkout cannot reproduce that earlier comparison. No learner history is required for the public test suite.

The review build prints an isolated project directory. Substitute that path for `tmp/review-XXXXXX` below. The browser suites write to that temporary area.

```powershell
$review = 'tmp/review-XXXXXX'
node scripts/test-global-voice.mjs --isolated "--outDir=$review/dist"
node scripts/test-chennai-intro.mjs --public "--review=$($review.Substring(4))"

Push-Location -LiteralPath $review
try {
  node ../../scripts/test-game.mjs
  node ../../scripts/test-story.mjs --matrix --arcade --no-shots
  node ../../scripts/test-story.mjs
  node ../../scripts/test-quests.mjs
  node ../../scripts/test-sound.mjs
  node ../../scripts/test-diary.mjs
  node ../../scripts/test-destinations.mjs
  node ../../scripts/benchmark-city.mjs --check
  node ../../scripts/benchmark-city.mjs --switch
} finally { Pop-Location }
```

The isolated [quota](../scripts/test-kili-quota.mjs) and [credit ledger](../scripts/test-sarvam-credits.mjs) suites use a running Docker engine and a cached PostgreSQL 16 Alpine image. Each disables networking and pulls, uses disposable storage and leaves the configured database untouched.

For a personal offline preview, `node scripts/review-local.mjs --serve` builds into a fresh directory under ignored `tmp`, verifies ignore status and server-only markers, compares both WAVs and prints a loopback URL. The listener disables online routes. Use a separate browser profile for new-game checks. Saves are scoped to the origin, including its port. The original provider walkthrough `scripts/test-voice.mjs` is unchanged and is excluded from this offline procedure.

### Reproduction and timing

Eleven new Tamil cases failed before the matcher fix. The 3,616 frozen responses and all 400 card IDs now pass replay. The first regional run caught a stale Hindi Cinema line, now aligned with the learner guide. The original speaking walkthrough and the Malayalam Kili interview each stalled once around synthetic recording. For the latter, no usable upload reached the mock. Chromium’s default intermittent beep leaves short recordings vulnerable to silence. A continuous test signal now goes through the browser's real capture and conversion steps. Both suites passed on rerun. We did not establish a unique cause for the first original-game timeout.

Earlier 3D checks had grouped eight districts into one timed test and recomputed spheres already produced by the mesh builder. During concurrent work a separate Hindi shop test reached 5,455 ms, so grouping alone could not explain every stall. The revised tests keep one shared scene, time each district separately, verify all eight geometry signatures, dispose resources, assert traffic, fog and background cleanup, and calculate missing spheres while checking every radius. The Kochi → Chennai → Kochi comparison remains intact. Two focused two-worker runs passed 34/34 each at 5,000 ms. The longest individual test in each took 2,859 and 4,067 ms. Timing is sensitive to host load. No product geometry change, timeout extension, retry-on-failure or coverage skip was made.

## Earlier verification records

## Global voice recovery

[Historical report](VOICE_RECOVERY.md) · [SDK pilot status](VOICE_AGENTS.md)

That earlier suite passed 524 tests across 32 files. The next sections are historical results for earlier builds.

## Mini Games and Story Mode

[Earlier test record](ARCADE.md) · [Screenshots](../README.md#gameplay-gallery) · [Talk with Kili](KILI.md)

That earlier suite passed 358 tests in 28 files. The three optional services were enabled on the local voice server during that earlier check. The independent five-request test is recorded in the [earlier arcade record](ARCADE.md). The walkthroughs used isolated browser profiles.

## Local voice recovery · 27 December 2026

Plain Vite on port 5173 returned 404 for the lesson health POST. Docker Desktop’s Linux engine was stopped. After starting Docker and `pnpm dev:voice --alternate`, the private Edge Runtime listened on 54330. The same-origin gateway on 5174 returned HTTP 200 with `ready: true`. A wrong origin returned 403. The private function rejected a request without its gateway token with 401. [Local recovery steps](API_INTEGRATION.md#diagnosing-a-separately-provisioned-development-server)

Four isolated Chromium guests used the running server. Each test interrupted the initial health check, opened a scripted turn, restored network access and pressed **Retry voice practice**. The real health response restored **Record** and removed the scripted label. The browser’s test microphone played synthetic Bulbul audio through KARKA’s recorder and sent the resulting WAV to Saaras. The transcripts were submitted unedited. All provider results below came from real requests.

| First turn | Saaras transcript | 105B and NPC playback |
| --- | --- | --- |
| Tamil · Mani, original | அண்ணா, ஒரு டீ கொடுங்க. | 100/100 and reply playback started |
| Tamil · Kumar, City Story | டீக்கடைக்கு கூட்டிட்டு போங்க. | 100/100 and reply playback started |
| Malayalam · Biju, original | എനിക്ക് ഒരു ചായ തരാമോ? | Initial HTTP 502 invalid response. The UI stayed on the same objective. Resubmitting the same text through the gateway gave a validated 100/100. The retry stopped before synthesis. |
| Malayalam · Ravi, City Story | ചായക്കടയിലേക്ക് കൊണ്ടുപോകാമോ? | 100/100 and reply playback started |

The approved run used 16 provider requests across seven syntheses, four transcriptions and five assessments. Each accepted response scored 30, 20, 20, 15 and 15 under the original contract. No provider response was fabricated. The rejected response was discarded, so the exact malformed field is unknown. A separate free test checked denial, a new recording and cancellation with an existing draft. Real device permission, speaker audibility and human recognition still need personal testing.

## Previous City Story verification on the development server

**251 tests passed across 24 files** using two workers and a 30-second test timeout. TypeScript, Vite production build, the release scan and whitespace checks passed. The entry bundle was 492.13 kB (162.90 kB gzip). The shared Three.js and React Three Fiber chunk still triggers a size warning at 925.10 kB (243.35 kB gzip).

The following checks used isolated Chrome guests on [the voice-enabled app](http://127.0.0.1:5174/). Only free status requests reached the actual server during this verification. No player coordinates, mission IDs, completion flags or reward totals were injected. The [walkthrough](../scripts/test-story.mjs) reads saved progress to check invariants after the browser performs the actions. [Instructions](CITY_STORY.md) · [Gameplay gallery](../README.md#gameplay-gallery)

| Check | Observed result |
| --- | --- |
| Reproduction | Before the fix, a fresh Chennai guest saw **A Cup of Tea** and **Discover the city story**. The app on 5174 served the current project. The original default and the route selection on existing saves explained the missing levels. The previous position-based test skipped travel. |
| Returning player | Finished Mani’s original mission using four submitted replies before the change. Reopened that unmodified test guest with one completed mission, 120 XP and 50 coins. Missions and Learning Path offered **Start City Story**. Started through the path, switched back in Missions, reloaded and found **Catch an Auto**. **Continue City Story** returned to Kumar and survived reload. |
| Movement | Two fresh Chennai guests completed all six levels in scripted practice using 3D keyboard movement and the overhead touch joystick respectively. The separate guided runs used the visible **Walk with Kili** and **Speak with** buttons. Movement follows normal collision and NPC proximity checks. |
| Simulated services · Chennai | Fresh desktop 1440 × 900 and emulated touch 390 × 844 each completed six 3D conversations. The first turn recorded a synthetic microphone. An unedited response counted as spoken and an edited one as text. Other turns used typed input. Checked both translation directions, slow playback, review of a partial scan, correction, vocabulary help, a wrong quantity, Kili hints, related phrases, diary editing and the final directions turn. Tested that help preserved the draft and left the mission and wallet untouched. |
| Extra desktop checks | Interrupted health in the test browser. **Retry voice practice** rechecked the real gateway and restored Record. Reloaded after the kiosk, confirmed that one tea failed at Mani’s stall and that the order still said two. Reviewed and translated the bus ticket in addition to the slip. Both document results were simulated. |
| All ten destinations | Each guest finished all six levels on the overhead map using typed offline replies and authored readings. Each earned 880 XP and 350 coins and retained completion on reload. Tamil, Hindi, Kannada, Marathi and Punjabi used desktop. Malayalam, Telugu, Bengali, Gujarati and Odia used touch emulation. These runs checked reachability and progression. Live provider quality in all ten languages remains unverified. |
| Original Learning Path | The production preview completed the original first unit, including the vocabulary and tea conversation, on desktop and emulated touch in Tamil and Malayalam. |
| Live configuration | Free health returned HTTP 200 and `ready: true`. The wrong origin received 403 and the direct unauthenticated Edge request received 401. The optional flags for Prism, embeddings and Dictate were all false. Real guests get authored retry cues, phrase matching and a typed diary until the corresponding provider is enabled. No additional credits were used. |

Automated coverage includes [regional dialogue](../tests/story-content.test.ts), [checkpoints and rewards](../tests/adventure.test.ts), [optional services](../tests/assistance.test.ts), [diary](../tests/diary.test.ts) and [gateway](../tests/gateway.test.ts). The earlier standalone tests for [diary recording](../scripts/test-diary.mjs), page uploads and room acoustics used synthetic or offline input. Live results in the previous section predate the latest dialogue and navigation changes.

### Reproduce locally

Use [installation instructions](../README.md#installation-and-local-development) and a local Chrome or Playwright Chromium installation. Run the browser checks sequentially to limit GPU contention. With the voice server already listening on 5174, use `node scripts/test-story.mjs --local` and `node scripts/test-story.mjs --local --matrix` for the gameplay runs above. Without `--local`, these scripts use the production preview and simulated health.

```sh
pnpm test --maxWorkers=2 --testTimeout=30000
pnpm build
node scripts/check-release.mjs
pnpm test:story
pnpm test:story --matrix
pnpm test:diary
pnpm test:tools
pnpm test:game
pnpm test:journey
pnpm test:destinations
pnpm test:regions
pnpm test:sound
pnpm test:acoustics
```

### Pending verification

With approval for billable use, test recording, feedback, native alternatives, pronunciation and recognition in each city. Check the actual printed clues with Document AI and Mayura, especially quantities and negatives. Exercise the [three optional providers](PROVIDERS.md#evidence-and-remaining-checks) using non-sensitive test data. Complete a walk on a physical Android phone and iPhone, including denial, interruption and restoration. Test a guest upgrade and cross-account isolation in an approved staging project. The [three research items](AUTHORING.md) have no runtime tests. The live results below belong to earlier versions.

## Earlier ten-city release candidate

The earlier suite passed 170 tests in 20 files with two workers and a 30-second ceiling per test. Parallel Playwright sessions on the same Windows host caused timeouts at the default five-second ceiling. The complete rerun used the same assertions. TypeScript, a production build, dependency audits and the client credential scan passed.

| Coverage | Evidence |
| --- | --- |
| All ten destinations | A fresh desktop browser and a touch-emulated browser each walked to a character, checked native sign rendering and fonts, submitted an authored reply and opened vocabulary. Switching back and reloading preserved each course’s history, position, vocabulary and path. Health was stubbed offline. |
| Study and rewards | The automated course tests check example links, native scripts, both story and optional dialogue, first-unit progress, switching, reloaded saves and prevention of repeated rewards. |
| Voice contracts | Local provider fixtures check language selection, transcription, synthesis and five-part coaching. The tests include failure paths. Live voice quality has not been checked by a fluent speaker in each region. |
| Translation and scanning | Browser fixtures cover ten distinct menus, rejected files, consent, failed upload and retry, asynchronous polling, a partial result, correction, translation, vocabulary, a quiz and saving across languages. These are simulated provider responses. |
| Live services | A local server test sent one synthetic Odia request through Bulbul, Saaras and the tutor. The transcribed order was accepted. Hindi and Odia translated both ways using Mayura. The Hindi reverse translation confused ginger tea with ginger ale. In a live Telugu sample, Document AI captured three prices and one dish name. The UI now compares a sample with its original text and requires correction when it differs. A regression test covers a model echoing Telugu into the Latin reading field. |
| Database | Authenticated synthetic owners exercised create, read, update, cross-account denial, spoofed ownership and malformed snapshot rejection. All synthetic rows rolled back. |

Run `pnpm test:regions` for the browser matrix and `pnpm test:tools` for the tools. Run `pnpm test --maxWorkers=2 --testTimeout=30000` when sharing a test machine. The previous bilingual baseline below records earlier results and the original 3D size warning.

### Frontend size and audio

The production build emitted the shared Three.js and React Three Fiber dependency at 925.10 kB minified, 243.36 kB gzip. Vite still flags it. The 3D engine is shared by the welcome backdrop and playable worlds. Splitting the same renderer across smaller files would still require loading those dependencies together. New lesson chunks are 12–17 kB each before compression. Each regional district has its own import. The language tools panel loads separately at about 15 kB before compression.

The legacy gameplay and sound checks passed sequentially on desktop and emulated touch, including mute persistence, simulated recording and replay. The acoustics run passed positioning, camera orientation, attenuation and capture isolation. Testing on physical phones remains necessary.

## Historical hosted release

### Original two-city baseline

[Play the checked build](https://karka-roan.vercel.app/) · [Reproduce the deployment](DEPLOYMENT.md)

- **Public access.** A clean browser opened the HTTPS site without a Vercel or KARKA login. The title, squirrel favicon, welcome screen and 3D canvas loaded. The asset check fetched the build assets and compared the original icons and audio to local files.
- **Real calls.** Two previously synthesized 16 kHz WAV tea orders went through the production gateway. Saaras returned both phrases in their intended scripts. Sarvam 105B accepted the Tamil and Malayalam orders and asked about sugar. Bulbul generated non-silent WAVs for both replies and the two tea vocabulary words.
- **Tamil retry.** Two initial correct-order evaluations failed upstream. After a prompt revision and a guard against asking the next question too early, the correct request scored 100 and a typed, grammatically incorrect coffee request scored 30. It received a correction and remained on the current objective. These observations come from individual responses. They do not measure human recognition accuracy or guarantee identical future scores.
- **Browser journeys.** Fresh desktop and touch-emulated Chrome sessions completed the first unit in each city. Each session used real hosting, health checks and local audio. To avoid additional charges the automated journeys replayed the recorded provider results for the opening turn, used a synthetic microphone and finished the mission in scripted practice. They verified movement, proximity, lesson checkpoints, audio mute, rewards and guest progress after refresh. Physical microphones and phones remain untested.
- **Boundaries.** The deployed gateway rejected an unrelated origin, bad action and oversized JSON. Non-billable health calls reached HTTP 429 under the configured per-IP rule. Direct calls without a gateway credential returned 401. A rollback-only test on the hosted table verified owner operations, blocked cross-account reads and updates, rejected spoofed ownership and malformed saves, and retained no synthetic rows. The optional Auth UI is disabled.

## Reproduce the non-billable checks

Use Node.js 24 and pnpm 12.23.0. Playwright tries local Chrome first. Install its Chromium build with `pnpm exec playwright install chromium` if needed.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
node scripts/check-release.mjs
pnpm test:game
pnpm test:sound
pnpm test:acoustics
pnpm test:destinations
pnpm test:journey
```

The build runs TypeScript with `--noEmit`. Game walkthroughs serve `dist` locally, use separate guest profiles, intercept the voice gateway and save screenshots in `test-results/`. The isolated acoustics check serves the audio modules directly on loopback. Add `--mobile` to `test:game` or `test:journey` for just the touch layout. The journey accepts `--tamil` or `--malayalam` to select one course. With the ignored server environment file available, `node --env-file-if-exists=supabase/functions/.env scripts/check-release.mjs` also checks for the configured provider key without printing it.

## Local evidence

| Check | Observed outcome |
| --- | --- |
| TypeScript and production build | Passed. Vite warned about the lazy 3D dependency at 925.10 kB minified, 243.36 kB gzip. |
| Automated suite | All 101 tests passed across 15 files. Coverage includes route finding, jumping, collisions, traffic, old saves, profile validation, lesson checkpoints, both eight-unit courses, review, rewards, scoring, permissions, recording interruptions, voice validation and gateway behavior. |
| Chrome desktop and emulated touch | Passed at 1500 × 900 and 390 × 844. Entered a guest name, walked to Biju, left and returned to range, retried an answer, reloaded partway, finished and replayed, bought a shirt and changed the name. Refresh retained the purchase, name and five-word checkpoint. A repeated mission paid nothing. |
| Destinations | Tested keyboard selection at 1366, 768, 390, 320 and 844 pixel widths. Checked both WebGL worlds. Walked to Mani and Biju, completed the first mission in each course and changed cities via Progress and Settings. Restored the original location, separate records and shared 240 XP and 100 coins after switching and refreshing. |
| Learning path | Completed the first unit in each course with scripted practice on desktop and touch. Reopened after one word, completed listening, sentence building and rehearsal, met the local tea seller in town, finished four turns, returned to the challenge, opened the chest and revisited it. Totals remained 250 XP and 75 coins. The daily record showed five words, seven sentence practices, one conversation and one challenge. |
| All 16 conversations | An additional Playwright check completed 48 turns using **Use example** in scripted practice. It set the isolated guest’s starting coordinates near each contact in overhead mode. The real controls, unlock sequence, history and rewards ran normally. Both courses retained eight completions and the shared totals were 1,880 XP and 760 coins. |
| Sound | [Audio measurements](SOUND.md) cover spatial direction, local decoding, interaction, preferences, voice and microphone isolation, suspension and cleanup. |
| Local URL | An isolated guest opened the development server on port 5174, verified the exact title, entered 3D Chennai and switched to Kochi. The health check returned ready. |
| Empty transcript and assessment failure | Chrome's test microphone produced a 16 kHz mono WAV on desktop and emulated touch. A blank transcription prompted a retry. The next transcript could be edited. An injected HTTP 502 preserved the edit. Neither failure altered history, daily goals, mission steps, XP, coins or conversation counts. |
| Earlier dialog checks | Tested simulated permission denial, silence, unavailable audio and retry flows. Checked track cleanup. Inspected English and Tamil feedback layouts in isolated browser tests including 768 × 1024, 375 × 720 and 812 × 375. |
| Earlier responsive checks | Inspected the actual app at 1920 × 1080, 1366 × 768, 820 × 1080, 390 × 844, 844 × 390 and 320 × 568 with reduced motion. Checked scrolling, collapsed goals, keyboard shortcuts, joystick, taps and label fit. Adjusted the mobile heading, unit selector, spacing and moving hover target. [Screenshots](DEMO_SCRIPT.md#in-game-screenshots) |
| Production gateway | Local cases exercise the production handler with the firewall SDK and simulated external services. See the hosted checks above for production results. |
| Database | The [RLS test](../tests/progress-rls.sql) previously passed with stand-in Auth roles in disposable PostgreSQL 16 and rolled back. No hosted migration was applied. |
| Distribution | Release checks passed on project sources and 60 built assets. No configured key or privileged key pattern matched. A pattern scan has limited coverage. The private PRD and local credentials are ignored. |

## Live checks in both languages

The local gateway and private function ran with real provider credentials. Bulbul v4 Flash generated a test order in each language. Chrome fed the sound through a simulated microphone and the game's recording controls. Saaras v4 transcribed the WAV. Sarvam 105B evaluated the first tea objective and Bulbul synthesized the NPC response. Browser playback started in both sessions.

| Course | Returned transcript | Observed result |
| --- | --- | --- |
| Tamil | [அண்ணா, ஒரு டீ கொடுங்க.](tamil-transcript.png) | [Mani replied in Tamil](tamil-evaluation.png). The order met the objective and received 100/100. |
| Malayalam | [എനിക്ക് ഒരു ചായ തരാമോ?](malayalam-transcript.png) | [Biju replied in Malayalam](malayalam-evaluation.png). The order met the objective and received 100/100. |

The first Tamil assessment failed validation with HTTP 502 and wrote no grade. A second real assessment accepted the order but mixed the shopkeeper’s next sugar question into the suggested answer. The server now catches this overlap and supplies the authored tea request in that field. Its score is unchanged. The final browser check reused the recorded transcripts and real assessments to limit charges. The Tamil result passed the revised validator and the reply received fresh audio. The tightened prompt still needs a fresh live run. Malayalam succeeded on the initial run.

These scores describe two synthetic examples. The complete four-turn checks used labelled scripted practice. See the [voice contract](API_INTEGRATION.md) for provider references, request routing and the scoring rules.

## Tea-shop provider walkthrough

This earlier Malayalam run predates the city picker.

The local voice runner was used for a mixed-input check with actual provider traffic. To limit charges, the same valid model response was reused once.

1. Bulbul v4 Flash synthesized “എനിക്ക് ചായ വേണം.” Chrome recorded the synthetic microphone stream and sent a WAV to Saaras v4. The returned transcript was “എനിക്ക് ചായ വേണം.”
2. During development, early 105B responses with the wrong script in Tamil fields were rejected. A later response gave deductions unsupported by its explanation. The revised contract requires judgments with specific reasons and corrections. The first valid revised evaluation of the same order was revalidated and reused in the browser walkthrough. A suggestion to add “one” was optional. [Review transcript](transcript.png) · [English feedback](evaluation.png) · [Tamil feedback](evaluation-ta.png)
3. Three further typed answers about sugar, price and payment went to the live 105B service. The greeting and four replies came from Bulbul. Chrome began playback. The four objectives passed, with one voice and three text entries. The [summary](reward.png) awarded 120 XP and 50 coins. The auto mission unlocked and a reload retained progress.

This exercise verified the software path with synthetic input. It did not establish what a person would hear through the speakers, how a human accent is recognized, or how every regional expression is graded. A separate live Kili tip was skipped to limit charges. The health check alone only verifies local configuration.

For a smaller **billable** smoke check with the voice runner active, use `pnpm test:voice` or `pnpm test:voice --alternate`. Add `--tamil` for Chennai. The command synthesizes one tea request, transcribes it, evaluates it and synthesizes the response. It does not repeat the entire walkthrough.

## Still to verify

- Follow the [walkthrough](DEMO_SCRIPT.md) in each city with four spoken replies from a human. Check microphone permission, interruption, silence, natural alternatives, speaker echo, slow playback and a live Kili tip. Confirm a denied recording leaves the same step open with no grade. Check that edited transcripts count only toward text.
- Use physical Android Chrome and iOS Safari devices on HTTPS. Check recording while rotating, backgrounding and returning, sustained frame rate, thermal behavior and touch targets. Check other desktop browsers, keyboard-only navigation and a screen reader. Browser layout inspection is not a full accessibility audit.
- Follow the [staging checklist](DEPLOYMENT.md#checks-before-publication) for hosted routing, origins, secrets, firewall enforcement, quota behavior and public guest entry. Verify optional authentication, two-account isolation, upload, stale revisions and restore in a configured test project. The earlier Docker smoke test predates this UI update.
