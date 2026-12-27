// The optional, authenticated developer pilot reuses the production issuer.
// Only HTTP signing passes through Vite. The SDK connects to Sarvam by WSS.
import { createVoiceAgentIssuer } from '../api/voice-agent.ts'

export function serveAgent(vite,origin,pilot) {
  const issue=createVoiceAgentIssuer(process.env,origin,fetch,pilot)
  vite.middlewares.use('/api/voice-agent',async (req,res)=>{
    const controller=new AbortController()
    res.once('close',()=>controller.abort())
    try {
      if (req.method!=='GET' || !req.url?.startsWith('/?')) {
        res.writeHead(400).end()
        return
      }
      const headers=new Headers()
      for(const name of ['host','origin','sec-fetch-site','authorization','x-karka-client','x-karka-course','x-karka-consent','x-karka-mode','x-karka-notice','x-karka-session','x-karka-pilot']) {
        if(typeof req.headers[name]==='string') headers.set(name,req.headers[name])
      }
      const request=new Request(origin+'/api/voice-agent'+req.url.slice(1),{headers,signal:controller.signal})
      const response=await issue(request)
      res.writeHead(response.status,Object.fromEntries(response.headers)).end(await response.text())
    } catch { res.writeHead(503).end() }
  })
}
