import { expect, test } from 'vitest'
import { languages, type Course } from '../supabase/functions/tea/languages'
import { maxDocumentBytes, parseStudy, parseTranslation, sourceLimit } from '../supabase/functions/tea/contract'
import {
  documentForm, issueTicket, makeStudy, readDocument, readTicket,
} from '../supabase/functions/tea/documents'

const id = '019ff577-91b7-7dde-b128-c5f418d06881'
const secret = 'test fixture only '.repeat(3)
const source = 'चाय ₹10\nसमोसा ₹30'
const model = {
  roman: 'Chaay ₹10\nSamosa ₹30', explanation: 'Chaay is a noun for tea.', menu: true,
  words: [{ native: 'चाय', roman: 'chaay', en: 'tea' }, { native: 'समोसा', roman: 'samosa', en: 'samosa' }],
}

test('document tickets bind the job and course across workers and expire promptly', async () => {
  const { ticket } = await issueTicket(secret, 'hi', { job_id: id, status: 'pending' })
  expect(await readTicket(secret, 'hi', ticket)).toBe(id)
  for (const value of ['', null, '../' + ticket, ticket.replace(id, 'different-job'), 'https://example.invalid']) {
    expect(await readTicket(secret, 'hi', value)).toBeUndefined()
  }
  expect(await readTicket(secret, 'mr', ticket)).toBeUndefined()
  expect(await readTicket('another secret', 'hi', ticket)).toBeUndefined()
  expect(await readTicket(secret, 'hi', ticket.replace(/\.\d{13}\./, '.1000000000000.'))).toBeUndefined()
  await expect(issueTicket(secret, 'hi', { job_id: id + '/../../', status: 'pending' })).rejects.toThrow()
})

