# How KARKA works

## From the street to a voice reply

```text
Keyboard, pointer or touch → player controller → proximity and line of sight
                                                ↓
                                   NPC conversation in React
                                 ↙                       ↘
            Offline · authored replies                  Live · /api/tea
                                                            ↓
                                                 Private Edge Function
                                                            ↓
                                       Recorded WAV → Saaras v4 → editable text
                                                                    ↑
                                                               Typed reply
                                                                    ↓
                                    Current objective + recent turns → Sarvam 105B
                                                                    ↓
                                           Validated assessment + in-language reply
                                                                    ↓
                                                 Bulbul v4 Flash → browser playback
                                                                    ↓
                                              Feedback → retry or advance objective
```

The player confirms the transcript before sending. Typing or editing counts as text practice. The gateway carries the private token and the Edge Function holds the provider key. The server checks inputs and the returned assessment. A failed provider call has its own retry path. See [request formats and feedback](API_INTEGRATION.md).

## Choosing and switching destinations

[The destination registry](../src/data/destinations.ts) defines the two target codes, city names, regions and labels. English is the default interface and explanation language. A game’s `course` selects Tamil (`ta`) or Malayalam (`ml`). Its `language` is the explanation preference. The numeric `target` remains the mission marker. The legacy standalone tea route remains Malayalam.

[The picker](../src/components/Destinations.tsx) uses a native radio group and original [postcard illustrations](../src/components/Postcard.tsx). The first visit goes from name to destination to avatar and preferences. An existing Malayalam save opens in Kochi. Both Progress and Settings link to the picker. Switching closes the old screen, releases movement, resets the proximity and map caches, restores the new pose and loads that city's scene. Leaving a conversation or practice screen cancels recording, requests and playback. Asynchronous updates from a previous course are ignored.

The two city modules share a collision layout, traffic routes, map coordinates, camera and input. [Kochi](../src/world/landmarks.ts) and [Chennai](../src/world/chennai.ts) supply separate building meshes, sign artwork, waterfronts and landmarks. The scene imports its selected district on demand. The Chennai trail illustration is loaded with the Tamil path. The small text catalogs are bundled for immediate use by the HUD and save validation.

## Walking through town

- [App](../src/App.tsx) owns onboarding, current activity, pause state and guest progress. The [classic lesson](../src/Classic.tsx) is accessible through `?classic=1`.
- [Layout](../src/world/layout.ts) describes the streets, solid footprints and contact positions. The procedural town, [map](../src/components/Atlas.tsx), route and minimap use the same coordinate system.
- [Motion](../src/world/motion.ts) resolves camera-relative movement in short steps along each axis. It uses a flat ground plane, gravity and a collision radius of 0.36 metres. Contact requires a clear line within 2.65 metres. The camera checks obstructions between its pivot and desired position. A quarter-metre grid finds detours around blocked sight lines. Moving autos brake for the player.
- [City](../src/world/City.tsx) runs the frame loop with React Three Fiber. Mutable poses and controls keep frame-by-frame animation separate from React menus. Conversation mode stops walking and turns the pair toward each other. Kili and the player use articulated procedural models from [characters](../src/world/characters.ts).
- [Town](../src/world/town.ts) uses shared and instanced geometry, generated signage, baked contact shading and a lower-detail path. The renderer adapts its pixel ratio to frame time. Pause screens can suspend continuous rendering. Resources are disposed when a scene is replaced. The overhead view keeps navigation playable without WebGL 2.

## Sound in the city

[Audio cues](../src/audio/cues.ts) start a single Web Audio context on the first user gesture. Each rendered frame passes the player's pose and animation stride, camera orientation, companion position and traffic bodies to the [mixer](../src/audio/mixer.ts). The overhead map uses north-up audio. [Source placement](../src/audio/scene.ts) uses the collision footprints for muffling and the road and shoreline coordinates for footfalls. Varying playback rates use changes in vehicle position and relative distance. The audio system reads game state without updating saves or awarding points.

[Exclusive voice focus](../src/audio/focus.ts) transfers ownership synchronously before playback requests and microphone permission. The game output gain closes after the safety limiter. Only the current owner can release focus. The recorder uses a disconnected analysis branch and never routes microphone input to the destination. [Device preferences](../src/audio/preferences.ts) have a separate storage key. See the [sound guide](SOUND.md) for lifecycle, assets and listening checks.

