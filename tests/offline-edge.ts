import { createHandler as edge } from '../supabase/functions/tea/server'

// Only provider fixtures receive an in-memory grant. Price checks still run.
export function createHandler(options: Parameters<typeof edge>[0] & {request: typeof fetch}) {
  return edge({...options, reserve:async (_product, micros)=>Number.isSafeInteger(micros) && micros>0})
}
