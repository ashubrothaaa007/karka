import { useContext, useEffect, useState } from 'react'
import { Cloud, Download, RefreshCw, Upload } from 'lucide-react'
import { AccountContext } from './Account'
import { client } from '../services/cloud'
import { courses } from '../data/destinations'
import { completedStops, switchCourse, upgradeGame, type CourseProgress, type Game } from '../services/game'
import type { StudyProps } from '../services/study'

const table = 'karka_progress'
const fields = 'user_id, snapshot, revision, saved_at'

function total(game: Game, field: 'history' | 'completed') {
  const count = (g: CourseProgress) => field === 'completed' ? completedStops(g) : g.history.length
  return Object.values(game.parked).reduce((sum, course) => sum + count(course), count(game))
}

type Save = { user_id: string; revision: number; saved_at: string; snapshot: { version: number; game: Game } }

export default function CloudSave({ game, update }: Pick<StudyProps, 'game' | 'update'>) {
  const user = useContext(AccountContext)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [save, setSave] = useState<Save | null>()
  const [confirm, setConfirm] = useState<'load' | 'save' | null>(null)
  const [reload, setReload] = useState(0)
  const id = user?.id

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

  if (!user) return null
  return (
    <section className="ks-panel">
      <strong className="ks-row"><Cloud size={20} /> Cloud saves</strong>
      <p className="ks-note">
        Sync includes all destinations, recent conversation text and scores. Audio is never saved.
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
