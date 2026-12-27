# Optional help during a conversation

**Public release** · [Paid operations are disabled in source](../supabase/functions/tea/release.ts). The optional flags below cannot override this setting. Guest practice keeps the authored clues, phrase lists and typed notes.

Three independently configured Sarvam services use KARKA’s existing [same-origin gateway](../api/tea.ts) and [private Edge handler](../supabase/functions/tea/server.ts). These adapters supply hints, phrases or an editable draft. Only an explicit response in [the activity](ARCADE.md) can earn its bonus. The NPC’s transcript, score and checkpoint remain separate. The original speaking assessment still uses the reviewed learner response and Sarvam 105B. In offline practice the existing authored alternatives apply.

## Setup and verification

For a separately approved online build, verify [server prerequisites](API_INTEGRATION.md#running-locally) and the [global spending ledger](SARVAM_BUDGET.md). Configure the following flags only on the private Edge Function. Keep their values and credentials out of browser configuration.

| Private flag | Approval enables | Default experience |
| --- | --- | --- |
| `KARKA_PRISM_ENABLED=true` | Retry hint selection | The current turn’s authored tip |
| `KARKA_EMBEDDINGS_ENABLED=true` | Retrieval of related course examples | Same-scene and related-word matches |
| `KARKA_DICTATE_ENABLED=true` | Voice notes and Magic Microphone with explicit upload consent | Typed diary and typed orders |

Each flag defaults to false when unset. The [Edge entry point](../supabase/functions/tea/index.ts) reads each flag separately. A combined flag alone cannot enable them. Each service requires the server’s `SARVAM_API_KEY` and available provider credits. Normal provider use can incur charges. The app does not provision a service or change the account plan. For a future approved release, update the private handler first, followed by the gateway and browser. A connected `conversation` or `tip` request carries `story: true`. The gateway and browser check the response marker to prevent a legacy handler from grading an original objective instead.

The browser checks configuration with `POST /api/tea`, header `x-karka-client: lesson` and JSON body `{"action":"assistance"}`. The result contains only three booleans, `prism`, `embeddings` and `dictate`. It is cached in memory for one minute. A failed check falls back locally for 15 seconds. This probe does not run inference or verify available credits. The [browser adapter](../src/services/assistance.ts) supports cancellation, waits up to six seconds per hint or retrieval request and never automatically resubmits audio. The regular [gateway and worker limits](API_INTEGRATION.md#requests-and-limits) apply, with a separate six diary submissions per worker per minute. A throttled request can be tried again after a minute.

## What leaves the browser

**Retry hints.** In Fix the Order, the first mistake on a step requests a clue when live help is available. Further misses reveal the meaning and then a guided example. After an unsuccessful live city story turn with English explanations, choose **Ask Kili**. The original route and Tamil explanations keep their existing tutor. The browser sends `retryHint` with a course ID, mission ID, turn number and route flag. The Edge handler looks up the authored goal, NPC question and example meaning. It sends that public material to [Prism Decisions](https://docs.sarvam.ai/api/token-factory/decisions-api) at `POST /v2/systemone`, model `sarvam-prism`. A single `choice` question selects a skill such as quantity, directions or price. The [classifier](../supabase/functions/tea/providers.ts) checks the probability distribution and requires a top probability of at least 0.90 with confidence of at least 0.80. A weak, invalid or unavailable result keeps the authored tip. This identifies a skill the current objective calls for. It does not independently diagnose the learner’s mistake. The NPC still expects an answer.

**Related phrases.** Choose **Find related phrases** in Kili’s Auto Run. The correct response still comes from the driver’s authored turn. Open **Useful phrases** in a conversation or **Find phrases for this stop** in the Phrasebook. `relatedPhrases` takes the same identifiers. Both endpoints reject extra fields, including arbitrary queries and transcript text. The server embeds authored English scene context and public example meanings using [Token Factory embeddings](https://docs.sarvam.ai/api/token-factory/models/embeddinggemma-2) at `POST /v2/embeddings`, model `embeddinggemma-2`. Search and document prefixes differ as specified by Sarvam. The worker checks vector count, index, dimension, finite values and unit length, then ranks examples by cosine similarity. Only three indices travel back. The browser resolves them to original, pronounceable course lines. It skips duplicates and the current answer. Public course vectors, decisions and rankings are cached per worker. A cold worker can incur a fresh embedding request. Private saved phrases, history, uploads and notes never enter this index.

**Orders and personal notes.** In [Magic Microphone](../src/components/QuestArcade.tsx), record an order, consent to the upload, choose **Transcribe**, edit and confirm. The activity checks the items and quantities locally. It shares the consented audio transport with the diary. It does not write the order to the diary. Open **Saved Phrasebook → Learning diary**. Recording and preview stay on the device until the learner checks consent and presses **Send to Sarvam**. This operation uses a separate `audio/x-wav` request with a course header, `x-karka-purpose: diary` and `x-karka-consent: yes`. Older gateways reject this media type. The server applies the same 15-second, 16 kHz mono PCM and silence checks as for graded speech. Only the generic `note.wav`, `dictate-v1` and the selected language code (including `or-IN` for Odia) are sent to [Dictate a clip](https://docs.sarvam.ai/api-reference/dictate/clip) at `POST /v2/dictate`. A degraded response is marked as a raw transcript. Edit the returned text and save or discard. Audio is temporary. Saved notes stay in the local browser profile and are visible to other users of that profile. Provider-side handling of consented uploads is separate from local storage. Avoid sensitive recordings.

All three calls go to the fixed Sarvam API origin with the server’s `api-subscription-key` header. See the [wire validators](../supabase/functions/tea/assistance.ts), [conversation](../src/components/Conversation.tsx), [Phrasebook](../src/components/Tools.tsx) and [diary](../src/components/Diary.tsx).

## Approved local check

The local evidence file `test-results/extras-evidence.json` records two configuration probes and five approved requests using public practice material. All seven gateway responses returned HTTP 200. The health probe took 398 ms and reported ready. The assistance probe took 99 ms and returned true for all three flags. Neither probe performed inference.

| Provider | Input | Recorded response | Elapsed |
| --- | --- | --- | --- |
| Prism | Tamil course objective | Topic `quantity` | 770 ms |
| Token Factory embeddings | Tamil course | Indices `[5, 13, 0]` | 423 ms |
| Token Factory embeddings | Malayalam course | Indices `[11, 6, 14]` | 416 ms |
| Bulbul | Tamil practice order | 107,564 WAV bytes | 638 ms |
| Dictate | The preceding synthetic WAV | எனக்கு 2 தோசையும் ஒரு டீயும் வேண்டும். · `degraded=false` | 457 ms |

These are individual observations. The two retrieval requests used different course content. No learner voice or private notes were submitted. The evidence establishes successful requests on these examples only. See the [eleven-product matrix](INTEGRATIONS.md) for prior checks and remaining gaps.

## Evidence and remaining checks

Run `pnpm test` for the [in-process provider tests](../tests/assistance.test.ts) and [gateway checks](../tests/gateway.test.ts). They exercise the app’s actual client, gateway and private handler against synthetic provider replies. After building, `node scripts/test-diary.mjs` exercises the diary with Chromium’s test microphone and intercepted network. These checks establish local behavior only.

No live inference is required for these tests. The five-request approval has been used. Propose a budget and obtain separate approval before any further billable testing. Remaining checks include cold and warm retrieval on the same course and dictation with real speakers. Check natural phrasing and tokenization with regional speakers. Test real microphones, interrupted recording, denial and recovery on physical phones and desktop browsers. Verify the account’s retention, access and budget settings before using real learner data.
