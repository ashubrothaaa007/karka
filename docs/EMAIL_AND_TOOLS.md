# Email first, then Kili

This update targets KARKA revision `3a7755a`. Applying it changes local files only. It requires no new API keys or database migrations.

## Account setup

* In a cloud build, the first screen asks for one email address. Supabase verifies the code before new players see the name field. Existing verified sessions continue, including sessions created earlier with Google. Signing out on this device returns to the email screen. The game has no Google or password button.
* Keep email authentication, signup and verification enabled for new players. In karkan → Authentication → URL Configuration the saved Site URL is `https://karka-roan.vercel.app`. The single allowed redirect is `https://karka-roan.vercel.app/`. These values match the app. Neither needs a localhost entry or a wildcard. The client requests the exact root, without query strings or fragments. A previously issued link that points to localhost or reports an expired code should be discarded.
* The 28 December 2026 release check found a saved Gmail [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) host and sender. Both Confirm sign up and Magic link or OTP include the [numeric code](https://supabase.com/docs/guides/auth/auth-email-passwordless) and a confirmation link. The example below shows the code portion. No email was sent during verification. Check delivery to new and returning addresses separately with permission.
* Practise offline opens the unclaimed local game without requesting a name or sending an email. Once an import is claimed, offline practice uses a separate device slot. Sign in with email in Settings returns to the sign-in screen. Voice retries and language tools stay paused in this mode. Local files and shared device features are accessible to people using the same browser profile.
* In Vercel Production keep `VITE_SUPABASE_SYNC_ENABLED=true`, the existing `VITE_SUPABASE_URL` for karkan and its matching `VITE_SUPABASE_PUBLISHABLE_KEY`. No private keys belong in browser variables. A standalone build without cloud sync retains offline practice.

```html
<h2>Your KARKA sign-in code</h2>
<p>Enter this code on the screen where you started KARKA.</p>
<p style="font-size:28px;letter-spacing:4px"><strong>{{ .Token }}</strong></p>
<p>If you did not request this, ignore this message. Do not share the code.</p>
```

* Progress → Cloud saves keeps manual save and restore. Settings → Account shows the email and device sign-out. Game progress is scoped by account ID in browser storage. An earlier browser save can be copied once with explicit consent, without removing the original. Device storage is not encrypted and cannot prove who created an old guest save. Existing device-only features such as the classic lesson and learning diary are local. Sign-in is not a security boundary for local files or a substitute for server auth or RLS.

## Language tools

The earlier speech-only release intentionally withheld translation and scanning even for signed-in users. To make them available **after release approval**, deploy the updated Supabase `tea` function and matching Vercel frontend and gateway. Keep `KARKA_LESSON_MODE=voice-v1` on the existing gateway/build. Set this additional server setting in **both** Supabase Edge Function Secrets and Vercel Production environment variables. Redeploy the matching Vercel revision after configuration.

```dotenv
KARKA_LANGUAGE_TOOLS=translate-scan-v1
```

The gateway uses the existing `KARKA_SUPABASE_PROJECT_REF` and `KARKA_AGENT_PUBLISHABLE_KEY` to check a verified, non-anonymous email with Supabase Auth for every metered tool action, including scan polling. This also applies to a metered local runner. The account token stays out of Edge and Sarvam requests. Kili translations also pass the existing consent and quota checks. Document polling tickets are short-lived bearer capabilities scoped to a course. Keep them private.

Verify the existing ledger, firewall, Document AI and Mayura prices and account access privately before allowing real users to spend. Do not reset the ledger. A non-billable health response should have both `ready: true` and `languageTools: true` from the normal same-origin KARKA client. Health alone cannot guarantee a sufficient scan balance or successful provider output. If the flag is missing from either server, the tools stay paused. Remove it at the Edge to pause these actions immediately, then remove it in Vercel and redeploy. Keep the voice health check and existing price expiry intact.

The shared 1,000-credit cap and three Kili sessions per verified account per IST day are unchanged. Translations reserve 2 credits, a one-page upload reserves 10 and optional study generation reserves 1.4, each before dispatch. These conservative software limits are separate from provider invoices. Polling a scan uses its signed ticket. Explicit upload consent is still required. Calls through the gateway retain firewall and server-side spending checks. Real-time Voice Agents stay disabled.

## Retry hints, related phrases and dictation

Keep the metered voice and language tools configuration above. Deploy the compatible `tea` function first. Set `KARKA_ASSISTANCE_MODE=assist-v1` on **Vercel Production** and deploy the matching gateway and client. The gateway sets the assistance header itself. The Edge function checks the metered gateway token, both language tools settings, the assistance header and the pricing cutoff. The three legacy switches do not control this release.

Check the non-billable `assistance` action for `prism`, `embeddings` and `dictate`. These flags report server readiness. Each billable request still needs a verified account and a successful reservation from the same global ledger. A retry hint reserves 0.14 credits, a related-phrase search 0.50 and a dictated note 0.50. Hints and related phrases use course material. Dictate requires explicit permission to send a recording of at most 15 seconds.

To pause these three tools only, remove `KARKA_ASSISTANCE_MODE` from Vercel Production and redeploy. Confirm that all three flags are false and that voice and translation health remain unchanged.

## Production checklist

* Both production servers list `KARKA_LANGUAGE_TOOLS`. Verify the protected Vercel value through the end-to-end health check after deployment. Keep the existing lesson credentials and shared karkan ledger. No schema, balance, Google provider or password provider changes are required.
* [Formal translation](https://www.sarvam.ai/api-pricing) costs ₹2 per 1,000 characters and [Document AI Parse](https://docs.sarvam.ai/doc-ai/resources/pricing) costs ₹0.50 per page on pay-as-you-go at the date of review. Product access and provider quality require separate verification.
* Sarvam's [retention guide](https://docs.sarvam.ai/doc-ai/resources/data-retention) and [FAQ](https://docs.sarvam.ai/doc-ai/resources/faq) specify 45 days by default for uploaded documents and results, with contract-specific enterprise exceptions. The [capabilities endpoint](https://docs.sarvam.ai/api-reference/doc-ai/capabilities) reporting a shorter window covers Split and Classify. KARKA uses Parse. Keep per-file consent and avoid personal documents.
* Keep the existing price cutoff at **1 January 2027, 00:00 IST**. At that time the metered gateway pauses pending price review. Revalidate rates and reservation bounds before any extension.
* After release approval, deploy the updated Edge first, then the matching Vercel build and gateway. Check both health flags, public email delivery, the new and returning player flows, denied unauthenticated access and the existing firewall before opening access. Any billable test needs separate approval.

## Offline verification

Run `pnpm test`, `pnpm run typecheck`, `node scripts/test-lesson-ui.mjs` and a production-style fixture build. For the email check, set the following values only in a disposable test process and build with `pnpm exec vite build`. Run `node scripts/check-release.mjs` and `node scripts/test-email-start.mjs` using Playwright Chromium (optional executable path in `KARKA_TEST_CHROMIUM`). The test serves local files through browser interception, mocks Supabase and blocks unrelated requests. Never publish the fixture build.

```dotenv
KARKA_LESSON_MODE=voice-v1
VITE_SUPABASE_SYNC_ENABLED=true
VITE_SUPABASE_URL=https://offline.invalid
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_offline_fixture
```
