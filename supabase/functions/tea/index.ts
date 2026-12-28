import { creditLedger, ledgerConfigured, speechMode } from './credits.ts'
import { createSpeechHandler } from './speechHandler.ts'
import { paidLessonsReleased } from './release.ts'
import { createHandler } from './server.ts'

const budget = {
  KARKA_BUDGET_PROJECT_REF: Deno.env.get('KARKA_BUDGET_PROJECT_REF'),
  KARKA_BUDGET_SERVICE_KEY: Deno.env.get('KARKA_BUDGET_SERVICE_KEY'),
}
Deno.serve(Deno.env.get('KARKA_LESSON_MODE') === speechMode ? createSpeechHandler({
  ...budget,
  KARKA_LESSON_GATEWAY_TOKEN: Deno.env.get('KARKA_LESSON_GATEWAY_TOKEN'),
  KARKA_LESSON_API_KEY: Deno.env.get('KARKA_LESSON_API_KEY'),
  KARKA_LANGUAGE_TOOLS: Deno.env.get('KARKA_LANGUAGE_TOOLS'),
}) : createHandler({
  apiKey: paidLessonsReleased && ledgerConfigured(budget) ? Deno.env.get('SARVAM_API_KEY') : undefined,
  reserve: creditLedger(budget),
  gatewayToken: Deno.env.get('KARKA_GATEWAY_TOKEN'),
  features: {
    prism: Deno.env.get('KARKA_PRISM_ENABLED') === 'true',
    embeddings: Deno.env.get('KARKA_EMBEDDINGS_ENABLED') === 'true',
    dictate: Deno.env.get('KARKA_DICTATE_ENABLED') === 'true',
  },
}))
