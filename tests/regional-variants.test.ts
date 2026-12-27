import { expect, test } from 'vitest'
import { kiliCues } from '../src/data/kili'
import { loadCourse } from '../src/data/loadCourse'
import { matchesTurn, missionsFor } from '../src/data/missions'
import { vocabularyFor } from '../src/data/vocabulary'
import ahmedabad from '../src/world/regions/ahmedabad'
import { studyPrompt } from '../supabase/functions/tea/documents'
import { kiliPrompt } from '../supabase/functions/tea/kiliPrompt'
import { languages } from '../supabase/functions/tea/languages'
import { regionalTutor } from '../supabase/functions/tea/speech'
import { storyMission } from '../supabase/functions/tea/story'

test('Hindi cards keep their IDs, model the citation form and show the oblique form in context', async () => {
  await loadCourse('hi')
  const cards = vocabularyFor('hi')
  const scenes = missionsFor('hi')
  const stories = cards.find(w => w.id === 'hi-7-1')!
  expect(stories).toMatchObject({ ml: 'कहानियाँ', roman: 'kahaaniyaan', en: 'stories' })
  expect(stories.example).toBe(scenes[7].turns[1].owner)
  expect(stories.example.ml).toContain('कहानियाँ')
  expect(scenes[7].turns[0].reply.ml).toContain('कहानियों की किताब')
  expect(scenes[7].turns[0].tip).toMatch(/kahaaniyaan.*kahaaniyon/i)
  expect(cards.find(w => w.id === 'hi-4-3')?.roman).toBe('baayein')
  expect(cards.find(w => w.id === 'hi-6-1')?.roman).toBe('photo')
  for (const left of ['baayein', 'baayen', 'baaye']) {
    expect(matchesTurn(scenes[4].turns[2], left + ' mudna hai na?')).toBe(true)
    expect(matchesTurn(scenes[4].turns[2], left + ' na?')).toBe(true)
  }
  expect(matchesTurn(scenes[4].turns[2], 'daayein mudna hai na?')).toBe(false)
  for (const spelling of ['photo', 'foto']) {
    expect(matchesTurn(scenes[6].turns[0], 'Meri ' + spelling + ' kheench dengi?')).toBe(true)
  }
  expect(matchesTurn(scenes[0].turns[0], 'ek adrak wali chai dijiye')).toBe(true)
})

test('Bengali clay cup uses one nasal guide and accepts the earlier spellings in daily practice and revision', async () => {
  await loadCourse('bn')
  const revision = kiliCues('bn', 'revision')[0]
  const order = kiliCues('bn', 'daily')[0]
  expect(revision.example.roman).toBe('bhaanr')
  expect(order.example.roman).toContain('bhaanr')
  expect(storyMission('bn', 0).turns[0].reply.roman).toContain('bhaanr')
  for (const cup of ['bhaanr', 'bhaar', 'bhar']) {
    expect(revision.matches(cup)).toBe(true)
    expect(order.matches('ek ' + cup + ' cha din')).toBe(true)
    expect(order.matches('tin ' + cup + ' cha din')).toBe(false)
    const story = storyMission('bn', 0).turns[0]
    expect(matchesTurn(story, 'tin ' + cup + ' dudh cha din')).toBe(true)
    expect(matchesTurn(story, 'ek ' + cup + ' dudh cha din')).toBe(false)
    expect(matchesTurn(storyMission('bn', 4).turns[0], 'tin ' + cup + ' dudh cha laagbe')).toBe(true)
  }
})

test('Telugu tea variants stay separate from the multi-cup order and its less-sugar instruction', async () => {
  await loadCourse('te')
  const [order, sugar] = kiliCues('te', 'daily')
  const [groupOrder, groupSugar] = storyMission('te', 0).turns
  for (const ending of ['kavali', 'kaavaali']) {
    const phrase = 'oka irani chai ' + ending
    expect(order.matches(phrase)).toBe(true)
    expect(matchesTurn(groupOrder, phrase)).toBe(false)
  }
  expect(sugar.note).toContain('vaddu')
  for (const ending of ['vaddu', 'vaddhu']) {
    expect(sugar.matches('chakkera ' + ending)).toBe(true)
    expect(matchesTurn(groupSugar, 'chakkera ' + ending)).toBe(false)
  }
})

test('Gujarati half-kilo replies preserve the quantity and the Ahmedabad sign names a medicine shop', async () => {
  await loadCourse('gu')
  expect(ahmedabad.labels.find(([name]) => name === 'MEDICINES')?.[1]).toBe('દવાની દુકાન')
  const portion = kiliCues('gu', 'shopping')[1]
  expect(portion.example.roman).toBe('Adadho kilo aapo.')
  for (const half of ['adadho', 'adho']) {
    expect(portion.matches(half + ' kilo')).toBe(true)
    expect(portion.matches(half + ' kilo aapo')).toBe(true)
  }
  expect(portion.matches('ek kilo aapo')).toBe(false)
})

