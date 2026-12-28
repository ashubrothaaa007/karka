import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { ArrowRight, ChevronLeft, Mail } from 'lucide-react'
import { Kili } from './Art'
import { Coast } from './Scenery'
import { Brand } from './Hud'
import { AccountContext, type Account } from './Account'
import { client } from '../services/cloud'
import { cloudTarget } from '../services/cloudTarget'
import { copyDeviceSave, deviceSaveAvailable } from '../services/game'
import { AccountPanel } from './Account'
import '../styles/profile.css'
import '../styles/account.css'

function accountFor(session: Session | null): Account | null {
  const user = session?.user
  if (!user?.id || user.is_anonymous || !user.email || !user.email_confirmed_at) return null
  return { id: user.id, email: user.email }
}

function EmailStart({ checking, practice }: { checking: boolean; practice: () => void }) {
  const [address, setAddress] = useState('')
  const [sent, setSent] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(0)
  const [rateLimited, setRateLimited] = useState(false)
  const waiting = wait > 0 && (!sent || rateLimited)
  const [issue, setIssue] = useState('')
  const lock = useRef(false)
  const pin = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (sent) pin.current?.focus()
  }, [sent])
  useEffect(() => {
    if (!wait) return
    const timer = window.setTimeout(() => setWait(n => Math.max(0, n - 1)), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  async function authenticate(send: boolean) {
    if (lock.current || checking || waiting || (send && wait)) return
    const email = sent || address.trim()
    const token = code.trim()
    if (!send && !/^\d{6,10}$/.test(token)) {
      setIssue('Enter the full code from your email.')
      return
    }
    lock.current = true
    setBusy(true)
    setIssue('')
    try {
      if (send) {
        const { error } = await client.auth.signInWithOtp({
          // Match the exact root in Supabase's redirect allowlist. Never include a query or hash.
          email, options: { shouldCreateUser: true, emailRedirectTo: window.location.origin + '/' },
        })
        if (error) throw error
        setSent(email)
        setCode('')
        setRateLimited(false)
        setWait(60)
      } else {
        const { data, error } = await client.auth.verifyOtp({ email, token, type: 'email' })
        if (error || !accountFor(data.session)) throw error ?? Error('No session')
        // Only the authenticated session listener may open the game.
      }
    } catch (err) {
      const limited = err && typeof err === 'object' && 'status' in err && err.status === 429
      if (limited) {
        setRateLimited(true)
        setWait(60)
      }
      setIssue(limited ? 'Too many requests. Please wait before trying again.'
        : !navigator.onLine ? 'Check your internet connection and try again.'
        : send ? 'We couldn’t send an email. Check the address and try again.'
        : 'That code didn’t work. Check the latest email or request another code.')
    } finally {
      setBusy(false)
      lock.current = false
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void authenticate(!sent)
  }
  return <main className="k-game ka-entry">
    <div className="k-shade kp-shade">
      <section className="kp-card is-intro ka-card" aria-labelledby="ka-title">
        <div className="kp-picture">
          <Coast />
          <Brand course="ta" location="10 languages · 10 cities" />
          <Kili size={224} mood="encouraging" />
        </div>
        <p className="kp-tagline">Don’t just speak. <span>Learn.</span></p>
        <form className="kp-form" onSubmit={submit} aria-busy={busy || checking}>
          {sent && <button className="kp-back" disabled={busy} type="button" onClick={() => {
            setSent(''); setIssue(''); setCode('')
          }}><ChevronLeft size={16} /> Change email</button>}
          <span className="kp-label">Welcome to KARKA</span>
          <h1 id="ka-title">{sent ? 'Check your email' : 'Let’s get started'}</h1>
          {checking ? <p role="status">Checking your sign-in…</p> : <>
            {sent ? <>
              <p className="ka-address">We sent a sign-in email to <b>{sent}</b>.</p>
              <p className="ka-note">{cloudTarget?.local
                ? 'Enter the code from your email. Local sign-in requires a code.'
                : 'Enter the code below. If your email has a link instead, open it in this browser on this device.'}</p>
              <label className="kp-name">Email code
                <input ref={pin} inputMode="numeric" autoComplete="one-time-code" maxLength={10}
                  placeholder="Enter your code" value={code} required disabled={busy}
                  onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
              </label>
            </> : <>
              <p>Enter your email to sign in or create your account.</p>
              <label className="kp-name">Email address
                <input type="email" name="email" autoComplete="email" autoCapitalize="none"
                  spellCheck={false} required maxLength={254} placeholder="you@example.com"
                  value={address} disabled={busy} onChange={e => setAddress(e.target.value)} />
              </label>
            </>}
            {issue && <p role="alert" className="ka-error">{issue}</p>}
            <button type="submit" className="kp-submit" disabled={busy || waiting}>
              {busy ? 'Please wait…' : waiting ? 'Try again in ' + wait + 's' : sent ? 'Verify and continue' : 'Continue'}
              <ArrowRight size={19} />
            </button>
            {sent ? <button type="button" className="kp-skip" disabled={busy || !!wait}
              onClick={() => void authenticate(true)}>{wait ? 'Resend in ' + wait + 's' : 'Resend email'}</button>
              : <small><Mail size={15} aria-hidden="true" /> We’ll send you a sign-in email.</small>}
            <button type="button" className="kp-skip" disabled={busy} onClick={practice}>Practise offline</button>
            <small>Uses this browser’s game. Voice and cloud saves require sign-in.</small>
          </>}
        </form>
      </section>
    </div>
  </main>
}

function DeviceSave({ owner, signal, children }: { owner: string; signal: AbortSignal; children: ReactNode }) {
  const [offer, setOffer] = useState(() => deviceSaveAvailable(owner))
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  async function copy() {
    if (busy || signal.aborted) return
    setBusy(true)
    const commit = () => !signal.aborted && copyDeviceSave(owner)
    try {
      const copied = navigator.locks
        ? await navigator.locks.request('karka:import-save', { signal }, commit)
        : commit()
      if (copied) setOffer(false)
      else setFailed(true)
    } catch {
      if (!signal.aborted) setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  if (!offer) return children
  return <main className="k-game ka-entry">
    <div className="k-shade kp-shade">
      <section className="kp-card ka-choice" aria-labelledby="ka-copy">
        <div className="kp-form">
          <h1 id="ka-copy">Played here before?</h1>
          <p>This browser has an earlier game. Continue only if it’s yours. It stays on this device.</p>
          <button className="kp-submit" disabled={busy} onClick={copy}>Continue my game</button>
          <button className="kp-skip" disabled={busy} onClick={() => setOffer(false)}>Start a new game</button>
          {failed && <p role="alert">Couldn’t copy the save. The original is safe. Reload and try again.</p>}
          <AccountPanel compact />
        </div>
      </section>
    </div>
  </main>
}

type SignedIn = { user: Account; controller: AbortController }

export default function AccountGate({ children, practice }: { children: (user: Account) => ReactNode; practice: () => void }) {
  const [auth, setAuth] = useState<SignedIn | null>()
  const [stalled, setStalled] = useState(false)
  useEffect(() => {
    let active = true
    let current: SignedIn | null = null
    const timeout = window.setTimeout(() => active && setStalled(true), 12000)
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      window.clearTimeout(timeout)
      setStalled(false)
      const account = accountFor(session)
      if (current && account && current.user.id === account.id && current.user.email === account.email) return
      // Cancel pending import locks as soon as the session changes, even
      // before React has unmounted the previous account's screen.
      current?.controller.abort()
      current = account ? { user: account, controller: new AbortController() } : null
      setAuth(current)
    })
    return () => {
      active = false
      current?.controller.abort()
      window.clearTimeout(timeout)
      data.subscription.unsubscribe()
    }
  }, [])
  if (stalled && auth === undefined) return <main className="k-load">
    <button onClick={() => location.reload()}>Couldn’t check sign-in. Try again</button>
    <button onClick={practice}>Practise offline</button>
  </main>
  if (!auth) return <EmailStart checking={auth === undefined} practice={practice} />
  const { user, controller } = auth
  return <AccountContext.Provider key={user.id} value={user}>
    <DeviceSave owner={user.id} signal={controller.signal}>{children(user)}</DeviceSave>
  </AccountContext.Provider>
}
