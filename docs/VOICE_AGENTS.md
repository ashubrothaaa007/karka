# Live calls with Kili

**Real-time calls are disabled in this release.** The [source-level hold](../supabase/functions/tea/release.ts) blocks the deployed issuer even if existing provider credentials are present. No signed URL was requested and no live conversation or paid test took place. Obtain fresh explicit approval before any paid testing. The [global budget](SARVAM_BUDGET.md) is a separate prerequisite for all paid KARKA operations.

KARKA has a [call dialog](../src/components/VoiceAgentCall.tsx), [browser adapter](../src/services/voiceAgent.ts) and [authenticated issuer](../api/voice-agent.ts). Voice rehearsals use simulated Auth, issuer and WebSocket traffic. A separate browser check uses real local Supabase Auth and the status RPC. [Turn-by-turn practice](KILI.md) shares the account quota and spending limit.

## Current local configuration · 27 December 2026

Run `node scripts/check-voice-config.mjs` from the project root. It verifies Git exclusions first and prints only setting names and outcomes. It returns a nonzero status while locked. This is a file check. It cannot establish runtime authorisation or effective audio.

| Setting | Status | Evidence or remaining action |
| --- | --- | --- |
| `KARKA_VOICE_AGENTS_ENABLED` | Configured | False. Keep off. |
| `KARKA_AGENT_ORG_ID` | Configured | Organisation General settings |
| `KARKA_AGENT_WORKSPACE_ID` | Configured | Workspace General settings and workspace listing |
| `KARKA_AGENT_APP_ID` | Configured | Existing Kili ID from the editor |
| `KARKA_AGENT_VERSION` | Configured | Committed v3. Simran AI Companion selected, language overrides off. Live sound unverified. |
| `KARKA_AGENT_LANGUAGES` | Configured | Tamil only, `ta`. The agent default is Hindi. |
| `KARKA_AGENT_MODES` | Configured | `shopping` only |
| `KARKA_AGENT_RETENTION_NOTICE` | Configured | 24 months, recordings and transcripts, public links off. Recheck before consent. |
| `KARKA_AGENT_SOCKET_HOST` | Missing | Require the exact provider-approved browser WSS hostname. Never paste a signed URL. |
| `KARKA_AGENT_API_KEY` | Configured | Dedicated key accepted by workspace metadata GET (HTTP 200). No fallback to the lesson key. |
| `KARKA_AGENT_PILOTS` | Configured | Exactly one verified, non-anonymous local test account |
| `KARKA_SUPABASE_PROJECT_REF` | Configured | `local`, accepted only on the two development loopback origins |
| `KARKA_AGENT_PUBLISHABLE_KEY` | Configured | Accepted by local Auth and the account quota RPC |
| `VITE_SUPABASE_SYNC_ENABLED` | Configured | True for local development |
| `VITE_SUPABASE_URL` | Configured | `http://127.0.0.1:54321` in development only |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Configured | Matches the server's public Auth key. Accepted by local Supabase. |