test('Odia prompts use the current name without breaking Unicode or font lookup', () => {
  const companion = kiliPrompt({
    target: 'od', mode: 'daily', difficulty: 'Beginner', action: 'kili',
    consent: true, prompt: '', learner: '', recent: [],
  })
  for (const prompt of [regionalTutor('od'), studyPrompt('od'), companion]) {
    expect(prompt).toContain('Odia script')
    expect(prompt).not.toContain('Oriya')
  }
  expect(languages.od.script).toBe('Oriya')
  expect(languages.od.font).toBe('Noto Sans Oriya Variable')
  expect(regionalTutor('pa')).toContain('Gurmukhi script')
})

test.each([
  ['pa', 1, 1, 'ਸੌ ਰੁਪਏ ਵਿੱਚ ਚੱਲੋਗੇ', 'sau rupaye vich challoge', 'ਵੀਹ ਰੁਪਏ ਵਿੱਚ ਚੱਲੋਗੇ'],
  ['pa', 2, 1, 'ਇੱਕ ਕਿਲੋ ਟਮਾਟਰ ਦਿਓ', 'ikk kilo tamaatar dio', 'ਦੋ ਕਿਲੋ ਟਮਾਟਰ ਦਿਓ'],
  ['pa', 3, 0, 'ਇਹ ਬੱਸ ਕਿਲ੍ਹੇ ਜਾਂਦੀ ਹੈ', 'eh bus kilhe jaandi hai', 'ਇਹ ਬੱਸ ਸਟੇਸ਼ਨ ਜਾਂਦੀ ਹੈ'],
  ['pa', 3, 1, 'ਕਿਲ੍ਹੇ ਦੀ ਇੱਕ ਟਿਕਟ', 'kilhe di ikk ticket', 'kilhe di do ticket'],
  ['pa', 5, 2, 'ਮਿੱਠੀ ਲੱਸੀ ਦਿਓ ਜੀ', 'mitthi lassi deo ji', 'ਨਮਕੀਨ ਲੱਸੀ ਦਿਓ ਜੀ'],
  ['pa', 6, 1, 'ਮੇਰੀ ਫੋਟੋ ਖਿੱਚ ਦਿਓ ਜੀ', 'meri photo khich dio ji', 'ਮੇਰੀ ਫੋਟੋ'],
  ['pa', 7, 0, 'ਲਾਲ ਦੁਪੱਟਾ ਦਿਖਾਓ', 'laal dupatta dikhaao', 'ਨੀਲਾ ਦੁਪੱਟਾ ਦਿਖਾਓ'],
  ['od', 1, 1, 'ଅଶୀ ଟଙ୍କା ନିଅନ୍ତୁ', 'ashi tankaa niantu', 'ଶହେ ଟଙ୍କା ନିଅନ୍ତୁ'],
  ['od', 2, 1, 'ଅଧା କିଲୋ ବାଇଗଣ ଦିଅନ୍ତୁ', 'adhaa kilo baaigana diantu', 'ଅଧା କିଲୋ ଆଳୁ ଦିଅନ୍ତୁ'],
  ['od', 2, 2, 'ଗୋଟେ ବିଡ଼ା ଶାଗ ଦିଅନ୍ତୁ', 'gote bidaa shaaga diantu', 'ଦୁଇ ବିଡ଼ା ଶାଗ ଦିଅନ୍ତୁ'],
  ['od', 3, 0, 'ପୁରୀ ଯିବ କି', 'puri jiba ki', 'କଟକ ଯିବ କି'],
  ['od', 3, 1, 'ପୁରୀକୁ ଗୋଟେ ଟିକେଟ୍', 'puriku gote ticket', 'katakku gote ticket'],
  ['od', 5, 1, 'ଡାଲମା ଦିଅନ୍ତୁ', 'dalma diantu', 'ପାଣି ଦିଅନ୍ତୁ'],
  ['od', 7, 0, 'ଛୋଟ ପଟ୍ଟଚିତ୍ର ଦେଖାନ୍ତୁ', 'chhota pattachitra dekhaantu', 'ପଟ୍ଟଚିତ୍ର ଦେଖାନ୍ତୁ'],
] as const)('%s lesson %i step %i accepts %s and rejects a mismatched request', async (course, lesson, step, native, roman, wrong) => {
  await loadCourse(course)
  const turn = missionsFor(course)[lesson].turns[step]
  for (const [response, valid] of [[native, true], [roman, true], [wrong, false], ['unrelated', false]] as const) {
    expect(matchesTurn(turn, response), response).toBe(valid)
    if (lesson === 3) {
      expect(matchesTurn(storyMission(course, lesson).turns[step], response)).toBe(valid)
      expect(kiliCues(course, 'travel')[step].matches(response)).toBe(valid)
    }
  }
})
