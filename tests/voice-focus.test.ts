import { afterEach, expect, test, vi } from 'vitest'
import { cancelVoice, getFocus, setVoiceContext, startRecording, startSpeech, subscribeFocus } from '../src/audio/focus'
import { defaultLevels, setSound } from '../src/audio/preferences'
import { capture } from '../src/services/recording'

afterEach(() => {
  cancelVoice()
  setVoiceContext(undefined)
  setSound({ ...defaultLevels, muted: false })
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('speech holds focus while fetching and a stale client cannot release its replacement', () => {
  const states: string[] = []
  const unsubscribe = subscribeFocus(() => states.push(getFocus()))
  const request = new AbortController()
  const first = startSpeech(() => request.abort())!
  expect(getFocus()).toBe('speech')
  const stop = vi.fn()
  const second = startSpeech(stop)!
  expect(request.signal.aborted).toBe(true)
  first.release()
  expect(getFocus()).toBe('speech')
  const releaseMic = startRecording(vi.fn())
  expect(stop).toHaveBeenCalledWith('cancelled')
  second.release()
  expect(getFocus()).toBe('recording')
  expect(startSpeech(vi.fn())).toBeUndefined()
  expect(() => startRecording(vi.fn())).toThrow()
  releaseMic()
  unsubscribe()
  expect(states).toEqual(['speech', 'speech', 'recording', 'idle'])
})

test('NPC and native voice use the product of both levels, while local replay follows master only', () => {
  const stop = vi.fn()
  const speaker = { volume: 1 } as SpeechSynthesisUtterance
  const session = startSpeech(stop)!
  session.attach(speaker)
  expect(speaker.volume).toBeCloseTo(.7)
  setSound({ master: 80, voice: 50 })
  expect(speaker.volume).toBeCloseTo(.4)
  setSound({ voice: 0 })
  expect(getFocus()).toBe('idle')
  expect(stop).toHaveBeenCalledWith('muted')
  expect(startSpeech(stop)).toBeUndefined()
  const replay = { volume: 1, play: vi.fn() } as unknown as HTMLAudioElement
  startSpeech(stop, true)!.attach(replay)
  expect(replay.volume).toBeCloseTo(.8)
  setSound({ muted: true })
  expect(stop).toHaveBeenCalledTimes(2)
  expect(startSpeech(stop, true)).toBeUndefined()
  expect(getFocus()).toBe('idle')
})

test('a fixed-volume media element uses one gain on the running game context and disconnects on mute', () => {
  const input = { connect: vi.fn(), disconnect: vi.fn() }
  const gain = { gain: { value: 1, setTargetAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn(),
    context: { currentTime: .5 } }
  const ctx = {
    state: 'running', destination: {}, createGain: vi.fn(() => gain), createMediaElementSource: vi.fn(() => input),
  }
  setVoiceContext(ctx as unknown as AudioContext)
  const player = { get volume() { return 1 }, play: vi.fn() }
  const speech = startSpeech(vi.fn())!
  speech.attach(player as unknown as HTMLAudioElement)
  expect(ctx.createMediaElementSource).toHaveBeenCalledWith(player)
  expect(input.connect).toHaveBeenCalledWith(gain)
  expect(gain.connect).toHaveBeenCalledWith(ctx.destination)
  expect(gain.gain.value).toBeCloseTo(.7)
  setSound({ voice: 50 })
  expect(gain.gain.setTargetAtTime).toHaveBeenCalledWith(.35, .5, .012)
  setSound({ muted: true })
  expect(input.disconnect).toHaveBeenCalledOnce()
  expect(gain.disconnect).toHaveBeenCalledOnce()
  expect(getFocus()).toBe('idle')
})

test('stalled device speech times out and hidden tabs cannot start voice work', () => {
  vi.useFakeTimers()
  const stop = vi.fn()
  startSpeech(stop)
  vi.advanceTimersByTime(60_000)
  expect(stop).toHaveBeenCalledWith('timeout')
  expect(getFocus()).toBe('idle')
  vi.stubGlobal('document', { hidden: true })
  expect(startSpeech(stop)).toBeUndefined()
  expect(() => startRecording(vi.fn())).toThrow()
})

test('microphone request silences playback before permission, then cancels safely on a late grant', async () => {
  const stop = vi.fn()
  const order: string[] = []
  let grant!: (stream: MediaStream) => void
  startSpeech(() => order.push('stopped'))
  const unsubscribe = subscribeFocus(() => order.push(getFocus()))
  vi.stubGlobal('navigator', { mediaDevices: {
    getUserMedia: () => {
      order.push('requested')
      return new Promise<MediaStream>(resolve => { grant = resolve })
    },
  } })
  vi.stubGlobal('window', Object.assign(new EventTarget(), { MediaRecorder: true }))
  const ready = vi.fn()
  const pending = capture(new AbortController().signal, ready, vi.fn())
  expect(order).toEqual(['stopped', 'recording', 'requested'])
  cancelVoice()
  expect(getFocus()).toBe('idle')
  await expect(pending).rejects.toThrow()
  grant({ getTracks: () => [{ stop }] } as unknown as MediaStream)
  await Promise.resolve()
  unsubscribe()
  expect(ready).not.toHaveBeenCalled()
  expect(stop).toHaveBeenCalledOnce()
  expect(order.at(-1)).toBe('idle')
})

test('cancelling a running mic stops hardware before restoring game audio and never monitors into speakers', async () => {
  const track = Object.assign(new EventTarget(), { stop: vi.fn() })
  const input = { connect: vi.fn(), disconnect: vi.fn() }
  const meter = { connect: vi.fn(), disconnect: vi.fn(), fftSize: 16, getByteTimeDomainData: vi.fn() }
  const ctx = { state: 'running', createAnalyser: () => meter, createMediaStreamSource: () => input }
  setVoiceContext(ctx as unknown as AudioContext)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({
    getTracks: () => [track], getAudioTracks: () => [track],
  }) } })
  vi.stubGlobal('window', { MediaRecorder: true })
  vi.stubGlobal('requestAnimationFrame', () => 1)
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal('MediaRecorder', class {
    state = 'recording'
    start() {}
    stop() { this.state = 'inactive' }
  })
  const idle = vi.fn()
  const unsubscribe = subscribeFocus(() => { if (getFocus() === 'idle') idle() })
  let ready!: () => void
  const started = new Promise<void>(resolve => { ready = resolve })
  const pending = capture(new AbortController().signal, ready, vi.fn())
  await started
  expect(getFocus()).toBe('recording')
  expect(input.connect).toHaveBeenCalledWith(meter)
  expect(meter.connect).not.toHaveBeenCalled()
  cancelVoice()
  expect(track.stop).toHaveBeenCalledBefore(idle)
  expect(getFocus()).toBe('idle')
  expect(input.disconnect).toHaveBeenCalledOnce()
  expect(meter.disconnect).toHaveBeenCalledOnce()
  unsubscribe()
  await expect(pending).rejects.toThrow('interrupted')
})

test('permission denial and recorder startup failure both restore mixer focus', async () => {
  const track = Object.assign(new EventTarget(), { stop: vi.fn() })
  const getUserMedia = vi.fn().mockRejectedValueOnce(new Error('Denied')).mockResolvedValue({
    getTracks: () => [track], getAudioTracks: () => [track],
  })
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  vi.stubGlobal('window', Object.assign(new EventTarget(), { MediaRecorder: true }))
  vi.stubGlobal('MediaRecorder', class { start() { throw Error('Codec failed') } })
  const start = () => capture(new AbortController().signal, vi.fn(), vi.fn())
  await expect(start()).rejects.toThrow('Denied')
  expect(getFocus()).toBe('idle')
  await expect(start()).rejects.toThrow('Codec failed')
  expect(track.stop).toHaveBeenCalledOnce()
  expect(getFocus()).toBe('idle')
})
