# How KARKA works

KARKA combines a walkable city and a learning path. Both use the same people, places and conversation goals. In Mumbai a learner can practise asking for a cutting chai, walk up to Ganesh and use the sentence. Completing the conversation in town also completes that stop on the path.

**Release boundary** · The diagram shows the guest application and its optional integrations. [Source controls](../supabase/functions/tea/release.ts) disable paid lessons, live calling and paid authoring for this release. Guest practice, local progress and course activities run independently.

```mermaid
flowchart TD
  Choice[Destination picker] --> Course[Active course]
  Course --> Scene[Regional 3D scene or overhead map]
  Course --> Lessons[Words, listening and sentence practice]
  Scene --> Dialogue[NPC conversation]
  Lessons --> Dialogue
  Dialogue --> Local[Authored replies and offline matching]
  Dialogue --> Gateway[Same-origin /api/tea]
  Dialogue <-->|Keep the draft and turn| Help[Contextual translation, papers and examples]
  Help --> Gateway
  Tools[Instant Translate and Scan & Learn] --> Gateway
  Gateway -. Approved online release .-> Edge[Private Supabase Edge Function]
  Edge -. Reserve before provider dispatch .-> Budget["Shared credit ledger · 1,000 credits"]
  Edge --> Voice[Saaras and Bulbul]
  Edge --> Tutor[Sarvam 105B]
  Edge --> Reading[Mayura and Document AI]
  Edge -. Public course identifiers .-> Optional[Prism and Token Factory]
  Optional -. Authored hints and phrases .-> Help
  Edge -. Separate opt-in recording .-> Dictate[Dictate]
  Dictate -. Editable text via gateway .-> Diary[Local diary outside game saves]
  Edge --> Checked[Validated results]
  Checked --> Study[Practice and feedback]
  Local --> Study
  Study --> Save[Per-course progress and shared profile]
  Save --> Browser[Browser storage]
  Browser -. Optional manual sync .-> Cloud[Account snapshot protected by RLS]
  Course --> Talk["Talk with Kili · eight modes"] -->|Offline| Cues["Local dialogue"]
  Talk -->|Explicit sharing| Gateway
  Talk -. Sign-in and separate consent .-> Issue["/api/voice-agent · gated pilot"]
  Gateway -->|Verified Kili user| Quota["Shared account RPC · 3 sessions per IST day"]
  Issue --> Quota
  Issue -. Reserve before signing .-> Budget
  Issue -. Signed join URL .-> SDK["Browser SDK · ungraded"]
  SDK -. Direct WSS if enabled .-> Agent["Existing Voice Agent"]
  Text["Chennai welcome · bilingual text"] --> Course
  Studio["Content Studio · private authoring"] -. Private review only .-> Media["Narration held for rights clearance"]
  Repo["Hosted GitHub snapshot"] -. Authenticated review .-> Cowork["Indus Cowork"]
  Cowork -. Local triage and tests .-> Lessons
```

## How a destination loads

The [language registry](../supabase/functions/tea/languages.ts) defines the ten courses, their scripts, fonts, cities, regional coaching notes and locales. The [browser registry](../src/data/destinations.ts) reuses these records. Three fields have separate roles.

| Field | Purpose |
| --- | --- |
| `game.course` | The language being learned and the city to load |
| `game.language` | English explanations by default, with Tamil explanations also available in Kochi |
| `game.target` | The numeric mission marker in this city |

The [profile](../src/components/Profile.tsx) accepts names containing a Unicode letter or number. On a first visit, the [destination picker](../src/components/Destinations.tsx) sits between choosing a name and customising the explorer. Its radio group displays progress from saved records. Comparing destinations does not require rendering their worlds.

[loadCourse](../src/data/loadCourse.ts) imports the chosen curriculum and requests its font. A failed import can be retried before committing the switch. Malayalam and Tamil retain their original synchronous data and word identifiers. The eight additional courses have separate dynamic imports. The [private server registry](../supabase/functions/tea/serverMissions.ts) uses static imports so the Edge bundle has every scenario available. Importing that server registry from the browser would pull all eight packs into the initial client bundle.

[App](../src/App.tsx) owns navigation, the current activity and guest progress. A switch saves the current pose, restores the selected course and resets movement and proximity state. Leaving an activity releases microphones and playback and cancels pending voice work. The original standalone [tea lesson](../src/Classic.tsx) remains available at `?classic=1`.

## From a word to a conversation

Each destination has eight units. The first six follow a story, and two optional conversations are available independently. Across all courses that makes 80 units, 400 word cards, 60 story missions and 20 optional conversations. Prices, routes, platforms and schedules belong to the game scenarios.