test('uploads reject type mismatches, excessive dimensions, corrupt containers and active or multipage PDFs', () => {
  const pixel = new Uint8Array(Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'))
  const png = documentForm(pixel, 'image/png', 'od')!
  expect(png.get('language')).toBe('od-IN')
  expect(png.get('output_format')).toBe('json')
  expect(png.get('content_type')).toBe('printed')
  expect((png.get('file') as File).name).toBe('scan.png')
  expect(documentForm(pixel, 'image/jpeg', 'hi')).toBeUndefined()
  expect(documentForm(pixel, 'application/pdf', 'hi')).toBeUndefined()
  expect(documentForm(pixel.slice(0, 60), 'image/png', 'hi')).toBeUndefined()
  const view = new DataView(pixel.buffer)
  view.setUint32(16, 4096)
  view.setUint32(20, 4096)
  expect(documentForm(pixel, 'image/png', 'hi')).toBeUndefined()
  const jpeg = new Uint8Array([
    0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 1, 0, 1, 1, 1, 0x11, 0,
    0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 42, 0xff, 0xd9,
  ])
  expect(documentForm(jpeg, 'image/jpeg', 'hi')?.get('language')).toBe('hi-IN')
  jpeg[7] = 0x11
  expect(documentForm(jpeg, 'image/jpeg', 'hi')).toBeUndefined()
  const pdf = (extra: string) => new TextEncoder().encode('%PDF-1.7\n1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj\n'
    + '2 0 obj <</Type /Pages /Count 1 /Kids [3 0 R]>> endobj\n'
    + '3 0 obj <</Type/Page ' + extra + '>> endobj\nstartxref\n320\n%%EOF\n')
  expect(documentForm(pdf(''), 'application/pdf', 'mr')?.get('digital_text')).toBe('true')
  for (const item of ['/Type/Page', '/Count 1', '/Encrypt', '/OpenAction', '/JavaScript', '/J#53', '/ObjStm']) {
    expect(documentForm(pdf(item), 'application/pdf', 'mr')).toBeUndefined()
  }
  expect(documentForm(new Uint8Array(maxDocumentBytes + 1), 'image/png', 'hi')).toBeUndefined()
})

function results(text: string) {
  return {
    job_id: id, status: 'completed', type: 'digitise',
    documents: [{
      page_count: 1, status: 'completed', partial: false, warnings: [] as string[],
      pages: [{ page_num: 1, status: 'completed', blocks: [
        { layout_tag: 'table', reading_order: 2, text },
        { layout_tag: 'image', reading_order: 3, text: 'Generated description' },
        { layout_tag: 'signature', reading_order: 4, text: 'Generated description' },
        { layout_tag: 'header', reading_order: 1, text: 'Menu' },
      ] }],
    }],
  }
}

test('polls only authenticated fixed paths and never substitutes generated descriptions for printed text', async () => {
  const pending = async () => ({ job_id: id, status: 'running', results_url: 'https://example.invalid/' })
  expect(await readDocument(id, 'hi', pending)).toEqual({ status: 'pending' })
  expect(await readDocument(id, 'hi', async () => ({ job_id: id, status: 'failed' }))).toBeNull()
  await expect(readDocument(id, 'hi', async () => ({ job_id: 'other', status: 'completed' }))).rejects.toThrow()
  const table = '<table><tr><td>चाय</td><td>₹10</td></tr><tr><td>समोसा</td><td>₹30</td></tr></table>'
  const response = results(table)
  response.documents[0].warnings.push('Inspect this document')
  const calls: string[] = []
  const get = async (path: string) => {
    calls.push(path)
    return path.endsWith('status') ? { job_id: id, status: 'completed' } : response
  }
  expect(await readDocument(id, 'hi', get)).toEqual({
    status: 'partial', text: 'Menu\n' + source, truncated: false,
  })
  expect(calls).toEqual(['doc-ai/v1/job/' + id + '/status', 'doc-ai/v1/job/' + id + '/results'])
  expect(await readDocument(id, 'ta', get)).toBeNull()
  response.documents[0].pages[0].blocks[0].text = ''
  expect(await readDocument(id, 'hi', get)).toBeNull()
})

test('large OCR results are labelled and bounded without cutting words or prices', async () => {
  const result = results((source + '\n').repeat(100))
  const output = await readDocument(id, 'hi', async () => result)
  expect(output?.status).toBe('complete')
  if (output?.status === 'complete') {
    expect(output.truncated).toBe(true)
    expect(output.text.length).toBeLessThanOrEqual(sourceLimit)
    expect(output.text).toMatch(/(?:₹10|₹30|समोसा|चाय)$/)
  }
})

test('OCR evidence governs quiz, answer, prices, roleplay and vocabulary in every course', () => {
  for (const target of Object.keys(languages) as Course[]) {
    const words = model.words.map((item, i) => ({ ...item, native: languages[target].menu[i] }))
    const page = words.map(item => item.native).join(' ') + ' ₹10 ₹30'
    for (const menu of [true, false]) {
      const study = makeStudy({ ...model, words, menu, xp: 1e6 }, page, target)
      expect(study.choices).toContain(study.answer)
      expect(page).toContain(study.answer)
      expect(study.practice.native).toContain(study.answer)
      expect(study).not.toHaveProperty('xp')
      expect(parseStudy(study, page, target)).toEqual(study)
    }
  }
  const valid = makeStudy(model, source, 'hi')
  for (const invalid of [
    { choices: ['चाय', 'कॉफी'] }, { words: [...model.words, { native: 'कॉफी', roman: 'coffee', en: 'coffee' }] },
    { words: [model.words[0], model.words[0]] }, { answer: 'कॉफी' }, { explanation: 'The price is 555' },
    { practice: { ...valid.practice, native: 'कॉफी दीजिए।' } }, { roman: '<script>code</script>' },
  ]) expect(() => parseStudy({ ...valid, ...invalid }, source, 'hi')).toThrow()
  expect(() => parseTranslation('ചായ', 'hi', 'fromEnglish')).toThrow()
  expect(() => parseTranslation('चाय', 'hi', 'toEnglish')).toThrow()
})

test('a tutor echo uses the verified menu readings without manufacturing missing lines', () => {
  const source = 'ఇడ్లీ ₹80\nదోసె ₹60\nటీ ₹20'
  const echo = {
    menu: true, roman: source, explanation: 'The symbol ₹ marks a price.',
    words: [{native:'ఇడ్లీ',roman:'idlee',en:'idli'}, {native:'దోసె',roman:'doses',en:'dosa'}, {native:'టీ',roman:'tee',en:'tea'}],
  }
  const lesson = makeStudy(echo, source, 'te')
  expect(lesson.roman).toBe('idlee ₹80\ndose ₹60\ntee ₹20')
  expect(lesson.words[1].roman).toBe('dose')
  const mixed = makeStudy({
    ...echo, roman: 'Idli ₹80 Dosai ₹60 Te ₹20', explanation: 'Dosai ends in a long a.',
    words: [echo.words[0], {native:'దోసె',roman:'Dosai',en:'savory pancake'}, {native:'టీ',roman:'Te',en:'tea'}],
  }, source, 'te')
  expect(mixed.roman).toBe(lesson.roman)
  expect(mixed.words.map(word => word.roman)).toEqual(['idlee','dose','tee'])
  expect(mixed.explanation).not.toContain('Dosai')
  expect(mixed.explanation).toContain('idlee')
  expect(() => makeStudy(echo, 'ఇడ్లీ ₹80\n₹60\n₹20', 'te')).toThrow()
  expect(() => makeStudy(echo, source + ' వేరే పదం', 'te')).toThrow()
})
