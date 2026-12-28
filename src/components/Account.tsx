import { createContext, useContext, useState } from 'react'
import { LogOut } from 'lucide-react'
import { devicePractice } from '../services/voice'

export type Account = { id: string; email: string }
export const AccountContext = createContext<Account | null>(null)

export function AccountPanel({ compact = false }: { compact?: boolean }) {
  const user = useContext(AccountContext)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!user) return devicePractice ? <section className="ka-account" aria-label="Account">
    <strong>Offline practice</strong>
    <button type="button" onClick={() => location.replace(location.origin + '/')}>Sign in with email</button>
  </section> : null
  async function signOut() {
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      const { client } = await import('../services/cloud')
      const { error } = await client.auth.signOut({ scope: 'local' })
      if (error) throw error
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  return <section className={'ka-account' + (compact ? ' ka-small' : '')} aria-label="Account">
    <div>
      <strong>{compact ? 'Signed in as' : 'Account'}</strong>
      <span>{user.email}</span>
    </div>
    <button type="button" disabled={busy} onClick={signOut}>
      <LogOut size={16} /> {busy ? 'Signing out…' : 'Sign out'}
    </button>
    {failed && <span role="alert">Couldn’t sign out. Check your connection and try again.</span>}
  </section>
}
