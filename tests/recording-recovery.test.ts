import { afterEach, expect, test, vi } from 'vitest'
import { cancelVoice, getFocus, startSpeech } from '../src/audio/focus'
import { capture } from '../src/services/recording'
import { recordingIssue, unclear } from '../src/services/voice'
import { wordPractice } from '../src/services/wordPractice'
import { maxAudioSeconds, sampleRate } from '../supabase/functions/tea/contract'

afterEach(() => {
  cancelVoice()
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

// Simulate the gap between stop() and the asynchronous final browser event.
// No browser/device permission, recording, inference or network is needed.
function device(samples = new Float32Array(sampleRate).fill(.04)) {
  vi.useFakeTimers()
  const track = Object.assign(new EventTarget(), { stop: vi.fn() })
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] }
  const getUserMedia = vi.fn(async () => stream)
  const decodeAudioData = vi.fn(async () => ({ getChannelData: () => samples }))
  const upload = vi.fn()
  let recorder!: Recorder
  class Recorder {
    state = 'inactive'
    ondataavailable!: (event: { data: Blob }) => void
    onstop!: () => void
    stop = vi.fn(() => { this.state = 'inactive' })
    start() { this.state = 'recording'; recorder = this }
  }
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  vi.stubGlobal('MediaRecorder', Recorder)
  vi.stubGlobal('window', Object.assign(new EventTarget(), { MediaRecorder: Recorder }))
  vi.stubGlobal('fetch', upload)
  vi.stubGlobal('OfflineAudioContext', class { decodeAudioData = decodeAudioData })
  const finish = (bytes = 256) => {
    recorder.ondataavailable({ data: new Blob([new Uint8Array(bytes)]) })
    recorder.onstop()
  }
  const controller = new AbortController()
  const stopped = vi.fn()
  const start = async () => {
    let stop!: () => void
    const result = capture(controller.signal, end => { stop = end }, vi.fn(), stopped)
    await vi.advanceTimersByTimeAsync(0)
    expect(getFocus()).toBe('recording')
    return { stop, result, recorder }
  }
  return { controller, track, stream, getUserMedia, upload, decodeAudioData, stopped, start, finish }
}

test('auto-stop releases hardware at the duration limit even if the browser stalls on finalisation', async () => {
  const mic = device()
  const { result, recorder, stop } = await mic.start()
  const issue = result.catch(recordingIssue)
  await vi.advanceTimersByTimeAsync(maxAudioSeconds * 1000 - 1)
  expect(mic.track.stop).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(mic.track.stop).toHaveBeenCalledOnce()
  expect(mic.stopped).toHaveBeenCalledOnce()
  expect(getFocus()).toBe('idle')
  stop()
  expect(recorder.stop).toHaveBeenCalledOnce()
  const next = startSpeech(vi.fn())!
  await vi.advanceTimersByTimeAsync(5000)
  expect(await issue).toMatch(/timed out/)
  expect(getFocus()).toBe('speech')
  mic.finish()
  expect(mic.decodeAudioData).not.toHaveBeenCalled()
  next.release()
  expect(mic.upload).not.toHaveBeenCalled()
})

test('a manual stop ends the microphone once and still accepts the final audio event', async () => {
  const mic = device()
  const { stop, result } = await mic.start()
  stop()
  stop()
  expect(mic.track.stop).toHaveBeenCalledOnce()
  expect(mic.stopped).toHaveBeenCalledOnce()
  expect(getFocus()).toBe('idle')
  mic.finish()
  expect(await result).toMatchObject({ type: 'audio/wav', size: 44 + sampleRate * 2 })
  expect(mic.upload).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
})

test('a permission timeout releases ownership and stops late-granted tracks', async () => {
  const mic = device()
  let allow!: (stream: typeof mic.stream) => void
  mic.getUserMedia.mockReturnValueOnce(new Promise(resolve => { allow = resolve }))
  const ready = vi.fn()
  const issue = capture(mic.controller.signal, ready, vi.fn()).catch(recordingIssue)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(await issue).toMatch(/timed out/)
  expect(getFocus()).toBe('idle')
  allow(mic.stream)
  await vi.advanceTimersByTimeAsync(0)
  expect(mic.track.stop).toHaveBeenCalledOnce()
  expect(ready).not.toHaveBeenCalled()
})

test.each(['empty clip', 'silence', 'single click', 'short clip'])('does not submit %s', async kind => {
  const samples = new Float32Array(kind === 'short clip' ? 1000 : sampleRate)
  if (kind === 'single click') samples[500] = .9
  if (kind === 'short clip') samples.fill(.1)
  const mic = device(samples)
  const { stop, result } = await mic.start()
  stop()
  mic.finish(kind === 'empty clip' ? 0 : 256)
  expect(await result.catch(recordingIssue)).toBe(unclear)
  expect(mic.upload).not.toHaveBeenCalled()
  expect(getFocus()).toBe('idle')
})

test.each(['failure', 'cancel', 'timeout'])('recovers locally from a decoder %s', async kind => {
  const mic = device()
  if (kind === 'failure') mic.decodeAudioData.mockRejectedValueOnce(new Error('private device details'))
  else mic.decodeAudioData.mockReturnValueOnce(new Promise(() => {}))
  const { stop, result } = await mic.start()
  const issue = result.catch(recordingIssue)
  stop()
  mic.finish()
  await vi.advanceTimersByTimeAsync(0)
  if (kind === 'cancel') mic.controller.abort()
  if (kind === 'timeout') await vi.advanceTimersByTimeAsync(10_000)
  expect(await issue).toMatch(kind === 'cancel' ? /interrupted/ : kind === 'failure' ? /decode/ : /timed out/)
  expect(mic.track.stop).toHaveBeenCalledOnce()
  expect(mic.upload).not.toHaveBeenCalled()
  expect(getFocus()).toBe('idle')
})

test('a local practice cancellation discards its audio before review, including a late result', async () => {
  const mic = device()
  const phase = vi.fn(), review = vi.fn(), report = vi.fn()
  const session = wordPractice(phase, review, report)
  const result = session.record()
  await vi.advanceTimersByTimeAsync(0)
  expect(phase).toHaveBeenLastCalledWith('recording')
  session.cancel()
  mic.finish()
  await result
  expect(phase).toHaveBeenLastCalledWith('idle')
  expect(review).not.toHaveBeenCalled()
  expect(getFocus()).toBe('idle')
  expect(mic.upload).not.toHaveBeenCalled()
})

test.each(['NotAllowedError', 'NotFoundError', 'NotReadableError'])('local practice explains %s without device details', async name => {
  const mic = device()
  const phase = vi.fn(), review = vi.fn(), report = vi.fn()
  mic.getUserMedia.mockRejectedValueOnce(new DOMException('Private device identifier', name))
  await wordPractice(phase, review, report).record()
  expect(phase).toHaveBeenLastCalledWith('error')
  expect(report).toHaveBeenLastCalledWith(expect.stringMatching(
    name === 'NotAllowedError' ? /blocked/ : name === 'NotFoundError' ? /No microphone/ : /busy/))
  expect(report.mock.lastCall?.[0]).not.toContain('Private')
  expect(review).not.toHaveBeenCalled()
  expect(getFocus()).toBe('idle')
})
