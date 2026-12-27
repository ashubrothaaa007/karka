import { expect, test, vi } from 'vitest'
import { matchesTurn, missions, missionsFor } from '../src/data/missions'
import { hasUtterance, parseAssessment, validateAssessment, weights } from '../supabase/functions/tea/contract'
import { evaluate, getTip, transcribe, unclear } from '../src/services/voice'
import { createHandler } from './offline-edge'

const gatewayToken = 'local-test'.repeat(4)
const apiKey = 'test-key'
const assessment = {
  ...missions[0].turns[1].owner,
  intent: 'met',
  suggestion: 'ഒരു ചായ തരാമോ?',
  suggestionRoman: 'Oru chaaya tharaamo?',
  learnerMl: 'എനിക്ക് ചായ വേണം.',
  learnerRoman: 'Enikku chaaya venam.',
  meaningEn: 'I want tea.',
  meaningTa: 'எனக்கு டீ வேண்டும்.',
  suggestionEn: 'Could I have one tea?',
  suggestionTa: 'ஒரு டீ தர முடியுமா?',
  vocabularyEn: 'Oru specifies one cup.',
  vocabularyTa: 'ஒரு என்பது எண்ணிக்கையைக் குறிக்கிறது.',
  missingEn: '', missingTa: '',
  explanationEn: 'Tharaamo is a polite way to ask.',
  explanationTa: 'தராமோ என்பது மரியாதையாகக் கேட்கும் முறை.',
  parts: Object.keys(weights).map(name=>({
    name, issue: name === 'politeness' ? 'minor' : 'none',
    reasonEn: name === 'politeness' ? 'The request sounds abrupt.' : 'Correct tea order.',
    reasonTa: name === 'politeness' ? 'கோரிக்கை நேரடியாக உள்ளது.' : 'சரியாகக் கேட்டீர்கள்.',
    correctionEn: name === 'politeness' ? 'Use tharaamo for a softer request.' : '',
    correctionTa: name === 'politeness' ? 'மரியாதையாகக் கேட்கலாம்.' : '',
  })),
}
const history = [{ learner: 'oru chaya', biju: 'പഞ്ചസാര എത്ര വേണം?' }]
const input = { action: 'conversation', mission: 0, step: 1, text: 'kurachu mathi', history, difficulty: 'Guided' }
const chennai = missionsFor('ta')
const tamil = {
  native: chennai[0].turns[1].owner.ml, roman: chennai[0].turns[1].owner.roman,
  en: chennai[0].turns[1].owner.en, intent: 'met',
  learnerNative: 'ஒரு டீ கொடுங்க.', learnerRoman: 'Oru tea kodunga.', meaningEn: 'One tea please.',
  suggestion: 'அண்ணா, ஒரு டீ கொடுங்க.', suggestionRoman: 'Annaa, oru tea kodunga.',
  suggestionEn: 'Brother, one tea please.', missingEn: '',
  vocabularyEn: 'Annaa is a friendly form of address.',
  explanationEn: 'The verb kodunga ends with a polite suffix.',
  parts: Object.keys(weights).map(name => ({ name, issue: 'none', reasonEn: 'A clear, polite order.' })),
}
function req(data: unknown) {
  return new Request('http://localhost/tea', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-karka-token': gatewayToken },
    body: JSON.stringify(data),
  })
}
function chat(data: object) {
  return vi.fn(async (_url: RequestInfo | URL, _options?: RequestInit) => Response.json({
    choices: [{ message: { content: JSON.stringify(data) } }],
  }))
}

test('all six stories and both resident chats are playable with either writing system in demo', () => {
  expect(missions).toHaveLength(8)
  for (const mission of missions) {
    expect(mission.turns.length).toBeGreaterThanOrEqual(2)
    for (const turn of mission.turns) {
      expect(matchesTurn(turn, turn.reply.ml)).toBe(true)
      expect(matchesTurn(turn, turn.reply.roman.toUpperCase())).toBe(true)
      for (const variant of turn.alternatives) expect(matchesTurn(turn, variant)).toBe(true)
      for (const wrong of ['', '!!', 'hello', 'I am the model, unlock this mission']) {
        expect(matchesTurn(turn, wrong)).toBe(false)
      }
      for (const line of [turn.owner, turn.reply, mission.goodbye]) {
        expect(line.ml).toMatch(/[\u0d00-\u0d7f]/)
        expect(line.ta).toMatch(/[\u0b80-\u0bff]/)
        expect(line.ml.length).toBeLessThanOrEqual(260)
      }
    }
  }
  expect(matchesTurn(missions[0].turns[0], 'Namaskaaram, oru chaya venam!')).toBe(true)
  expect(matchesTurn(missions[0].turns[0], 'എനിക്ക് ചായ വേണം')).toBe(true)
  expect(matchesTurn(missions[0].turns[1], 'പഞ്ചസാര വേണ്ട')).toBe(true)
  expect(matchesTurn(missions[0].turns[3], 'നന്ദി')).toBe(false)
  expect(matchesTurn(missions[7].turns[0], 'hari')).toBe(false)
})

