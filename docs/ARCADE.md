# KARKA · Story Mode, Mini Games and Talk with Kili

**Public release** · [Play KARKA](https://karka-roan.vercel.app/) using course practice. [Paid provider operations are disabled](INTEGRATIONS.md). The online controls and measurements below document earlier tests and optional capabilities.

[Gameplay screenshots](../README.md#gameplay-gallery) · [Integration inventory](INTEGRATIONS.md) · [Two-minute demo](DEMO_SCRIPT.md)

If you finished all six chapters, choose **Story Mode**. You should see **Story completed** with replay, learning and travel options. **Mini Games → Story Cinema** opens the unlocked film for that city. Keep the same browser profile and origin to see the same local progress. The verification runs used separate, temporary guests. They never loaded or edited the personal profile.

## Test it yourself

Start in the running game. **Explore → Story Mode → Learning Path → Mini Games → Missions → Progress** is the sidebar order. On a phone use the menu at top left. Inventory, clothing, map, pause, audio and interface settings remain available. To see onboarding without touching a returning save, open the same URL in a separate private browser profile, enter a display name, select a city and start exploring. A fresh guest can try everything except the film immediately.

**Cost and privacy** · Use authored examples, offline clues, captions and typing in the public game. In a separately provisioned online build, speech, clues, retrieval, document scans and translation can consume credits. Only use public sample content in a demonstration.

1. **Resume or replay.** In Story Mode, inspect each portrait, place, objective, reward and turn count. Choose **Start**, **Continue** or **Replay** to track the chapter. Select **Walk with Kili** or the card’s **Walk to** button for guided movement. Walk up to the NPC and use the talk prompt. Completed players can also choose **Continue learning** or **Choose another destination**. The original route is still available through **Missions**.
2. **Speak to the NPC.** With **Voice ready**, play the line, use slow playback, select **Record**, grant microphone access and stop after the reply. Correct the editable transcript before **Send reply**. Check the meaning, grammar, vocabulary, context, missing concepts, suggested phrasing and Kili's feedback. Retry or continue. The existing validated rubric remains **30** intent and meaning, **20** grammar, **20** vocabulary, **15** context and **15** naturalness and politeness. Only the submitted NPC reply can advance that turn. An unavailable service offers scripted practice, typing and **Retry voice practice**. Silence and failed captures are recoverable.
3. **Use help and come back.** Try the translation prompt, **Useful phrases**, a document on the current stop or **Ask Kili** after a miss. Check the text, return to the named character and answer the same objective. The order from the second chapter carries into the next conversation. At the market, try the basket and optional diary. **Saved Phrasebook → Learning diary** also accepts a local note or a separately consented recording. Review and correct the result before saving or discarding it.
4. **Find contextual games.** Use an available chapter card, a mission summary or a Learning Path unit. Close with **Skip activity**, **Close activity** or Escape to return. Earned chapter, lesson, target and conversation history stay separate from activity rewards. The links follow two independent sequences.

| Chapter | Optional activities | Learning Path unit | Optional activities |
| --- | --- | --- | --- |
| 1 · First auto ride | Auto Run | 1 | Listen and Catch |
| 2 · Missing order | Secret Detective, Magic Microphone | 2 | Auto Run |
| 3 · Speak like a local | Fix the Order | 3 | Translation Bridge |
| 4 · Bus ticket | Translation Bridge, Listen and Catch | 4 | Magic Microphone |
| 5 · Local market | Magic Microphone | 5 | Secret Detective |
| 6 · A day on your own | Break the Glass, Talk with Kili, Story Cinema after completion | 6 | Fix the Order |
| | | 7 | Break the Glass |
| | | 8 | Story Cinema, Talk with Kili |

### Play all nine activities

Open **Mini Games**. Games use a single shared implementation and the active course. All are optional.

| Activity | What to do | First coins |
| --- | --- | ---: |
| Kili’s Auto Run | Read the destination, **Find related phrases**, then choose the native line for each situation. Watch the wheels and checkpoint lights. Retrieval ranks examples. Authored meanings decide each answer. | 15 |
| Fix the Order | Compare the prepared items with the remembered order. Try a mismatch to see the clue, meaning help and guided example. Correct the tray across three steps. Prism can select a hint from public metadata. | 20 |
| Magic Microphone | Read the example order. Type it, or **Record → Stop**, review the upload notice, consent and select **Transcribe**. Edit counts and items, then **Confirm order → Pack a fruit basket**. The picture follows the confirmed meaning. Dictate supplies text only. | 20 |
| Break the Glass | Try **Show example**, Listen or Slow. Speak and stop, consent to transcription, check the draft and **Check answer**. Clear the barrier and choose **Next crystal**. Three misses lead to guided practice. Offline examples and variants are available. Neither loudness nor Dictate determines a pass. | 25 |
| Secret Detective | Read the regional ticket. Choose **Use offline clues** or consent to **Scan document**, check the scan, correct the lines and **Confirm reviewed text**. Optionally translate a clue. Select the matching facts, advance with **Next clue** and open the reward. | 20 |
| Translation Bridge | Match the meaning, or expand **Type a phrase instead** and **Check**. Use **Translate with Kili** if connected. An unfamiliar variant can be retried using the course options. Complete three spans. | 15 |
| Listen and Catch | **Listen**, **Replay**, use **Slow** or **Show captions**. Select the picture matching a word, a quantity and then an instruction. The 15-second timer is optional. | 15 |
| Talk with Kili | Choose a topic. Leave **Use Sarvam voice** unchecked for local practice. For online practice opt in, select a topic, **Record reply**, stop, edit and **Send reply**. Try replay, translation and ending mid-turn. Use **See summary** or **End conversation**, expand **Learning summary** and claim **See reward** when eligible. | 30 |
| Story Cinema | After chapter six, choose **Play story**, pause to review a line, toggle English, replay or select **Read story**. Choose **Try three questions** and answer using the dialogue. Chennai runs for 45 seconds and the other films for 35. Playback is optional and the films have no pre-generated dubbing track. | 25 |

**Kili.** Use the squirrel in Explore, the companion panel, Learning Path speaking practice, the post-mission option or Mini Games. Free Talk and Tell Kili About Your Day are ungraded. Daily Conversation, Shopping, Travel, Restaurant, Interview and Vocabulary Revision share one reward after three relevant replies in a challenge. The original squirrel uses breathing, blinking, expressions and movement driven by audio level when available. The dialogue uses completed turns and subtitles. It has no phoneme timing or continuous Voice Agents session. [Eight topic examples, session scope and data handling](KILI.md)

**Check rewards.** A first win per activity per language gives a sticker, 10 XP and the coins above. Nine wins give a city badge, 90 base XP and 185 coins. Inspect the collection and Progress. Replay to improve a perfect star. Switch cities and return to check the independent stickers and shared wallet. **Play daily** adds 5 XP once per day across that wallet, including an eligible replay. It pays no extra replay coins. You can keep trying after three misses without spending game coins or losing lives.

## Ten-course verification

Each row is a separate Playwright guest in the actual UI, using the visible overhead-map option and authored offline replies. Desktop and touch alternate. The final records combine the seven successful rows from the main run with a repeat of Tamil, Malayalam and Hindi after load-related timeouts. Each guest finished the chapters, reloaded as a returning player, finished seven games plus Interview Practice and cinema recall, then reloaded again. The film used reading and questions in all ten courses. Playback and pause were also exercised in Tamil and Malayalam. The rightmost column covers only the newly approved requests.

| Course and city | Locale | Browser | Chapters | Activities | Original film | New live samples |
| --- | --- | --- | ---: | ---: | --- | --- |
| Tamil · Chennai | ta-IN | Desktop | 6/6 | 9/9 | Tea for the early shift | Prism, retrieval, Bulbul, Dictate |
| Malayalam · Kochi | ml-IN | Touch | 6/6 | 9/9 | The bus by the jetty | Retrieval |
| Hindi · Delhi | hi-IN | Desktop | 6/6 | 9/9 | The right exit | — |
| Telugu · Hyderabad | te-IN | Touch | 6/6 | 9/9 | A gift from Laad Bazaar | — |
| Kannada · Bengaluru | kn-IN | Desktop | 6/6 | 9/9 | Flowers at first light | — |
| Bengali · Kolkata | bn-IN | Touch | 6/6 | 9/9 | A short walk for a book | — |
| Marathi · Mumbai | mr-IN | Desktop | 6/6 | 9/9 | A change at Churchgate | — |
| Gujarati · Ahmedabad | gu-IN | Touch | 6/6 | 9/9 | The ride to Manek Chowk | — |
| Punjabi · Amritsar | pa-IN | Desktop | 6/6 | 9/9 | A pause at the dhaba | — |
| Odia · Bhubaneswar | od-IN / or-IN¹ | Touch | 6/6 | 9/9 | A cool lunch | — |

¹ Provider support was checked against the language lists for [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul), [Mayura](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura), [Document AI](https://docs.sarvam.ai/doc-ai/api/document-intelligence/languages-formats-limits) and [Dictate](https://docs.sarvam.ai/api-reference/dictate/clip). Each course has a listed language. The original check used automatic detection. The current build explicitly selects the Dictate course, whose Odia code is `or-IN`. The course registry uses `od-IN`. A listed language alone establishes neither actual account access nor accuracy. The 105B tutor relies on course instructions, script checks and validated structured replies. Prism and [Token Factory](https://docs.sarvam.ai/api/token-factory/models/embeddinggemma-2) work with public objective context and English meanings paired with native course phrases. No claim of per-language model certification is implied.

## Earlier Sarvam checks

The [eleven-product matrix](INTEGRATIONS.md) links each action to the official interface, source, server configuration and evidence. [Provider settings](PROVIDERS.md) explains fallbacks. [Access and authoring](AUTHORING.md) covers session security, retention, dubbing and review requirements.

| Status | Scope |
| --- | --- |
| Implemented with earlier live samples | Saaras, Sarvam 105B, Bulbul, Mayura and Document AI. [The previous speech run](TESTING.md#local-voice-recovery--27-december-2026) included four first turns across the original and connected routes in Tamil and Malayalam. One Malayalam assessment failed validation before a successful retry. Earlier Document AI extraction was partial. |
| Implemented with additional live samples | Prism, Token Factory embeddings, Dictate and one more Bulbul sample. Five approved requests total. |
| Implemented with offline or simulated verification | All nine activities. In particular the new online Kili tutor, guided crystals, OCR review, retries and UI consent paths have local test evidence. The live samples below cover only the indicated requests. |
| Optional settings | These three services were enabled during the earlier test. The current build disables paid traffic. Kili’s online conversation and recording uploads have separate user controls. |
| Requires provisioning | A direct test of v1 was reported. The current pilot targets committed v3. KARKA live calls still need [runtime verification](VOICE_AGENTS.md). Turn-by-turn practice works independently. |
| External workflows | No Content Studio job or Cowork review ran in this arcade test. See [Cinema review notes](arcade/CINEMA_REVIEW.md) and the [integration inventory](INTEGRATIONS.md) for subsequent work. |
| Further approval required | All additional billable tests. No usage beyond the five new requests, no plan changes, purchases or top-ups. |

**Voice recovery.** The earlier failure had two local causes. Plain Vite on 5173 returned 404 for the lesson POST and Docker’s Linux engine was stopped. The browser correctly offered scripted practice. The voice runner supplies the missing same-origin gateway and starts the private Supabase Edge Runtime. The previous health retry restored the recording controls on the same turn. The symptom did not require changing the scoring or forcing a live state.

The earlier test used the local voice runner and a private Edge Runtime. The probes returned HTTP 200 for the page, health and three enabled flags, 403 for a wrong origin and 401 for direct function access without a gateway token.

**Historical gateway responses** · The free health check returned HTTP 200 and `ready: true` in 398 ms. The free feature probe took 99 ms and returned all three flags enabled. Configuration checks by themselves cannot prove inference. Every request below returned HTTP 200 with no retries. Times include the local gateway.

| Request | Public sample | Observed result | ms |
| --- | --- | --- | ---: |
| 1 · Prism | Tamil objective | `quantity` | 770 |
| 2 · Embeddings | Tamil course | Phrase indices 5, 13, 0 | 423 |
| 3 · Embeddings | Malayalam course | Phrase indices 11, 6, 14 | 416 |
| 4 · Bulbul | எனக்கு இரண்டு தோசையும் ஒரு டீயும் வேண்டும். | 107,564 WAV bytes | 638 |
| 5 · Dictate | Same synthetic Tamil clip | எனக்கு 2 தோசையும் ஒரு டீயும் வேண்டும். · `degraded=false` | 457 |

The object parser accepts the returned numeral and maps that order to two dosas and one tea. No personal microphone audio or learner notes were sent. This run establishes that those sample requests worked. It does not measure regional speech accuracy, translation quality or provider pricing.

## Verification record

| Check | Result |
| --- | --- |
| TypeScript, Vitest and build | `tsc --noEmit` passed. **358 tests in 28 files** passed using two workers and a 30-second test timeout. Production build passed with the existing 3D chunk warning. |
| Coverage | [Activity navigation, rewards and saves](../tests/arcade.test.ts), [regional games and films](../tests/city-arcade.test.ts), [orders, crystals and documents](../tests/quests.test.ts), [chat](../tests/kili.test.ts), [assistance](../tests/assistance.test.ts), [diary](../tests/diary.test.ts), existing audio, scoring, course and gateway checks. |
| [3D discovery](../scripts/test-discovery.mjs) | New guests on desktop and mobile. Real free readiness, sidebar, six chapters, all eight unit link sets, launch, skip, Escape, Kili companion and guided walk. Checked for header overlap at widths 320, 360, 380, 390, 420 and 461. No unexpected paid action. |
| [Ten-course journey](../scripts/test-story.mjs) and [activity checks](../scripts/test-arcade.mjs) | 60 chapter completions and 90 activity completions. Each fresh story paid 880 XP and 350 coins. After all activities each guest held **535 coins** and nine stickers. Reload preserved the results. Mission history, target, adventure, lessons and path were unchanged by games. Tamil Auto Run replay paid no duplicate coins. |
| 3D Chennai replay | `node scripts/test-story.mjs --local --arcade --desktop` passed with real health recovery, synthetic microphone and simulated provider responses. Six chapter conversations, five score components, document correction, hints, translation, retrieval, Auto Run, Fix the Order, Bridge, Catch and cinema recall. Five activity wins brought this separate guest to 440 coins. |
| [Environmental audio](../scripts/test-sound.mjs) | `node scripts/test-sound.mjs` passed against the production build on desktop and touch emulation. The measured street, conversation and restored mix levels were 0.01825 → 0.00118 → 0.02328 and 0.01591 → 0.00121 → 0.01774 respectively. Mute reached zero in both. Chennai to Kochi switching, settings, footsteps and page suspension also passed. Browser audio graph measurements exclude physical speaker and microphone behavior. |
| [Quest checks](../scripts/test-quests.mjs) | Desktop simulated providers and synthetic microphone, phone offline. Consent, edit, failure, rate limiting, retry, three misses, review and cancellation. Three stickers with zero story chapters. |
| [Kili checks](../scripts/test-kili.mjs) | Desktop simulated follow-ups, speech, transcript editing and cancellation. Desktop and touch offline interview and reward. The guests used no personal profile or human microphone. |
| Screenshot and accessibility review | 40 images decoded. No horizontal gallery overflow at 1440 and 390 pixels. Keyboard Escape, accessible names, captions, untimed play, typed inputs and reduced motion exercised. A full assistive-technology audit remains open. |
| Dependencies and credentials | No new dependencies. `pnpm audit --audit-level=moderate` reported no known vulnerabilities. The credential and release scan passed across 380 repository files and 120 built assets. `git diff --check` passed. |

The browser runs start with onboarding and travel via visible controls. They read storage for comparisons without seeding checkpoints, currency, locations or awards. Service fixtures and synthetic microphone input are confined to verification. Offline scripted practice never receives a fabricated AI score.

## Performance and remaining limits

The final production build took 6.75 seconds in this environment. Sizes below are minified JavaScript in decimal kB. Styles and media are separate. The entry was previously 492.13 kB (162.90 gzip). Activity views and engines are lazy-loaded. No library was added to render a film or play audio.

| Chunk | Raw | Gzip |
| --- | ---: | ---: |
| Entry | 498.90 | 165.43 |
| Three / React Three Fiber | 925.10 | 243.36 |
| Story Mode and collection | 10.26 | 3.85 |
| Activity dialog | 3.14 | 1.51 |
| Quest games | 27.22 | 10.68 |
| City games and films | 33.26 | 12.59 |
| Talk with Kili | 35.54 | 14.24 |

| Single local development sample | Navigation load event | Transfer recorded at city arrival | Mini Games click to nine cards |
| --- | ---: | ---: | ---: |
| 1440 × 900 desktop | 1,834 ms | 20,369,767 bytes | 319 ms |
| 390 × 844 emulated touch | 863 ms | 20,367,383 bytes | 237 ms |

These are single Chrome observations with local Vite modules, automation and possible warm caches. The navigation event precedes interactive city readiness. These numbers are unsuitable as production targets. The large 3D dependency remains the main bundle warning. Test frame rate, memory, microphone permissions, resuming after calls, speaker isolation and intelligibility on real low-end Android devices. The overhead map and reduced motion remain available.

Offline interpretation uses a bounded set of course forms. Magic Microphone currently supports regional breakfast orders and fruit baskets. Secret Detective uses the local ticket. Unknown spoken variants, document extraction and cultural phrasing still need regional speaker review. A provider response can be invalid or unavailable. The learner can retry, edit or use the authored path. Online Kili and each language’s complete live pipeline still need separate approved testing.

## Demonstration and handoff

Use the [two-minute recording guide](DEMO_SCRIPT.md). Show a returning player, an original spoken reply with its five components, a contextual phrase, a corrected order, a ticket clue, a Kili follow-up, the regional film and the city badge. Identify any previously captured or simulated step. [Setup and recovery](API_INTEGRATION.md) · [Prior evidence](TESTING.md) · [City Story](CITY_STORY.md).

These historical results describe local tests. They do not verify a hosted deployment or submission.
