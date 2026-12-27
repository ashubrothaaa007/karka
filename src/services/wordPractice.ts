import { capture } from './recording'
import { recordingIssue } from './voice'
import { startSpeech } from '../audio/focus'

export type WordPractice = 'idle' | 'permission' | 'recording' | 'processing' | 'ready' | 'playing' | 'error' | 'playbackError'

// Recording and replay stay local. Only the diary opts into reviewing a clip
// for a later, separately consented upload. Vocabulary cards never receive it.
export function wordPractice(change: (state: WordPractice) => void, review?: (clip: Blob) => void,
  report?: (message: string) => void) {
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
    report?.('')
    change('permission')
    try {
      const clip = await capture(signal, (stop) => {
        if (signal.aborted) return
        finish = stop
        change('recording')
      }, () => {}, () => {
        if (finish && !signal.aborted) {
          finish = undefined
          change('processing')
        }
      })
      if (signal.aborted) return
      url = URL.createObjectURL(clip)
      review?.(clip)
      change('ready')
    } catch (cause) {
      if (!signal.aborted) {
        report?.(recordingIssue(cause))
        change('error')
      }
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
    if (!speech) {
      report?.('Check game sound and stop any other recording before playing your clip.')
      return
    }
    report?.('')
    try {
      const clip = new Audio(url)
      player = clip
      speech.attach(clip)
      const failed = (cause: unknown) => {
        if (player !== clip) return
        if (cause instanceof Error && cause.name === 'NotAllowedError') {
          endPlayback()
          report?.('This browser blocked playback. Allow sound and tap play again.')
          change('ready')
          return
        }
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

  return { record, stop, play, clear, cancel() {
    clear()
    report?.('')
    change('idle')
  } }
}
