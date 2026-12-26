# How KARKA works

KARKA combines a walkable city and a learning path. Both use the same people, places and conversation goals. In Mumbai a learner can practise asking for a cutting chai, walk up to Ganesh and use the sentence. Completing the conversation in town also completes that stop on the path.

```mermaid
flowchart TD
  Choice[Destination picker] --> Course[Active course]
  Course --> Scene[Regional 3D scene or overhead map]
  Course --> Lessons[Words, listening and sentence practice]
  Scene --> Dialogue[NPC conversation]
  Lessons --> Dialogue
  Dialogue --> Local[Authored replies and offline matching]
  Dialogue --> Gateway[Same-origin /api/tea]
  Tools[Instant Translate and Scan & Learn] --> Gateway
  Gateway --> Edge[Private Supabase Edge Function]
  Edge --> Voice[Saaras and Bulbul]
  Edge --> Tutor[Sarvam 105B]
  Edge --> Reading[Mayura and Document AI]
  Edge --> Checked[Validated results]
  Checked --> Study[Practice and feedback]
  Local --> Study
  Study --> Save[Per-course progress and shared profile]
  Save --> Browser[Browser storage]
  Browser -. Optional manual sync .-> Cloud[Account snapshot protected by RLS]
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

## Walking through town

[City](../src/world/City.tsx) runs the React Three Fiber frame loop. The [town loader](../src/world/town.ts) imports just the selected district. [Kochi](../src/world/landmarks.ts), [Chennai](../src/world/chennai.ts) and the eight [regional modules](../src/world/regions) provide the local buildings, signs and landmarks. The [district toolkit](../src/world/regions/district.ts) shares construction routines and uses regional materials and decoration. A scene change disposes of generated textures, geometries and materials. The engine and selected scene remain separate loading costs.

The [street layout](../src/world/layout.ts), [map](../src/components/Atlas.tsx), route and minimap share coordinates. [Motion](../src/world/motion.ts) resolves short steps along each axis with a collision radius of 0.36 metres. A contact must be visible within 2.65 metres. The camera tests its path for obstructions. Traffic follows shared routes and brakes for the player. Conversation mode stops walking and turns the characters toward each other.

Mutable poses keep frame-by-frame movement separate from React menus. The renderer uses instanced geometry, generated signage, baked contact shading and an adaptive pixel ratio. The overhead view keeps navigation available on devices without WebGL 2.

## Sound and microphone ownership

[Audio cues](../src/audio/cues.ts) unlock Web Audio on a gesture. The [mixer](../src/audio/mixer.ts) receives the player’s stride, camera orientation, companion position and moving vehicles. [Source placement](../src/audio/scene.ts) uses collision footprints for muffling and ground coordinates for footsteps. The overhead view uses north-up audio.

[Voice focus](../src/audio/focus.ts) takes ownership before speech playback or microphone permission. Only the current owner can release it. The recorder’s analysis branch never plays the microphone through the speakers. Device [volume preferences](../src/audio/preferences.ts) have their own storage key. The [sound guide](SOUND.md) covers assets and listening checks.

## Service boundaries

The [local runner](../scripts/voice-dev.mjs) and [production gateway](../api/tea.ts) serve the same browser route. Only the [private handler](../supabase/functions/tea/server.ts) sends the Sarvam credential. A health probe checks configuration. Each operation can still fail independently because of provider access, credits, a timeout or an invalid result.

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
