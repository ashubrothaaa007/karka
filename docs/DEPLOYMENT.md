# Deployment and local hosting

[Play KARKA](https://karka-roan.vercel.app/) · [Public source](https://github.com/ashubrothaaa007/karka)

The public release uses `https://karka-roan.vercel.app` as its sole voice origin. The browser stores guest saves locally. Production uses the private `tea` function, with a fixed window of 30 gateway requests per IP per minute. The optional account controls remain off until email redirect URLs and a two-account sign-in flow are verified.

KARKA runs as a guest without sign-in or a database. The HTTPS app and `/api/tea` run on Vercel. A Supabase Edge Function handles live speech. The optional progress table and Auth configuration are separate from guest access.

## Check the candidate locally

On Node.js 24 with the pnpm version in `package.json`, run these commands from the project root.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
node scripts/check-release.mjs
```

The release check scans Git-visible project files and `dist` for suspicious filenames, credential patterns, server-only markers, loopback URLs and missing Docker inputs. It reports filenames and rule names without printing matches. It skips ignored private files. It allows the Supabase Auth package’s own generic GoTrue development default in its lazy chunk. KARKA passes the configured project URL to `createClient`. Review the network destinations in staging as well. A pattern scan cannot prove the absence of all secrets.

The tests in `tests/gateway.test.ts` exercise the installed firewall SDK and the private handler with local request fixtures. The test suite makes no live Sarvam calls. See [voice setup](API_INTEGRATION.md) for separate local voice testing. The local Vite gateway and static Docker server run independently of the Vercel API route.

## Reproduce the deployment

For an existing installation, keep the linked project and use a protected preview. Keep production credentials out of preview environments. Confirm the GitHub account and Vercel scope before linking `main`.

1. Use a Vercel project rooted at this directory with the Vite preset and Node.js 24 or newer. Keep `vercel.json` and the root `api` directory together. The pinned pnpm install and build produce `dist`. Vercel separately serves [the Node.js function](https://vercel.com/docs/functions/runtimes/node-js) in `api/tea.ts` at `/api/tea`. A static upload of `dist` supports offline practice only. The app uses a single entry point, in-memory screens and the optional `?classic=1` query string. No path rewrite is needed. Vite’s hashed assets are immutable for one year. Audio files with stable names revalidate after one hour.
2. Assign one canonical HTTPS origin to the environment. Set `KARKA_APP_ORIGIN` to that exact origin with no trailing slash or path. Configure aliases to redirect to it before the app starts. Set `KARKA_SUPABASE_PROJECT_REF` to the 20-character lowercase project reference for the intended hosted Supabase project. The gateway constructs its fixed HTTPS endpoint from this reference. It never takes an endpoint from the player.
3. Generate a private, random 32-byte value encoded as 64 hexadecimal characters with a password manager. Store it under `KARKA_GATEWAY_TOKEN` as a [Vercel server secret](https://vercel.com/docs/environment-variables) and a matching [Supabase Edge Function secret](https://supabase.com/docs/guides/functions/secrets). Set `SARVAM_API_KEY` only on Supabase. Keep production secrets out of previews, version control, build logs and every `VITE_` variable. Restrict secret access to trusted contributors and builds.
4. Publish the `tea` function from `supabase/functions/tea` to the intended Supabase project, separately from any database migration. Preserve `[functions.tea]` in `supabase/config.toml`. The [platform JWT check](https://supabase.com/docs/guides/functions/auth-headers) is disabled specifically for this private server-to-server route. The handler verifies its own gateway token on **every** request, including health checks. A missing or incorrect token must return 401. The browser never calls the Edge Function directly.
5. In Vercel Firewall, configure a [Rate Limiting SDK rule](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting-sdk). Select `@vercel/firewall` as the first condition, with ID `karka-voice`. A starting budget is **30 requests per client IP per 60 seconds**, using a fixed window with HTTP 429 when exceeded. Do not add a path condition for the game route to this SDK rule. Apply the rule in the approved environment and verify enforcement before allowing public spending. For a protected staging environment, follow Vercel’s SDK preview instructions. Keep preview credentials server-side.
6. Check that the deployed function runs with `NODE_ENV=production`. The gateway deliberately refuses live requests when the SDK would skip enforcement. A missing rule, unavailable firewall, missing address or bad credentials must leave text practice available without an AI score.
7. For optional account sync only, follow [the independent database setup](DATABASE.md). Review the migration and owner-only RLS policies first. After explicit database approval, verify them with two separate test accounts and a signed-out browser. Allow only the intended HTTPS Auth return origins. Then configure the public `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_SYNC_ENABLED` and, if enabled, `VITE_SUPABASE_GOOGLE`. Rebuild when these values change. Guests and live speech require none of these browser settings.

With the Supabase CLI authenticated, deploy only the reviewed function. The local token and hosted credentials are independent.

```sh
supabase functions deploy tea --project-ref YOUR_PROJECT_REF --no-verify-jwt --use-api
```

For Git deployments, import the repository from Vercel, confirm the GitHub app can read it and select `main` as the production branch. For a manual release with the Vercel CLI, run `vercel link` at the repository root, confirm the workspace and project, then use `vercel deploy --prod --dry` and `vercel deploy --prod`. Inspect the build logs, the assigned production domain and the live behavior below. A CLI release alone does not enable automatic deployments.

### Boundaries and limits

The browser sends same-origin POST requests with `x-karka-client: lesson`. The gateway passes the selected `x-karka-target` for WAV requests and validates course IDs. Verify both gateways with the ten configured destinations. The gateway checks the canonical HTTPS origin and host, rejects cross-site requests, exposes no CORS grant and strips caller credentials before forwarding. It accepts JSON up to 12,000 bytes, a consented PNG, JPEG or simple one-page PDF up to 2 MiB, or mono 16 kHz PCM WAV up to 480,044 bytes. It checks streamed bytes independently of declared length. The private handler validates each action and audio format. The gateway cancels requests after 28 seconds, rejects upstream redirects and malformed responses, and returns only known fields or generic errors with caching disabled.

The quota also counts health probes. [Vercel’s published limits](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) currently allow one rate rule on Hobby, within three custom rules, using fixed windows. Counters are regional. A shared campus network may share one IP bucket. The Edge Function also caps each worker at 45 requests per minute across guests. Neither layer supplies a project-wide spending cap. Configure provider budget controls, usage monitoring and alerts before public access. A guest can call the public endpoint without an account. Origin checks alone cannot authenticate arbitrary non-browser clients.

### Language tools

Deploy the backward-compatible Edge handler before releasing the frontend. Keep the public origin fixed to the intended production URL. Preview domains should fail closed for live API calls. Verify the preview build, navigation and scripted practice there. Check the canonical gateway separately. Do not add the preview origin to production credentials.

Translation and Scan & Learn use the same gateway and provider account. Check access to Mayura, Document AI and the tutor with a non-sensitive sample. Document jobs use a signed, language-bound ticket that expires in ten minutes. Polling also consumes rate-limit capacity. See the [request contracts](API_INTEGRATION.md). The existing snapshot format accommodates language-specific progress and phrases without a new migration.

### Staging checks before publication

- Verify the canonical origin opens in a private browser without a Vercel login or KARKA account. Keep deployment protection on private previews. Confirm the intended judge URL is publicly accessible only after release approval.
- Confirm the health POST returns `ready: true` and no private headers or credentials. This checks routing and configuration only. Validate actual speech separately with approval for provider usage. Verify a cross-origin POST is rejected, malformed input gets a safe error and repeated health probes trigger 429.
- Check browser network traffic for unexpected loopback requests, provider calls outside the gateway or privileged keys. Preview the published asset list and check that source, sensitive files and private references are absent. `.vercelignore` restricts CLI uploads. Check the dry run includes the `api`, `public` and `src` trees and the three shared contract and mission files. Keep secrets out of Git independently.
- Use a top-level [secure browser context](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) on HTTPS. The response policy permits a first-party microphone and blocks embedding. Test real microphones, playback, silence, cancellation, browser permission denial and typed recovery on current Android Chrome and iOS Safari as well as desktop browsers. A browser emulation cannot validate hardware permissions or mobile GPU performance.
- Verify guest saves persist across refresh on the canonical origin. Guest storage belongs to the browser profile. Use separate profiles on shared devices. If sync is enabled, verify the Auth redirect and cross-account isolation independently. The local rollback test uses a stand-in for Auth.
- If AI traffic must stop, disable the server-side gateway secret on Supabase, then rotate the matching secret on both services. Leave the static practice route available. Roll back a faulty frontend using a previously verified deployment. Treat database rollback as a separate reviewed operation.

## Offline practice with Docker

Start Docker with Linux containers and Compose. In the project root, run the following command.

```sh
docker compose up --build
```

Open [KARKA](http://localhost:8080) and enter as a guest. The [health check](http://localhost:8080/health) returns `ok` when the local web server is reachable. Use `docker compose ps` to inspect the container’s health. To finish, press Ctrl+C and run `docker compose down`.

The first build needs internet access for the public Node and Nginx images, pnpm and locked packages. The running game serves bundled assets on the IPv4 loopback interface. If localhost resolves only to IPv6, use [127.0.0.1](http://127.0.0.1:8080). Stay on the same browser origin to retain guest progress.

If another service occupies port 8080, an alternate loopback port can be used for one session.

```sh
docker compose build demo
docker compose run --rm -p 127.0.0.1:18080:8080 demo
```

Open [the alternate address](http://127.0.0.1:18080). The health check moves to [the same port](http://127.0.0.1:18080/health).

## Scope and privacy

The demo runs without accounts, API keys, database access or chargeable AI calls. The health check measures static server availability only. Live voice, translation, document processing and cloud sync are unavailable in this container. For local Sarvam testing, follow the [live development instructions](../README.md).

The build copies the browser code and the shared dialogue modules into a temporary Node stage. Only the bundled app and server configuration enter the final Nginx image. The service runs without elevated privileges on a read-only filesystem with temporary storage in `/tmp`. The build context uses an explicit file list in `.dockerignore`. Add new client source files to that list as the project grows. Keep local secrets, private material and gateway code excluded.

This Compose configuration is for local development. It does not run the Vercel Function or configure Supabase.
