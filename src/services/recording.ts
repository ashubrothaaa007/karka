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

export async function capture(
  parent: AbortSignal,
  onStart: (stop: () => void) => void,
  onLevel: (level: number) => void,
) {
  parent.throwIfAborted()
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    throw Error('Recording is unavailable here. Use a secure browser or type your reply.')
  const controller = new AbortController()
  const signal = AbortSignal.any([parent, controller.signal])
  const release = startRecording(() => controller.abort())
  let stream: MediaStream | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let frame = 0
  let meter: AnalyserNode | undefined
  let source: MediaStreamAudioSourceNode | undefined
  let interrupt: (() => void) | undefined
  // Bound stalled permission requests or a browser that never emits onstop.
  const watchdog = setTimeout(() => controller.abort(), 90_000)
  function cleanup() {
    clearTimeout(watchdog)
    clearTimeout(timer)
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    source?.disconnect()
    meter?.disconnect()
    meter = source = undefined
    if (stream) {
      if (interrupt) {
        signal.removeEventListener('abort', interrupt)
        for (const track of stream.getAudioTracks()) track.removeEventListener('ended', interrupt)
      }
      stopTracks(stream)
      stream = undefined
    }
    release()
  }
  try {
    stream = await requestInput(signal)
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
      const stop = () => {
        try { if (recorder.state !== 'inactive') recorder.stop() }
        catch { reject(Error('Recording failed.')) }
      }
      interrupt = () => {
        reject(Error('Recording interrupted.'))
        stop()
        cleanup()
      }
      tracks.forEach(track => track.addEventListener('ended', interrupt!, { once: true }))
      recorder.ondataavailable = event => chunks.push(event.data)
      recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }))
      recorder.onerror = () => reject(Error('Recording failed.'))
      recorder.start()
      signal.addEventListener('abort', interrupt, { once: true })
      timer = setTimeout(stop, maxAudioSeconds * 1000)
      measure()
      onStart(stop)
    })
    cleanup()
    signal.throwIfAborted()
    if (!recording.size || recording.size > 4_000_000) throw Error('Recording failed.')
    const decoder = new OfflineAudioContext(1, 1, sampleRate)
    const decoded = await decoder.decodeAudioData(await recording.arrayBuffer())
    signal.throwIfAborted()
    const samples = decoded.getChannelData(0)
    let audible = 0
    for (const value of samples) if (Math.abs(value) > .0031 && ++audible >= sampleRate * .01) break
    if (samples.length < sampleRate * .2 || audible < sampleRate * .01) throw Error('No clear speech.')
    return encodeWave(samples)
  } finally {
    cleanup()
  }
}
