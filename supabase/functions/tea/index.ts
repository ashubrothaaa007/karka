import { creditLedger, ledgerConfigured } from './credits.ts'
import { paidLessonsReleased } from './release.ts'
import { createHandler } from './server.ts'

const budget = {
  KARKA_BUDGET_PROJECT_REF: Deno.env.get('KARKA_BUDGET_PROJECT_REF'),
  KARKA_BUDGET_SERVICE_KEY: Deno.env.get('KARKA_BUDGET_SERVICE_KEY'),
}
Deno.serve(createHandler({
  apiKey: paidLessonsReleased && ledgerConfigured(budget) ? Deno.env.get('SARVAM_API_KEY') : undefined,
  reserve: creditLedger(budget),
  gatewayToken: Deno.env.get('KARKA_GATEWAY_TOKEN'),
  features: {
    prism: Deno.env.get('KARKA_PRISM_ENABLED') === 'true',
    embeddings: Deno.env.get('KARKA_EMBEDDINGS_ENABLED') === 'true',
    dictate: Deno.env.get('KARKA_DICTATE_ENABLED') === 'true',
  },
}))