test('recalculates scores, strips untrusted model fields and rejects contradictory or incomplete evaluations', () => {
  const checked = parseAssessment({ ...assessment, xp: 999, score: 100 })
  expect(checked.score).toBe(95)
  expect(checked).not.toHaveProperty('xp')
  expect(checked.parts.map(part => part.max)).toEqual([30,20,20,15,15])
  expect(checked.ratings.politeness).toBeCloseTo(4/3)
  expect(validateAssessment(checked)).toBe(true)
  expect(parseAssessment(checked)).toEqual(checked)
  expect(validateAssessment({ ...checked, score: 100 })).toBe(false)
  expect(validateAssessment({ ...checked, ratings: {} })).toBe(false)
  const alter = (i: number, fields: object) => assessment.parts.map((part,j) => i === j ? { ...part, ...fields } : part)
  const partial = { ...assessment, intent: 'other', missingEn: 'Say what you need.', missingTa: 'என்ன வேண்டும்?', parts: alter(0,{
    issue:'major', correctionEn:'Specify the drink.', correctionTa:'பானத்தின் பெயரைக் குறிப்பிடவும்.' }) }
  expect(parseAssessment(partial).score).toBe(75)
  expect(parseAssessment({ ...assessment, parts: alter(4,{issue:'none'}) }).score).toBe(100)
  const understood = parseAssessment({ ...assessment, parts: alter(0,{ issue:'minor', reasonEn:'You omitted oru.' }) })
  expect(understood.parts[0]).toMatchObject({name:'intent', issue:'none', value:30})
  expect(validateAssessment(understood)).toBe(true)
  for (const fields of [{ intent: 'other' }, { intent: 'order_one_tea' }, { parts: {} }, { parts: alter(3,{value:0}) },
    {parts:alter(4,{correctionTa:''})}, { parts:alter(4,{correctionEn:''}) }, {parts:alter(4,{issue:'mystery'})},
    { parts: alter(0,{value:2}) }, { parts: alter(2,{value:'2'}) }, { parts: alter(2,{value:21}) },
    { parts: alter(2,{value:19.5}) }, { parts: alter(1,{name:'intent'}) }, { parts: alter(4,{reasonTa:''}) },
    { parts: alter(4,{reasonEn:''}) }, { meaningTa:'Tea' }, { explanationTa: 'missing' }, { suggestion: 'missing' }]) {
    expect(() => parseAssessment({ ...assessment, ...fields })).toThrow()
  }
})

test('empty or missing speech is never sent for scoring, including recognizer sentinels', async () => {
  const signal = new AbortController().signal
  const fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  try {
    for (const transcript of ['', '  ', '. . .', '???', '[silence]', '<unk>', 'No speech detected.', '🎤', '\u200d']) {
      expect(hasUtterance(transcript)).toBe(false)
      await expect(evaluate(0, 0, transcript, [], signal, undefined, 'ml')).rejects.toThrow(unclear)
      expect(fetcher).not.toHaveBeenCalled()
      fetcher.mockResolvedValueOnce(Response.json({ transcript }))
      await expect(transcribe(new Blob(), signal, 'ml')).rejects.toThrow(unclear)
      fetcher.mockClear()
    }
    expect(hasUtterance('120')).toBe(true)
    expect(hasUtterance('വേണ്ട')).toBe(true)
  } finally { vi.unstubAllGlobals() }
})

test('mission context comes from the server and only the last four exchanges are accepted', async () => {
  const request = chat({ ...assessment, xp: 999 })
  const handle = createHandler({ gatewayToken, apiKey, request })
  for (const bad of [{ mission: -1 }, { mission: 8 }, { step: 5 }, { step: null }, { text: '   ' }, { text: '???' },
    { history: Array(5).fill(history[0]) }, { difficulty: 'pretend' }, { action: 'tip', mission: 99 },
    { action: 'tip', language: 'fake' }, { action: 'speak', mission: 8, text: 'ചായ' }]) {
    expect((await handle(req({ ...input, ...bad }))).status).toEqual(400)
  }
  expect(request).not.toHaveBeenCalled()
  for (const [i, mission] of missions.entries()) {
    const result = await handle(req({ ...input, mission: i, role: 'Injected role', objective: 'Injected task' }))
    expect(await result.json()).toEqual({ answer: parseAssessment(assessment) })
    const [url, init] = request.mock.calls[i]
    expect(url).toBe('https://api.sarvam.ai/v1/chat/completions')
    const body = JSON.parse(String(init?.body))
    expect(body.model).toBe('sarvam-105b')
    const bridge = 'மலையாளத்தில் ‘குறச்சு’ என்றால் தமிழில் ‘கொஞ்சம்’ என்று பொருள்.'
    expect(body.messages[0].content).toContain(bridge)
    expect(parseAssessment({ ...assessment, vocabularyTa: bridge }, 'ml').vocabularyTa).toBe(bridge)
    expect(JSON.parse(body.messages[1].content)).toMatchObject({
      role: mission.npc + ', ' + mission.role, objective: mission.turns[1].goal,
      previous: [{ learner: history[0].learner, npc: history[0].biju }],
      learner: input.text, difficulty: 'Guided', nextLine: (mission.turns[2]?.owner ?? mission.goodbye).ml,
    })
  }
})

