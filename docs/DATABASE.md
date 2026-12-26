# Optional progress sync

A guest can play and keep local progress without a Supabase account. Voice uses the existing private Edge Function gateway independently of the optional database. Connecting a Supabase client never sends Sarvam keys or gateway tokens to the browser.

Both cities fit the existing version-1 JSON snapshot. The client upgrades a single-language save as Malayalam, stores inactive course records under `parked`, and shares one wallet per player. No new SQL or changes to deployed data are needed for the two-language update. The original migration remains available for a new installation.

## Enabling another project

1. Review `supabase/migrations/20261226074701_karka_progress.sql` and apply it to a disposable development project. Run `supabase link --project-ref YOUR_PROJECT_REF` and inspect `supabase db push --linked --dry-run` before running `supabase db push --linked`. On an existing database, check its migration history first.
2. Enable email/password sign-in and add the local app origin to the Auth redirect allowlist. Optionally configure Google in Supabase Auth. Keep OAuth client secrets in the provider dashboard.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the ignored local development environment. Use a browser-safe key beginning with `sb_publishable_`. Once Auth and the migration are ready, set `VITE_SUPABASE_SYNC_ENABLED=true`. Optionally set `VITE_SUPABASE_GOOGLE=true`. Restart Vite. When the public configuration is absent, Progress runs locally and hides account controls.
4. In Progress, create an account or sign in. After an email or Google redirect, return to Progress in the original browser to finish the PKCE flow. Use **Save to cloud** to copy guest progress to the signed-in account. On another device sign in, check the cloud XP, mission count and timestamp, then use **Restore**.

## What sync includes

Auth owns identity. The app stores a single versioned snapshot per signed-in user. The bundled lesson and mission text stays in source, separate from learner data. A save includes the player name, settings, mission steps, XP, coins, purchases, vocabulary, practice activity, and up to 500 recent conversation entries with learner text, feedback and scores. Recordings are never part of the save. The browser stores guest progress locally, including after sign-out.

Sync is manual. Saving and restoring require confirmation, replace the destination copy, and never add progress totals together. The cloud snapshot keeps as many recent replies as fit within the database size limit. A notice before upload lists how many replies will transfer when older responses stay on the current device. Restore preserves the device’s selected destination, current avatar position, graphics and voice setting. The client checks the snapshot version and game shape before restoring, including upgrading older saves. A revision check prevents a stale upload from overwriting a newer cloud save. Refresh to inspect the newer save before choosing which copy to keep.

**Clear history** removes replies and feedback for the active language on the current browser. Use **Save to cloud** again to replace an older cloud copy. Clearing the history removes its score chart and recent reply counts while keeping XP, coins, mission completion and aggregate activity.

## Database verification

The migration enables row level security and grants signed-in users read, insert and restricted update access to their own row. The owner key references `auth.users` and deletion cascades when an account is removed. Player XP is a local learning aid. It is unsuitable for ranking or financial value because each player can edit their own save.

Run `psql -f tests/progress-rls.sql` from the repository root only against a new disposable PostgreSQL database with permission to create test roles. The test builds a small stand-in for Auth, loads the local migration and rolls back. It covers owner reads and writes, anonymous privilege checks, cross-user read and write isolation, spoofed ownership and malformed snapshots. It does not exercise a hosted auth provider.
