# Talk with Kili

**Public release** · Open **Mini Games → Talk with Kili** for scripted practice in any of the ten courses. The conversation leaves the five-part NPC assessment, mission turn, vocabulary lesson and graded history intact. [Paid speech and live calls are disabled](../supabase/functions/tea/release.ts).

## Try it

Choose a topic and use a suggested answer or type a reply in the selected script or Roman letters. The conversation is ungraded. Leave and start another topic whenever you like.

### Optional online workflow

In a separately provisioned build, select **Use Sarvam voice** above the topics to enable natural replies and spoken playback. Choosing a topic with this option checked can use credits. You can also enter a topic first and choose **Record reply → Agree and record** or check the same consent box in the chat. Only Record requests the microphone. For course-only practice leave the box unchecked. See [global voice recovery](VOICE_RECOVERY.md).

**Agree and record** shares one clip for transcription only. Sending replies for coaching and receiving Sarvam playback require the separate, initially unchecked **Use Sarvam voice** option. It lasts only for this topic. Going offline, ending the chat or leaving the activity clears that opt-in. A live call always has its own notice and separate consent.

## Daily voice limit

Each user can start **three Kili voice sessions per calendar day**, resetting at midnight in India (Asia/Kolkata). All languages, modes and Kili live calls share the allowance. One turn-by-turn session starts when the server admits the first online request for the opted-in topic, including a greeting, a clip, a typed online reply or a translation. Later turns, retries and replays in that session cost no extra slots. A topic ends on exit, switching offline, 30 minutes from admission or midnight, whichever comes first. An admitted live signing request starts a separate session. Admission counts even if the provider later fails. Opening the picker, checking status, denying a microphone prompt, and offline practice do not start sessions. The original speaking test, NPC assessment and other lesson tools are separate.

* Both the [local runner](../scripts/voice-dev.mjs) and [hosted gateway](../api/tea.ts) validate session scope before forwarding Kili requests. Account-backed operation requires matching Supabase client sync settings, the server project reference and publishable key described in [Voice Agents](VOICE_AGENTS.md), and the [SQL migration](../supabase/migrations/20261227113423_karka_kili_session.sql). The authenticated RPC locks one row per verified account. Missing identity or unavailable accounting blocks access. The account ID never goes to Sarvam.
* Local development without account settings uses a random browser label and a server-side SQLite counter in ignored `tmp/kili-quota.sqlite`. Guest counts survive refreshes and server restarts, but clearing site data, switching browsers or changing that label creates a different guest. This cannot establish a person's identity. Hosted Kili voice requires sign-in. Offline topics remain available without sign-in.
* Only IDs, the active day, counts, scope and session timing are needed for accounting. Neither database stores any recordings or dialogue. Status and end requests go to KARKA only. If closing the app interrupts the end notification, the ID still expires on the server.

| Topic | What to try |
| --- | --- |
| Free Talk | Choose an everyday topic. Try mentioning a visit to the market and listen for a follow-up. |
| Tell Kili About Your Day | Describe a day out, where you went and what you bought. |
| Daily Conversation | Request a drink, specify preferences and ask the price. |
| Shopping Practice | Ask about an item, quantity or price at the local market. |
| Travel Practice | Ask about a route, destination or ticket. |
| Restaurant Practice | Practise ordering from a local menu. |
| Interview Practice | Introduce a fictional role. Discuss a project, a strength, teamwork and a future goal. Online follow-ups refer to the previous answer. |
| Vocabulary Revision | Recall regional words from the active course. |

Free Talk and Tell Kili About Your Day are ungraded. The other six modes share **one** Talk with Kili first-completion reward per language. Finish three relevant replies to qualify. The activity’s reward screen appears after **See summary → See reward**. Using a supplied example can help you finish but does not earn a perfect star. Finishing a chat alone earns nothing.

In online practice, **Record reply** requests microphone access for one clip of up to 15 seconds. Stop or cancel at any time. The spoken turn goes to Saaras on stop. Check or edit the transcript before **Send reply**. You can always type instead. Replay and slow playback share the lesson audio cache for this session. **Translate** reveals an English gloss supplied with the authored or generated line. The separate **Check with Mayura** option requests a translation online. **End conversation** works during recording, transcription, playback and reply generation. Open **Learning summary** for recent highlights, phrases, pronunciation, useful words and practice tips.