## Progress and ownership

The client and function share [scenario data](../supabase/functions/tea/missions.ts). The Edge Function selects the role and goals from the scenario. Each turn has a specific intention. A completed objective advances an index. A completed mission is recorded once, so replay cannot duplicate rewards. The [game state](../src/services/game.ts) records purchases and activity. [Study logic](../src/services/study.ts) uses the learner’s attempts to select review material.

Guest progress belongs to this browser origin. Optional sign-in enables manual snapshot upload and restore with per-user access rules and a revision check. No recorded audio is included. Scores and balances are local learning aids and cannot serve as trusted competitive rankings. See [storage and database setup](DATABASE.md).

### Storage and migration

The active course fields stay at the top level of the browser save for compatibility. `parked` contains a validated snapshot for each previously visited inactive course. The snapshot contains the word records, study checkpoints, earned units, objective indices, completed missions, current marker, position, discoveries, conversation counts, sentence count, history and explanation preference. A switch extracts only these fields. It never adds two balances or restores an old wallet. New courses start with empty progress. Existing single-course saves gain `course: "ml"` and an empty parked collection without changing their history or rewards.

The profile, avatar, inventory, XP, coins, streak and daily activity are shared. Tamil daily word IDs have a prefix to prevent collisions with legacy IDs. The challenge bonus is limited to one per player per local day. Each course awards its own unit chests and mission rewards once. Optional cloud sync uses the same owner-protected version-1 JSON envelope. Older entries across both histories are omitted first when a cloud copy would exceed the size budget. No relational schema change is required.

## From a lesson to a mission

[Profile](../src/components/Profile.tsx) uses a short first visit and an edit view for returning players. Display names support English, Tamil and Malayalam. The save upgrade keeps the existing `karka:city:v2` key and fills missing fields. A saved name or a completed unit survives the upgrade. The guest save belongs to the exact browser origin, including port.

[Journey](../src/components/Journey.tsx) draws a trail of accessible buttons above [illustrated SVG scenery](../src/components/Scenery.tsx). [Learning](../src/components/Learning.tsx) records checkpoints on the same game state that the world reads. [Tamil vocabulary](../src/data/tamilVocabulary.ts) and [Chennai conversations](../supabase/functions/tea/tamilMissions.ts) are authored separately. The historical field named `ml` holds the target text in the shared lesson and response types. All language choices use the explicit course. The vocabulary, listening, ordering and rehearsal steps lead to an existing contact in town. The conversation stop reads the completed mission regardless of where the learner started it. The challenge and chest have separate completion markers. The daily activity record uses local calendar dates. A repeat lesson can update practice history without paying out again.

## Feedback and service boundaries

The local voice runner and [Vercel handler](../api/tea.ts) expose the same relative path, `/api/tea`. The health probe selects live practice when configured. Failed requests leave the current objective open and allow a deliberate switch to scripted practice. Audio playback and recording are mutually exclusive. The recorder releases tracks before waiting for transcription. Raw recordings stay out of browser saves.

The tutor returns a judgment and an English reason for each component, with additional Tamil explanations in the Malayalam course. The server converts validated judgments to fixed points for intent, grammar, vocabulary, context and politeness. Deductions require a correction. A minor clarification such as an optional quantity leaves a successfully communicated intention at full credit. The client validates the result again. See the [scoring table](API_INTEGRATION.md#validation-and-progress). Only an unedited speech submission contributes to speaking trends. Word-by-word self-recording is local and ungraded. A scored mission recording carries the target in `x-karka-target`, and text actions carry `target` in the JSON body. The private handler derives the locale and voice, validates the script and constructs scene-specific instructions. The Tamil tutor uses English coaching. If the NPC's next question leaks verbatim into a learner suggestion, the handler uses the authored example for the current step and retains the model's validated judgment.

[Mayura’s translation support](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura) was reviewed. The current tutor provides English explanations for both courses, plus optional Tamil explanations for Malayalam. A separate translation call would duplicate that output and delay each turn. The app uses three Sarvam products.

[Deployment](DEPLOYMENT.md) covers the HTTPS gateway, firewall rule, request limits, server-only secrets and staging checks. Optional sign-in remains hidden until configured. Public guest speech does not depend on a learner account.
