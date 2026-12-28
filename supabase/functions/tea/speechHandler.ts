import { creditLedger, languageToolsMode, ledgerConfigured, speechReady } from './credits.ts'
import { createHandler } from './server.ts'

// The metered handler never reads old lesson credentials or legacy feature flags.
export function createSpeechHandler(env: Record<string, string | undefined>, transport: typeof fetch = fetch) {
  const token = env.KARKA_LESSON_GATEWAY_TOKEN ?? ''
  const key = env.KARKA_LESSON_API_KEY?.trim()
  return createHandler({
    gatewayToken: /^[A-Za-z0-9_-]{43,128}$/.test(token) ? token : undefined,
    apiKey: ledgerConfigured(env) && key && !/\s/.test(key) ? key : undefined,
    request: transport,
    speechProbe: signal => speechReady(env, signal, transport),
    languageTools: env.KARKA_LANGUAGE_TOOLS === languageToolsMode,
    reserve: creditLedger(env, transport),
  })
}
