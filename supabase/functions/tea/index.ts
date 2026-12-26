import { createHandler } from './server.ts'

Deno.serve(createHandler({
  apiKey: Deno.env.get('SARVAM_API_KEY'),
  gatewayToken: Deno.env.get('KARKA_GATEWAY_TOKEN'),
}))