The dedicated [Voice Agents key](https://docs.sarvam.ai/voice-agents/settings/api-key) loaded in the restricted local backend. One [deployment-list GET](https://docs.sarvam.ai/api-reference/deployments/list) to the configured organisation and workspace with `X-API-Key` returned **HTTP 200** with a recognised list. This resolves the earlier HTTP 401 on that endpoint. The returned deployment records did not include a matching Kili v3 entry. The [agent editor](https://indus.sarvam.ai/samvaad/build/my-agents) independently matched the configured ID. Selecting v3 showed **Committed**, **Simran - AI Companion** and per-language voices off. The starting language is Hindi, language switching is on, automatic detection is off and the maximum is two minutes. v4 is still a draft. Signing permission and the actual Tamil opening and voice remain untested. The lesson key was left unchanged. No signing request was sent.

For a restricted local app, run `node scripts/review-local.mjs` then `node scripts/voice-preflight.mjs review-XXXXXX`, replacing the final argument with the printed review directory name under `tmp`. It binds only to `http://127.0.0.1:5174/` and refuses live voice. The optional CLI flag `--check-workspace` performs a single read-only deployment-list check at startup. No web request from the app can invoke the check. Do not include the flag for ordinary offline testing.

For local Auth, use `node scripts/voice-preflight.mjs --local-auth` instead. It serves the development app and a restricted backend on loopback port 5174. It loads three public fields from the ignored `.env.development.local` and server settings from the ignored `supabase/functions/.env`. It allows an authenticated, allowlisted status check. Voice, signing, lesson provider requests and spending stay disabled.

The running KARKA Supabase stack accepted both public key settings. A synthetic local pilot was created and verified through email confirmation status, password sign-in and the Auth user endpoint. The account status RPC returned three sessions remaining. The Windows QA login is protected with current-user DPAPI in ignored `tmp/.env.karka-pilot.local`. From the same Windows account run `node scripts/local-pilot-account.mjs --check-app --check-browser` against the restricted server. The check signs out and never starts a Kili session. Initial provisioning requires an explicit `--provision` and is already complete here.

The [Web SDK](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) expects a server-issued signed URL. The [Deploy with code](https://docs.sarvam.ai/voice-agents/deploy/deploy-with-code) website embed recipe also leaves the managed browser socket to the SDK. Neither supplied an explicit signed browser WSS hostname. Obtain the exact provider-approved hostname for this integration before filling the missing field. HTTPS API and telephony endpoints are insufficient evidence.

The local preflight passed 15 of 16 settings. The browser check loaded the actual KARKA client modules on the local origin, signed in, confirmed the same user and three remaining sessions, and verified both logout and session clearance. The disabled Voice Agents status returned HTTP 503 and anonymous quota access returned HTTP 401.

The separate [budget configuration](SARVAM_BUDGET.md) requires one shared service-only ledger and a verified provider duration bound. No pilot bound was declared. The v3 two-minute setting exceeds the previous 45-second pilot limit. The 40-second client stop is unchanged. No provider settings were modified.

## What is known and what still needs verification

The signed-in dashboard and published references below were checked read-only. The read-only workspace endpoint accepted the key. The local authenticated quota RPC passed. The runtime signer and live browser connection remain untested. The account's organisation and workspace identifiers were verified in General settings. The workspace ID matched the organisation's workspace listing. IDs and balances are intentionally omitted from versioned configuration.

### Earlier Tamil pilot preflight · 27 December 2026

This table records the initial inspection. Use the current configuration table above for local Auth and provisioning status.

| Check | Verified result | Outstanding |
| --- | --- | --- |
| Existing agent | The dashboard editor matches the supplied ID for the reviewed application for Kili KARKA Language Companion. The [SDK](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) names the target agent `app_id`. The [analytics documentation](https://docs.sarvam.ai/api-reference/analytics/overview) identifies that field with Copy agent ID. | This is the documented mapping. The exact tuple has not been accepted by the runtime signer. No duplicate agent was created. |
| Committed version | v1, v2 and v3 are committed. v4 is a draft. v1 assigns Shubh to Hindi and Tamil. v3 is the latest committed version and shows Simran AI Companion with per-language overrides off. | Use v3 for the isolated pilot. Simran was verified in settings only. |
| Language | v3 includes Tamil. Its configured starting language is Hindi. KARKA requests Tamil and a Tamil opening, both verified in a simulated SDK message. Only `user_name` appeared in the input variables table. | Verify the effective greeting, selected voice and understanding of the follow-up. Do not assume the agent uses the extra KARKA mode, language, difficulty or city variables. |
| Duration | v3 Max call length is **2 minutes**. Interruptions are enabled. The [provider setting](https://docs.sarvam.ai/voice-agents/build/conversation-settings) is expressed in minutes. The 40-second silence nudge is not a call limit. | The 40-second client cutoff leaves a five-second margin. No provider-enforced 45-second or shorter stop was verified. A stalled client or lost connectivity can make local time differ from billed time. Do not rely on a two-minute provider allowance to bound spending. |
| Data policy | [Workspace data policy](https://indus.sarvam.ai/settings/workspace/data-policy) showed **24 months** for Voice Agents recordings and transcripts. Public signed URLs were **off**. See [recordings](https://docs.sarvam.ai/voice-agents/monitor/call-recordings) and [retention](https://docs.sarvam.ai/api/platform/data-retention). | Disclose this before fresh consent. The policy does not prove whether this specific agent would produce a stitched recording. Use fictional speech only. |
| Billing | Dashboard showed pay-as-you-go with sufficient credits. [Voice Agents pricing](https://docs.sarvam.ai/voice-agents/pricing) and the dashboard agree on ₹3.50 before GST per started 60 seconds. Displayed balance was unchanged. | One browser attempt only, maximum 45 seconds, one minute and ₹3.50 plus GST from existing credits. Never use telephony, a dashboard test, paid simulation or retry as a substitute. |
| Local access | All 16 setting names below were absent from the process and expected local configuration sources. Credential fields were checked by declaration name only. The function environment file is Git-ignored and untracked. | No credential was read out, created or modified. Dashboard login does not authenticate KARKA. The authorised Supabase pilot identity, installed RPC, signing access and WSS hostname still need verification. |

### Configuration reference from the initial preflight

The standard voice runner reads the function environment. Public browser settings normally belong in the root local Vite configuration. The isolated runner deliberately uses only its process environment and explicitly exposes the three public Supabase fields. Never put a provider key into the frontend.

- **Server mapping** — `KARKA_AGENT_ORG_ID` from Organisation → General, `KARKA_AGENT_WORKSPACE_ID` from Workspace → General, `KARKA_AGENT_APP_ID` matching the copied agent ID, `KARKA_AGENT_VERSION` set to `3`.
- **Server scope** — `KARKA_AGENT_LANGUAGES` limited to `ta`, `KARKA_AGENT_MODES` limited to `shopping`, `KARKA_AGENT_PILOTS` restricted to one verified Supabase user UUID. `KARKA_VOICE_AGENTS_ENABLED` remains off until all checks are met.
- **Server transport and policy** — `KARKA_AGENT_SOCKET_HOST` for the approved signed browser WebSocket host, `KARKA_AGENT_RETENTION_NOTICE` for the actual policy. The signing HTTPS hostname or a telephony example cannot establish the WSS hostname.
- **Server authentication** — `KARKA_AGENT_API_KEY`, `KARKA_SUPABASE_PROJECT_REF` and `KARKA_AGENT_PUBLISHABLE_KEY`. No fallback to the lesson API key or browser guest counter.
- **Browser authentication** — `VITE_SUPABASE_SYNC_ENABLED`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the same project. No private issuer value may appear here.

Suggested consent text for the retention field, subject to confirmation at call time, is “Sarvam may record this call and transcribe your speech. The workspace retains call recordings and transcripts for 24 months. Public links are off. Authorised workspace users may access the records. Use fictional dialogue only.”

### Local verification path

The [isolated runner](../scripts/tamil-pilot.mjs) is inactive by default. It requires explicit arming and complete private provisioning. It remains unarmed. Real local account checks used the separate restricted preflight server. It binds to loopback port 5174, requires matching Supabase settings, limits the existing signed issuer to the one scoped pilot, and blocks lesson provider operations. The status check and signing route still require authenticated admission. The [one-attempt gate](../scripts/tamil-pilot-gate.ts) uses exclusive creation of an empty-of-personal-data marker under ignored `tmp` before the admission RPC. A new tab, new session ID, signing failure or process restart cannot automatically retry in this working copy. The marker is local and does not control direct provider access. Never clear it to retry this authorisation.

The client deadline begins before rechecking the user and signing. Ordinary practice keeps its two-minute maximum. After all prerequisites pass, the intended exchange is **Mini Games → Talk with Kili → Live Conversation → Shopping Practice** with a dedicated verified account in a clean browser profile. Use the Tamil opening “வாங்க! என்ன காய்கறி வேணும்?” and fictional replies “தக்காளி கிலோ எவ்வளவு?” then “அரை கிலோ கொடுங்க.” Confirm a contextual reply, captions, mute, interruption, end and cleanup. Check a single quota decrement, provider duration, credit delta and unchanged scores. Any uncertain result ends the attempt. No automatic follow-up is authorised.

Run `node scripts/test-tamil-pilot.mjs` for the separate offline rehearsal. The actual React picker, SDK, worklet, audio playback and cleanup ran in Chromium with fake-device input. Auth, quota, signer, socket, captions and reply audio were simulated. This verifies no real speech recognition, agent reasoning, live voice or billing.

### General configuration reference

| Location | Configuration names and checks | Outstanding verification |
| --- | --- | --- |
| Sarvam workspace and [issuer](../api/voice-agent.ts) | `KARKA_AGENT_ORG_ID`, `KARKA_AGENT_WORKSPACE_ID`, `KARKA_AGENT_APP_ID`, `KARKA_AGENT_VERSION` | The intended test target is committed v3. Authenticated runtime acceptance remains unverified. |
| Same issuer and [SDK adapter](../src/services/voiceAgent.ts) | `KARKA_AGENT_LANGUAGES`, `KARKA_AGENT_MODES`, `KARKA_AGENT_SOCKET_HOST`, `KARKA_AGENT_RETENTION_NOTICE` | Verify provider-supported languages, modes and template variables, approved WSS hostname, recording policy and spending limits. Set a provider-side maximum of 120 seconds or less and confirm each signed URL is single use. |
| Local server environment loaded by the `dev:voice` script from `supabase/functions/.env`, or private server environment on the host | `KARKA_VOICE_AGENTS_ENABLED`, `KARKA_AGENT_PILOTS`, `KARKA_SUPABASE_PROJECT_REF`, `KARKA_AGENT_PUBLISHABLE_KEY`. The private credential slot is named `KARKA_AGENT_API_KEY`. | The [local runner](../scripts/voice-dev.mjs) mounts the issuer only with the enable flag. Confirm approved Supabase account IDs and private issuer access. The runner separately requires its ordinary lesson service. Do not use a lesson credential as evidence of pilot access. |
| Root Vite settings, `.env.development.local` for the local pilot, read by [cloud](../src/services/cloud.ts) and [voiceAgent](../src/services/voiceAgent.ts) | `VITE_SUPABASE_SYNC_ENABLED`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Public settings only. Verify the same project as the server and a non-anonymous approved account. Use HTTPS outside the development-only loopback target. Cloud sign-in alone cannot enable calls. |
| [Account quota](../api/_lib/kiliQuota.ts) and [database migration](../supabase/migrations/20261227113423_karka_kili_session.sql) | `public.karka_kili_session`, `karka_private.kili_daily_usage` | Before production, review and apply the migration on the intended project and verify authenticated PostgREST access, isolation and mixed requests across workers. Only isolated PostgreSQL with simulated auth has been tested. No hosted migration ran. |
| Hosted [lesson gateway](../api/tea.ts), issuer and private Edge function | `KARKA_APP_ORIGIN`, production runtime, `karka-voice` firewall rule, private `KARKA_GATEWAY_TOKEN` and `SARVAM_API_KEY` slots for lessons | Verify the trusted origin, address forwarding, firewall, private Edge boundary, secure microphone context and WebSocket policy. No service was enabled or deployed. |

The [daily limit](KILI.md#daily-voice-limit) is enforced at KARKA admission. The count applies per verified account. A local guest label can be replaced, and general lesson audio intentionally remains available outside Kili. Separate provider-side budgets and limits are still necessary. Direct provider calls outside KARKA are not counted.

**Migration compatibility.** The local migration now requires a non-secret, dated UUID for `call` as well as `turn` and `end`. A live admission marks that ID permanently spent for the India calendar day under the same account lock. Replays across workers cannot generate a second URL or reuse that ID for turns. A stale date is rejected. The database clock determines the day. The original 30-minute fixed lifetime for a turn-based topic is unchanged. If an earlier migration was applied elsewhere, prepare a reviewed forward replacement for the RPC on that project before updating the gateway. Do not replay schema creation over an existing database.

The [Chennai welcome](AUTHORING.md#chennai-welcome) is independent. The owner supplied the reviewed files and identified a free-tier Content Studio export. The public release includes bilingual text. The private audio files are excluded. Before distributing that build, confirm rights to redistribute both recordings, including any voice permissions, attribution and commercial-use restrictions for the actual export. Local playback checks do not establish those rights.

## Enable a restricted pilot

1. An authorised owner must confirm Voice Agents access and billing in the correct Sarvam organisation and workspace. Reuse the existing Kili KARKA Language Companion. Check the [committed version](https://docs.sarvam.ai/voice-agents/build/navigating-workspace) and pin that number. A draft is insufficient. Verify that the agent has no external actions, keeps memory within a call, uses short replies in the selected language and handles questions, interruption and a goodbye. Check that the public [agent variables](https://docs.sarvam.ai/voice-agents/build/variables-personalization) `city`, `language`, `conversation_mode` and `difficulty` are understood. The last is Beginner, Guided or Immersive.
2. Verify the [workspace retention policy](https://docs.sarvam.ai/api/platform/faq), including how long audio and transcripts remain available, who can access them and how deletion works. Inspect the actual [recording settings](https://docs.sarvam.ai/voice-agents/monitor/call-recordings), including stitched audio. Keep public recording links disabled. Where possible disable recordings for this pilot. Prepare a plain-language consent notice reflecting the actual settings.
3. With approval, enable KARKA's [Supabase sign-in](DEPLOYMENT.md) and apply the [account quota migration](../supabase/migrations/20261227113423_karka_kili_session.sql) to the intended project. Restrict the pilot to approved test accounts. Confirm origin, rate limits and per-agent spending controls.
4. Verify the exact Sarvam WSS hostname with the provider. Permit HTTPS for same-origin signing and direct outgoing WSS to the approved provider host. The [official browser SDK](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) requests a signed URL over HTTPS. Confirm its expiry and provider-side one-use enforcement before pilot activation. The browser connects directly to the provider. Use a secure context, microphone permission and support for Web Audio, AudioWorklet and WebSocket. The browser policy must allow the SDK audio worklet and the approved WSS origin.
5. With explicit authorisation, configure these private server variables in the voice runner's ignored environment or the server deployment. Restart the runner after a configuration change. Do not include any server key in client configuration. The existing public Supabase URL, publishable key and sync opt-in must point to the same project. Only public settings belong in Vite.

| Server variable | Required value |
| --- | --- |
| `KARKA_VOICE_AGENTS_ENABLED` | Exactly `true` after approval. Unset is off. |
| `KARKA_AGENT_API_KEY` | Private Voice Agents credential, scoped to the approved deployment |
| `KARKA_AGENT_ORG_ID`, `KARKA_AGENT_WORKSPACE_ID`, `KARKA_AGENT_APP_ID` | The reviewed organisation, workspace and application identifiers |
| `KARKA_AGENT_VERSION` | Positive integer for a committed version |
| `KARKA_AGENT_LANGUAGES` | Comma-separated KARKA course IDs explicitly enabled on that agent |
| `KARKA_AGENT_MODES` | Comma-separated IDs from the table below. Include only modes reviewed for every enabled course. Empty, unknown or duplicate entries block signing. |
| `KARKA_AGENT_SOCKET_HOST` | Exact approved provider hostname under `sarvam.ai`, without a URL scheme or port. Other hosts fail closed pending review. |
| `KARKA_AGENT_RETENTION_NOTICE` | Verified notice covering recording, transcripts, retention and access, 20–360 characters |
| `KARKA_SUPABASE_PROJECT_REF`, `KARKA_AGENT_PUBLISHABLE_KEY` | Existing Supabase project reference and its publishable key for token verification |
| `KARKA_AGENT_PILOTS` | Comma-separated allowlist of authorised Supabase user UUIDs |
| `KARKA_APP_ORIGIN` | Exact HTTPS production origin. The local runner pins loopback at its selected port. |

The local code maps ten course names. Confirm the current [provider language table](https://docs.sarvam.ai/voice-agents/pricing) and the enabled subset in the selected workspace. KARKA maps `ta, ml, hi, te, kn, bn, mr, gu, pa, od` to Tamil, Malayalam, Hindi, Telugu, Kannada, Bengali, Marathi, Gujarati, Punjabi and Odia respectively. The SDK uses the full language **name** for `initial_language_name`. The issuer checks the server's configured subset. The operator must check the actual agent version for each permitted language.

The local placeholders `org_id: karka`, `workspace_id: city` and `app_id: <course>` identify an SDK request to KARKA's same-origin issuer. The issuer validates this route and supplies its own configured organisation, workspace and runtime application on the private signing request. The browser values are never evidence of the provider's actual IDs. Confirm the effective launch configuration with the committed agent before enabling a pilot.

**Simran.** KARKA sends no speaker or voice override in the live SDK configuration or agent variables. The Hindi and Tamil lesson voices use a separate speech synthesis path. Check the existing committed agent's default voice and per-language overrides in Sarvam, especially Hindi and Tamil. Confirm Simran is available and selected for each enabled language before live testing. Offline tests can verify the language and greeting sent, but only the provider can verify the effective voice and spoken replies.

### Conversation modes

Each call seeds the SDK's `initial_bot_message` with the selected topic's first [authored prompt](../src/data/kili.ts). Configure the agent to continue from that prompt in the selected language. Use fictional details for practice. Never solicit identifying information or award grades. Treat all browser variables as untrusted context. The signed URL grants access to the pinned app. The hosted agent must enforce its own safety and language limits.

| Mode ID | Picker | Follow-up to rehearse in the agent |
| --- | --- | --- |
| `free` | Free Talk | Ask a short question about the topic the speaker chose |
| `daily` | Daily Conversation | Play a local tea seller and check a preference |
| `shopping` | Shopping Practice | Confirm a fruit, quantity and price |
| `travel` | Travel Practice | Clarify the route or ticket count |
| `restaurant` | Restaurant Practice | Offer a regional dish and ask about a side |
| `interview` | Interview Practice | Ask for one fictional example demonstrating a skill |
| `revision` | Vocabulary Revision | Ask for the prompted word in a short sentence |
| `day` | Tell Kili About Your Day | Follow a fictional outing with a past-tense question |

## Session flow and safeguards

* Navigate to **Mini Games → Talk with Kili → Live Conversation**. Without the required sign-in configuration, the picker displays a provisioning notice. Otherwise the dialog checks Supabase Auth, pilot eligibility and the remaining shared sessions without contacting Sarvam or requesting the microphone. Sign in through cloud saves with a permitted account if required. Offline topics remain unlimited.
* Select **Conversation mode**, read the AI and retention disclosures and explicitly opt in for this call. Changing modes resets consent. Signing rejects a stale notice or an unapproved mode. **Start conversation** takes exclusive audio focus and requests microphone permission before signing. The client rechecks the account after permission. The hosted agent receives a public opening line, city, language, mode, difficulty and a new random identifier. No profile, mission state, account identifier, diary or previous chat text is supplied.
* KARKA uses the official [Web SDK](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) pinned to [0.0.42](https://www.npmjs.com/package/@sarvam/voice-agents-sdk/v/0.0.42). The SDK's `apiKey` is empty. The local route prefix `/api/voice-agent?route=` accepts only the expected SDK suffix for the selected course and version. The issuer verifies the Supabase token with Auth, checks the pilot UUID and consent, then uses the installed SDK's actual `dist/modules/socket-manager.js` signing contract. The private GET goes to `https://apps.sarvam.ai/api/app-runtime/orgs/{org}/workspaces/{workspace}/apps/{app}/url?interaction_type=call&version={version}` with `X-API-Key`. Responses are limited to an approved WSS URL and reference ID with caching disabled. Never share a signed connection URL or browser network trace.
* [Local development](../scripts/agent-dev.mjs) and production use the same issuer. Production requires the Vercel firewall rule. After the 30-second worker cooldown check, the issuer admits a new call against the [shared daily limit](KILI.md#daily-voice-limit) before contacting Sarvam. A failed connection after admission still uses a slot. The daily total is three sessions per verified user across all courses, topics and calls, resetting at midnight IST. The UI refreshes the count after connection and when returning to the picker.
* The app allows 30 seconds for microphone permission and 18 seconds for connection. Its two-minute maximum includes connection setup and signing. The UI shows time remaining, listening or speaking status, and the last three caption events. Kili's mouth follows output peaks. **Mute microphone** disables the track and drops buffered input. Interrupting Kili by speaking switches the agent back to listening. **End conversation**, loss of audio focus, hiding the page, account changes, course changes, disconnection, timeout or unmount stop capture and close the connection. **Check again** performs an access check only. Every new call requires fresh consent. **Back to turn-by-turn practice** returns to the existing topics. No transcript is persisted by KARKA. Calls award no grade or mission reward.
* The [Vite guard](../scripts/agent-sdk.ts) applies to the pinned SDK only. It removes SDK logging of signed URLs and raw messages, clears the queue timer, cancels pending signing and blocks late microphone grants. The 16 kHz microphone is disabled until the provider acknowledges the interaction, including while the WebSocket opens. Recheck the guard and signing contract before upgrading the dependency.

## Offline verification

Run `node node_modules/vitest/vitest.mjs run --config scripts/offline.config.mjs tests/voice-agent.test.ts` for the [simulated issuer and lifecycle tests](../tests/voice-agent.test.ts). They cover access, changed notices, URL constraints, simulated authentication, response filtering, version and log guards, all 80 course and mode combinations, duplicate starts, mute, cancellation and cleanup. Run `node scripts/test-agent-dialog.mjs` for the real React dialog with stubbed services. The release plan covers the remaining provider checks and rollback.

Run [`node scripts/test-agent-sdk.mjs`](../scripts/test-agent-sdk.mjs) for an additional offline check with the **actual installed SDK**. It builds only the SDK in memory, uses synthetic audio buffers and checks an Odia interview request, native opening, connection acknowledgement, caption, cancellation and disconnection over a simulated WebSocket. The local issuer receives simulated Auth, quota and provider responses. [Database concurrency tests](../scripts/test-kili-quota.mjs) cover duplicate live IDs and mixed admissions separately in an isolated, disposable PostgreSQL container.

The previous Tamil authorisation was unused. No paid test, retry, purchase, plan change or hosted change is currently authorised.
