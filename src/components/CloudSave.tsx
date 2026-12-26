import { useEffect, useState, type FormEvent } from 'react'
import { Cloud, Download, RefreshCw, Upload } from 'lucide-react'
import { createClient, type User } from '@supabase/supabase-js'
import { courses } from '../data/destinations'
import { switchCourse, upgradeGame, type Game } from '../services/game'
import type { StudyProps } from '../services/study'

const client = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: { flowType: 'pkce' },
  },
)
const table = 'karka_progress'
const fields = 'user_id, snapshot, revision, saved_at'

function total(game: Game, field: 'history' | 'completed') {
  return Object.values(game.parked).reduce((sum, course) => sum + course[field].length, game[field].length)
}

type Save = { user_id: string; revision: number; saved_at: string; snapshot: { version: number; game: Game } }

export default function CloudSave({ game, update }: Pick<StudyProps, 'game' | 'update'>) {
  const [user, setUser] = useState<User | null>(null)
  const [create, setCreate] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [save, setSave] = useState<Save | null>()
  const [confirm, setConfirm] = useState<'load' | 'save' | null>(null)
  const [reload, setReload] = useState(0)
  const id = user?.id

  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((_, session) => setUser(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    setSave(undefined)
    setConfirm(null)
    if (!id) return
    const ac = new AbortController()
    setMessage('Checking for a cloud save…')
    void client
      .from(table)
      .select(fields)
      .eq('user_id', id)
      .abortSignal(ac.signal)
      .maybeSingle()
      .then(({ data, error }) => {
        if (ac.signal.aborted) return
        if (error) setMessage('Cloud saves are unavailable. Your local save is unchanged.')
        else {
          const game = data?.snapshot?.version === 1 ? upgradeGame(data.snapshot.game) : null
          if (data && !game) {
            setMessage('This save is incompatible with the current game.')
            return
          }
          setSave(data && game ? { ...data, snapshot: { version: 1, game } } : null)
          setMessage('')
        }
      })
    return () => ac.abort()
  }, [id, reload])

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const input = { email: String(form.get('email')).trim(), password: String(form.get('password')) }
    setBusy(true)
    setMessage('')
    try {
      const result = create
        ? await client.auth.signUp({ ...input, options: { emailRedirectTo: location.origin } })
        : await client.auth.signInWithPassword(input)
      if (result.error) setMessage(result.error.message)
      else if (!result.data.session) setMessage('Check your email to confirm your account, then sign in.')
    } catch {
      setMessage('Could not connect. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function transfer() {
    if (!id || !confirm || busy || save === undefined || (save && save.user_id !== id)) return
    setConfirm(null)
    if (confirm === 'load' && save) {
      update((local) => ({
        ...switchCourse(save.snapshot.game, local.course),
        live: local.live,
        simplified: local.simplified,
        position: local.position,
      }))
      setMessage('Restored cloud progress. Your active language, location and play mode are unchanged.')
      return
    }
    setBusy(true)
    try {
      const snapshot = { version: 1, game: cloudSnapshot(game) }
      const query = save
        ? client
            .from(table)
            .update({ snapshot, revision: save.revision + 1, saved_at: new Date().toISOString() })
            .eq('user_id', id)
            .eq('revision', save.revision)
        : client.from(table).insert({ user_id: id, snapshot })
      const { data, error } = await query.select(fields).maybeSingle()
      if (error?.code === '23505' || (!error && !data)) {
        setMessage('Another device saved first. Refresh to check the new save.')
        setSave(undefined)
      } else if (error) setMessage('Could not sync. Local progress is unchanged.')
      else {
        setSave(data)
        setMessage('Saved to your account.')
      }
    } catch {
      setMessage('Could not connect. Your local save is unchanged.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="ks-panel">
      <div className="ks-between">
        <strong className="ks-row">
          <Cloud size={20} /> {user ? user.email : 'Sync across devices'}
        </strong>
        {user ? (
          <button
            disabled={busy}
            className="ks-link"
            onClick={async () => {
              setBusy(true)
              const { error } = await client.auth.signOut({ scope: 'local' })
              setMessage(
                error ? 'Could not sign out. Try again.' : 'Signed out. Local progress stays on this device.',
              )
              setBusy(false)
            }}
          >
            Sign out
          </button>
        ) : (
          <button
            className="ks-link"
            onClick={() => {
              setCreate(!create)
              setMessage('')
            }}
          >
            {create ? 'Sign in instead' : 'Create account'}
          </button>
        )}
      </div>
      {user ? (
        <>
          <p className="ks-note">
            Sync includes both destinations, recent conversation text and scores. Audio is never saved.
          </p>
          {confirm === 'save' && total(cloudSnapshot(game), 'history') < total(game, 'history') && (
            <p>
              The cloud copy will include your {total(cloudSnapshot(game), 'history')} most recent replies. Older
              replies will stay only on this device.
            </p>
          )}
          {save === null && <p>No cloud save yet.</p>}
          {save && save.user_id === id && (
            <p>
              Cloud · {save.snapshot.game.xp} XP · {total(save.snapshot.game, 'completed')} missions ·{' '}
              {new Date(save.saved_at).toLocaleString()}
            </p>
          )}
          {confirm ? (
            <div className="ks-actions">
              <strong>
                {confirm === 'load'
                  ? 'Replace progress on this device?'
                  : save
                    ? 'Replace the cloud copy with this device’s progress?'
                    : 'Save this device’s progress to your account?'}
              </strong>
              <button className="ks-btn ks-bright" onClick={transfer}>
                Confirm
              </button>
              <button className="ks-btn" onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </div>
          ) : (
            <div className="ks-actions">
              <button
                disabled={save === undefined || busy}
                className="ks-btn ks-bright"
                onClick={() => setConfirm('save')}
              >
                <Upload /> Save to cloud
              </button>
              {save && (
                <button disabled={busy} className="ks-btn" onClick={() => setConfirm('load')}>
                  <Download /> Restore
                </button>
              )}
              <button disabled={busy} className="ks-btn" onClick={() => setReload((n) => n + 1)}>
                <RefreshCw /> Refresh
              </button>
            </div>
          )}
        </>
      ) : (
        <form className="ks-actions" onSubmit={authenticate}>
          <input
            type="email"
            required
            autoComplete="email"
            name="email"
            aria-label="Email address"
            placeholder="Email address"
          />
          <input
            type="password"
            required
            autoComplete={create ? 'new-password' : 'current-password'}
            minLength={6}
            name="password"
            aria-label="Password"
            placeholder="Password"
          />
          <button type="submit" className="ks-btn ks-bright" disabled={busy}>
            {create ? 'Create account' : 'Sign in'}
          </button>
          {import.meta.env.VITE_SUPABASE_GOOGLE === 'true' && (
            <button
              type="button"
              className="ks-btn"
              disabled={busy}
              onClick={async () => {
                const { error } = await client.auth.signInWithOAuth({
                  provider: 'google',
                  options: { redirectTo: location.origin },
                })
                if (error) setMessage('Google sign-in unavailable. Try email.')
              }}
            >
              Continue with Google
            </button>
          )}
        </form>
      )}
      <p role="status">{message}</p>
    </section>
  )
}

// Keep headroom below the database’s 1 MiB jsonb constraint for expanded
// whitespace and object keys. Uploading a snapshot never changes local history.
function cloudSnapshot(game: Game): Game {
  const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).byteLength
  const snapshot = { ...game, history: game.history.slice(), parked: { ...game.parked } }
  const lists = [snapshot.history]
  for (const id of courses) {
    const course = game.parked[id]
    if (!course) continue
    const history = course.history.slice()
    snapshot.parked[id] = { ...course, history }
    lists.push(history)
  }
  let bytes = encode(snapshot)
  while (bytes > 900_000) {
    const oldest = lists.filter((list) => list.length).sort((a, b) => a[0].time - b[0].time)[0]
    if (!oldest) break
    bytes -= encode(oldest.shift())
  }
  return snapshot
}
