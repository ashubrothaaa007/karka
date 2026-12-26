# Sound in Chennai and Kochi

Click, tap or press a key to enable sound. For a short listening route, face the counter from the starting point and wait for an auto to pass. Turn the camera, cross the road and stop at the counter. Follow the waterfront marker in each city to compare the surf and backwaters.

Open **Settings → Sound Settings**. The speaker beside the clock toggles all output. Sliders take effect immediately. The browser stores them in `karka:sound:v1` on the current device and origin. Gameplay saves, cloud progress and evaluation scores are independent of this setting.

| Control | Default | Output |
| --- | ---: | --- |
| Master Volume | 70% | Overall gain, including voice and self-replay |
| Environmental Sounds | 25% | Streets, coasts, activity at shops and public spaces |
| Vehicle Sounds | 30% | Moving traffic, horns, engine at the stand, bus, train and boat |
| Character Sounds | 35% | Stride, jump, landing and stopping |
| Sound Effects | 40% | Interactions, feedback and rewards |
| NPC Voice Volume | 100% | Dialogue, tutor phrases, study examples and pronunciation |
| Mascot Sounds | 25% | Kili's short vocal gestures |
| Mute All | Off | Silences game and voice output without changing slider values |

## What to listen for

| Place or action | Audio cues |
| --- | --- |
| Chennai | Street traffic, auto engines, pedestrians, surf and coastal wind, distant gulls and beach activity. Chennai Central has intermittent passing trains, wheel clacks, whistles and platform activity. |
| Kochi | A quieter street bed, rustling palms, tropical birds, backwater ripples and engines at the bobbing boats off Marine Drive. |
| Tea shop and restaurant | Hot milk and stove, pouring tea and glasses touching. Griddle sizzle, plates, utensils and dining activity. The tiffin centre emphasizes the griddle. |
| Markets and public transport | Market hubbub, crates and paper bags, people waiting at the bus shelter, diesel arrival, hiss of brakes, idle and departure. |
| Vehicles | All six rendered autos use their current collision positions. Speed and radial movement affect pitch and volume, with rolling tyres and a separate parked idle. Horns share a cooldown. Cars, buses and trains have no moving meshes in these scenes. Their sounds follow passing positions on peripheral roads, by the bus shelter or behind the station. |
| Footsteps | Leg swing phase determines left and right contact timing. Three interchangeable heel and toe textures per surface, with small rate and volume variations. Jump, touchdown and sprint stop are separate transitions. Roads have asphalt, pavements use concrete, Marina has sand, and the edge of the Kochi fishing platforms has wood. Grass has a synthesis profile, but the planted beds in the current map are blocked by collision. |
| Kili | Occasional following chirrups and jump, discovery, hints, encouragement, celebration and reward sounds. A cooldown limits repeated movement chatter. |
| Interface | Button taps, destination choice, mission opening, lesson start, answer feedback, XP, coins, chest opening, achievements, mission completion and level changes. No background music. |

## Audio assets and rights

All game effects are original procedural sound design created for KARKA. There are no imported sound packs, licensed recordings, sampled songs, streamed ambience or generated speech in the effects library. The generated assets follow the project's terms. No separate third-party sample permissions or credits are required. The existing Sarvam service remains separate and is used only for learning features.

- [Environmental clip inventory, measurements and generation](AMBIENCE.md) covers 17 files. Reproduce with `node scripts/render-ambience.mjs`.
- [Traffic rendering](../scripts/render-traffic.mjs) writes `auto.mp3`, `diesel.mp3`, `tyres.mp3`, `brake.mp3`, `horn.mp3` and `bus-horn.mp3` from simulated pulses, resonance, filtered noise and valve sounds. Run `node scripts/render-traffic.mjs` to regenerate these six files. The two offline renderers require Node and FFmpeg with libmp3lame. The app and production build need neither FFmpeg nor an audio service to play them.
- [Short effects](../src/audio/synthesis.ts) create 24 kHz mono buffers on first use. All 23 compressed files are stored in [public/audio](../public/audio). Regeneration is optional.

## Performance and voice priority

The game creates one interactive AudioContext after a genuine gesture. The recorder borrows it only for its meter and uses an offline decoder when converting a completed recording. A disconnected meter has no route to speakers. At the start of the Chennai walk the browser requested seven nearby clips, 425,144 bytes. The complete MP3 set totals 1,042,960 bytes. Decoding every file in the test harness at 48 kHz yielded 27,809,280 bytes of sample data in total. Normal play loads clips on demand and drops the city's clip cache on switching. Device memory overhead and sustained frame rates vary.

The mixer caps concurrent strips at 15 loops and 10 short sounds. It reuses gains, filters, panners and decoded data. Positions update at most 25 times per game second with smoothed Web Audio automation. Frame-level stride detection stays tied to the animation. The listener sits at the explorer's ears and uses the Three.js camera's orientation. The overhead map keeps north up. Volume rolls off to zero at each source's radius. Buildings lower the level and soften high frequencies.

The world fades to 7.5% gain in a conversation. Speech takes exclusive focus before its audio request. Microphone capture takes priority over speech before requesting permission. Either one immediately gates game output to zero, including queued effects. Recovering focus restores game sound smoothly. If output is muted, validated NPC text can still be used. On devices with fixed media volume, the game uses the running context for a gain fallback where supported. Some system voices only apply volume at the start of an utterance.

Hidden tabs suspend the context and stop sources. A cached page can resume. A normal exit closes the context. Changing destinations stops old loops, clears delayed cues and aborts pending asset loads. Failed files back off for 45 seconds. Unsupported audio devices can continue text practice.

## How to verify

In the final local Chrome run, the walk to Mani produced 16 footsteps at both viewport sizes. The measured stereo RMS fell from 0.0167 to 0.00116 in the desktop conversation and from 0.0181 to 0.00111 in phone emulation. Mute measured zero. The highest sampled game peaks were 0.219 and 0.121 respectively, where 1 is full scale. These are observations from a changing soundscape, not constant targets.

- `pnpm test` checks stride contacts, sprint, jump, landing, surfaces, proximity, regional separation, horn cooldowns, source envelopes, storage, focus transfers, denied and interrupted capture, and voice volume.
- After `pnpm build`, run `pnpm test:sound` with Chrome. Playwright measures the actual stereo output, walks to Mani, checks mute and persisted sliders, finishes a scripted mission, checks Kili and reward playback, switches to Malayalam, then suspends, resumes and closes the page.
- `pnpm test:acoustics` serves the mixer modules locally and verifies both channels with controlled source coordinates and a rotating listener. It tests playback focus with a local clip and Chrome's synthetic microphone, checks recovery and decodes every MP3. No Sarvam request is needed. The game channels measured zero during playback and capture. A source about 4 metres away measured more than ten times the amplitude of the same source about 14 metres away.
- `pnpm test:game`, `pnpm test:destinations` and `pnpm test:journey` cover game, voice failure, city switching and lesson regressions on desktop and emulated touch.

**Manual checks** should cover human speech with a live NPC on speakers and headphones, echo during permission changes, regional realism, long listening sessions, and whether subtle sounds stay comfortable. Verify physical Android and iOS audio unlock, native voices, Bluetooth route changes, call interruptions, screen locking, battery impact and memory over extended play. Automated gain and lifecycle checks do not establish acoustic isolation of a physical room or long-term device performance.
