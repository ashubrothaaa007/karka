import { creditLedger } from '../../supabase/functions/tea/credits.ts'
import { AuthoringError } from './local.ts'
import type { settings } from './dubbing.ts'

type Product = 'studio' | 'cowork'
export type Reserve = (product: Product, micros: number) => Promise<boolean>

// Confirmed Studio rate for one narrator, no editor or cloning. Round each
// target up to a full minute. A local CLI timeout cannot bound a Cowork run.
export function authoringMicros(product: Product, seconds = 0, options?: ReturnType<typeof settings>) {
  if (product === 'cowork')
    throw new AuthoringError('Cowork runs are disabled until a guaranteed maximum credit charge is verified. Use prepare for offline review.')
  if (product !== 'studio' || !Number.isFinite(seconds) || seconds < 20 || seconds > 50 ||
    !options || options.target_langs.length !== 1 || options.num_speakers !== 1 ||
    options.editor_flow !== false || options.voice_cloning !== false || options.voice_id !== 'ishita')
    throw new AuthoringError('No verified credit ceiling for these dubbing settings.')
  return Math.ceil(seconds / 60) * options.target_langs.length * 40_000_000
}

export async function reserveAuthoring(product: Product, micros: number, reserve?: Reserve) {
  try {
    if (Number.isSafeInteger(micros) && micros > 0 &&
      await (reserve ?? creditLedger(process.env))(product, micros) === true) return
  } catch { /* Never expose provider or ledger details. */ }
  throw new AuthoringError('The shared Sarvam budget could not authorise this job. No provider request was made.')
}
