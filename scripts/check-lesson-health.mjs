// No cookies, credentials, audio, retries, redirects or billable actions.
const origin = 'https://karka-roan.vercel.app'
try {
  const response = await fetch(origin + '/api/tea', {
    method: 'POST', redirect: 'error', cache: 'no-store', credentials: 'omit',
    headers: { origin, 'x-karka-client': 'lesson', 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'health' }), signal: AbortSignal.timeout(10000),
  })
  const data = response.ok && response.headers.get('content-type')?.includes('application/json')
    ? await response.json() : undefined
  if (response.status === 200 && data?.ready === true) {
    console.log('Lesson gateway ready. Sarvam audio and billing were not tested.')
  } else {
    process.exitCode = 1
    if (response.status === 200 && data?.ready === false)
      console.log('Lesson voice paused. Check the deployed revision, mode, ledger and pricing window.')
    else if (response.status === 429) console.log('Rate limited. Check again later.')
    else console.log('Lesson gateway unavailable. HTTP', response.status, 'Check the origin, firewall and Edge configuration.')
  }
} catch {
  process.exitCode = 2
  console.error('Could not verify the public lesson gateway. Check deployment, connectivity and the JSON response.')
}