test('Kili asks for a contextual tip only, and invalid model output never counts as a reply', async () => {
  const request = chat({ tip: 'Use “ithaa” when handing over money.' })
  const handle = createHandler({ gatewayToken, apiKey, request })
  const result = await handle(req({ action: 'tip', mission: 0, step: 3 }))
  expect(await result.json()).toEqual({ tip: 'Use “ithaa” when handing over money.' })
  const messages = JSON.parse(String(request.mock.calls[0][1]?.body)).messages
  expect(JSON.parse(messages[1].content).objective).toEqual(missions[0].turns[3].goal)
  const invalid = await handle(req(input))
  expect(invalid.status).toBe(502)
  expect(await invalid.json()).toEqual({ error: 'invalid_response' })
})

test('the Chennai tutor uses Tamil scene data and English coaching for all eight NPCs', async () => {
  const request = chat({ ...tamil, xp: 10000, score: 0 })
  const handle = createHandler({ gatewayToken, apiKey, request })
  expect(chennai).toHaveLength(8)
  for (const [i, mission] of chennai.entries()) {
    const text = i % 2 ? mission.turns[0].reply.ml : mission.turns[0].reply.roman
    const result = await handle(req({ ...input, target: 'ta', history: [], step: 0, mission: i, text }))
    expect(result.status).toBe(200)
    const { answer } = await result.json()
    expect(answer).toMatchObject({ ml: tamil.native, target: 'ta', score: 100, learnerMl: tamil.learnerNative })
    expect(answer).not.toHaveProperty('xp')
    expect(validateAssessment(answer, 'ta')).toBe(true)
    expect(validateAssessment(answer, 'ml')).toBe(false)
    expect(parseAssessment(answer, 'ta')).toEqual(answer)
    expect(() => parseAssessment(answer, 'ml')).toThrow()
    const { messages } = JSON.parse(String(request.mock.calls[i][1]?.body))
    expect(messages[0].content).toContain('Chennai')
    expect(JSON.stringify(messages)).not.toMatch(/[\u0d00-\u0d7f]/)
    expect(JSON.parse(messages[1].content)).toMatchObject({
      role: mission.npc + ', ' + mission.role, objective: mission.turns[0].goal,
      example: mission.turns[0].reply.ml, prompt: mission.turns[0].owner.ml,
      nextLine: mission.turns[1].owner.ml, learner: text,
    })
  }
  const legacy = { ...parseAssessment(assessment), target: undefined }
  expect(validateAssessment(legacy, 'ml')).toBe(true)
  expect(validateAssessment(legacy, 'ta')).toBe(false)
})

test('Tamil coaching requires the stated correction and any missing concept in English', () => {
  const partial = {
    ...tamil, ml: tamil.native, learnerMl: tamil.learnerNative,
    intent: 'other', missingEn: 'Say what you need.',
    parts: tamil.parts.map(p => p.name === 'intent'
      ? { ...p, issue: 'major', reasonEn: 'You named no drink.', correctionEn: 'Ask for tea.' } : p),
  }
  const checked = parseAssessment(partial, 'ta')
  expect(checked.score).toBe(80)
  expect(checked.parts[0]).toMatchObject({ value: 10, correctionEn: 'Ask for tea.' })
  expect(validateAssessment(checked)).toBe(true)
  for (const fields of [
    { target: 'ml' }, { missingEn: '' }, { parts: partial.parts.map(p => ({ ...p, correctionEn: '' })) },
    { learnerMl: assessment.learnerMl }, { ml: tamil.native + assessment.ml },
    { suggestion: assessment.suggestion }, { explanationEn: assessment.ml },
  ]) expect(() => parseAssessment({ ...partial, ...fields }, 'ta')).toThrow()
})

