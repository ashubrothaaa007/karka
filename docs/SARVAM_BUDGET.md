# KARKA spending limit

**Production hold.** The [release flags](../supabase/functions/tea/release.ts) keep the full paid bundle disabled. The [lesson voice release](LESSON_VOICE.md) independently requires a matching Edge and a read-only readiness RPC. Replace compromised provider credentials and verify the shared ledger before a separate release enables paid requests.

**One cumulative allowance of 1,000 credits** covers all users, lessons, Kili calls and authoring jobs routed through this code. There is no calendar reset, allowance per product, automatic refund or top-up. The migration is local and was tested in isolated PostgreSQL. No hosted ledger has been activated. A missing authority blocks spending.

## How admission works

The [server gate](../supabase/functions/tea/credits.ts) submits a fresh random UUID, a product name and an integer upper bound to the [database function](../supabase/migrations/20261227143040_karka_sarvam_credits.sql). Each credit is 1,000,000 microcredits. A row lock serialises every admission. The reservation, unique request ID and counter update commit together. The 1,000,000,000 microcredit check also applies to the last concurrent request. An approved ID can never be used twice. The database stores no user identity or lesson content in the spending ledger.

Only a successful HTTP 200 with the JSON boolean true allows dispatch. Missing or malformed settings, redirects, timeouts, duplicate IDs, unknown operations and denied reservations block dispatch. The browser cannot choose prices, call the protected function as an ordinary user, or supply a destination. The service role may invoke the function but has no direct grants on either table. Keep the private schema outside PostgREST's exposed schemas.

A grant permanently reserves the full bound, even if the operation fails, disconnects or consumes less. This intentionally stops early. Reserved amounts are **not** measured provider charges. Do not release uncertain reservations or retry automatically. The account quota runs first on Kili requests so refused or repeated session starts cannot drain funds. A later budget failure can therefore consume an admitted session or the one-shot pilot marker. Fresh consent and the three-session daily limit remain independent.

## Current pricing assumptions

The speech bounds were checked against pay-as-you-go rates on 28 December 2026. [Sarvam pricing](https://www.sarvam.ai/api-pricing) equates one credit to ₹1 before GST. The [model rates](https://docs.sarvam.ai/api/getting-started/pricing) and [request limits](https://docs.sarvam.ai/api/getting-started/rate-limits) govern the checks at the actual outbound call. Each new paid subrequest needs its own admission.

| Integration | Credits reserved | Bound used |
| --- | ---: | --- |
| Saaras transcription | 0.50 | ₹0.49 per minute billed per second. A validated 15-second clip at the base rate costs ₹0.1225. KARKA reserves more than a full minute. |
| Dictate clip | 0.50 | One minute including silence, validated 15-second PCM input |
| Bulbul v4 Flash | 2 | ₹2 per 1,000 characters billed by character. The 260 input units cost at most ₹0.52 at that rate. The reservation covers 1,000 characters. |
| Mayura translation | 2 | One block of 1,000 characters, at most 900 input units |
| [105B](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b) including Kili, lesson feedback and study | 1.40 | ₹10 uncached input, ₹0.25 cached input and ₹25 output per million tokens. Allowing 131,072 uncached input plus 2,000 output tokens gives ₹1.36072, above the cost at the catalog's 128,000 combined limit. Reasoning counts as output. |
| [Prism](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) | 0.14 | One question, 32,768 tokens at 4 per million |
| [EmbeddingGemma](https://docs.sarvam.ai/api/token-factory/models/embeddinggemma-2) | 0.50 | At most 26 short course strings, capped at 1,000 UTF-16 units each. Provider limit 8,192 tokens per string at 2 per million. |
| Document AI Parse | 10 | Full 20-page API ceiling at 0.50 per page, even for a single image. Ticket-authenticated status and result reads are covered by the original submission. |
| [Voice Agents](https://docs.sarvam.ai/voice-agents/pricing) | 3.50 pilot or 7 normal | One or two started minutes, one reservation before signing a [single-use browser URL](https://docs.sarvam.ai/voice-agents/deploy/sdks/web). No telephony or paid simulations. |
| [Studio](AUTHORING.md) | 40 | One target, validated 20–50 second mono WAV and reviewed preset only. One submission covers create, upload and start. |
| Cowork | Blocked | No verified maximum for a run. Offline preparation remains available. |

## Release prerequisites

1. Keep all billable entry points stopped until one persistent authority is available to **every** worker. Account for any earlier KARKA commitments before enabling spend. The SQL starts at zero. If an opening debit is needed, use a reviewed service-only reservation with a stable unique ID per historical total and verify it once. Never initialise a second ledger or restore an older counter while operations can still dispatch.
2. After separate approval, review the migration against the intended project's roles and exposed schemas. Verify in an isolated environment that anonymous and signed-in browser clients cannot call the spending RPC and that a service-only request can. Verify authenticated session quota separately. No hosted migration, deployment or role change was performed here.
3. Set the same private `KARKA_BUDGET_PROJECT_REF` and `KARKA_BUDGET_SERVICE_KEY` in the trusted issuer, Edge and authoring environments. The ref must identify one designated Supabase project. Use its modern secret key via the server's secret store only. Local runners can load them from Git-ignored `supabase/functions/.env`. Never use Vite variables, public keys, learner tokens, command-line values or browser storage for these settings. The isolated test database cannot authorise real spend.
4. Verify actual rates, product bounds, recording policy, consent and provider-enforced charged duration including hang-up. Only after verification may the operator declare `KARKA_AGENT_BILLING_BOUND` as `v3-120s` for normal play or `v3-45s` for the isolated pilot. This declaration is a deployment check, not a remote duration control. The current two-minute setting does not meet the pilot ceiling. The 40-second pilot and 120-second gameplay timers still stop the browser independently. See [pilot setup](VOICE_AGENTS.md).
5. Recheck prices when tariffs, versions, plan or models change. The cap depends on correct upper bounds. [Sarvam's billing FAQ](https://docs.sarvam.ai/api/platform/faq) describes one organisation balance. Dashboard activity, direct key use, older servers and other clients can spend outside KARKA. Restrict access to trusted, updated servers. Reconcile provider usage against the ledger before any approved paid test or release.
6. Roll back by stopping outbound workers, signing and job submission. Do not roll back the ledger or re-enable an older unguarded runtime. Reconcile in-flight work, retain reservations and verify the total after restore. Require new approval for any paid test.

## Offline verification

The running local KARKA Supabase project already contained the quota and credit migrations. Authenticated status reached the quota RPC through PostgREST. A rollback-only SQL check exercised the authenticated and service roles on that database. It counted a repeat turn once, denied a fourth mixed-mode session, refused duplicate and excessive reservations, admitted exactly 1,000 credits and rejected the next microcredit. After rollback the local ledger and usage tables were empty and the pilot still had three sessions. No provider charge, hosted migration or production budget authority was involved.

Run `node scripts/test-sarvam-credits.mjs` and `node scripts/test-kili-quota.mjs` with the cached PostgreSQL 16 image. Both use isolated, disposable containers without network access or host database connections. The budget suite checks grants, replay, restart persistence, exact exhaustion and eleven competing connections. Unit tests in [sarvam-budget.test.ts](../tests/sarvam-budget.test.ts), [voice-agent.test.ts](../tests/voice-agent.test.ts) and [authoring.test.ts](../tests/authoring.test.ts) use simulated transports. Production service credentials, the hosted REST gateway and live billing have not been tested.
