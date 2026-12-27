import { getSound, subscribeSound } from './preferences'

type Focus = 'idle' | 'speech' | 'recording'
type Reason = 'cancelled' | 'muted' | 'timeout'
type Owner = { mode: Exclude<Focus, 'idle'>; interrupt: (reason: Reason) => void }
let current: Owner | undefined
let context: AudioContext | undefined
const listeners = new Set<() => void>()

export function setVoiceContext(value: AudioContext | undefined) {
  context = value
}

export function getVoiceContext() {
  return context?.state === 'running' ? context : undefined
}

export function getFocus(): Focus {
  return current?.mode ?? 'idle'
}

export function subscribeFocus(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function notify() {
  listeners.forEach((listener) => listener())
}

export function cancelVoice() {
  current?.interrupt('cancelled')
}

// Transfer ownership before interrupting the previous client. Its cleanup and
// any late playback events cannot briefly unduck the world or release a new mic.
function claim(mode: Owner['mode'], interrupt: Owner['interrupt']) {
  const previous = current
  const owner: Owner = {
    mode,
    interrupt(reason) {
      if (current === owner) current = undefined
      try {
        interrupt(reason)
      } finally {
        if (!current) notify()
      }
    },
  }
  current = owner
  previous?.interrupt('cancelled')
  notify()
  return () => {
    if (current !== owner) return
    current = undefined
    notify()
  }
}

function unavailable() {
  return getFocus() === 'recording' || (typeof document !== 'undefined' && document.hidden)
}

// Claim the mixer synchronously, before getUserMedia can display its prompt.
export function startRecording(cancel: () => void) {
  if (unavailable()) throw new DOMException('Microphone is busy or this tab is inactive.', 'NotReadableError')
  return claim('recording', cancel)
}

function volume(self: boolean) {
  const sound = getSound()
  return sound.muted ? 0 : (sound.master / 100) * (self ? 1 : sound.voice / 100)
}

export function voiceMuted() {
  return volume(false) === 0
}

// Start before fetching Bulbul. This also covers offline utterances, classic
// lessons and private vocabulary clips. The microphone always takes priority.
export function startSpeech(stop: (reason: Reason) => void, self = false) {
  if (unavailable() || volume(self) === 0) return
  let source: HTMLAudioElement | SpeechSynthesisUtterance | undefined
  let input: MediaElementAudioSourceNode | undefined
  let gain: GainNode | undefined
  let released = false
  const releaseFocus = claim('speech', interrupt)
  const unsubscribe = subscribeSound(update)
  // Some browsers neither start a queued utterance nor send an error.
  const timer = setTimeout(() => interrupt('timeout'), 60_000)

  function release() {
    if (released) return
    released = true
    clearTimeout(timer)
    unsubscribe()
    input?.disconnect()
    gain?.disconnect()
    source = undefined
    releaseFocus()
  }

  function interrupt(reason: Reason) {
    if (released) return
    try {
      stop(reason)
    } finally {
      release()
    }
  }

  function update() {
    if (released) return
    const level = volume(self)
    if (!level) return interrupt('muted')
    if (!source) return
    if (gain) {
      gain.gain.setTargetAtTime(level, gain.context.currentTime, 0.012)
      return
    }
    // Native voices may sample this only at utterance start. Explicit mute
    // cancels the utterance regardless of the device's dynamic volume support.
    try {
      source.volume = level
    } catch {
      /* Fixed device volume. */
    }
    if (!('play' in source) || Math.abs(source.volume - level) < 0.001) return
    // iOS can expose a read-only media volume. Use the game's existing,
    // unlocked context when possible. Keep direct output on unsupported hosts.
    const ctx = getVoiceContext()
    if (!ctx) return
    try {
      const node = ctx.createGain()
      node.gain.value = level
      input = ctx.createMediaElementSource(source)
      input.connect(node)
      node.connect(ctx.destination)
      gain = node
    } catch {
      /* Volume remains controlled by the device. */
    }
  }

  function attach(player: HTMLAudioElement | SpeechSynthesisUtterance) {
    if (released) return
    source = player
    update()
  }
  return { attach, release }
}
