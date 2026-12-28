# KARKA lesson voice recovery

The deployed site can serve the game while its lesson gateway deliberately answers HTTP 200 with `{"ready":false}`. The new server setting `KARKA_LESSON_MODE=voice-v1` activates only the speaking routes and their capability checks. Omit the setting for a free offline deployment. Keep the three full release flags in `release.ts` false.

## Scope

- NPC and story speaking use Saaras, 105B and Bulbul. No Sarvam WebSocket, phone deployment, Voice Agents key or player sign-in is needed for ordinary NPC lessons.
- Turn-based Talk with Kili keeps its separate login, API authorization, consent and three-session daily limit. Check its own status before testing it. Real-time Voice Agents, document processing, translation, paid assistance and authoring remain off in this mode.
- Each provider request needs a separate atomic server reservation. The shared 1,000-credit cap covers traffic routed through this code. Other clients using provider credentials can spend outside KARKA.
- [Sarvam's introductory 105B rates](https://docs.sarvam.ai/api/getting-started/pricing) run through the end of 2026. The provider has not specified a replacement price or exact timezone in that table. KARKA enforces its own cutoff at **00:00 IST on 1 January 2027** (18:30 UTC on 31 December). The entire speech route closes then. Keep the cutoff until a fresh review covers the replacement rates, reservation bounds, readiness threshold and deadline tests.

## Prepare with spending switched off

1. Confirm the GitHub branch and the Vercel project that actually serves `https://karka-roan.vercel.app`. Confirm the Edge project reference from Vercel. Identify the single existing budget authority independently. Never infer that a project with a similar name is the right one.
2. Revoke previously exposed lesson and Voice Agents keys if still valid. Replace only the lesson credential needed here with an authorized key. No old key is needed to run these tests. Never paste credentials into prompts, screenshots, source, browser storage or `VITE_*` values.
3. After database approval, inspect migration history and existing objects before applying anything. The budget database needs `20261227143040_karka_sarvam_credits.sql` once and then `20261228110000_karka_lesson_ready.sql`. Skip installed migrations. Reconcile historical KARKA commitments before enabling traffic. Preserve the balance and every reservation. Keep `karka_billing` private. Never reset, duplicate or replace this ledger. Use a dedicated server-only Supabase secret for ledger calls.
4. Verify the Vercel Firewall SDK rule `karka-voice` and its IP limit as described in [deployment](DEPLOYMENT.md). Require the production system environment variables. Keep previews locked.

## Settings after approval

| Setting | Where | Value |
| --- | --- | --- |
| `KARKA_APP_ORIGIN` | Vercel Production | `https://karka-roan.vercel.app` without a trailing slash |
| `KARKA_SUPABASE_PROJECT_REF` | Vercel Production | Verified 20-character Edge project reference |
| `KARKA_LESSON_GATEWAY_TOKEN` | Vercel Production and Supabase Edge secrets | Same fresh, private, random 32-byte token encoded as 64 hex characters |
| `KARKA_LESSON_API_KEY` | Supabase Edge secrets only | Rotated Sarvam lesson API key |
| `KARKA_BUDGET_PROJECT_REF` | Supabase Edge secrets only for this route | Shared ledger project reference |
| `KARKA_BUDGET_SERVICE_KEY` | Supabase Edge secrets only for this route | Matching server-only Supabase secret key |
| `KARKA_LESSON_MODE` | Supabase Edge, then Vercel Production last | Exactly `voice-v1` after release approval |

The original `SARVAM_API_KEY` and `KARKA_GATEWAY_TOKEN` settings cannot activate this route. Old Edge code requires a different header and cannot authenticate the new gateway. For turn-based Kili, also verify that the app uses the same hosted Auth project, its public client configuration, the Vercel server's `KARKA_AGENT_PUBLISHABLE_KEY` and the separate `karka_kili_session` migration. No changes to these are required for NPC voice.

### Account setup for turn-based Kili

Use the same Auth project as the gateway. Set `VITE_SUPABASE_SYNC_ENABLED=true`, `VITE_SUPABASE_URL` to the project's HTTPS URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to its public publishable key in the Vercel Production build. Only a publishable key can be used here. Set the matching `KARKA_AGENT_PUBLISHABLE_KEY` on the server. Confirm email sign-in, the site URL and allowed redirects include the canonical application origin. A verified, non-anonymous session is required for online Kili. Keep cloud save transfers user initiated.

Verify the account RPC from `20261227113423_karka_kili_session.sql` on the Auth project. With a signed-in test account use only `kiliStatus` for free verification. It should report 0–3 remaining starts. Opening an online topic with sharing enabled can immediately consume a session and trigger paid audio. Test the fourth-start denial only with mocks or an isolated database. A single recording does not opt the user into ongoing sharing.

The Vite build compiles only boolean UI capabilities for calls and speech-only mode. Rebuild when changing the server mode. Cloud sign-in alone must not offer Live Conversation. The speech-only build keeps local meanings and phrase practice, with machine translation and document scanning paused. Server admission is independent of these display choices.

Run `node scripts/test-lesson-ui.mjs` for the offline hosted-account UI fixture. The metered client, gateway and Edge tests in `tests/lesson-voice-paths.test.ts` cover ordinary and story assessment and turn-based Kili in all ten courses. The [model catalog](https://api.sarvam.ai/v2/models) is a free, keyless check. KARKA uses the [supported V1 chat endpoint](https://docs.sarvam.ai/api/token-factory/chat-completions) for 105B, [REST language tags](https://docs.sarvam.ai/api/getting-started/supported-languages) including `od-IN`, and [Bulbul v4 Flash speaker IDs](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices).

## Order and acceptance

1. Stage the reviewed server changes with Vercel's mode unset. With hosting approval, deploy the updated `tea` Edge Function to the verified project. Preserve `verify_jwt = false` on this one server route and enforce the private header for every request. Verify unauthenticated access returns 401.
2. With the server secrets provisioned, use the authenticated private health action from a trusted server. Its response must indicate protocol `voice-v1` and readiness. No provider request is made. The readiness RPC only checks whether the service role can reserve and at least 3.9 credits remain. A check never reserves credits or guarantees a future grant.
3. Only after approval to open public paid traffic, activate the mode in Vercel Production and deploy the matching revision once. A Git-linked push may already trigger the deployment. Check that the new revision serves the expected domain.
4. Run the following from a terminal with Node 24 to check the public route without sending audio or calling Sarvam.

```sh
node scripts/check-lesson-health.mjs
```

A green response checks the server configuration and database path. Sarvam does not validate the key on this probe. A paid end-to-end call still requires approval. Public traffic can spend immediately on activation. In an existing browser tab, use **Settings → Retry voice** if offline mode was manually chosen.

To roll back, disable the Edge mode first to stop paid dispatch, remove the Vercel mode, redeploy the locked revision and verify the same check reports a pause. Preserve the database, reservations and saves. Do not restore a legacy unmetered function.

For local development, use `pnpm dev` for offline practice. The explicitly paid-capable `pnpm dev:voice` requires operator approval, the new mode, the new lesson key and both shared budget settings in the ignored server environment. It generates its own gateway token. The automated tests need no keys or live services.
