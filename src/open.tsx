import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { cloudTarget } from './services/cloudTarget'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/nunito/index.css'
import '@fontsource-variable/noto-sans-malayalam/index.css'
import '@fontsource-variable/noto-sans-tamil/index.css'
import './styles/main.css'
import '@fontsource-variable/noto-sans-devanagari/index.css'
import '@fontsource-variable/noto-sans-telugu/index.css'
import '@fontsource-variable/noto-sans-kannada/index.css'
import '@fontsource-variable/noto-sans-bengali/index.css'
import '@fontsource-variable/noto-sans-gujarati/index.css'
import '@fontsource-variable/noto-sans-gurmukhi/index.css'
import '@fontsource-variable/noto-sans-oriya/index.css'
import { Arrival } from './components/Destinations'
import { offlineOwner, prepareSavedCourse } from './services/game'
import { startDevicePractice } from './services/voice'
import { loadCourse } from './data/loadCourse'
import App from './App'
import { prepareCity } from './world/start'

const root = createRoot(document.getElementById('root')!)
function Start({ owner }: { owner?: string }) {
  const [view, show] = useState<ReactNode>(<main className="k-load" role="status">Opening KARKA…</main>)
  useEffect(() => {
    let active = true
    void prepareSavedCourse(loadCourse, game => {
      if (!active || !game.profileReady || new URLSearchParams(location.search).has('classic')) return
      if (!game.simplified) prepareCity(game.course)
      if (game.course !== 'ml' && game.course !== 'ta') {
        show(<div className="k-game">
          <Arrival game={game} returning stage="Getting your lessons ready…" />
        </div>)
      }
    }, owner).then(initial => {
      if (active) show(<StrictMode><App initial={initial} /></StrictMode>)
    }).catch(() => {
      if (active) show(<main className="k-load"><button onClick={() => location.reload()}>Couldn’t load your city. Retry</button></main>)
    })
    return () => { active = false }
  }, [owner])
  return view
}

function openPractice() {
  const owner = offlineOwner()
  startDevicePractice(owner)
  root.render(<Start owner={owner} />)
}

if (cloudTarget) {
  void import('./components/AccountGate').then(({ default: AccountGate }) => {
    root.render(<AccountGate practice={openPractice}>{user => <Start owner={user.id} />}</AccountGate>)
  }).catch(() => {
    root.render(<main className="k-load"><button onClick={() => location.reload()}>Couldn’t open sign-in. Retry</button>
      <button onClick={openPractice}>Practise offline</button></main>)
  })
} else if (import.meta.env.VITE_SUPABASE_SYNC_ENABLED === 'true') {
  root.render(<main className="k-load" role="alert">Sign-in is unavailable.
    <button onClick={openPractice}>Practise offline</button></main>)
} else {
  // A standalone build without cloud services still supports offline practice.
  root.render(<Start />)
}
