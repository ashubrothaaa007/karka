# KARKA voice and coaching

## Running locally

KARKA checks for voice service on startup. When unavailable, the game offers clearly labeled **scripted practice**. This path uses authored dialogue, a local list of accepted replies, and a device voice for the selected course when available. The pronunciation guide remains visible with beginner support. Scripted replies have no AI score.

To use live voice, start Docker, supply `SARVAM_API_KEY` privately in the server environment or ignored `supabase/functions/.env` file, and run `pnpm dev:voice`. Open [KARKA on port 5173](http://127.0.0.1:5173). If that pair of ports is in use, `pnpm dev:voice --alternate` selects [port 5174](http://127.0.0.1:5174) and Edge Runtime port 54330. Restart the runner after changing Edge Function code or server secrets. The frontend-only command `pnpm dev` provides scripted practice.

With voice available, opening a conversation requests audio for the first question. **Record** asks for microphone permission after playback stops. **Stop** or the 15-second timer ends recording. KARKA checks the clip before sending it for transcription. Review the text and press **Send** to submit the reply. Typing directly skips transcription. Replay uses an in-memory audio cache where possible. Slow playback runs the same sound at 72% speed.

## Request path

The browser posts to the same-origin `/api/tea` gateway. The local runner checks method, origin, host and client header, then forwards the request body, media type and validated course for binary uploads with a per-launch private token. The Edge Function verifies this token and limits each worker to 45 requests per minute. The Sarvam credential stays in the server runtime.

JSON actions `conversation`, `tip` and `speak` take a `target` of `ta` for Chennai or `ml` for Kochi. WAV uploads use the header `x-karka-target` with the same values. Omission selects Malayalam for compatibility with the original tea lesson. Unknown values fail before a provider call. The production and local gateways both preserve the selected course. The `language` option for Kili's tips controls the explanation language separately.

| Stage | What the Edge Function sends |
| --- | --- |
| [Saaras speech recognition](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | A 16 kHz mono PCM WAV file and the fields `model=saaras:v4`, `mode=transcribe` and `language_code=ta-IN` or `ml-IN` to `POST /speech-to-text`. The function screens for silence, malformed files and excessive size first. |
| [Sarvam 105B dialogue](https://docs.sarvam.ai/api-reference/chat/chat-completions-v1) | A role, objective, difficulty, example, next prompt, the submitted reply and up to four previous exchanges to `POST /v1/chat/completions`. The model is `sarvam-105b`, reasoning effort is null and the response format is JSON object. Kili's tips use this endpoint with a separate, short prompt. |
| [Bulbul speech synthesis](https://docs.sarvam.ai/api-reference/text-to-speech/convert) | Tamil or Malayalam text to `POST /text-to-speech` with `bulbul:v4-flash`, `ta-IN` or `ml-IN` and WAV output at 16 kHz. The server selects from the [supported speakers](https://docs.sarvam.ai/api-reference/text-to-speech/convert.md) by NPC. |

| Course | NPCs and server-selected speaker IDs |
| --- | --- |
| Chennai · Tamil | Mani, Murugan and Arun use `arun_ta_customer`. Kumar and Gopal use `ilango_ta_customer`. Selvi and Priya use `nila_ta_customer`. Revathi uses `thenmozhi_ta_customer`. |
| Kochi · Malayalam | Biju, Nasir and Hari use `sreejith_ml_customer`. Ravi and Jose use `midhun_ml_companion`. Latha and Anu use `anagha_ml_companion`. Meera uses `nimisha_ml_companion`. |

Vocabulary playback defaults to the course's tea vendor. The audio cache key includes the course, mission and native phrase. Changing course unmounts the current activity, cancels capture and pending requests, and stops playback.

## Validation and progress

The Edge Function derives scene facts, characters, goals and examples from `missionsFor(target)` in `supabase/functions/tea/missions.ts`. The browser supplies mission and turn indices. The function bounds input size, validates the indices, difficulty and recent dialogue, and discards unrecognized model fields. Both sides require the selected script for native replies and suggestions. Opposite-course script in learner text, history or transcription triggers a retry. Romanized input, code-mixing and numbers are supported. The original Malayalam tea lesson still uses `reply`. The city uses `conversation` and Kili uses `tip`.

Feedback applies to the submitted words. KARKA cannot infer pronunciation or accent accuracy from text. Sarvam 105B identifies the intent and returns five judgments, each with an English reason. Each deduction requires a specific correction. The Kochi tutor also supplies Tamil translations for learners who choose that explanation language. The Chennai tutor accepts formal and spoken Tamil with regional variants and gives English coaching. The app validates all five judgments and calculates points from a fixed rubric.

The Chennai tutor uses [temperature](https://docs.sarvam.ai/api-reference/chat/chat-completions-v1) 0.2 for consistency. If its suggested correction includes the NPC's next line, the server substitutes the current turn's authored learner example, Romanization, English meaning and vocabulary tip. The NPC response, assessment and points stay unchanged. The check recognizes the next line in Tamil, Romanization or English and tolerates differences in punctuation or case. It cannot catch every paraphrase or semantic mistake.

| Criterion | No issue | Minor issue | Major issue | Missing |
| --- | ---: | ---: | ---: | ---: |
| Intent and meaning | 30 | 20 | 10 | 0 |
| Grammar | 20 | 15 | 10 | 0 |
| Vocabulary | 20 | 15 | 10 | 0 |
| Context | 15 | 10 | 5 | 0 |
| Naturalness and politeness | 15 | 10 | 5 | 0 |

The five values add to a maximum of 100. A recognized intent earns the full 30 points even when the model also proposes a minor clarification, such as saying “one” when requesting tea. An evaluation that claims success alongside a major intent mismatch or missing context fails validation. Any optional language tips stay separate from the mission reward. A response can advance the objective without perfect grammar.

In a voiced NPC conversation, a validated reply waits for playback to begin before recording an attempt. An audio failure offers **Retry audio** without repeating the model call. A recording or transcription failure lets the learner listen to the example, try again or type. **Type instead** uses text feedback on the next submission. A failed model call leaves the text editable. None of these failures adds a learner mistake or earns XP. Only **Finish mission** on the last successful turn triggers mission completion, and each mission pays its reward once. Replay remains available.

The browser saves recent prompts, submitted replies, transcripts, feedback and progress separately for each course. New assessments carry `target`. For save compatibility, `ml` and `learnerMl` store the NPC and learner's native text in the selected script, including Tamil in Chennai. Unmarked legacy assessments belong to Kochi. Audio remains in memory and is released when leaving the activity. A transcript edited before submission counts as a text reply. When an unfinished conversation resumes, the app restores the latest objective and any available exchanges from that conversation. Older saves without exchange data resume with the authored prompt. The summary averages evaluated replies in the conversation, including deliberate retries. Scripted exchanges do not change that average.

## Verification

- `pnpm test` covers the server contract, empty transcripts, interrupted capture, permission failure, authentication, feedback validation, scripted replies and scoring without using provider credits.
- `pnpm test:voice` checks Malayalam. `pnpm test:voice --tamil` checks Tamil. Each run against the local Live AI runner makes four billable calls. Add `--alternate` for the alternate runner. The script synthesizes one short order, transcribes it, evaluates it as the first turn of the tea mission, and synthesizes the reply. It checks WAV headers, transcript content, reply script, intent and score arithmetic, and reports each stage's elapsed time. It uses synthetic input and does not verify human microphone permissions or speaker output.
- To check the device path, grant recording permission, say a tea order, inspect the editable transcript, send it and listen for Mani's or Biju's sugar question. Retry with another wording and finish the remaining turns. Check that a replay leaves reward totals unchanged.

The health action checks local gateway configuration only. It cannot establish provider credit balance or permission to use a particular model. A static build needs a private gateway for Live AI. Before publishing, configure the canonical HTTPS origin, private server secrets and the guest rate rule as described in [deployment](DEPLOYMENT.md). Account sync is optional.
