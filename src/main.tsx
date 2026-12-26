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
import { prepareSavedCourse } from './services/game'
import { loadCourse } from './data/loadCourse'
import App from './App'

const root = createRoot(document.getElementById('root')!)
async function open() {
  try {
    await prepareSavedCourse(loadCourse)
    root.render(<StrictMode><App /></StrictMode>)
  } catch {
    root.render(<main className="k-load"><button onClick={open}>Couldn’t load your city. Retry</button></main>)
  }
}
void open()
