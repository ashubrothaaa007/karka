# KARKA

Practise Malayalam by ordering a cup of tea in a Kerala tea shop. KARKA gives learners a short conversation to rehearse, with Malayalam script, Romanized pronunciation guides and a choice of English or Tamil translations.

**Demo Mode** runs entirely in the browser. It requires no account, API key or database.

![KARKA welcome screen with a 3D Kerala tea shop, coconut palms and a yellow auto-rickshaw](docs/welcome.png)

## Try the first lesson

1. Choose **Start Learning** to set your translation language, or **Continue as guest** to jump in.
2. Read Biju’s question and practise your answer aloud. Type the Malayalam or Romanized phrase, or select the suggested reply.
3. Order tea, ask for less sugar, check the price and thank Biju. Review a language tip after each answer and retry as needed.
4. Finish the conversation to earn 50 XP. Refresh to resume an unfinished lesson or replay a completed one. Replays keep the same reward.

Drag the tea shop to rotate it. **Settings** includes a still 2D option. The lesson also works when WebGL is unavailable.

## Run locally

Install Node.js 24 and pnpm 12.23.0, then run the following commands.

```sh
git clone https://github.com/ashubrothaaa007/karka.git
cd karka
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. No environment file is needed.

| Command | Purpose |
| --- | --- |
| `pnpm test` | Check accepted replies, input normalization and completion logic with Vitest |
| `pnpm typecheck` | Check the app, tests and Vite configuration with TypeScript |
| `pnpm build` | Run the type check and create production assets in `dist/` |
| `pnpm preview` | Serve the existing production build locally |

## How it works

React 19 and TypeScript handle the lesson and guest preferences. Vite builds the app with Tailwind CSS v4. React Three Fiber renders an original Three.js scene on demand. The scene loads separately so learners can use the lesson without waiting for 3D assets.

| Path | Responsibility |
| --- | --- |
| `src/App.tsx` | Welcome screen, guest entry, settings and fallback view |
| `src/components/` | Conversation, feedback, retries and completion |
| `src/data/` | Dialogue, translations and accepted answers |
| `src/world/` | Tea shop geometry, lighting, camera and drag controls |
| `src/services/` | Browser storage and progress updates |
| `src/styles/` | Tailwind theme and responsive layouts |
| `tests/` | Lesson and progress tests |

## Scope and privacy

The current lesson uses a small set of scripted answers. Some valid variations may be unrecognised. The app does not record audio, assess pronunciation or call any Sarvam products. There is no Supabase integration or cloud sync.

Progress, completion and preferences are stored in this browser under `karka:guest:v1`. Typed replies are discarded. Clearing site data resets the guest journey.

Keep private documents and local environment files out of Git. The root `.env.example` contains comments only. Vite exposes `VITE_` variables to the browser, so keep service credentials on a backend if live services are added.
