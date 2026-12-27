# Global voice recovery · KARKA

**Historical test record** · This guide covers an earlier speech-enabled development environment. [Paid speech and real-time calls are disabled in the public release](INTEGRATIONS.md). [Play KARKA](https://karka-roan.vercel.app/) · [Course practice](KILI.md)

## Original online reproduction steps

1. Refresh the existing tab on **127.0.0.1:5174**. Use the same browser and address to see the same local profile. Your completed chapters do not have to be replayed. Open **Mini Games → Talk with Kili → Interview Practice**.
2. Select **Record reply → Agree and record**, then allow microphone access for one clip. For online follow-ups also check **Use Sarvam voice** before sending a reply. Opting in above the topics requests a spoken greeting when you select one. Checking the box alone never captures the microphone. Each new online topic or admitted live call uses one of [three daily sessions](KILI.md#daily-voice-limit).
3. Give an imaginary introduction in your course language. Stop within 15 seconds or press Cancel. Review the transcription, edit it or restore a previous typed draft. You can also type in the local script or in Roman letters. Press **Send reply** once. The reply counter advances only on a meaningful accepted answer.
4. Look for a follow-up about your actual response. Try **Review your phrasing**, **Replay**, **Slow** and **Translate**. The English gloss is free to reveal. **Check with Mayura** requests an additional translation. After three accepted practice replies choose **See summary → Learning summary → See reward**. Free Talk and Tell Kili About Your Day are ungraded. All six practice topics share one first-win reward per city.
5. To test another language, close Mini Games. Use **Pause and settings → Change Language**, select the next course and choose **Switch destination**. Open a new topic. An intentional offline selection stays in this tab until you choose **Retry voice practice** or **Retry voice** in settings. A transient failure has automatic reconnect checks. A fresh topic asks for consent again.
6. To test the original assessment use **Story Mode → Replay** or **Missions → Original route**, walk to an NPC and speak. The original microphone, editable transcript, retry, corrections, missing concepts, feedback and five-part score remain. Assistance and games cannot advance the NPC's objective. Rehearsal and Break the Glass have separate practice feedback. **Record & compare** keeps clips local. Dictate requires separate consent for Magic Microphone and the learning diary.

The run used `pnpm dev:voice --alternate` with Docker Desktop and a private Edge Runtime. Frontend-only `pnpm dev` has no voice gateway. No personal audio or progress was supplied to providers.

## What caused the missing Record button

The reported symptom was reproducible on desktop and touch in a new Telugu guest. **Voice ready** appeared in the city, the microphone API was present, permission was still at **prompt**, yet the conversation contained zero Record buttons and zero in-topic voice switches. The same component is shared across every course and mode. After the fix, the same free health test found exactly **one Record reply button and one in-chat opt-in** on both layouts. Permission remained at prompt.

| Code path | Before this correction · line numbers at diagnosis | Corrected path |
| --- | --- | --- |
| [Talk with Kili](../src/components/KiliTalk.tsx) | Line 37 initialized a local `online` flag to false. Lines 277–291 offered the only opt-in below all eight modes, and only on the picker. Clicking a mode immediately removed it. | Lines 42–43 bind online practice to both real service availability and informed consent. Lines 335–374 put the choice above the topics. Lines 434–475 put the choice, retry, permission and Record controls inside the conversation. |
| [Recording and replies](../src/components/KiliTalk.tsx) | Lines 162 and 357 hid and guarded Record using the local flag. Line 212 chose between contextual AI and the local matcher. Lines 263 and 363 displayed the two reported offline messages. | Lines 211–262 allow an explicit in-topic opt-in, cancel and draft recovery. Lines 280–327 send recent consented turns, prevent repeat questions and finish after three accepted answers. |
| [Playback](../src/components/StudyAudio.tsx) | Kili line 56 passed that local flag to the playback hook. The offline branch used a matching installed device voice. A missing device voice caused the generic audio warning even with a healthy gateway. | Lines 120–150 distinguish local playback from Bulbul, preserve course-specific cache keys and expire broken audio. Blocked autoplay, unsupported voices and provider errors are separate from recording. |
| [Global state](../src/App.tsx) | Lines 237–251 checked on load or course change. A saved flag could appear before the check. Some activities copied readiness at mount and manual retry was uneven. | Lines 79 and 243–295 ignore saved network readiness, abort superseded checks, preserve explicit offline choice and retry temporary outages on reconnect, return or a visible-tab interval. [Shared controls](../src/components/VoiceStatus.tsx) reach the activities. The activity is scoped to the current course at line 542. |

The gateway was already healthy at the start of this investigation. The earlier frontend-only launch was a different incident. Docker’s Edge Runtime was running and the correct alternate launcher was active. A free **POST /api/tea** with the local origin, lesson header and `{"action":"health"}` returned **200 application/json** and `{"ready":true}`. The separate assistance probe reported Prism, embeddings and Dictate enabled. A wrong origin returned 403. Missing private gateway authorization returned 401. This proves configuration and connectivity. It cannot establish credits, account entitlements or microphone permission.

### Additional fixes

* [Voice client](../src/services/voice.ts) lines 46–138 require the course on transcription, synthesis and evaluation. The legacy Malayalam-only lesson now supplies it explicitly. Language-specific HTTP payloads and mic headers are checked in tests. Dictate now uses the selected course, including `or-IN` for Odia, in [the handler](../supabase/functions/tea/server.ts) at line 322.
* [Capture](../src/services/recording.ts) and [timer](../src/components/RecordingDuration.tsx) cover permission timeout, interruption, late streams, stop, cancellation, track release, decode errors and the recording limit. [Audio focus](../src/audio/focus.ts) isolates recording and playback. Recovery keeps text where possible. [QuestArcade](../src/components/QuestArcade.tsx), [Rehearsal](../src/components/Rehearsal.tsx), [Diary](../src/components/Diary.tsx), [Conversation](../src/components/Conversation.tsx) and pronunciation controls share the fixes.
* Browser messages distinguish 400 bad input, 401 invalid gateway access, 402 or explicit credit failure, 403 origin/access, 404 missing server, 429 throttling, 500/502/503 service failures and 504 timeout. Only approved error categories pass through [the production gateway](../api/tea.ts). The category checks used simulations. Real 403, 401 and 502 results are described separately.
* Interview Practice opens with a regional self-introduction and supports education, experience, strengths, weaknesses, technical and communication skills, leadership, teamwork, problem solving and career goals. [Mode prompts](../supabase/functions/tea/kiliPrompt.ts) constrain the tutor to the selected language and level. The online tutor can respond beyond examples. The authored offline exchanges are limited.
* Installing the optional SDK initially added a package-local Node executable shim. That shim could not find its executable when starting the app. [Workspace overrides](../pnpm-workspace.yaml) remove the SDK’s Node peer and its native microphone and speaker packages from the browser installation. The normal runner now resolves the host Node executable. The [Docker build](../Dockerfile) includes the shared contract, workspace configuration and SDK transform.
* The saved game model, earned coins and original NPC rubric were preserved. **Intent and meaning 30, grammar 20, vocabulary 20, context 15, naturalness and politeness 15** total 100. Opening assistance, a failed technical operation or a duplicate submission cannot award NPC progress.

## Paid Telugu check and limits

**10 requests sent, 8 successful, 2 failed.** The first attempt used nine requests. The authorised continuation used one resubmission and stopped after the error. Four remaining requests were left unused. No human microphone input, purchases, live agent calls, dubbing uploads or Cowork work occurred. The figures count attempts. The provider's actual debit was not independently measured.

| Path | Observed result |
| --- | --- |
| Four Bulbul calls | Four HTTP 200 responses. The interview opening, two public synthetic learner clips and the tutor's spoken follow-up returned WAV data. |
| Two Saaras calls | Both returned Telugu transcripts from the synthetic audio routed through the browser recorder. The user interface allowed edits before submission. |
| One Mayura call | The Telugu introduction translated into an English request for an introduction. |
| Three Sarvam 105B calls | The first response accepted the introduction, then asked what software or apps the fictional developer made. The second answer failed validation. The one authorised resubmission after adding field diagnostics isolated `kili_tip`. |

The first failure was a generic `invalid_response`. The resubmission proved that the participation flags, actual dialogue, meaning, pronunciation and suggested expression passed, while the coaching note failed its separate validation. The raw failed note was discarded. Its precise text and the first failed field are unknown. The first attempt used the visible UI. The one resubmission used the real gateway with the previously transcribed synthetic line and the prior turn. The observed **live** conversation reached **1/3**, with the second draft preserved. The **3/3** results in the matrix use simulated providers.

The corrected [provider parser](../supabase/functions/tea/kili.ts) at lines 51–77 accepts a safe English explanation containing a relevant regional quotation. If the optional note is unusable, it is removed. Structured replies still require valid participation, dialogue, Romanization, English meaning and a suggested expression. The app retains no raw, rejected provider output. [Structured generation](https://docs.sarvam.ai/api/token-factory/chat-completions) is applied only to Kili. The original graded NPC response contract is unchanged. The final note fix was tested offline with valid mixed-script tips, missing or unsafe tips, incorrect scripts and invalid core fields. It has not yet been retested live.

## All 80 Kili combinations

**Simulated provider results.** Each cell gives accepted dialogue exchanges completed through visible controls. Three exchanges in Free Talk and Day were test coverage only. They have no required score or automatic reward. The six other topics use 0, 1, 2 and 3 accepted replies. Each course earned the same one-time 30-coin challenge reward. The final run removed the optional tip on the second turn in every topic. [Browser scenario](../scripts/test-global-voice.mjs) · [Private handler tests](../tests/global-voice.test.ts)

| Course | Locale | Layout | Free | Daily | Shopping | Travel | Restaurant | Interview | Revision | Day | Units | Story | Activities |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Tamil · Chennai | ta-IN | desktop | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |
| Telugu · Hyderabad | te-IN | touch | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |
| Malayalam · Kochi | ml-IN | desktop | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |
| Hindi · Delhi | hi-IN | touch | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |
| Kannada · Bengaluru | kn-IN | desktop | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |
| Bengali · Kolkata | bn-IN | touch | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |
| Marathi · Mumbai | mr-IN | desktop | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |
| Gujarati · Ahmedabad | gu-IN | touch | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |
| Punjabi · Amritsar | pa-IN | desktop | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |
| Odia · Bhubaneswar | od-IN / or-IN¹ | touch | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 8/8 | 6/6 | 9/9 |

¹ [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) and [Mayura](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura) use `od-IN`. [Dictate](https://docs.sarvam.ai/api-reference/dictate/clip) and [Dubbing](https://docs.sarvam.ai/creative/api/dubbing/overview) use `or-IN`. KARKA’s [Bulbul voice table](../supabase/functions/tea/speech.ts) selects a regional persona server-side, including the `_or_` Odia voice IDs. Automated checks asserted the locale, speaker selection, script, English guidance, Romanization, WAV header and translation in both directions. They do not establish production availability or native-speaker quality for every [voice](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices).

### What was exercised

* A new isolated guest travelled **Tamil → Telugu → Malayalam → Hindi → Kannada → Bengali → Marathi → Gujarati → Punjabi → Odia → Tamil**. The final return and refresh preserved the first challenge sticker and cleared the prior dialogue. No saved player state was injected. The test read state to compare rewards and story history. It used an actual browser microphone simulator and intercepted the lesson endpoint.
* For each course the interview used a synthetic microphone, Stop, editable transcription, pronunciation, replay, slow playback, English translation, three accepted responses and completion. Each mode sent native-script and Roman-letter replies. Checks included disabled optional services, recovery from a failed health request with a draft, a playback failure and a credit error. The language-checked requests never needed Voice Agents access.
* **80/80 unit views** were selected and checked for titles, node controls, five vocabulary entries and contextual links. Full first-unit walkthroughs ran in Tamil and Malayalam at desktop and phone sizes. This is navigation and content coverage for all 80 units. The test did not complete every locked lesson in sequence.
* The [offline chapter matrix](../scripts/test-story.mjs) used normal onboarding, the overhead map, walking, NPC dialogue, authored typed replies and returning guest reloads. All **60** chapters and **90** optional activities passed across isolated city guests, including [seven games, Kili and cinema](../scripts/test-arcade.mjs). Hindi and Telugu were rerun following a development server reload. Each city finished with nine stickers and 535 coins. The daily XP rule and repeated challenge wins were checked in automated tests. The original assessment still requires a valid submitted answer.
* The production-preview browser runs passed desktop and phone checks for audio ducking and restoration, Kili, all three recording and document games, diary upload consent and editing, mission and inventory controls, original scoring and learning progression. Destination restoration, the phrasebook, document reading, translations and provider failure paths used either local content or intercepted responses. The Voice Agents SDK was exercised against simulated authentication, grant, media and WebSocket components.
* **524 tests across 32 files** passed. TypeScript and the production build passed. Dependency audit reported no known vulnerabilities. The credential and release scan passed on 431 repository files and 120 build assets. The [voice configuration](VOICE_AGENTS.md) and [authoring guide](AUTHORING.md) describe account actions, limits and privacy requirements. The helper ZIP was absent from Downloads, so this work used the existing local project.

### Performance and limits

The final production build took 2.58 seconds. The entry bundle is 503.69 kB (166.95 gzip), the Three.js / React Three Fiber chunk is 925.10 kB (243.36 gzip) and the on-demand Kili chunk is 40.59 kB (15.96 gzip). Vite reports the two chunks above 500 kB. The final 3D discovery check on local Vite measured no header overlap across six phone widths. At 1440 × 900, navigation load was 599 ms and Mini Games opened in 159 ms. At 390 × 844 the corresponding times were 369 and 96 ms. The recorded resource transfer at arrival was approximately 20.4 MB in each development run. These are individual measurements with possible warm caches. The load event precedes interactive city readiness. The phone results are browser emulation. Human microphone quality, echo, device-specific permissions, native phrasing, real streaming interruptions and sustained low-end Android performance remain unverified.

## External services

[Detailed eleven-product matrix](INTEGRATIONS.md). Saaras, Bulbul, 105B and Mayura have the partial Telugu evidence above. Document AI, Prism, Token Factory and Dictate have older live samples. This correction used offline or simulated checks for those four, including the explicit Dictate locale. No additional external jobs or accounts were used.

| Product | Earlier test scope | Remaining checks |
| --- | --- | --- |
| [Voice Agents](VOICE_AGENTS.md) | Web SDK, authenticated issuer, consent, captions, mute and cleanup with simulated services. | Confirm the browser WebSocket host, pilot duration, budget and runtime before any authorised live check. |
| [Content Studio](AUTHORING.md#content-studio-and-dubbing) | Authoring job workflow with local fixtures. | Clear usage rights before distributing either private narration track. |
| [Indus Cowork](AUTHORING.md#indus-cowork) | Review workflow and CLI fixtures. | The later supplied audit covered an earlier hosted snapshot. Regional human review is still open. |

## Low-cost proposal for the remaining nine languages

**Proposed only.** Tamil, Malayalam, Hindi, Kannada, Bengali, Marathi, Gujarati, Punjabi and Odia would each use one short public fictional introduction (up to 90 characters), one Bulbul synthesis, one Saaras transcription of that synthetic clip (up to eight seconds), and one contextual 105B reply. The test would inspect the transcript, selected locale, language and relevance of the follow-up. It would stop on failure with no retries.

The cap would be **27 requests** across the nine courses, no Voice Agents session (zero minutes), no personal audio and no translation, documents, dubbing or additional playback. Estimated **₹2–₹4 total before taxes** using [published rates](https://docs.sarvam.ai/api/getting-started/pricing) for 810 characters or fewer, at most 72 seconds of audio and short 105B exchanges. Actual billing depends on token counts and account terms. It covers one turn per language. It has not been authorised or run.
