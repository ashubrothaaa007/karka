import { destinations, type Course } from '../data/destinations'
import { loadCourse } from '../data/loadCourse'
import { missionsFor } from '../data/missions'
import { storyMission, type StoryPaper } from '../../supabase/functions/tea/story'
import { vocabularyFor } from '../data/vocabulary'
import type { KiliSession } from './kiliSession'
import { devicePractice, postVoice } from './voice'
import {
  nativeText, parseTranslation, parseScan, parseStudy, sourceLimit, plainText,
  documentTypes, maxDocumentBytes, type TranslationDirection,
} from '../../supabase/functions/tea/contract'

export const unavailable = 'Couldn’t connect. Check your connection and try again.'
export const unclear = 'Couldn’t read this page in the selected language. Try a clearer image or change languages.'
const invalid = 'Choose a PNG, JPEG or simple one-page PDF up to 2 MB.'
export function validSource(text: string, target: Course | 'en') {
  return plainText(text, sourceLimit) && nativeText(text, target)
}
export function validFile(file: Blob) {
  if (!documentTypes.includes(file.type) || !file.size || file.size > maxDocumentBytes) throw Error(invalid)
}

export async function authorizeTool(headers: Record<string, string>) {
  if (devicePractice) throw Error(unavailable)
  // Refresh through the existing account client. The gateway verifies the
  // bearer independently. Standalone offline fixtures have no Auth client.
  if (import.meta.env.VITE_SUPABASE_SYNC_ENABLED === 'true') {
    const { client } = await import('./cloud')
    const { data, error } = await client.auth.getSession()
    const session = data.session
    if (error || !session?.access_token || session.user.is_anonymous
      || !session.user.email || !session.user.email_confirmed_at) throw Error(unavailable)
    headers.authorization = 'Bearer ' + session.access_token
  }
  if (devicePractice) throw Error(unavailable)
}

async function call(target: Course, body: Blob | object, signal: AbortSignal) {
  if (devicePractice) throw Error(unavailable)
  const file = body instanceof Blob
  const headers: Record<string,string> = {
    'x-karka-client':'lesson',
    'content-type': file ? body.type : 'application/json',
    ...(file ? { 'x-karka-target':target, 'x-karka-consent':'yes' } : {}),
  }
  await authorizeTool(headers)
  signal.throwIfAborted()
  const response = await fetch('/api/tea', {
    method:'POST', redirect:'error', cache:'no-store', credentials:'omit', mode:'same-origin', headers,
    body: file ? body : JSON.stringify({ ...body, target }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
  }).catch(() => {throw Error(unavailable)})
  if (response.status === 429) throw Error('Please wait a minute and try again.')
  if (response.status === 422) throw Error(unclear)
  if (response.status === 413 || file && response.status === 400) throw Error(invalid)
  if (!response.ok) throw Error(unavailable)
  return response.json()
}

export async function translate(text: string, target: Course, direction: TranslationDirection, signal: AbortSignal, session?: KiliSession) {
  if (!validSource(text, direction === 'fromEnglish' ? 'en' : target)) throw Error('Check your input language.')
  const data = session
    ? await postVoice({action:'translate', target, text, direction}, signal, undefined, session)
    : await call(target, { action:'translate', text, direction }, signal)
  return parseTranslation(data.translation, target, direction)
}
export async function guide(text: string, target: Course) {
  // Exact matches only. A guessed pronunciation is worse than leaving it out.
  await loadCourse(target)
  const entries = [...vocabularyFor(target), ...missionsFor(target).flatMap((m,i) => i < 6 ?
    [m,storyMission(target,i)] : [m]).flatMap(m =>
    m.turns.flatMap(t => [t.owner, t.reply]))]
  return entries.find(t => t.ml.normalize() === text.normalize())
}

export async function studyPage(text:string, translation:string, target:Course, signal:AbortSignal) {
  const data = await call(target, { action:'study', text, translation }, signal)
  return parseStudy(data.study, text, target)
}

export async function readPage(file:Blob, target:Course, signal:AbortSignal, remember:(ticket:string)=>void, retry?:string) {
  validFile(file)
  let ticket = retry
  if (!ticket) {
    const opened = parseScan(await call(target, file, signal),target)
    if (opened.status !== 'pending' || !opened.ticket) throw Error(unclear)
    ticket = opened.ticket
    remember(ticket)
  }
  const start = Date.now()
  while (Date.now() - start < 300000) {
    signal.throwIfAborted()
    await new Promise<void>((resolve, reject) => {
      const cancel = () => { clearTimeout(id); reject(signal.reason) }
      const id = window.setTimeout(() => {
        signal.removeEventListener('abort',cancel)
        resolve()
      }, Date.now() - start < 15000 ? 3500 : 8500)
      signal.addEventListener('abort',cancel,{once:true})
    })
    const result = parseScan(await call(target,{action:'scan',ticket},signal),target)
    if (result.status !== 'pending') return result
  }
  throw Error('The scan is taking longer than usual. Check again soon.')
}

const menuPrices = ['₹80', '₹60', '₹20']
export function printedMenu(target: Course) {
  return destinations[target].menu.map((name,i) => name + ' ' + menuPrices[i]).join('\n')
}

export const paperText = (paper: StoryPaper) => paper.lines.map(line => line.native).join('\n')
export function matchesPaper(text: string, paper: StoryPaper) {
  const clean = (s: string) => s.normalize().trim().replace(/\s+/gu, ' ')
  return clean(text) === clean(paperText(paper))
}

// Render only the printed course lines. No learner text, player name or user file
// may be included in the PNG submitted by a mission.
export async function paperSample(target: Course, paper: StoryPaper) {
  const font = '700 58px "' + destinations[target].font + '"'
  await document.fonts.load(font, paperText(paper))
  const canvas = document.createElement('canvas')
  canvas.width = 1400
  canvas.height = 100 + 144 * paper.lines.length
  const context = canvas.getContext('2d')!
  context.fillStyle = '#fffdf5'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = '#197166'
  context.lineWidth = 6
  context.strokeRect(18, 18, canvas.width - 36, canvas.height - 36)
  context.font = font + ', sans-serif'
  context.fillStyle = '#122d2c'
  paper.lines.forEach((line, i) => context.fillText(line.native, 84, 144 + i * 144, canvas.width - 168))
  return new Promise<Blob>((resolve,reject) =>
    canvas.toBlob(value => value ? resolve(value) : reject(), 'image/png'))
}

export async function menuSample(target: Course) {
  const d = destinations[target]
  const font = '700 60px "' + d.font + '"'
  await document.fonts.load(font, d.menu.join(''))
  const canvas = document.createElement('canvas')
  canvas.width = 1050
  canvas.height = 530
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fffdf5'
  ctx.fillRect(0,0,1050,530)
  ctx.strokeStyle = '#197166'
  ctx.lineWidth = 8
  ctx.strokeRect(16,16,1018,498)
  ctx.font = font + ', sans-serif'
  ctx.fillStyle = '#122d2c'
  d.menu.forEach((item,i) => {
    const y = 145 + i * 143
    ctx.textAlign = 'left'
    ctx.fillText(item, 86, y, 600)
    ctx.textAlign = 'right'
    ctx.fillText(menuPrices[i], Math.min(960, 286 + ctx.measureText(item).width), y)
    if (i < 2) {
      ctx.fillStyle = '#cae1d8'
      ctx.fillRect(86,y+49,874,3)
      ctx.fillStyle = '#122d2c'
    }
  })
  return new Promise<Blob>((resolve,reject) =>
    canvas.toBlob(value=>value ? resolve(value) : reject(), 'image/png'))
}
