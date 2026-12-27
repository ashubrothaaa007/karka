import { maxAudioSeconds, sampleRate } from '../../supabase/functions/tea/contract'
import { getVoiceContext, startRecording } from '../audio/focus'

export function encodeWave(samples: Float32Array) {
  const size = Math.min(samples.length, maxAudioSeconds * sampleRate) * 2
  const buffer = new ArrayBuffer(44 + size)
  const data = new DataView(buffer)
  const label = (offset: number, value: string) =>
    new Uint8Array(buffer, offset, value.length).set(new TextEncoder().encode(value))
  label(0, 'RIFF')
  data.setUint32(4, size + 36, true)
  label(8, 'WAVEfmt ')
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, 1, true)
  data.setUint32(24, sampleRate, true)
  data.setUint32(28, sampleRate * 2, true)
  data.setUint16(32, 2, true)
  data.setUint16(34, 16, true)
  label(36, 'data')
  data.setUint32(40, size, true)
  for (let i = 0; i < size / 2; i++) {
    data.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true)
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

function stopTracks(stream: MediaStream) {
  stream.getTracks().forEach(track => track.stop())
}

// getUserMedia cannot itself be aborted. Stop a late-granted stream before
// creating a recorder, even if its original card/dialog has already unmounted.
function requestInput(signal: AbortSignal) {
  return new Promise<MediaStream>((resolve, reject) => {
    signal.throwIfAborted()
    const abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    const input = navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    })
    input.then(stream => {
      if (signal.aborted) stopTracks(stream)
      else resolve(stream)
    }, reject).finally(() => signal.removeEventListener('abort', abort))
  })
}

async function decode(recording: Blob, signal: AbortSignal) {
  if (!recording.size) throw Error('No clear speech.')
  if (recording.size > 4_000_000) throw new DOMException('Recording too large.', 'EncodingError')
  try {
    const decoder = new OfflineAudioContext(1, 1, sampleRate)
    const data = await recording.arrayBuffer()
    signal.throwIfAborted()
    const decoded = await decoder.decodeAudioData(data)
    signal.throwIfAborted()
    const samples = decoded.getChannelData(0)
    let audible = 0
    for (const value of samples) if (Math.abs(value) > .0031 && ++audible >= sampleRate * .01) break
    if (samples.length < sampleRate * .2 || audible < sampleRate * .01) throw Error('No clear speech.')
    return encodeWave(samples)
  } catch (cause) {
    signal.throwIfAborted()
    if (cause instanceof Error && cause.message === 'No clear speech.') throw cause
    throw new DOMException('Recording could not be decoded.', 'EncodingError')
  }
}

export async function capture(
  parent: AbortSignal,
  onStart: (stop: () => void) => void,
  onLevel: (level: number) => void,
  onStop?: () => void,
) {
  parent.throwIfAborted()
  if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    throw new DOMException('Recording is unavailable here. Use a secure browser or type your reply.', 'NotSupportedError')
  const controller = new AbortController()
  const signal = AbortSignal.any([parent, controller.signal])
  const release = startRecording(() => controller.abort())
  let stream: MediaStream | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let frame = 0
  let meter: AnalyserNode | undefined
  let source: MediaStreamAudioSourceNode | undefined
  let interrupt: (() => void) | undefined
  const timeout = () => controller.abort(new DOMException('Recording timed out.', 'TimeoutError'))
  let watchdog = setTimeout(timeout, 60_000)
  function releaseMic() {
    clearTimeout(timer)
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    source?.disconnect()
    meter?.disconnect()
    meter = source = undefined
    if (stream) {
      if (interrupt) for (const track of stream.getAudioTracks()) track.removeEventListener('ended', interrupt)
      stopTracks(stream)
      stream = undefined
    }
    release()
  }
  try {
    stream = await requestInput(signal)
    clearTimeout(watchdog)
    signal.throwIfAborted()
    const recorder = new MediaRecorder(stream)
    const context = getVoiceContext()
    if (context) {
      // A meter is optional. It must never connect mic input to the speakers.
      try {
        meter = context.createAnalyser()
        source = context.createMediaStreamSource(stream)
        source.connect(meter)
      } catch { meter = undefined }
    }
    const values = new Uint8Array(meter?.fftSize ?? 0)
    let last = -Infinity
    function measure() {
      if (!meter) return
      // 24 samples per second keeps the waveform fluid without re-rendering the
      // whole dialog on every animation frame of a high-refresh-rate device.
      frame = requestAnimationFrame(measure)
      if (performance.now() - last < 41) return
      last = performance.now()
      meter.getByteTimeDomainData(values)
      let peak = 0
      for (const value of values) peak = Math.max(peak, Math.abs(value - 128))
      onLevel(Math.min(100, peak * 2))
    }
    const tracks = stream.getAudioTracks()
    const recording = await new Promise<Blob>((resolve, reject) => {
      const chunks: Blob[] = []
      let stopping = false
      const stop = () => {
        if (stopping) return
        stopping = true
        // Do not leave the input live while waiting for a browser's final
        // dataavailable / stop events. Some devices never deliver those events.
        watchdog = setTimeout(timeout, 5000)
        try { if (recorder.state !== 'inactive') recorder.stop() }
        catch { reject(Error('Recording failed.')) }
        finally {
          releaseMic()
          if (!signal.aborted) onStop?.()
        }
      }
      interrupt = () => {
        reject(signal.reason?.name === 'TimeoutError' ? signal.reason
          : new DOMException('Recording interrupted.', 'AbortError'))
        stop()
      }
      tracks.forEach(track => track.addEventListener('ended', interrupt!, { once: true }))
      recorder.ondataavailable = event => chunks.push(event.data)
      recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }))
      recorder.onerror = () => reject(new DOMException('Recording failed.', 'EncodingError'))
      recorder.start()
      signal.addEventListener('abort', interrupt, { once: true })
      timer = setTimeout(stop, maxAudioSeconds * 1000)
      measure()
      onStart(stop)
    })
    releaseMic()
    clearTimeout(watchdog)
    signal.throwIfAborted()
    if (interrupt) signal.removeEventListener('abort', interrupt)
    watchdog = setTimeout(timeout, 10_000)
    // OfflineAudioContext has no cancellation API. Abandon stalled decoding
    // immediately on a cancelled turn. Late samples stay local and are ignored.
    return await new Promise<Blob>((resolve, reject) => {
      interrupt = () => reject(signal.reason)
      signal.addEventListener('abort', interrupt, { once: true })
      decode(recording, signal).then(resolve, reject)
    })
  } finally {
    clearTimeout(watchdog)
    if (interrupt) signal.removeEventListener('abort', interrupt)
    releaseMic()
  }
}
