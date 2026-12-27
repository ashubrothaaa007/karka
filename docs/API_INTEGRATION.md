# KARKA speech, translation and document learning

**Public release** · Use [course practice](../README.md#quick-start). [Source controls](../supabase/functions/tea/release.ts) disable paid lessons, authoring and real-time calls. The rest of this document describes the optional online interfaces. The browser never needs provider credentials.

## Running locally

Use `pnpm dev` for **offline practice**. Scripted replies are checked against authored alternatives without an AI score. If a suitable device voice is available, the browser can read the selected language. Otherwise use the written pronunciation guide. Provider-backed translation, document processing and live feedback require the service.

The [local voice runner](../scripts/voice-dev.mjs) is reserved for separately approved online development. It requires Docker, replacement credentials in private server settings, the [shared spending ledger](SARVAM_BUDGET.md) and a reviewed release of the applicable server path. Old environment values cannot enable paid requests.

The startup `health` request makes no inference request and cannot establish provider credit, model entitlement or audio-device access. The expected public response is `ready: false`.

### Diagnosing a separately provisioned development server

1. For an approved online build, start Docker and the private runner on its alternate port. The plain `pnpm dev` server supports offline practice. Progress and microphone permissions belong to the browser origin, including the port.
2. This PowerShell check should return `ready: true` only on a working, separately enabled voice server. Keep the exact host, origin, method and client header. A plain browser GET cannot check this endpoint.

```powershell
$origin = 'http://127.0.0.1:5174'
Invoke-RestMethod -Method Post -Uri "$origin/api/tea" -ContentType 'application/json' -Headers @{ Origin = $origin; 'x-karka-client' = 'lesson' } -Body '{"action":"health"}'
```

3. A 404 usually means plain Vite is serving the page. If the server is unreachable, check Docker and the runner output. A 403 indicates that the client, origin or host check failed. The runner creates its own temporary server token. Never paste a provider key or gateway token into a browser request.
4. Choose **Retry voice practice** on the voice server. **Record** appears after a successful health response and is enabled when the NPC finishes playing. Allow microphone access when you choose to record. An offline message about unavailable Tamil audio means the browser could not find a matching device voice. It does not establish a Bulbul failure.
5. If a transcript is already visible and evaluation fails, check the words and press **Send** again when ready. Resubmitting the text can incur a new evaluation charge. A fresh recording is optional.

## Requests and limits

Connected conversations and tips set `story: true` with an explicit course. The gateway checks for the matching marker from the private handler. A mismatched response leaves the current objective open. The browser can recover using scripted practice. Original clients omit this field. The [optional services guide](PROVIDERS.md) covers the additional `assistance`, `retryHint`, `relatedPhrases` and consented diary requests.

Send `POST /api/tea` with `x-karka-client: lesson`. The [production handler](../api/tea.ts) checks the canonical HTTPS origin, host, media type and firewall decision. It forwards only the required request headers and a server-side token to the private function. The [contract](../supabase/functions/tea/contract.ts) limits the request size and validates returned fields. The production response is marked private and non-cacheable.

JSON requests have a 12,000-byte limit. Set `target` to the selected course code. WAV and document uploads use `x-karka-target`. Legacy conversation and WAV requests without a course default to Malayalam. Translation, document upload, polling and study require an explicit course. The only English speech exception is `speak` with `target: "en"` and no mission.

| Request | Additional inputs | Main result |
| --- | --- | --- |
| `health` | None | `ready` |
| `audio/wav` body | Raw mono PCM, 16-bit, 16 kHz, up to 15 seconds | Editable `transcript` |
| `conversation` | Numeric `mission`, `step`, learner `text`, `history`, optional `difficulty` | Validated `answer` with NPC reply and assessment |
| `tip` | `mission`, `step`, optional explanation `language` | Kili’s contextual `tip` |
| `kili` | Opt-in mode, course, difficulty, current prompt, learner text and up to four recent exchanges. See the [request contract](../supabase/functions/tea/kili.ts). | [Ungraded follow-up](KILI.md), English meaning, expression, optional validated coaching note and practice state |
| `speak` | Native `text` up to 260 characters, optional `mission` | Base64 WAV in `audio` |
| `translate` | `text`, `direction` of `fromEnglish` or `toEnglish` | `translation` |
| PNG, JPEG or PDF body | Raw bytes and explicit consent header | `pending` status and signed `ticket` |
| `scan` | The original `ticket` | `pending`, or `complete` / `partial` with `text` and `truncated` |
| `study` | Native `text` and English `translation` | A reading activity in `study` |
| `reply` | `step`, `text`, `history` | Original standalone Malayalam tea lesson response |

The Edge Function allows up to 45 requests and six document uploads per minute **per worker**. Each Edge request has a 25-second provider budget. Production also applies a separate per-IP firewall rule and a 28-second gateway timeout. A job may take longer than one request, so document processing returns a ticket for polling. See [deployment](DEPLOYMENT.md) for gateway setup.

## Courses and speech routing

The [course registry](../supabase/functions/tea/languages.ts) and [speech configuration](../supabase/functions/tea/speech.ts) define the language and speaker mappings. These are configured request values. Live service availability must be checked against the deployment account.

| Code | Course and city | Provider locale | Example speaker assigned to the first NPC |
| --- | --- | --- | --- |
| `ta` | Tamil · Chennai | `ta-IN` | `arun_ta_customer` |
| `ml` | Malayalam · Kochi | `ml-IN` | `sreejith_ml_customer` |
| `hi` | Hindi · Delhi | `hi-IN` | `aayan_hi_conversational` |
| `te` | Telugu · Hyderabad | `te-IN` | `srinath_te_customer` |
| `kn` | Kannada · Bengaluru | `kn-IN` | `chetan_kn_conversation` |
| `bn` | Bengali · Kolkata | `bn-IN` | `arnab_bn_conversation` |
| `mr` | Marathi · Mumbai | `mr-IN` | `nilesh_mr_conversation` |
| `gu` | Gujarati · Ahmedabad | `gu-IN` | `bhavik_gu_conversation` |
| `pa` | Punjabi · Amritsar | `pa-IN` | `anand_pa_conversation` |
| `od` | Odia · Bhubaneswar | `od-IN` | `ashis_or_customer` |

The server chooses the speaker by mission. The course’s first speaker is the default for a standalone vocabulary request. In this configuration the Odia speaker IDs contain `_or_` while the request locale is `od-IN`. English utility playback uses `en-IN`.

### From microphone to reply

1. **Record and review.** The recorder releases its tracks before uploading. The function checks the WAV header, length and signal. [Saaras](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) receives a multipart request at `/speech-to-text` with `saaras:v4`, mode `transcribe` and the course locale. Empty or mismatched transcripts lead to a retry. The player confirms or edits the text before submission.
2. **Evaluate the turn.** The browser sends up to four recent exchanges, using the historical keys `learner` and `biju`. The function selects the actual scene via the [server registry](../supabase/functions/tea/serverMissions.ts). It sends the NPC role, objective, current prompt, example, next line, difficulty, recent exchanges and learner reply to [Sarvam 105B](https://docs.sarvam.ai/api-reference/chat/chat-completions-v1) at `/v1/chat/completions`. It requests JSON output with `reasoning_effort: null`. Kili uses a separate short tip request.
3. **Listen and respond.** The function sends the checked text and selected speaker to [Bulbul](https://docs.sarvam.ai/api-reference/text-to-speech/convert) at `/text-to-speech`, using `bulbul:v4-flash` and 16 kHz WAV output. [Study audio](../src/components/StudyAudio.tsx) caches up to twelve clips in memory per player instance. Slow playback runs the same clip at 72% speed. A failed playback can retry without another assessment request.

Microphone and playback ownership are mutually exclusive. Typed replies bypass transcription. A transcript edited by the learner counts as text practice. The word-card recording for self-comparison stays on the device and is ungraded.

## Validation and progress

The learner can use native script, Romanization, numbers and code-mixing. Native replies and suggestions must contain the selected script. The checks reject other Indic scripts, although Hindi and Marathi share Devanagari. The regional tutor provides English explanations. Kochi also supports Tamil explanations. The legacy response keys `ml` and `learnerMl` hold the selected course’s original script. Existing unmarked assessments belong to Malayalam.

Sarvam 105B returns judgments and reasons. The contract calculates points and rejects inconsistent values. Each deduction requires a correction. The score evaluates the submitted words and context. It cannot measure accent or acoustic pronunciation.

| Criterion | No issue | Minor issue | Major issue | Missing |
| --- | ---: | ---: | ---: | ---: |
| Intent and meaning | 30 | 20 | 10 | 0 |
| Grammar | 20 | 15 | 10 | 0 |
| Vocabulary | 20 | 15 | 10 | 0 |
| Context | 15 | 10 | 5 | 0 |
| Naturalness and politeness | 15 | 10 | 5 | 0 |

The maximum is 100. A recognized intent gets the full 30 points even if the tutor proposes a minor clarification, such as saying “one” when ordering tea. A successful intent paired with a major intent mismatch or missing context fails validation. A learner may advance with imperfect grammar.

Outside Malayalam, a guard checks for the NPC’s next line in a learner suggestion. It substitutes the current authored example when the line was copied. If a failed turn incorrectly includes that next question, the current prompt is restored. The guard normalizes punctuation and case across native text, Romanization and English. It cannot catch every paraphrase.

A failed service call or silence earns no XP and records no learner error. A voiced NPC attempt waits for playback to start. **Finish mission** records the final successful turn, with one reward per mission per course. Replay and deliberate retries can add practice history. Progress includes transcripts, submitted text and feedback, with separate histories for each destination. Raw recordings are excluded from saves.

## Instant Translate

The `translate` action sends up to 900 characters of plain text to [Mayura](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura) at `/translate`. The server uses `mayura:v1`, formal mode, international numerals and the direction’s source and target locale. Requests into a course language specify `fully-native` output. The result must have the destination script and fit within 2,000 characters. The action returns translated text only. Document study and authored examples provide separate pronunciation guides.

For example, this same-origin JSON request asks for the English meaning of a Gujarati sentence.

```json
{
  "action": "translate",
  "target": "gu",
  "direction": "toEnglish",
  "text": "એક કપ ચા આપો."
}
```

## Scan & Learn

Sarvam describes a [45-day default retention period](https://docs.sarvam.ai/doc-ai/resources/data-retention) for uploaded documents and results. Enterprise contracts can vary. The in-conversation reader draws a PNG containing the published sample lines only. The learner can bypass upload entirely. A scan must be explicitly confirmed against the print before the app offers a translation or a source-checked vocabulary guide. The comprehension prompt comes from the authored paper. Its answer belongs in the ongoing NPC exchange. OCR and machine assistance make no progress writes.

Use a sample menu or a non-sensitive test image first. An upload sends the document to Sarvam for processing. The app does not retain the original file in a progress snapshot. Provider-side retention is separate. A ticket’s expiry limits access through KARKA and gives no assurance of provider deletion. Avoid private identities, addresses, ticket identifiers or financial details. Saving a phrase can preserve part of the source in browser storage and an optional cloud snapshot.

1. **Upload with consent.** Send a raw file up to 2 MiB with the course header and `x-karka-consent: yes`. The [document handler](../supabase/functions/tea/documents.ts) checks file structure and media type. JPEG and PNG images are limited to 4,096 pixels per side and 12 million pixels in total. Only simple single-page PDF files are accepted. Encrypted, interactive and some compressed PDFs are rejected. The server supplies a generic filename and requests printed JSON output from [Document AI](https://docs.sarvam.ai/doc-ai/getting-started/overview) at `/doc-ai/v1/job/parse`.
2. **Poll with the issued ticket.** The function signs the job ID, course and a ten-minute expiry. Treat this ticket as private. A job ID alone cannot retrieve results. The server queries the fixed job status and results paths on the provider host. A pending job can be polled again with the same ticket without submitting a new file.
3. **Check what was read.** Printed blocks are ordered and stripped of markup. Generated image and signature descriptions are skipped. Partial processing, warnings or confidence below 0.8 can mark the result as partial. Long text is bounded at a word boundary and flagged as truncated. A complete status still requires human review for OCR errors.
4. **Translate and study.** Use `translate` with `toEnglish`, then provide both the bounded source and its translation to `study`. The tutor treats them as untrusted data and supplies Romanization, a reading tip and two to five terms. Each native term must be an exact substring of the source. The server builds a practice line and a multiple-choice question from those terms and rejects unsupported numeric tokens. It can still receive a wrong meaning or a misread price, so compare the result with the page before relying on it.
5. **Hear the example.** A separate `speak` request can read a short term or practice sentence. If a service fails, keep the successful intermediate result available for a retry whenever possible.

## Verification and service boundaries

- `pnpm test` runs local checks without provider credits. [Curriculum tests](../tests/packs.test.ts) cover the added packs and cross-course progress. [Regional voice tests](../tests/regionalVoice.test.ts), [document tests](../tests/documents.test.ts) and [gateway tests](../tests/gateway.test.ts) exercise request routing, mocked responses and failure handling.
- Excluded from offline checks. `pnpm test:voice` exercises Malayalam and `pnpm test:voice --tamil` exercises Tamil against the configured local runner. Each is a **billable synthetic check** with four calls. The script synthesizes an order, transcribes it, evaluates it and synthesizes a reply. Add `--alternate` for the alternate runner. A pass does not verify human microphone access or other courses.
- For an authorised online device check, grant microphone access, speak an order, inspect the transcript, send it and listen for the next question. Repeat after denying permission, switching to typing and interrupting playback. Check mission replay and wallet totals separately.

Automated local checks cannot establish live provider success. The [integration matrix](INTEGRATIONS.md) distinguishes eight service adapters, the [Voice Agents pilot](VOICE_AGENTS.md) and two [external authoring workflows](AUTHORING.md).
