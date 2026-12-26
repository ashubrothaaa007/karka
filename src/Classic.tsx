import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, CircleHelp, Coffee, Globe2, MoveHorizontal, Settings2, X } from 'lucide-react'
import Lesson from './components/Lesson'
import VoiceLesson from './components/VoiceLesson'
import { voiceReady } from './services/voice'
import { readProgress, saveProgress, teaReward, type Progress } from './services/storage'
import { tea, type Language } from './data/tea'

const TeaShop = lazy(() => import('./world/TeaShop'))

function SimpleScene() {
  return <div className="simple"><Coffee size={88} strokeWidth={1.5} /><b lang="ml">ഒരു ചായ തരാമോ?</b>Oru chaaya tharaamo?</div>
}

class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <SimpleScene /> : this.props.children }
}

export default function Classic() {
  const [progress, setProgress] = useState(readProgress)
  const [saved, setSaved] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [live, setLive] = useState(false)
  const [available, setAvailable] = useState<boolean | null>(null)
  const check = useRef<AbortController | null>(null)
  const [panel, setPanel] = useState<'help' | 'settings' | 'start'>('start')
  const dialog = useRef<HTMLDialogElement>(null)
  const { step, language, completed, simplified } = progress
  const resume = step > 0 && step < tea.length

  function update(patch: Partial<Progress>) {
    setProgress(current => ({ ...current, ...patch }))
  }

  useEffect(() => { setSaved(saveProgress(progress)) }, [progress])
  useEffect(() => {
    const exit = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !dialog.current?.open) setPlaying(false)
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [])

  function openPanel(page: typeof panel) {
    if (page === 'start') {
      check.current?.abort()
      const controller = new AbortController()
      check.current = controller
      setAvailable(null)
      void voiceReady(AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]))
        .catch(() => false)
        .then(ready => { if (!controller.signal.aborted) setAvailable(ready) })
    }
    setPanel(page)
    dialog.current?.showModal()
  }

  function start(voice = false) {
    setLive(voice)
    dialog.current?.close()
    if (!resume) update({ step: 0 })
    setPlaying(true)
  }

  return (
    <div className="shell">
      <header>
        <a className="brand" href="./" aria-label="KARKA home"><img src="/karka.svg" alt="" />KARKA</a>
        <nav aria-label="Preferences and help" className="flex items-center gap-2 md:gap-4">
          <button className="help" onClick={() => openPanel('help')} aria-label="How to play">
            <CircleHelp size={20} /><span className="hidden sm:inline">How to play</span>
          </button>
          <label className="language" title="Language for translations">
            <Globe2 size={19} />{language === 'en' ? 'English' : 'தமிழ்'}<ChevronDown size={15} />
            <select aria-label="Translation language" value={language} onChange={event => update({ language: event.target.value as Language })}>
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
            </select>
          </label>
          <button className="icon" aria-label="Settings" onClick={() => openPanel('settings')}><Settings2 size={21} /></button>
        </nav>
      </header>

      <main className={playing ? 'playing' : ''}>
        {!playing ? (
          <section className="welcome">
            <h1>Learn<br /><span>Malayalam</span><br />by speaking<span className="dot">.</span></h1>
            <p>Step into Kerala and practise everyday conversations, one phrase at a time.</p>
            <div className="actions">
              <button className="primary" onClick={() => openPanel('start')}>
                {resume ? 'Continue learning' : completed ? 'Practise again' : 'Start Learning'} <ArrowRight size={23} strokeWidth={2.6} />
              </button>
              {!resume && !completed && <button className="secondary" onClick={() => start()}>Continue as guest</button>}
            </div>
          </section>
        ) : live && step < tea.length ? (
          <VoiceLesson progress={progress} update={update} leave={() => setPlaying(false)} demo={() => setLive(false)} />
        ) : <Lesson key={step} progress={progress} update={update} leave={() => setPlaying(false)} />}

        <div className="preview" aria-hidden="true">
          {simplified ? <SimpleScene /> : (
            <SceneBoundary>
              <Suspense fallback={<div className="simple"><Coffee size={56} />Opening the tea shop…</div>}>
                <TeaShop />
              </Suspense>
            </SceneBoundary>
          )}
        </div>
      </main>
      <footer>
        <span className="status"><i />{(playing ? live : available) ? 'Voice practice' : 'Offline practice'}</span>
        {!saved ? <span>Progress can’t be saved in this browser.</span> :
          completed && <span>{teaReward} XP · Tea shop complete</span>}
      </footer>

      <dialog ref={dialog} aria-labelledby="panel-title" onClose={() => check.current?.abort()}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="panel-title">{{ help: 'How to play', settings: 'Settings', start: resume ? 'Continue your conversation' : 'Your first conversation' }[panel]}</h2>
          <button className="icon shrink-0" aria-label="Close" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        {panel === 'settings' ? (
          <div className="mt-5 space-y-4">
            <label className="flex gap-3 font-bold"><input type="checkbox" checked={simplified} onChange={event => update({ simplified: event.target.checked })} />Use a still 2D scene</label>
            <p>Guest progress and preferences are stored in this browser. Typed replies are never saved.</p>
          </div>
        ) : panel === 'help' ? (
          <div className="mt-5 space-y-4">
            <p>Read Biju’s question, say your reply aloud, then type it in Malayalam or Roman letters. You can also select the suggested reply.</p>
            <p>Review the tip, retry or move on. Complete all four turns to earn {teaReward} XP once.</p>
            <p>Practise with spoken Malayalam and bilingual coaching, or use scripted replies offline. Pronunciation isn’t graded.</p>
            <p className="flex items-center gap-2"><MoveHorizontal />Drag the 3D scene to look around.</p>
          </div>
        ) : (
          <>
            <p className="my-5">Meet Biju at his tea shop. You’ll order one tea, ask for less sugar and check the price.</p>
            <p className="font-bold">Show translations in</p>
            <div className="mt-2 mb-6 flex gap-3">
              {(['en', 'ta'] as const).map(code =>
                <button className="choice" key={code} aria-pressed={language === code} onClick={() => update({ language: code })}>
                  {code === 'en' ? 'English' : 'தமிழ்'}
                </button>)}
            </div>
            {available && <button className="primary" onClick={() => start(true)}>Start speaking <ArrowRight size={20} /></button>}
            <p role="status" className="mt-4 mb-3 text-sm">{available === null ? 'Checking voice practice…' : available
              ? 'The microphone activates only when you choose Record.'
              : 'Voice practice is temporarily unavailable. You can practise with scripted replies.'}</p>
            <button className={available ? 'secondary' : 'primary'} onClick={() => start()}>Practise offline</button>
          </>
        )}
      </dialog>
    </div>
  )
}
