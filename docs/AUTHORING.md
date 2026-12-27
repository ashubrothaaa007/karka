# KARKA authoring and access

[Integration matrix](INTEGRATIONS.md) · [Talk with Kili](KILI.md) · [Story Cinema](ARCADE.md) · [Public scripts](arcade/CINEMA_REVIEW.md)

The [Content Studio](../scripts/authoring/studio.ts) and [Cowork](../scripts/authoring/cowork.ts) tools run locally under Node 24. They are separate from the browser and the voice backend. The default preparation steps read original course content only. There is no account login, auto-upload, provider generation, purchase or deployment during gameplay.

**Evidence.** The [authoring tests](../tests/authoring.test.ts) simulate provider responses. The owner separately supplied real welcome exports and an authenticated Cowork report. This local pass performed no upload, new dubbing job or external review. Any online authoring operation requires separate approval of content, account, cost and usage limits.

The [release flags](../supabase/functions/tea/release.ts) also hold paid Content Studio jobs until credentials have been rotated and the shared ledger has been verified.

## Voice Agents

See [Voice Agents setup and limits](VOICE_AGENTS.md) for the separate runtime integration using the [official Web SDK](https://docs.sarvam.ai/voice-agents/deploy/sdks/web). The owner has committed v1 and tested it directly. KARKA live calls remain gated pending runtime provisioning, the shared account quota, pilot authentication and confirmation of retention and spending. [Turn-based practice](KILI.md) remains available independently.

## Chennai welcome

The public [Chennai welcome](../src/components/ChennaiIntro.tsx) offers English and Tamil text. The owner-supplied English and revised Tamil recordings are available for private local review. The Tamil dub used free minutes. Qualifying credit consumption, background rights, voice permissions, attribution and redistribution terms remain unconfirmed. Both WAVs are excluded from Git, Docker, Vercel uploads and production builds.

Select Chennai in first-time setup or open **Story Mode** in Chennai. **Learning Path** also offers this welcome with a listening prompt on the first vocabulary card of **At the tea stall** and **Negotiating a fare**, when unlocked. The welcome does not score a reply or advance a lesson. The separate 45-second film **Tea for the early shift** retains its own dialogue, timing, unlock rules, quiz and dub requirements.

In local development, the audio controls appear when both private files are present in `src/data/narration` as `chennai-intro-en.wav` and `chennai-intro-ta.wav`. Choose English or Tamil to load just that recording. Pause, resume, restart or mute the welcome while following the subtitles. **Read the welcome** shows both transcripts even if audio fails. The welcome uses the game’s voice volume. Muting the whole voice channel, requesting the microphone or hiding the page pauses playback. Leaving the screen releases the player. Listening is local and uses no Kili sessions or provider requests.

The [welcome registry](../src/data/narration/welcomes.ts) accepts any course ID. Only Chennai has a reviewed pair. For a new city, confirm permission for the intended use, import the reviewed English and local files as asset URLs and add the duration, credit and separate caption lists. Start each list at zero and use the recording’s actual phrase boundaries in seconds. Add a prompt only for a relevant zero-based vocabulary unit. The player derives each transcript from its captions. For Chennai the timings are estimates from pauses measured in the two 17.568-second WAVs. Listen through before signing off on speech alignment.

Run [the welcome tests](../tests/welcomes.test.ts) to check the registry and cue boundaries. The tests check both supplied hashes when the private recordings are present and verify text-only mode in a clean checkout. With the private pair, run `node scripts/test-chennai-intro.mjs` for desktop and mobile playback checks. The script disables dotenv loading, intercepts API requests, blocks external page traffic and simulates microphone permission denial without recording. An optional private preview is available through `node scripts/review-local.mjs --with-local-wavs --serve`. Keep that preview in the ignored temporary directory.

## Content Studio and Dubbing

Complete the six connected chapters in one city and open **Mini Games → Story Cinema**. Each [film](../src/data/cityArcade.ts) runs for 35 or 45 seconds. The animation, dialogue, pronunciation, optional English subtitles, replay, full transcript and three questions work without a dubbed track. Listening to an individual line may use Bulbul. Only a separately reviewed local track unlocks **Play reviewed dub**.

The [Dubbing API](https://docs.sarvam.ai/creative/api/dubbing/overview) client supports a future Cinema job. The Chennai welcome belongs to a different scene. No approved single-narrator Cinema source or matching film dub has been registered. Actual job access, output quality and distribution rights remain unverified. Keep new source recordings, credentials and job IDs outside the project. The tooling uses the private folder `~/.karka-authoring/studio-<course>/` under the author’s home directory. For the free-minute Tamil dub, qualifying credit consumption, background and voice rights, redistribution and attribution terms remain unverified.

### Proposed Kochi pilot

Run this offline to print the seven timed English lines for *The bus by the jetty*, the native dialogue, target and estimated price. The local presence check found no authoring workspace, approved source recording or published dub. The plan reads public script text only.

```sh
node scripts/authoring/studio.ts plan ml --pilot
```

Use one original English narration with one authorised speaker reading both characters, one Malayalam target and exactly 20 seconds. This is KARKA's shortest supported full film. Sarvam accepts shorter sources, but an isolated one-second clip cannot exercise the seven turns and three comprehension checks. The [published API rate](https://docs.sarvam.ai/creative/api/dubbing/overview) is ₹40 per source minute per target with the editor disabled. The pilot estimate is **₹13.34** before applicable taxes, rounded upward to the next paise. Confirm the account rate and any minimum charge before submitting. One submission runs at most one create request, one signed upload, one start, 40 progress checks, 40 export checks and two downloads. Polling normally pauses after ten minutes and waits 15 seconds between cycles. No automatic resubmission occurs.

**Budget reservation.** The [authoring guard](../scripts/authoring/budget.ts) rounds each job up to the next full source minute. At ₹1 per credit, every supported recording reserves **40 credits** (40,000,000 microcredits) against the [shared 1,000-credit ledger](SARVAM_BUDGET.md). The client accepts one target, one narrator and 20–50 seconds of validated PCM. The approval quote shows both `estimatedINR` and `reservedCredits`. The reservation remains charged if the job fails or the actual bill is lower. Confirm the rate, conversion and billing rules still apply before requesting paid testing.

Keep `--pilot` at the end of every command for this job. The pilot flag changes the narration timing and approval digest. The regular offline plan, `node scripts/authoring/studio.ts plan ml`, allows 35 seconds at ₹23.34. If the pilot pace affects clarity, pause and seek a new quote for the regular plan. Neither plan changes normal gameplay.

For planning only, the ten separate stories have a combined 360 seconds of source material at their current pace. Each has its own destination and script. At this rate, ten individual jobs would cost about ₹240 before taxes and reserve 400 credits. There is no bulk submission command. Use the [Dubbing language codes](https://docs.sarvam.ai/creative/api/dubbing/how-to/specify-language-codes) below.

| Course | Target | Course | Target |
| --- | --- | --- | --- |
| ta · Chennai | ta-IN | ml · Kochi | ml-IN |
| hi · Delhi | hi-IN | te · Hyderabad | te-IN |
| kn · Bengaluru | kn-IN | bn · Kolkata | bn-IN |
| mr · Mumbai | mr-IN | gu · Ahmedabad | gu-IN |
| pa · Amritsar | pa-IN | od · Bhubaneswar | or-IN |

### Record and quote offline

1. Obtain the narrator’s permission and rights for processing and distribution. Use only original public lesson material. Never use a learner, diary recording, music or private conversation. Check that one person reads the English words in order, pausing between turns. Multi-speaker detection can force cloning, so the [preset voice settings](https://docs.sarvam.ai/creative/api/dubbing/how-to/choose-a-voice) fix `num_speakers: 1`, `voice_cloning: false` and `voice_id: "ishita"`. Have the rights holder approve this preset for the pilot.
2. Save the verified narration as `~/.karka-authoring/studio-ml/source.wav`. Use mono 16-bit PCM at 8–48 kHz, exactly 20 seconds for the pilot, with metadata removed. Create the directory if needed. Listen to the whole file and inspect the plan. The WAV checks detect malformed headers, duration, silence and isolated clicks. Human review establishes the content, speakers and rights.
3. Run `node scripts/authoring/studio.ts quote ml --pilot`. The digest binds the exact WAV bytes, script, settings, estimate and reservation. Generate a fresh digest for any quote predating the budget check. Obtain explicit approval for this quote and upload. The digest identifies the revision and cannot grant permission.

### Approved online job

In a private authoring process, configure the same [server-side budget](SARVAM_BUDGET.md) used by the game and provide the provider key only through `SARVAM_API_KEY`. Never pass secrets on the command line, print them or expose them in Vite. Replace the quoted placeholder only after explicit approval.

```sh
node scripts/authoring/studio.ts submit ml "QUOTE_DIGEST" --authorised-media-and-spend --pilot
```

The [REST client](../scripts/authoring/dubbing.ts) requires a confirmed reservation before its first provider request. An unavailable ledger, uncertain result or insufficient balance blocks creation and upload. The private submission marker is written before admission to prevent duplicate submissions. If admission fails, check the marker and ledger before considering any retry.

The client uses the [create endpoint](https://docs.sarvam.ai/api-reference/creative-agents-dubbing/create-dub) with `src_lang: "en-IN"`, one target, `editor_flow: false`, and explicit `audio_vocals` and `vtt` exports. It sends the subscription header only to the fixed API endpoint. Signed media transfers use HTTPS, deny redirects and omit the subscription key. The upload uses the required BlockBlob header. Only Azure Blob storage and the documented Sarvam dubbing origin are accepted. If the provider introduces another host, stop and verify the host before changing the allowlist.

An exclusive submission record prevents accidentally starting a second job. The script saves the job ID before sending audio. After [starting and polling](https://docs.sarvam.ai/creative/api/dubbing/job-lifecycle), it checks the [export entries](https://docs.sarvam.ai/creative/api/dubbing/how-to/choose-export-formats) for the requested target, both formats, completion and freshness. Mismatched job IDs and ambiguous current exports stop collection. It never saves signed URLs. On timeout or failure, check the existing job before retrying. For an approved running job, `node scripts/authoring/studio.ts collect ml --approved-job --pilot` requests status and downloads again without creating or starting a job. Each collection has the same polling and two-download bounds. Obtain approval for any further requests beyond the original limit. If creation or upload failed, inspect the account and submission record before considering a new quote. The tool never overwrites private files.

### Human review and local playback

1. Compare private `dub.wav`, `export.vtt` and the original [scene sheet](arcade/CINEMA_REVIEW.md). Preserve the export. Use the editable `review.vtt` copy for corrections. Split or join cues to match one speaking turn per scene. Keep plain UTF-8 WebVTT, optional numeric cue IDs and timestamps like `00:00:05.000 --> 00:00:09.800`. Check timing, character order, regional script, names, prices, quantities, English meaning and every quiz answer. Reject a misleading dub even if the file checks pass.
2. Run `node scripts/authoring/studio.ts review ml --pilot`. This compares the course, source, audio, timing and script and prints a review digest with the proposed cue sheet. The project supports short PCM WAV exports of 20–50 seconds. Obtain a regional speaker’s approval, lesson editor sign-off and distribution rights for this revision.
3. Only after sign-off, run `node scripts/authoring/studio.ts publish ml "REVIEW_DIGEST" --speaker-editor-and-rights-approved --pilot`. This writes only the reviewed WAV and clean caption JSON into `src/data/dubs/` locally. It performs no deployment. Existing files are protected. Rebuild and check the release locally before distribution.
4. [Story Cinema](../src/components/CityArcade.tsx) loads only the current course’s local asset pair. Production uses the build's content-hashed media so a revision can invalidate the browser cache. The [cue validator](../src/services/cinema.ts) rejects incorrect language, overlapping cues and changes to speakers, native text, pronunciation, English subtitles or comprehension questions. The audio clock drives the scene, native caption and optional English subtitle. Check pause, resume, replay, muting, leaving the activity and microphone interruption. Reading and the three questions remain available if playback fails. The quiz cannot advance an NPC turn.

### Original recording drafts

These English drafts are separate from the [current in-game dialogue](arcade/CINEMA_REVIEW.md). Use them as possible future narration material. Each is independent of the graded mission and needs regional review before recording. The question is for spoken recall after listening and never awards a mission.

| Destination | Narration | Recall prompt |
| --- | --- | --- |
| Chennai | At the tea stall, the vendor set out two glasses. He reached for the sugar. I checked the note again and stopped him just in time. Both cups were for the runners. | What would you ask the vendor to leave out? |
| Kochi | I carried two cups towards the ferry. A voice called from the café. I’d remembered the tea and left my ticket on the counter. | How would you ask for the ticket back? |
| Delhi | I asked where to catch the metro. A shopkeeper pointed to a staircase across the road. I repeated the direction to make sure I had heard correctly. | Where was the staircase? |
| Hyderabad | I ordered Irani chai for two. The waiter brought one plate of biscuits to share. My friend arrived with another plate in hand. | How many plates did we end up with? |
| Bengaluru | Outside the park, I ordered a filter coffee. My friend waved from the gate and held up two fingers. I called the server back. | How would you change the order? |
| Kolkata | I asked the sweet seller for four sandesh in one box. I remembered the two families waiting for me and asked for two equal boxes instead. | How many sweets go in each box? |
| Mumbai | From the taxi I spotted the station clock. I had time for one vada pav before the train, but my friend had already bought two for us. | How would you thank your friend? |
| Ahmedabad | At the market I pointed to a tray and asked for dhokla. The seller smiled and said that tray held khaman. I asked how much a small plate cost. | Which snack was on the tray? |
| Amritsar | In Hall Bazaar, I asked for a hot kulcha. A second one landed on the plate. The server had thought my raised hand meant two. | How would you politely ask for only one? |
| Bhubaneswar | In Old Town I followed a lunch sign into a small restaurant. The cook offered dalma and rice. I wanted to know the price before ordering. | What question would you ask the cook? |

## Indus Cowork

The [official CLI command reference](https://docs.sarvam.ai/managed-agents/cli/commands) permits read operations and runs on existing agents created in the [Indus Cowork app](https://www.sarvam.ai/products/indus-cowork). Those agents have a distinct origin from generic Managed Agents. The KARKA wrapper permits offline preparation and authorised metadata inspection using `agents get` and `agents settings get`. **Cowork execution is disabled** because the workspace has no verified upper charge per run. Even with approval flags, `run` stops before account access or CLI execution.

**Review evidence.** The owner-supplied authenticated GitHub audit establishes Cowork access to the hosted project and the scope of that review. It does not cover uncommitted local changes or verify this separate CLI workflow. CLI reviewer access, output schema and any usage charge still need confirmation before a future authorised run.

### Prepare a public review locally

```sh
node scripts/authoring/cowork.ts prepare te
```

Start with one Telugu pack. The [pack builder](../scripts/authoring/review.ts) reads only public source material. It includes interview examples and proposed topics, all six regional mission dialogues, local vocabulary, four mini-games with choices and clues, timed story dialogue, translations and comprehension checks. The task asks for grammar, natural expressions, translation quality, cultural appropriateness, regional accuracy and difficulty review. The same command accepts all ten course codes. Inspect every row and its digest before approval. The tool takes no arbitrary prompt, private file, account history or learner input.

**Proposed pilot usage** · One Telugu pack currently has 51 public rows, about 20 KB of UTF-8 JSON. Plan two read operations for inspection, two more to recheck the approved reviewer and one new CLI session with one message, zero attachments and at most 20 proposed corrections. [Cowork plans](https://www.sarvam.ai/indus-cowork/plans) do not establish a per-run charge for this workspace. The estimate is unknown until the workspace owner verifies its billing terms. No run is authorised. The offline preparation and simulated checks use no provider credits.

### Authorised reviewer only

1. With permission to access the account, follow the [official CLI installation and sign-in guide](https://docs.sarvam.ai/managed-agents/cli/install). The Windows tool expects the official global npm package in its default location. Check `sarvam --version`, use `sarvam login` interactively, and confirm the organisation and workspace privately with `sarvam whoami`. The wrapper uses that login and passes no backend key to the CLI.
2. Identify the existing dedicated review agent in the Cowork app. Compare the exact ID with the entries visible under `sarvam agents list`. Confirm app origin, read-only instructions, no connected apps, tools, automations, credentials, hand-offs or private history, and acceptable retention settings. The CLI does not guarantee an origin marker. An authorised person must confirm app provenance. If that cannot be established, stop. Set `KARKA_COWORK_REVIEWER` privately to the approved ID.
3. With authorisation to inspect this agent, run `node scripts/authoring/cowork.ts inspect te "PACK_DIGEST" --verified-cowork-reviewer`. This performs two read operations. It rejects detectable generic managed agents, mismatched IDs and configured tools or connectors. It prints only a digest pinning both responses and the pack. No lesson is submitted at this stage.
4. Confirm billing and retention with the workspace owner. The 90-second CLI timeout cannot guarantee remote cancellation. Before re-enabling execution, establish a guaranteed maximum charge, implement that bound in the authoring guard and verify the shared reservation before dispatch. A future paid pilot also needs separate approval for one public Telugu message, two fresh metadata checks and one CLI run, with no attached media or live voice session.
5. The wrapper accepts one terminal `done.final_output` from the JSON-lines stream. Its bounded JSON findings must refer to known row IDs and allowed review categories. It pairs each suggestion with the original row reconstructed from local source, its concern, confidence and a pending human decision. It saves draft JSON and a readable comparison report under `~/.karka-authoring/review-te/`, without logging raw events. If a run is interrupted, check the original session before any retry. Each revision gets a single request marker.
6. A regional speaker and editor must verify every proposed correction against the local scene, known alternatives and [public review log](arcade/CINEMA_REVIEW.md). Keep accepted edits separate from provider output. Make any approved changes manually and rerun the language, speaking and story checks.
