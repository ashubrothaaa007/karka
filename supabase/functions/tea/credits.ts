// Server only. All processes spend against ONE designated durable database.
// The caller never supplies a ledger, a reservation id or a price over HTTP.
export type Product = 'chat'|'stt'|'tts'|'translate'|'document'|'prism'|'embeddings'|'dictate'|'agent'|'studio'|'cowork'
export type Reserve = (product: Product, micros: number, signal?: AbortSignal) => Promise<boolean>
type Env = Record<string,string|undefined>

// Use a different authentication header from the unmetered legacy Edge.
export const speechMode = 'voice-v1'
export const speechHeader = 'x-karka-metered-token'
const speechActions = new Set(['health', 'assistance', 'transcribe', 'speak', 'tip',
  'reply', 'conversation', 'kiliStatus', 'kili', 'kiliEnd'])
// Language tools are a separate, versioned opt-in on both servers.
export const languageToolsMode = 'translate-scan-v1'
export const languageToolsHeader = 'x-karka-language-tools'
const toolActions = new Set(['translate', 'upload', 'scan', 'study'])
// Only the upgraded production gateway can request these extra operations.
// A legacy gateway (including one with translate-scan-v1) never sends this header.
export const assistanceMode = 'assist-v1'
export const assistanceHeader = 'x-karka-assistance'
const assistanceActions = new Set(['retryHint', 'relatedPhrases', 'dictate'])
export function speechAction(action: string, tools = false, assist = false) {
  return speechActions.has(action)
    || (tools && (toolActions.has(action) || (assist && assistanceActions.has(action))))
}
const chatDeadline = Date.parse('2027-01-01T00:00:00+05:30')

export function speechPricingCurrent() { return Date.now() < chatDeadline }

export function ledgerConfigured(env: Env) {
  return /^[a-z0-9]{20}$/.test(env.KARKA_BUDGET_PROJECT_REF ?? '')
    && /^sb_secret_[\w-]{16,200}$/.test(env.KARKA_BUDGET_SERVICE_KEY ?? '')
}

// No reservation or provider request. This service-only probe discloses no
// balance. A green check never replaces the atomic grant for each dispatch.
export async function speechReady(env: Env, signal: AbortSignal, transport: typeof fetch = fetch) {
  if (!ledgerConfigured(env) || signal.aborted || !speechPricingCurrent()) return false
  const timeout = AbortSignal.timeout(3500)
  try {
    const url = 'https://' + env.KARKA_BUDGET_PROJECT_REF + '.supabase.co/rest/v1/rpc/karka_lesson_ready'
    const response = await transport(url, {
      method: 'POST', redirect: 'error', cache: 'no-store', credentials: 'omit',
      headers: { apikey: env.KARKA_BUDGET_SERVICE_KEY!, 'content-type': 'application/json' },
      body: '{}', signal: AbortSignal.any([signal, timeout]),
    })
    return response.status === 200 && !response.redirected && await response.json() === true
      && !signal.aborted && !timeout.aborted && speechPricingCurrent()
  } catch { return false }
}

export function creditLedger(env: Env, transport: typeof fetch = fetch): Reserve {
  if (!ledgerConfigured(env)) return async () => false
  const ref = env.KARKA_BUDGET_PROJECT_REF!
  const key = env.KARKA_BUDGET_SERVICE_KEY!
  return async (product, micros, signal) => {
    // Never accept a user token, public client key, custom URL or local
    // per-worker fallback. Fail closed on an uncertain commit. Never retry.
    if (!Number.isSafeInteger(micros) || micros < 1 || micros > 1_000_000_000 || signal?.aborted) return false
    // The introductory 105B rate expires at year end. Use the earlier India boundary.
    if (product === 'chat' && !speechPricingCurrent()) return false
    try {
      const timeout = AbortSignal.timeout(4000)
      const response = await transport('https://' + ref + '.supabase.co/rest/v1/rpc/karka_reserve_credits', {
        method:'POST', redirect:'error', cache:'no-store', credentials:'omit',
        signal:signal ? AbortSignal.any([signal,timeout]) : timeout,
        headers:{ apikey:key, 'content-type':'application/json' },
        body:JSON.stringify({ p_request:crypto.randomUUID(), p_product:product, p_micros:micros }),
      })
      return response.status === 200 && !response.redirected && await response.json() === true
        && !timeout.aborted && !signal?.aborted && (product !== 'chat' || speechPricingCurrent())
    } catch { return false }
  }
}

// Worst-case prices for a single outbound request, in millionths of a credit.
// Bounds are server-owned, including cached assistance misses and subrequests.
// See docs/SARVAM_BUDGET.md. New paths and models are denied until reviewed.
export async function admitLesson(reserve: Reserve | undefined, path: string, body: FormData | object | undefined,
  signal: AbortSignal) {
  if (signal.aborted) return false
  // A verified ticket authorizes polling a job already charged at submission.
  if (!body) return /^doc-ai\/v1\/job\/[\w-]{8,120}\/(status|results)$/.test(path)
  if (!reserve) return false
  if (body instanceof FormData) {
    const file = body.get('file')
    if (!file || typeof file === 'string' || body.getAll('file').length !== 1) return false
    if (path === 'doc-ai/v1/job/parse') return reserve('document', 10_000_000, signal)
    if (file.type !== 'audio/wav' || file.size > 44 + 15 * 32_000) return false
    if (path === 'speech-to-text' && body.get('model') === 'saaras:v4') return reserve('stt', 500_000, signal)
    if (path === 'v2/dictate' && body.get('model') === 'dictate-v1') return reserve('dictate', 500_000, signal)
    return false
  }
  const {model, text, input, max_tokens, questions} = body as Record<string,unknown>
  switch (path) {
    case 'text-to-speech':
      return model === 'bulbul:v4-flash' && typeof text === 'string' && text.length <= 260
        && reserve('tts', 2_000_000, signal)
    case 'translate':
      return model === 'mayura:v1' && typeof input === 'string' && input.length <= 900
        && reserve('translate', 2_000_000, signal)
    case 'v1/chat/completions':
      return model === 'sarvam-105b'
        && typeof max_tokens === 'number' && Number.isInteger(max_tokens) && max_tokens > 0 && max_tokens <= 2000
        && reserve('chat', 1_400_000, signal)
    case 'v2/systemone':
      return model === 'sarvam-prism' && !!questions && typeof questions === 'object'
        && Object.keys(questions).length === 1 && reserve('prism', 140_000, signal)
    case 'v2/embeddings':
      return model === 'embeddinggemma-2' && Array.isArray(input) && input.length > 0 && input.length <= 26
        && input.every(item => typeof item === 'string' && item.length <= 1000)
        && reserve('embeddings', 500_000, signal)
    default: return false
  }
}
