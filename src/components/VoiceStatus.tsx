import { createContext, useContext } from 'react'
import { RotateCcw } from 'lucide-react'

type Status = {
  ready: boolean | null
  languageTools?: boolean
  retry: () => Promise<boolean>
  offline: () => void
  issue: string
}

export const VoiceStatus = createContext<Status>({
  ready: false, retry: async () => false, offline: () => {}, issue: '',
})
export const useVoiceStatus = () => useContext(VoiceStatus)

// A speech deployment releases language tools only when both servers opt in.
// Offline practice always wins, including in standalone builds.
export function useLanguageTools() {
  const { ready, languageTools } = useVoiceStatus()
  return ready === true && languageTools === true
}

const preference = 'karka:voice:offline'
export function prefersOffline() {
  try { return sessionStorage.getItem(preference) === 'yes' } catch { return false }
}
export function rememberOffline(choice: boolean) {
  try {
    if (choice) sessionStorage.setItem(preference, 'yes')
    else sessionStorage.removeItem(preference)
  } catch { /* Session storage may be unavailable. The in-memory choice still applies. */ }
}

export function RetryVoice() {
  const {ready, retry, issue} = useVoiceStatus()
  if (ready) return null
  return <div className="kv-reconnect">
    <span role="status">{ready === null ? 'Checking voice service…' : issue || 'Voice service unavailable.'}</span>
    <button type="button" disabled={ready===null} onClick={()=>void retry()}>
      <RotateCcw size={16}/> Retry voice practice
    </button>
  </div>
}
