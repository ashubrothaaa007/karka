import { levels, type Graphics } from '../services/graphics'
import { useVoiceStatus } from './VoiceStatus'
import { AccountContext, AccountPanel } from './Account'
import { devicePractice } from '../services/voice'
import { useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { defaultLevels, getSound, setSound, subscribeSound, type Channel } from '../audio/preferences'
import { avatars, type Game, type Update } from '../services/game'
import { Avatar, Kili } from './Art'
import { Coast } from './Scenery'
import { Brand } from './Hud'
import { destinations, locationLabel, type Course } from '../data/destinations'
import { ChangeLanguage, DestinationPicker } from './Destinations'
import { Postcard } from './Postcard'
import { CityIntro } from './ChennaiIntro'
import '../styles/profile.css'

type Props = {
  game: Game
  update: Update
  first: boolean
  returning: boolean
  failed: boolean
  available: boolean | null
  retry: () => Promise<boolean>
  close: () => void
  mode: Graphics
  saved: (course: Course, quality: Graphics, simplified: boolean) => void
  changeLanguage: () => void
}
const supports = {
  Beginner: 'Translations, pronunciation and suggested replies.',
  Guided: 'Try a reply first, with a little help from Kili.',
  Immersive: 'Speak freely. Reveal hints when needed.',
}

const channels: [Channel, string][] = [
  ['master', 'Master Volume'],
  ['environment', 'Environmental Sounds'],
  ['vehicles', 'Vehicle Sounds'],
  ['character', 'Character Sounds'],
  ['effects', 'Sound Effects'],
  ['mascot', 'Mascot Sounds'],
  ['voice', 'NPC Voice Volume'],
]

function SoundSettings() {
  const sound = useSyncExternalStore(subscribeSound, getSound)
  const [saved, setSaved] = useState(true)
  const apply = (change: Parameters<typeof setSound>[0]) => setSaved(setSound(change))
  return (
    <details className="kp-sound">
      <summary>
        {sound.muted || !sound.master ? <VolumeX size={18} /> : <Volume2 size={18} />}
        Sound Settings
        <span>{sound.muted ? 'Muted' : sound.master + '%'}</span>
        <ChevronDown size={17} />
      </summary>
      <div className="kp-levels">
        {channels.map(([id, title]) => (
          <label key={id}>
            {title}
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              aria-label={title}
              aria-valuetext={sound[id] + '%'}
              value={sound[id]}
              onChange={(e) => apply({ [id]: e.currentTarget.valueAsNumber })}
            />
            <b aria-hidden>{sound[id]}%</b>
          </label>
        ))}
      </div>
      <div className="kp-sound-actions">
        <label data-sound-toggle>
          <input
            type="checkbox"
            checked={sound.muted}
            onChange={(e) => apply({ muted: e.currentTarget.checked })}
          />
          Mute All
        </label>
        <button type="button" onClick={() => apply(defaultLevels)}>
          <RotateCcw size={14} /> Reset levels
        </button>
      </div>
      <p role="status">{saved ? 'Changes apply immediately on this device.' : 'Changes apply for this session only.'}</p>
    </details>
  )
}

export function Profile({
  game,
  update,
  first,
  returning,
  available,
  failed,
  retry,
  close,
  saved,
  mode,
  changeLanguage,
}: Props) {
  const account = useContext(AccountContext)
  const { offline, issue } = useVoiceStatus()
  const [quality, setQuality] = useState(mode)
  const [intro, setIntro] = useState(first)
  const [choosing, setChoosing] = useState(false)
  const [selection, setSelection] = useState<Course>()
  const course = selection ?? game.course
  const destination = destinations[course]
  const [name, setName] = useState(first && game.name === 'Explorer' && !devicePractice ? '' : game.name)
  const [prefs, setPrefs] = useState(() => ({
    avatar: game.avatar,
    language: game.language,
    dailyGoal: game.dailyGoal,
    difficulty: game.difficulty,
    motivation: game.motivation,
    simplified: game.simplified,
  }))
  const [error, setError] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (!intro && !choosing) {
      title.current?.focus({ preventScroll: true })
      form.current?.scrollTo(0, 0)
    }
  }, [intro, choosing])
  const validName = name.trim().normalize('NFC')
  const submit = (skip = false) => {
    if (!skip && !/[\p{L}\p{N}]/u.test(validName)) {
      setError(true)
      form.current?.querySelector('input')?.focus()
      return
    }
    if (first && !returning && intro) {
      setChoosing(true)
      return
    }
    update((g) => ({ ...g, ...prefs, profileReady: true, name: skip ? 'Explorer' : validName }))
    saved(course, quality, prefs.simplified)
  }
  if (choosing)
    return (
      <DestinationPicker
        first
        game={game}
        initial={selection}
        choose={(id) => {
          setSelection(id)
          setChoosing(false)
          setIntro(false)
        }}
        back={() => {
          setChoosing(false)
          setIntro(true)
        }}
      />
    )
  const nameField = (
    <label className="kp-name">
      {first ? 'What should I call you?' : 'Display name'}
      <input
        aria-label="Display name"
        placeholder="Enter your name"
        value={name}
        maxLength={40}
        autoComplete="nickname"
        onChange={(e) => {
          setError(false)
          setName(e.target.value)
        }}
        aria-invalid={error}
      />
      {error && <span role="alert">Enter a name with at least one letter or number.</span>}
    </label>
  )
  return (
    <div className="k-shade kp-shade">
      <section
        className={'kp-card ' + (intro ? 'is-intro' : '') + (first ? '' : ' is-settings')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="kp-title"
      >
        <div className="kp-picture">
          {course !== 'ml' && !intro ? <Postcard course={course} /> : <Coast />}
          <Brand
            course={course}
            location={intro && !returning ? '10 languages · 10 cities' : locationLabel(course)}
          />
          <Kili
            size={224}
            mood={intro ? 'encouraging' : 'curious'}
            scarf={game.scarf}
            flower={game.accessory === 'bloom'}
          />
        </div>
        {intro && !returning && (
          <p className="kp-tagline">
            Don’t just speak. <span>Learn.</span>
          </p>
        )}
        <form
          className="kp-form"
          ref={form}
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          {!first && (
            <button type="button" className="kp-close" aria-label="Close settings" onClick={close}>
              <X />
            </button>
          )}
          {first && !intro && (
            <button type="button" className="kp-back" onClick={() => setChoosing(true)}>
              <ArrowLeft size={16} />
              Back
            </button>
          )}
          <span className="kp-label">
            {first
              ? returning
                ? 'Welcome back'
                : intro
                  ? 'Welcome to KARKA'
                  : 'Make it yours · ' + destination.city
              : 'Profile & settings'}
          </span>
          <h1 id="kp-title" ref={title} tabIndex={-1}>
            {intro ? 'Hey! I’m Kili.' : first ? 'Hi, ' + validName + '!' : 'Your explorer'}
          </h1>
          {!first && <AccountPanel />}
          {intro ? (
            <>
              <p>
                {returning
                  ? 'Your progress is right where you left it.'
                  : 'Ready to explore a new city and learn a language with me?'}
              </p>
              {!devicePractice && nameField}
              <button className="kp-submit">
                Let’s explore <ArrowRight />
              </button>
              {account || devicePractice ? <AccountPanel compact /> : returning ? (
                <button className="kp-skip" type="button" onClick={() => submit(true)}>
                  Keep the name Explorer
                </button>
              ) : (
                <small>Play as a guest · Progress saves on this device</small>
              )}
            </>
          ) : (
            <>
              {!first && (
                <div className="kp-language">
                  <strong>
                    {destination.name} · {destination.city}
                  </strong>
                  <ChangeLanguage open={changeLanguage} />
                </div>
              )}
              {first && <CityIntro course={course} />}
              {!first && nameField}
              {!first && <SoundSettings />}
              <fieldset className="kp-avatars">
                <legend>Choose your look</legend>
                {avatars.map(({ title }, i) => (
                  <button
                    key={title}
                    type="button"
                    aria-label={title}
                    aria-pressed={prefs.avatar === i}
                    onClick={() => setPrefs({ ...prefs, avatar: i })}
                  >
                    <Avatar avatar={i} shirt={game.shirt} />
                    {prefs.avatar === i && <Check />}
                  </button>
                ))}
              </fieldset>
              {course !== 'ml' ? (
                <p className="kp-english">Learning {destination.name} · Explanations in English</p>
              ) : (
                <fieldset>
                  <legend>Explain in</legend>
                  {(['en', 'ta'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      lang={lang}
                      aria-pressed={prefs.language === lang}
                      onClick={() => setPrefs({ ...prefs, language: lang })}
                    >
                      {lang === 'ta' ? 'தமிழ்' : 'English'}
                    </button>
                  ))}
                </fieldset>
              )}
              <fieldset>
                <legend>Learning support</legend>
                {(['Beginner', 'Guided', 'Immersive'] as const).map((difficulty) => (
                  <button
                    key={difficulty}
                    type="button"
                    onClick={() => setPrefs({ ...prefs, difficulty })}
                    aria-pressed={prefs.difficulty === difficulty}
                  >
                    {difficulty}
                  </button>
                ))}
              </fieldset>
              <p className="kp-tip">{supports[prefs.difficulty]}</p>
              <fieldset>
                <legend>Sentences per day</legend>
                {[3, 5, 10, 20].map((dailyGoal) => (
                  <button
                    key={dailyGoal}
                    type="button"
                    aria-pressed={prefs.dailyGoal === dailyGoal}
                    onClick={() => setPrefs({ ...prefs, dailyGoal })}
                  >
                    {dailyGoal}
                  </button>
                ))}
              </fieldset>
              {!first && (
                <details>
                  <summary>
                    More settings <ChevronDown size={17} />
                  </summary>
                  <label>
                    Graphics quality
                    <select aria-label="Graphics quality" value={quality}
                      onChange={event => setQuality(event.target.value as Graphics)}>
                      <option value="auto">Auto — Recommended</option>
                      {levels.map(level => <option key={level} value={level}>
                        {level[0].toUpperCase() + level.slice(1)}
                      </option>)}
                    </select>
                  </label>
                  <p>Auto adjusts detail while you play. Choose Low for smoother movement or High for sharper shadows and water.</p>
                  <label>
                    Learning for{' '}
                    <select
                      value={prefs.motivation}
                      onChange={(e) => setPrefs({ ...prefs, motivation: e.target.value })}
                    >
                      {['Everyday conversations', 'Travel', 'Education', 'Work', 'Personal interest'].map(
                        (x) => (
                          <option key={x}>{x}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      disabled={failed}
                      checked={failed || prefs.simplified}
                      onChange={(e) => setPrefs({ ...prefs, simplified: e.target.checked })}
                    />{' '}
                    Use the overhead map instead of 3D
                  </label>
                  <p>
                    Move with the joystick, WASD or arrow keys. Drag to look. Walk up to a local, then tap
                    Talk or press E. Select Kili for a hint.
                  </p>
                  <p>
                    Only Record activates your microphone. Voice practice sends audio to Sarvam for transcription and
                    replies for coaching. Your history stays on this device unless you save it to your
                    account.
                  </p>
                  <details>
                    <summary>
                      Voice diagnostics <ChevronDown size={16} />
                    </summary>
                    <p role="status">
                      {available === null
                        ? 'Checking…'
                        : available
                          ? 'Voice gateway configured.'
                          : issue || 'Voice practice is temporarily unavailable.'}{' '}
                      {game.live
                        ? 'Voice and text coaching enabled.'
                        : 'Offline practice uses scripted replies.'}
                    </p>
                    <button
                      type="button"
                      disabled={available === null}
                      onClick={async () => {
                        await retry()
                      }}
                    >
                      <RotateCcw size={15} /> Retry voice
                    </button>
                    {game.live && (
                      <button type="button" onClick={offline}>
                        Practise offline
                      </button>
                    )}
                  </details>
                </details>
              )}
              <button className="kp-submit">
                {first ? 'Start exploring' : 'Save changes'} <ArrowRight size={21} />
              </button>
            </>
          )}
        </form>
      </section>
    </div>
  )
}