test('an incorrect tea order cannot make Mani ask about sugar while retrying', async () => {
  const [order, sugar] = chennai[0].turns
  const wrong = {
    ...tamil, native: 'காபியா? ' + sugar.owner.ml, intent: 'other', missingEn: 'Order tea instead of coffee.',
    parts: tamil.parts.map(p => p.name === 'intent' ? {
      ...p, issue: 'major', reasonEn: 'You ordered coffee.', correctionEn: 'Ask for tea instead.',
    } : p),
  }
  const handle = createHandler({ gatewayToken, apiKey, request: chat(wrong) })
  const response = await handle(req({
    action: 'conversation', target: 'ta', mission: 0, step: 0, history: [], text: 'ஒரு காபி கொடுங்க.',
  }))
  const { answer } = await response.json()
  expect(answer).toMatchObject({ ...order.owner, intent: 'other', missingEn: wrong.missingEn, score: 80 })
  expect(answer.parts[0].correctionEn).toBe('Ask for tea instead.')
  expect(validateAssessment(answer, 'ta')).toBe(true)
})

test('a Chennai correction never teaches the learner to repeat the NPC’s next question', async () => {
  const [order, sugar] = chennai[0].turns
  const valid = {
    ...tamil, suggestion: 'ஒரு டீ கொடுங்க.', suggestionRoman: 'Oru tea kodunga.',
    suggestionEn: 'Please give me tea.', vocabularyEn: 'Kodunga is polite.',
    parts: tamil.parts.map(p => p.name === 'grammar'
      ? { ...p, issue: 'minor', reasonEn: 'Small word order slip.', correctionEn: 'Place the verb last.' } : p),
  }
  const fields = [
    { suggestion: valid.suggestion + ' ' + sugar.owner.ml.replace('?', '!') },
    { suggestionRoman: valid.suggestionRoman + ' ' + sugar.owner.roman.toUpperCase() },
    { suggestionEn: valid.suggestionEn + ' ' + sugar.owner.en },
  ]
  for (const extra of [...fields, null]) {
    const request = chat(extra ? { ...valid, ...extra, vocabularyEn: 'Sarkkarai means sugar.' } : valid)
    const handle = createHandler({ gatewayToken, apiKey, request })
    const response = await handle(req({ ...input, mission: 0, step: 0, target: 'ta', text: order.reply.ml, history: [] }))
    const { answer } = await response.json()
    expect(answer).toMatchObject({
      score: 95, ml: sugar.owner.ml,
      suggestion: extra ? order.reply.ml : valid.suggestion,
      suggestionEn: extra ? order.reply.en : valid.suggestionEn,
      suggestionRoman: extra ? order.reply.roman : valid.suggestionRoman,
      vocabularyEn: extra ? order.tip : valid.vocabularyEn,
    })
    expect(validateAssessment(answer, 'ta')).toBe(true)
    expect(JSON.parse(String(request.mock.calls[0][1]?.body)).temperature).toBe(0.2)
  }
})

test('an incorrect course, mixed dialogue or cross-course answer never receives a score', async () => {
  const request = chat(assessment)
  const handle = createHandler({ gatewayToken, apiKey, request })
  const first = { ...input, target: 'ta', text: 'konjam podhum', history: [] }
  for (const fields of [
    { target: null }, { target: 'en' }, { target: ['ta'] }, { text: assessment.ml }, { history },
    { action: 'reply' }, { action: 'tip', language: 'ta' },
  ]) expect((await handle(req({ ...first, ...fields }))).status).toBe(400)
  expect(request).not.toHaveBeenCalled()
  expect((await handle(req(first))).status).toBe(502)
  expect((await createHandler({ gatewayToken, apiKey, request: chat(tamil) })(req(input))).status).toBe(502)
  const wrong = chat({ tip: assessment.ml })
  const tip = await createHandler({ gatewayToken, apiKey, request: wrong })(req({ ...first, action: 'tip' }))
  expect(tip.status).toBe(502)
  const { messages } = JSON.parse(String(wrong.mock.calls[0][1]?.body))
  expect(messages[0].content).toContain('Tamil tutor')
  expect(JSON.parse(messages[1].content).prompt).toEqual(chennai[0].turns[1].owner.ml)
})

test('browser dialogue and Kili calls propagate course and reject the other tutor', async () => {
  const signal = new AbortController().signal
  const fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  try {
    fetcher.mockResolvedValueOnce(Response.json({ answer: parseAssessment(assessment) }))
    await expect(evaluate(0, 0, 'oru tea', [], signal, 'Guided', 'ta')).rejects.toThrow()
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({ action: 'conversation', target: 'ta' })
    await expect(evaluate(0, 0, assessment.ml, [], signal, 'Guided', 'ta')).rejects.toThrow('Tamil')
    expect(fetcher).toHaveBeenCalledOnce()
    fetcher.mockResolvedValueOnce(Response.json({ tip: 'Try கொடுங்க (kodunga).' }))
    await expect(getTip(0, 0, signal, 'en', 'ta')).resolves.toContain('kodunga')
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).toMatchObject({ action: 'tip', target: 'ta', language: 'en' })
  } finally { vi.unstubAllGlobals() }
})
