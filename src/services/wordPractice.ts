import { capture } from './recording'
import { startSpeech } from '../audio/focus'

export type WordPractice = 'idle' | 'permission' | 'recording' | 'processing' | 'ready' | 'playing' | 'error' | 'playbackError'

// One private audio clip per mounted vocabulary card. Recording and replay
// never touch the voice gateway, save data, or speaking scores.
export function wordPractice(change: (state: WordPractice) => void) {
  let pending: AbortController | undefined
  let finish: (() => void) | undefined
  let url: string | undefined
  let player: HTMLAudioElement | undefined
  let speech: ReturnType<typeof startSpeech>

  function endPlayback() {
    try {
      if (!player) return
      player.onended = player.onerror = null
      player.pause()
      player.removeAttribute('src')
      player.load()
    } finally {
      player = undefined
      speech?.release()
      speech = undefined
    }
  }

  function clear() {
    pending?.abort()
    pending = undefined
    finish = undefined
    endPlayback()
    if (url) URL.revokeObjectURL(url)
    url = undefined
  }

  async function record() {
    if (pending || player) return
    clear()
    pending = new AbortController()
    const { signal } = pending
    change('permission')
    try {
      const clip = await capture(signal, (stop) => {
        if (signal.aborted) return
        finish = stop
        change('recording')
      }, () => {})
      if (signal.aborted) return
      url = URL.createObjectURL(clip)
      change('ready')
    } catch {
      if (!signal.aborted) change('error')
    } finally {
      if (!signal.aborted) {
        pending = undefined
        finish = undefined
      }
    }
  }

  function stop() {
    if (finish) {
      const end = finish
      finish = undefined
      change('processing')
      end()
    } else if (player) {
      endPlayback()
      change('ready')
    } else {
      clear()
      change('idle')
    }
  }

  function play() {
    if (!url || player || pending) return
    speech = startSpeech(stop, true)
    if (!speech) return
    try {
      const clip = new Audio(url)
      player = clip
      speech.attach(clip)
      const failed = () => {
        if (player !== clip) return
        clear()
        change('playbackError')
      }
      clip.onerror = failed
      clip.onended = stop
      change('playing')
      void clip.play().catch(failed)
    } catch {
      clear()
      change('playbackError')
    }
  }

  return { record, stop, play, clear }
}