- [Kochi](../supabase/functions/tea/missions.ts) and [Chennai](../supabase/functions/tea/tamilMissions.ts) have separate [Malayalam](../src/data/vocabulary.ts) and [Tamil](../src/data/tamilVocabulary.ts) vocabulary tables.
- The eight [regional packs](../supabase/functions/tea/packs) pair a mission with a unit. The [pack builder](../supabase/functions/tea/packs/shared.ts) links each word to a real NPC or learner line in that scene. A missing example fails the import. The legacy field `ml` holds the target text in every course.
- [Journey](../src/components/Journey.tsx) displays the trail. [Learning](../src/components/Learning.tsx) handles cards, listening, sentence ordering, speaking rehearsal, the conversation challenge and review. [Study logic](../src/services/study.ts) chooses due words, gates checkpoints and prevents stale advances from another course.
- [Conversation](../src/components/Conversation.tsx) follows the mission’s current turn. Offline practice checks authored native and Romanized replies. A live turn can use typed text or a reviewed transcript. The [API guide](API_INTEGRATION.md#validation-and-progress) explains scoring, recording and retries.

The [pack tests](../tests/packs.test.ts) check scripts, examples, alternatives and practice sentences. They also simulate the first unit in all ten destinations. Regional speakers should still review the new material for natural phrasing, register, local usage and pronunciation. Script checks alone cannot distinguish Marathi from Hindi because both use Devanagari.

## Connected route

The [route selector](../src/data/missions.ts) keeps the original marker, NPC and unit IDs. In the city story the six stops follow IDs 1, 4, 0, 3, 2 and 5. Optional conversations 6 and 7 stay open. [Shared scenario code](../supabase/functions/tea/story.ts) overlays [authored regional dialogue and papers](../supabase/functions/tea/storyData.ts) on registered packs. The server chooses the same scene from validated course, route, mission and step values. Only public dialogue enters the new classification and retrieval services.

The active route continues to use `steps`, `completed` and `target`. The optional per-course `adventure` object holds an active flag, the other route’s six checkpoints and an authored order after the second conversation succeeds. The inactive course snapshot retains this object too. A new guest starts on City Story. Existing profiles keep their selected route, including original saves with no adventure object and legacy tea checkpoints. The objective card, Missions and Learning Path can all focus the next unfinished story conversation. When a learner chooses Walk with Kili, movement follows the map path through the normal collision and proximity checks. Manual control cancels the walk. The player must still start and finish each conversation. The wallet is shared. Reward checks look at both routes, while unlock checks only use the active itinerary. History entries carry a route marker, preventing one scenario’s earlier lines from becoming the tutor context for another.

The conversation stays mounted under contextual help. Only a submitted response can create a conversation attempt. The game checks the latest successful turn before advancing and checks the final step again before payment. Rehearsals, document questions, diary notes and language assistance cannot finish a mission. The [revision selector](../src/services/study.ts) uses the most recent attempt per turn locally. A clean attempt retires its suggestion. See [privacy and request boundaries](PROVIDERS.md).

## Optional practice

[Activity links](../src/components/ActivityLink.tsx) open a native modal above a preserved lesson, chapter or companion view. [Play](../src/components/Play.tsx) loads only the requested activity family. Entering practice cancels previous audio and freezes world controls. Closing releases recording and playback, restores keyboard focus and leaves the prior checkpoint intact. The modal has no operation that advances a lesson or NPC turn.

The [activity registry](../src/data/arcade.ts) has distinct arrays for chapter and curriculum order. [Rewards](../src/services/arcade.ts) store one sticker or perfect star per activity in the active or parked course. The global wallet records one daily award date. Replays can upgrade a sticker, never duplicate coin earnings. A fresh profile or an existing save with no stickers starts with none. The cinema unlock is derived from the active or parked City Story completion, including legacy six-chapter saves. The same browser-local trust model as the original game applies. A modified local save or intentionally restored old backup is outside these guarantees.

[Talk with Kili](KILI.md) shares audio focus and the same-origin gateway. Recent turns are scoped to the open chat, independent of assessed NPC history. [Cinema](arcade/CINEMA_REVIEW.md) uses course dialogue and original SVG scenes. No streaming voice credentials, dubbing media or external workspace access are required for local practice.

## Walking through town

[City](../src/world/City.tsx) runs the React Three Fiber frame loop. The [town loader](../src/world/town.ts) imports just the selected district. [Kochi](../src/world/landmarks.ts), [Chennai](../src/world/chennai.ts) and the eight [regional modules](../src/world/regions) provide the local buildings, signs and landmarks. The [district toolkit](../src/world/regions/district.ts) shares construction routines and uses regional materials and decoration. A scene change disposes of generated textures, geometries and materials. The engine and selected scene remain separate loading costs.

The [street layout](../src/world/layout.ts), [map](../src/components/Atlas.tsx), route and minimap share coordinates. [Motion](../src/world/motion.ts) resolves short steps along each axis with a collision radius of 0.36 metres. A contact must be visible within 2.65 metres. The camera tests its path for obstructions. Traffic follows shared routes and brakes for the player. Conversation mode stops walking and turns the characters toward each other.

Mutable poses keep frame-by-frame movement separate from React menus. The renderer uses instanced geometry, generated signage, baked contact shading and an adaptive pixel ratio. The overhead view keeps navigation available on devices without WebGL 2.

## Sound and microphone ownership

[Audio cues](../src/audio/cues.ts) unlock Web Audio on a gesture. The [mixer](../src/audio/mixer.ts) receives the player’s stride, camera orientation, companion position and moving vehicles. [Source placement](../src/audio/scene.ts) uses collision footprints for muffling and ground coordinates for footsteps. The overhead view uses north-up audio.

[Voice focus](../src/audio/focus.ts) takes ownership before speech playback or microphone permission. Only the current owner can release it. The recorder’s analysis branch never plays the microphone through the speakers. Device [volume preferences](../src/audio/preferences.ts) have their own storage key. The [sound guide](SOUND.md) covers assets and listening checks.

## Service boundaries

The lesson and live channels share [Kili admission](../api/_lib/kiliQuota.ts) for verified accounts. A turn session is reused across its exchanges. A live attempt reserves its own slot before signing. Guest storage cannot enforce a cross-device user limit. The normal browser call timer is 120 seconds. The isolated Tamil pilot stops at 40 seconds. The two-minute setting on committed v3 cannot guarantee a 45-second pilot ceiling. The approved browser hostname, provider-side limit and single-use runtime connection still need verification. Neither the SDK nor the authoring tools can submit an assessment. See [pilot controls](VOICE_AGENTS.md).

The [welcome registry](../src/data/narration/welcomes.ts) supplies bilingual text in the public build. The private playback path acquires the audio channel on request and releases it on navigation or capture. Caption cues follow media time. Both recordings are withheld pending rights clearance. Cinema runs separately. Studio jobs and hosted Cowork review happen outside the learner session. See the [integration inventory](INTEGRATIONS.md).

Before any paid dispatch the [server gate](../supabase/functions/tea/credits.ts) must reserve a conservative bound in the [shared ledger](SARVAM_BUDGET.md). Rejected, missing or ambiguous admissions block spending. The [local runner](../scripts/voice-dev.mjs) and [production gateway](../api/tea.ts) use the same lesson route. The [private handler](../supabase/functions/tea/server.ts) sends the lesson credential. The [live issuer](../api/voice-agent.ts) has a separate server-only credential. Health probes cannot establish provider access or call quality.

For speech, the player reviews a Saaras transcript before sending it to the tutor. Typed or edited replies count as text practice. Sarvam 105B evaluates the current objective against the scene and recent dialogue. Bulbul reads the validated response. A playback retry can reuse the assessment. A service failure leaves the objective open. Only the game can award a mission or chest.

Instant Translate requests English in one direction and the selected language in the other. Scan & Learn adds an asynchronous [document workflow](../supabase/functions/tea/documents.ts). A short-lived ticket lets the browser retrieve printed text. The translation, explanation and suggested practice use that bounded text. The server requires each vocabulary suggestion to occur in the extracted source. OCR and translation can still be inaccurate. See [upload limits and data handling](API_INTEGRATION.md#scan--learn).

## What a save contains

[Game state](../src/services/game.ts) keeps the existing `karka:city:v2` browser key. The exact origin, including port, identifies a guest save. The active course stays at the top level. `parked` holds only inactive course snapshots. A legacy single-course save gains `course: "ml"` and an empty parked collection. Validation checks inactive mission indices and turn counts without requiring their content downloads.

| Scope | Stored information |
| --- | --- |
| Per course | Vocabulary attempts and mastery, unit checkpoints, completed lessons, mission steps, current marker, discoveries, player pose, history, speaking results, saved phrases and explanation preference |
| Shared | Name, avatar, Kili’s accessories, inventory, XP, coins, hints, streak and daily activity. Achievements draw on active and parked records. |
| Temporary | Recordings, playback cache, uploaded files and document tickets. These are excluded from progress snapshots. |

Only a first completion pays a mission or unit chest. Daily word IDs include a course prefix outside the original Malayalam course. The challenge bonus has a single shared limit per local calendar day. Scores and balances are local learning aids and can be changed by the browser owner.

Optional [cloud sync](../src/components/CloudSave.tsx) uploads or restores a version-1 snapshot manually. A revision check protects against conflicting writes. If the cloud copy grows too large, the oldest conversation records across courses are trimmed from that copy first. Local history remains unchanged by the upload. See [database setup](DATABASE.md) for row-level security and [deployment](DEPLOYMENT.md) for the HTTPS gateway and server configuration.
