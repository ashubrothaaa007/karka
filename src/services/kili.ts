import { postVoice, serviceError } from './voice'
import type { KiliSession } from './kiliSession'
import {
  parseKili, validKili, type KiliRequest,
} from '../../supabase/functions/tea/kili'

export async function askKili(request: KiliRequest, signal: AbortSignal, session?: KiliSession) {
  if (!validKili(request)) throw Error('invalid_input')
  const { answer } = await postVoice(request, signal, undefined, session)
  try { return parseKili(answer, request.target) }
  catch { throw serviceError(502, 'invalid_response') }
}

// 16-bit mono PCM levels sampled at playback time. A missing or unsupported
// waveform leaves the normal Kili speaking motion in place.
export function speechEnvelope(url: string) {
  if (!url.startsWith('data:audio/wav;base64,')) return
  const bytes = atob(url.slice(url.indexOf(',')+1))
  const data = new DataView(Uint8Array.from(bytes, c=>c.charCodeAt(0)).buffer)
  if (bytes.length < 44 || bytes.slice(0,4)!=='RIFF' || bytes.slice(8,16)!=='WAVEfmt '
    || data.getUint16(20,true)!==1 || data.getUint16(22,true)!==1 || data.getUint16(34,true)!==16) return
  const rate = data.getUint32(24,true)
  if (rate<8000 || rate>48000) return
  let i=12
  while (i+8<=bytes.length) {
    const size=data.getUint32(i+4,true)
    if (i+8+size>bytes.length) return
    if (bytes.slice(i,i+4)==='data') {
      const start=i+8
      return (time:number)=>{
        let peak=0
        const offset=start+2*Math.floor(time*rate)
        for (let n=offset;n<Math.min(start+size-1,offset+rate*.08);n+=8)
          peak=Math.max(peak,Math.abs(data.getInt16(n,true)))
        return Math.min(1,peak/10500)
      }
    }
    i+=8+size+(size%2)
  }
}
