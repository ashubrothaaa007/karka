import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'

// SDK 0.0.42 logs both one-use URLs and invalid transcript payloads. Keep
// the fix inside those modules. Never replace the application's console.
export function protectAgentModule(code: string, file: string, version: string) {
  const review = () => { throw Error('Review the Voice Agents browser SDK before enabling this version.') }
  if (version !== '0.0.42') review()
  const replace = (before: string, after: string, count=1) => {
    if (code.split(before).length !== count+1) review()
    code = code.replaceAll(before,after)
  }
  if (file === 'modules/socket-manager.js') {
    // Ending a call while the URL is being fetched must never open a socket.
    replace('const response = await fetch(requestUrl, fetchOptions);',
      `this.karkaSigning = new AbortController();
       const response = await fetch(requestUrl, { ...fetchOptions, redirect: 'error', cache: 'no-store',
         mode: 'same-origin', signal: this.karkaSigning.signal });`)
    replace('this.reference_id = referenceId;', 'if (this.shouldStop) return; this.reference_id = referenceId;')
    replace('this.runWebSocketLoop(wsUrl);',
      'this.runWebSocketLoop(wsUrl).catch(() => { if (!this.shouldStop) this.setState(AgentState.ERROR) });')
    // The upstream queue timer has no owner. Stop it with its socket.
    replace('setInterval(() => this.flushSendQueue(), 100);',
      'if (!this.shouldStop) this.queueTimer = setInterval(() => this.flushSendQueue(), 100);',2)
    replace('this.shouldStop = true;', `this.shouldStop = true;
      clearInterval(this.queueTimer);
      this.karkaSigning?.abort();
      this.connectedEvent?.resolve();`,3)
    // The upstream predicate considers a CONNECTING socket usable. Wait for
    // interaction_connected before exposing the microphone or "Listening".
    replace('return !this.isWsClosed();',
      'return !this.shouldStop && !!this.interactionId && this.ws?.readyState === 1;')
    replace('if (this.disconnectedEvent && !this.disconnectedEvent.promise)', 'if (this.disconnectedEvent)')
    replace('await this.sendInteractionStart();','if (this.shouldStop) return; await this.sendInteractionStart();',2)
    replace('await this.onWebSocketOpen();', 'if (this.shouldStop) return; await this.onWebSocketOpen();',2)
    replace('await this.routeMessage(message);','if (!this.shouldStop) await this.routeMessage(message);',2)
    replace('await this.onStop();','try { await this.onStop() } catch { /* continue closing the socket */ }')
  }
  if (file === 'modules/voice-agent.js') {
    replace('this.audioQueue.start();', 'if (!this.shouldStop) this.audioQueue.start();')
  }
  if (file === 'interfaces/browser.js') {
    // An unresolved permission prompt can outlive the call and deliver a
    // microphone after stop(). Stop all late grants before creating a source.
    const grant = 'this.mediaStream = await this.getMicStreamWithFallback();'
    replace(grant, `if (this.karkaStopped) throw new Error("Call cancelled")
      ${grant}
      if (this.karkaStopped) {
        this.mediaStream.getTracks().forEach(t=>t.stop())
        this.mediaStream=undefined
        throw new Error("Call cancelled")
      }
      this.karkaSetCapture(false)
      this.mediaStream.getAudioTracks().forEach(track =>
        track.addEventListener('ended', () => this.karkaOnTrackEnded?.(), {once: true}))`)
    // A callback-only mute allows a partial PCM chunk to straddle unmute.
    // Gate the track and clear both the ring and the resampler at each edge.
    replace('async stop() {',`karkaSetCapture(enabled) {
       this.karkaCapture = enabled && !this.karkaStopped
       this.mediaStream?.getAudioTracks().forEach(t => { t.enabled = this.karkaCapture })
       this.inputByteRing?.fill(0)
       this.inputByteWrite = this.inputByteRead = this.inputByteCount = 0
       this.inputResampleIdx = this.inputResamplePrev = 0
     }
     async stop() { this.karkaStopped = true; this.karkaSetCapture(false);`)
    replace('async handleCapturedSamples(samples) {',
      'async handleCapturedSamples(samples) { if (!this.karkaCapture) return;')
    replace('const srcRate = this.audioContext?.sampleRate || this.sampleRate;',
      'if (!this.karkaCapture) return; const srcRate = this.audioContext?.sampleRate || this.sampleRate;')
    replace('const float32 = this.decodeInt16PCM(audio);',
      'if (this.karkaStopped || !this.playbackContext) return; const float32 = this.decodeInt16PCM(audio);')
    replace('await this.loadWorklet(this.audioContext, code);',
      'await this.loadWorklet(this.audioContext, code); if (this.karkaStopped) throw new Error("Call cancelled");')
    // A rejected permission request must never open two more mic prompts.
    const start=code.indexOf('async getMicStreamWithFallback()')
    const end=code.indexOf('async handleCapturedSamples(',start)
    if (start<0 || end<0) review()
    const fallback=code.slice(start,end)
    if (fallback.split('catch {').length!==3) review()
    code=code.slice(0,start)+fallback.replaceAll('catch {',
      'catch (error) { if (this.karkaStopped || error?.name !== "OverconstrainedError") throw error;')+code.slice(end)
  }
  code = code.replace(/console\.(?:log|warn|error)\([^\r\n]*\);/g,'void 0;')
  if (/\bconsole\s*[.\[]/.test(code)) review()
  return code
}

export function agentSdk(): Plugin {
  return {
    name:'karka-voice-agent-privacy',
    enforce:'pre',
    config:()=>({ optimizeDeps:{ exclude:['@sarvam/voice-agents-sdk','@sarvam/voice-agents-sdk/browser'] } }),
    transform(code,id) {
      const path = id.replaceAll('\\','/').split('?')[0]
      const folder = '/@sarvam/voice-agents-sdk/dist/'
      const pos = path.lastIndexOf(folder)
      if (pos<0 || !path.endsWith('.js')) return
      const root = path.slice(0,pos+folder.length)
      const file = path.slice(root.length)
      const {version} = JSON.parse(readFileSync(resolve(dirname(root),'package.json'),'utf8'))
      return { code: protectAgentModule(code,file,version), map:null }
    },
  }
}
