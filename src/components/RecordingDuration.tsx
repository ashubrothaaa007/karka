import { useEffect, useState } from 'react'
import { maxAudioSeconds } from '../../supabase/functions/tea/contract'

const clock = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')

// Mount only after MediaRecorder starts. A monotonic clock keeps the display
// honest when a slow device delays a tick. Capture owns the actual cutoff.
export function RecordingDuration() {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const timer = setInterval(() => {
      const seconds = Math.floor((performance.now() - start) / 1000)
      setElapsed(Math.min(seconds, maxAudioSeconds))
      if (seconds >= maxAudioSeconds) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [])
  return <span role="timer" aria-live="off" aria-label="Recording duration"
    style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', fontWeight: 800 }}>
    {clock(elapsed)} / {clock(maxAudioSeconds)}
  </span>
}