The offline option follows short authored exchanges. In the open-ended topics, a market mention can change the next question. The practice challenges recognise course examples and selected variants. Other valid phrasings may need the online tutor. Offline playback requires a local device voice for the selected language. Without one, read the native text and pronunciation. **Continue offline** keeps the draft and resumes with a course question.

## Implementation and privacy

* [Dialogue](../src/components/KiliTalk.tsx) and [course material](../src/data/kili.ts) load on demand. Kili’s current subtitle is a full line. The portrait reads the amplitude of supported mono PCM playback and uses ordinary speech animation otherwise. The movement is approximate. There are no phoneme timestamps or streaming partial captions.
* The [client](../src/services/kili.ts) posts to the [same-origin gateway](../api/tea.ts). The [Edge handler](../supabase/functions/tea/server.ts) uses the existing [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), [Sarvam 105B](https://docs.sarvam.ai/api-reference/chat/chat-completions-v1) and [Bulbul](https://docs.sarvam.ai/api-reference/text-to-speech/convert) paths. The new `kili` action checks consent, mode, difficulty, script, size, lesson text and bounded history using the [shared contract](../supabase/functions/tea/kili.ts). The [mode prompts](../supabase/functions/tea/kiliPrompt.ts) limit conversation to age-appropriate learning. Generated suggestions can be wrong. Validate regional phrasing with a fluent speaker before classroom use.
* Only the current question and reply plus up to four previous online question/reply pairs enter the 105B request. KARKA does not supply a profile, save, diary or contact details. Avoid identifying details in voice and text. The browser keeps the last 20 exchanges for the optional summary in component memory. Closing clears the conversation. Progress saves only the normal reward state. Sarvam processing is subject to the workspace’s own [retention policy](https://docs.sarvam.ai/api/platform/faq).
* Playback and recording use the [shared audio focus](../src/audio/focus.ts). [Capture](../src/services/recording.ts) releases microphone tracks even after a delayed permission response. Cancellation, page hiding and dialog unmount abort in-flight work. Failures do not advance the practice challenge or deduct attempts.

## Voice Agents provisioning

The optional SDK call and authenticated issuer remain disabled. See [Voice Agents](VOICE_AGENTS.md) for prerequisites, the signed session lifecycle, retention review and simulated SDK verification. No live KARKA call has been verified.

## Reproducible checks

The language checks cover course content and the [eight conversation modes](../supabase/functions/tea/kili.ts). A native-speaker review is still needed.

[`node scripts/test-kili-quota.mjs`](../scripts/test-kili-quota.mjs) requires a locally cached PostgreSQL 16 Alpine image. It disables networking and image pulls, runs the [SQL assertions](../tests/kili-quota.sql) with simulated auth in a disposable database, then races mixed call and turn requests and repeated session IDs on both a fresh account and the final slot. It never connects to a configured database.

After building the app, [`node scripts/test-chennai-intro.mjs --public`](../scripts/test-chennai-intro.mjs) checks the text-only Chennai welcome on desktop and mobile. Private narration assets are excluded from this release.

`node scripts/test-global-voice.mjs --isolated` exercises the visible controls in all eight topics in all ten languages. It runs against a local build with all lesson calls intercepted. An absent optional tip on turn two must not suppress a valid follow-up. [Synthetic Telugu gateway evidence and limitations](VOICE_RECOVERY.md)

`pnpm exec vitest run tests/kili.test.ts` checks all eight modes in all ten loaded course packs, script validation, opt-in requirements, session memory, malformed responses and WAV level sampling. It exercises the browser adapter, gateway and Edge code with provider responses simulated in memory.

`node scripts/test-kili.mjs --isolated` starts a loopback-only test app with dotenv loading disabled. It intercepts all lesson requests, uses a synthetic microphone and keeps the test quota in memory. Desktop covers editable transcription, single-clip consent, context, cancellation, provider failure, microphone release and daily exhaustion. Desktop and mobile cover an offline interview, optional summary and first reward with unchanged NPC history. Screenshots go under `tmp/kili-browser-check/`. These checks establish UI and request behaviour. They do not establish a live provider result or real-device audio quality.
