import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { shortFilm } from '../src/data/cityArcade'
import { courses } from '../src/data/destinations'
import { kiliCues, usefulWords } from '../src/data/kili'
import { loadCourse } from '../src/data/loadCourse'
import { cityRoute, matchesTurn, missionsFor } from '../src/data/missions'
import { mentionedIn, unitsFor, vocabularyFor } from '../src/data/vocabulary'
import { newGame, storyCount, toggleAdventure } from '../src/services/game'
import { interpretOrder } from '../src/services/quests'
import { pathNodes } from '../src/services/study'
import { storyLead, storyMission, storyPapers } from '../supabase/functions/tea/story'

const sheet = readFileSync('docs/arcade/CINEMA_REVIEW.md', 'utf8').split(/\r?\n/)

test.each(courses)('%s cards keep their original examples while story drills follow the chapter', async course => {
  await loadCourse(course)
  const game = { ...newGame(), course }
  const path = pathNodes(game)
  const story = pathNodes(toggleAdventure(game))
  const originals = missionsFor(course)
  expect(path.flat()).toHaveLength(56)
  for (const { mission, phrase, words, title } of unitsFor(course)) {
    for (const w of words) {
      expect(mentionedIn(w.example.ml.normalize('NFD'))(w), w.id).toBe(true)
      expect(mentionedIn(w.roman.toUpperCase())(w), w.id).toBe(true)
    }
    const base = path[mission].find(n => n.kind === 'speak')!
    expect(base.description).toBe(originals[mission].turns[phrase].goal + '.')
    if (!cityRoute.slice(0, storyCount).includes(mission)) continue
    const chapter = storyMission(course, mission)
    expect(story[mission].find(n => n.kind === 'words')!.description).toContain(title)
    expect(story[mission].find(n => n.kind === 'speak')!.description).toBe(chapter.turns[phrase].goal + '.')
  }
})

test.each(courses)('%s Cinema dialogue and subtitles agree with the editorial sheet', async course => {
  await loadCourse(course)
  shortFilm(course).frames.forEach(({ speaker, native, roman, meaning }, i) => {
    const line = '| ' + [i + 1, speaker, native, roman, meaning].join(' | ') + ' |'
    expect(sheet.includes(line), line).toBe(true)
  })
})

test('Telugu kiosk vocabulary finds sugar outside the station unit without matching e or naa inside words', async () => {
  await loadCourse('te')
  const words = vocabularyFor('te')
  const { owner, reply } = storyMission('te', 4).turns[1]
  const hits = words.filter(mentionedIn(owner.ml + ' ' + reply.ml)).map(w => w.ml)
  expect(hits).toContain('చక్కెర')
  expect(words.filter(mentionedIn('rendu')).map(w => w.ml)).not.toContain('ఏ')
  expect(usefulWords('te', 'travel', 'నాంపల్లి').map(w => w.native)).not.toContain('నా')
  expect(words.filter(mentionedIn('నా ఫోటో')).map(w => w.ml)).toContain('నా')
})

test('Kili accepts feminine agreement at the corresponding interview step', async () => {
  for (const course of ['hi', 'mr', 'pa'] as const) await loadCourse(course)
  const cases = [
    ['hi', 0, 'मैं अच्छी तस्वीरें बनाती हूँ।', 'Main achchhi tasveerein banaati hoon.'],
    ['hi', 1, 'मैं पोस्टर बनाऊँगी।', 'Main poster banaaoongi.'],
    ['hi', 2, 'मैं कहानी सुनाना सीखना चाहती हूँ।', 'Main kahaani sunaana seekhna chaahti hoon.'],
    ['mr', 0, 'मी छान चित्र काढते.', 'Mi chhaan chitra kaadhte.'],
    ['pa', 0, 'ਮੈਂ ਵਧੀਆ ਤਸਵੀਰਾਂ ਬਣਾਉਂਦੀ ਹਾਂ।', 'Main vadhiya tasveeraan banaaundi haan.'],
    ['pa', 1, 'ਮੈਂ ਪੋਸਟਰ ਬਣਾਵਾਂਗੀ।', 'Main poster banaavaangi.'],
    ['pa', 2, 'ਮੈਂ ਕਹਾਣੀ ਸੁਣਾਉਣੀ ਸਿੱਖਣਾ ਚਾਹੁੰਦੀ ਹਾਂ।', 'Main kahaani sunaauni sikhna chaahundi haan.'],
  ] as const
  for (const [course, step, native, roman] of cases) {
    const cues = kiliCues(course, 'interview')
    expect(cues[step].matches(native)).toBe(true)
    expect(cues[step].matches(roman)).toBe(true)
    expect(cues[(step + 1) % 3].matches(native)).toBe(false)
  }
})

test('Roman guides work across the lesson, local Kili and order activities', async () => {
  for (const course of ['bn', 'mr', 'pa', 'te'] as const) await loadCourse(course)
  const cup = kiliCues('bn', 'revision')[0]
  for (const form of ['bhaar', 'bhaanr']) {
    expect(cup.matches(form)).toBe(true)
    expect(interpretOrder('bn', false, 'Duto shingara aar ek ' + form + ' cha din.')?.correct).toBe(true)
  }
  for (const form of ['Osmania', 'Usmaaniya'])
    expect(interpretOrder('te', false, 'Rendu ' + form + ' bisketlu, oka chaay ivvandi.')?.correct).toBe(true)
  const buy = kiliCues('mr', 'free', ['market'])[1]
  expect(buy.example.roman).toBe('Mi aambe ghetle.')
  expect(buy.matches('Mi aambee ghetle.')).toBe(true)
  expect(matchesTurn(missionsFor('pa')[1].turns[2], 'chalo ji chaliye')).toBe(true)
  expect(matchesTurn(storyMission('ta', 0).turns[0], 'Anna, rendu tea kodunga.')).toBe(true)
  expect(matchesTurn(storyMission('te', 1).turns[0], 'Charminar daggara Iraani cafe ki teesukeltaaraa?')).toBe(true)
  for (const i of [0, 4]) {
    const order = storyMission('te', i).turns[0]
    expect(matchesTurn(order, 'Rendu Iraani chaaylu')).toBe(true)
    expect(matchesTurn(order, 'Rendu Iraani chaaylu kaavaali.')).toBe(true)
  }
  expect(matchesTurn(storyMission('te', 0).turns[0], 'Rendu Iraani chaaylu ivvandi.')).toBe(true)
})

test('travel clues, amounts and prompts follow the documents on screen', async () => {
  for (const id of ['hi', 'ml', 'od'] as const) {
    expect(storyPapers(id)[3]?.title).toBe('Bus ticket')
    expect(storyLead(id, 3)).toContain('ticket')
  }
  expect(storyLead('te', 2)).toContain('shopping list')
  expect(storyPapers('te')[2]?.lines[1].meaning).toBe('Maximum spend ₹60')
  expect(storyPapers('pa')[4]?.lines[2].question).toContain('How many')
  expect(storyPapers('gu')[2]?.lines[0].roman).toContain('adadho')
  expect(storyPapers('kn')[5]?.lines[0].roman).toContain('Masaale')
})
