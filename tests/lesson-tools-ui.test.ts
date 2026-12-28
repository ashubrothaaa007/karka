import { afterEach, expect, test, vi } from 'vitest'
import { voiceHealth } from '../src/services/voice'

afterEach(() => vi.unstubAllGlobals())

test('device-only practice blocks voice retries and tools before any network access', async () => {
  vi.resetModules()
  const request = vi.fn()
  vi.stubGlobal('fetch',request)
  const voice = await import('../src/services/voice')
  const tools = await import('../src/services/tools')
  const signal = new AbortController().signal
  voice.startDevicePractice()
  expect((await voice.voiceHealth(signal)).ready).toBe(false)
  await expect(voice.postVoice({ action:'speak', text:'Hello' },signal)).rejects.toThrow()
  await expect(tools.translate('Hello','ta','fromEnglish',signal)).rejects.toThrow()
  expect(request).not.toHaveBeenCalled()
})

test.each([
  [{ready:true,languageTools:true},true],
  [{ready:true},false],
  [{ready:true,languageTools:false},false],
  [{ready:true,languageTools:'true'},false],
  [{ready:'true',languageTools:true},false],
  [{ready:false,languageTools:true},false],
] as const)('only a ready gateway can advertise metered language tools (%j)', async (payload,enabled) => {
  const request = vi.fn().mockResolvedValueOnce(Response.json(payload))
  vi.stubGlobal('fetch',request)
  const result = await voiceHealth(new AbortController().signal)
  expect(result.ready).toBe(payload.ready === true)
  expect(result.languageTools === true).toBe(enabled)
  expect(request).toHaveBeenCalledOnce()
  expect(request).toHaveBeenCalledWith('/api/tea',expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({action:'health'}),
  }))
})
