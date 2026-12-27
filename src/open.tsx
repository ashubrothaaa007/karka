import { StrictMode } from 'react'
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
import { prepareSavedCourse } from './services/game'
import { loadCourse } from './data/loadCourse'
import App from './App'
import { prepareCity } from './world/start'

const root = createRoot(document.getElementById('root')!)
async function open() {
  try {
    const initial = await prepareSavedCourse(loadCourse, game => {
      if (!game.profileReady || new URLSearchParams(location.search).has('classic')) return
      if (!game.simplified) prepareCity(game.course)
      // Slower regional packs can stream behind the same postcard without
      // mounting controls, reading incomplete missions or persisting a game.
      if (game.course !== 'ml' && game.course !== 'ta') {
        root.render(<div className="k-game">
          <Arrival game={game} returning stage="Getting your lessons ready…" />
        </div>)
      }
    })
    root.render(<StrictMode><App initial={initial} /></StrictMode>)
  } catch {
    root.render(<main className="k-load"><button onClick={() => location.reload()}>Couldn’t load your city. Retry</button></main>)
  }
}
void open()
