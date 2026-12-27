// Public client keys only. Do not infer privileges from an unverified JWT.
export function isPublishable(value: string | undefined): value is string {
  return !!value && /^sb_publishable_[\w-]{12,200}$/.test(value)
}

export function browserSupabase(url: string | undefined, key: string | undefined, origin?: string) {
  if (!url || !isPublishable(key) || !URL.canParse(url)) return
  const target = new URL(url)
  // Preserve HTTPS projects and custom HTTPS domains for cloud saves.
  if (target.protocol === 'https:' && !target.username && !target.password && !target.search && !target.hash)
    return {url, key, local:false}
  // The development exception must be compiled out of production builds.
  // Raw origin equality also rejects aliases, credentials, paths and query strings.
  if (import.meta.env.DEV && origin && URL.canParse(origin)) {
    const app = new URL(origin)
    if (target.origin === url && target.protocol === 'http:' && target.hostname === '127.0.0.1'
      && target.port === '54321' && app.origin === origin && app.protocol === target.protocol
      && app.hostname === target.hostname && (app.port === '5173' || app.port === '5174'))
      return {url, key, local:true}
  }
}
