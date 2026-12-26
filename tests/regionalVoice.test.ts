import { expect, test, vi } from 'vitest'
import { encodeWave } from '../src/services/recording'
import { createHandler } from '../supabase/functions/tea/server'
import { languages, type Course } from '../supabase/functions/tea/languages'
import { missionsFor } from '../supabase/functions/tea/serverMissions'
import {
  maxDocumentBytes, sampleRate, sourceLimit, validateAssessment, weights,
} from '../supabase/functions/tea/contract'

const courses = Object.keys(languages) as Course[]
const gatewayToken = 'private test gateway '.repeat(3).trim()
const clip = encodeWave(new Float32Array(sampleRate).fill(0.25))
const provider = () => {
  const request = vi.fn<typeof fetch>()
  const handler = createHandler({ request, apiKey: 'fixture', gatewayToken })
  const post = (body: object, more: Record<string, string> = {}) => handler(new Request('http://localhost/tea', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-karka-token': gatewayToken, ...more },
    body: body instanceof Blob ? body : JSON.stringify(body),
  }))
  const send = (data: object) => request.mockResolvedValueOnce(Response.json(data))
  const sent = () => JSON.parse(String(request.mock.lastCall?.[1]?.body))
  return { request, post, send, sent }
}

test.each(courses)('Saaras, Bulbul, and Mayura use the official REST locale and script for %s', async target => {
  const { request, post, send, sent } = provider()
  const text = languages[target].menu[0]
  const language_code = target + '-IN'
  const speak = { action: 'speak', text, target }
  const input = { 'content-type': 'audio/wav', 'x-karka-target': target }
  send({ transcript: text, language_code })
  expect(await (await post(clip, input)).json()).toEqual({ transcript: text })
  const form = request.mock.lastCall?.[1]?.body as FormData
  expect(form.get('model')).toBe('saaras:v4')
  expect(form.get('language_code')).toBe(language_code)
  expect(form.get('mode')).toBe('transcribe')
  const audio = Buffer.from(await clip.arrayBuffer()).toString('base64')
  for (let mission = 0; mission < 8; mission++) {
    send({ audios: [audio] })
    expect((await post({ ...speak, mission, speaker: 'override' })).status).toBe(200)
    const body = sent()
    expect(body).toMatchObject({ model: 'bulbul:v4-flash', language_code, text, output_audio_codec: 'wav' })
    expect(body.speaker).toContain('_' + (target === 'od' ? 'or' : target) + '_')
  }
  const english = 'Please give me one.'
  for (const direction of ['fromEnglish', 'toEnglish']) {
    const fromEnglish = direction === 'fromEnglish'
    const translation = fromEnglish ? text : english
    const input = fromEnglish ? english : text
    send({ translated_text: translation, request_id: 'private metadata' })
    expect(await (await post({ action: 'translate', direction, target, text: input })).json()).toEqual({ translation })
    expect(request.mock.lastCall?.[0]).toBe('https://api.sarvam.ai/translate')
    expect(sent()).toMatchObject({
      model: 'mayura:v1', input, numerals_format: 'international',
      source_language_code: fromEnglish ? 'en-IN' : language_code,
      target_language_code: fromEnglish ? language_code : 'en-IN',
    })
  }
  expect(request).toHaveBeenCalledTimes(11)
})

test.each(courses.filter(c => c !== 'ta' && c !== 'ml'))(
  '105B receives the correct %s scene and memory, while points remain server-owned', async target => {
    const { post, send, sent } = provider()
    const mission = missionsFor(target)[0]
    const [previous, turn, next] = mission.turns
    const line = next?.owner ?? mission.goodbye
    const { reply } = turn
    const history = [{ learner: previous.reply.ml, biju: turn.owner.ml }]
    const request = { action: 'conversation', mission: 0, step: 1, target, history, text: reply.ml }
    const parts = Object.keys(weights).map(name => ({
      name, issue: name === 'grammar' ? 'minor' : 'none', reasonEn: 'A brief answer.',
      correctionEn: 'Use the full verb.',
    }))
    const answer = {
      native: line.ml, roman: line.roman, en: line.en, intent: 'met',
      learnerNative: reply.ml, learnerRoman: reply.roman, meaningEn: reply.en,
      suggestion: reply.ml, suggestionRoman: reply.roman, suggestionEn: reply.en,
      explanationEn: 'You used a short reply.', vocabularyEn: turn.tip,
      score: 123, xp: 1e5, parts,
    }
    send({ choices: [{ message: { content: JSON.stringify(answer) } }] })
    const response = await post(request)
    expect(response.status).toBe(200)
    const result = (await response.json()).answer
    expect(validateAssessment(result, target)).toBe(true)
    expect(result).toMatchObject({ score: 95, target, ml: line.ml, learnerMl: reply.ml })
    expect(result).not.toHaveProperty('xp')
    const { model, messages } = sent()
    expect(model).toBe('sarvam-105b')
    expect(messages[0].content).toContain(languages[target].name)
    expect(messages[0].content).toContain(languages[target].grammar)
    expect(JSON.parse(messages[1].content)).toMatchObject({
      place: mission.place, personality: mission.personality, objective: turn.goal, nextLine: line.ml,
      previous: [{ learner: previous.reply.ml, npc: turn.owner.ml }], alternatives: turn.alternatives,
    })
    send({ choices: [{ message: { content: JSON.stringify({ tip: 'Try ' + reply.ml }) } }] })
    expect((await post({ action: 'tip', mission: 0, step: 1, target })).status).toBe(200)
    expect(sent().messages[0].content).toContain(languages[target].name)
  },
)

test('invalid locale, input language, document consent and size fail before a provider call', async () => {
  const { post, request, send } = provider()
  const translate = { action: 'translate', direction: 'toEnglish', target: 'hi', text: 'चाय' }
  for (const patch of [
    { direction: 'both' }, { text: 'test' }, { text: 'நன்றி' }, { text: 'च'.repeat(sourceLimit + 1) },
    { text: '<script>चाय</script>' }, { direction: 'fromEnglish' }, { target: 'or' }, { target: 'constructor' },
    { target: 'en' }, { target: undefined }, { action: 'scan', ticket: 'untrusted' },
    { action: 'study', translation: 'अंग्रेज़ी' }, { action: 'speak', target: 'en', mission: 1, text: 'Hello' },
  ]) expect((await post({ ...translate, ...patch })).status).toBe(400)
  const upload = { 'content-type': 'image/png', 'x-karka-target': 'hi', 'x-karka-consent': 'yes' }
  const large = new Blob([new Uint8Array(maxDocumentBytes + 1)])
  expect((await post(large, { ...upload, 'x-karka-consent': 'no' })).status).toBe(400)
  expect((await post(large, upload)).status).toBe(413)
  expect((await post(clip, upload)).status).toBe(400)
  expect(request).not.toHaveBeenCalled()
  send({ translated_text: 'நன்றி' })
  expect((await post(translate)).status).toBe(502)
  send({ audios: [Buffer.from(await clip.arrayBuffer()).toString('base64')] })
  expect((await post({ action: 'speak', text: 'Hello', target: 'en' })).status).toBe(200)
})
