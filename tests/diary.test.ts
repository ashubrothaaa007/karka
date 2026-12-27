import { afterEach, expect, test, vi } from 'vitest'
import { courses } from '../src/data/destinations'
import { changeDiary, noteLength, noteLimit, readDiary } from '../src/services/diary'
import { capture } from '../src/services/recording'
import { wordPractice } from '../src/services/wordPractice'

vi.mock('../src/services/recording', () => ({ capture: vi.fn() }))

function setup() {
  const saved = new Map([['karka:city:v2', 'unchanged']])
  const storage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  }
  vi.stubGlobal('localStorage', storage)
  return { saved, storage }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

test('notes remain per language and outside game saves for all ten courses', () => {
  const { saved } = setup()
  for (const target of courses) {
    expect(readDiary(target)).toEqual([])
    expect(changeDiary(target, { add: ' ' + target + ' ' })).toHaveLength(1)
  }
  for (const target of courses) {
    const [note] = readDiary(target)!
    expect(note.text).toEqual(target)
    expect(changeDiary(target, { remove: note.time })).toEqual([])
  }
  expect(Array.from(saved)).toEqual([['karka:city:v2', 'unchanged']])
})

test('invalid input, full storage and malformed data never overwrite notes', () => {
  const { saved, storage } = setup()
  const key = 'karka:diary:v1:ta'
  for (const text of ['  ', 'a'.repeat(noteLength + 1)]) {
    expect(changeDiary('ta', { add: text })).toBeNull()
  }
  expect(saved.has(key)).toBe(false)
  saved.set(key, '[{"time":1,"text":{}}]')
  expect(readDiary('ta')).toBeNull()
  expect(changeDiary('ta', { add: 'Test' })).toBeNull()
  expect(saved.get(key)).toBe('[{"time":1,"text":{}}]')
  saved.delete(key)
  vi.spyOn(storage, 'setItem').mockImplementation(() => { throw Error('Quota exceeded') })
  expect(changeDiary('ta', { add: 'Try later' })).toBeNull()
  expect(saved.has(key)).toBe(false)
})

test('a full diary needs explicit deletion before another note fits', () => {
  setup()
  vi.spyOn(Date, 'now').mockReturnValue(100)
  for (let i = 0; i < noteLimit; i++) changeDiary('ta', { add: 'Note ' + i })
  const notes = readDiary('ta')!
  expect(notes).toHaveLength(noteLimit)
  expect(changeDiary('ta', { add: 'Extra' })).toBeNull()
  expect(readDiary('ta')).toEqual(notes)
  expect(changeDiary('ta', { remove: notes[2].time })).toHaveLength(noteLimit - 1)
  expect(changeDiary('ta', { add: 'Extra' })?.[0].text).toBe('Extra')
})

test('only completed recordings reach local review, with no upload, storage or late grant', async () => {
  vi.stubGlobal('fetch', vi.fn())
  const { saved } = setup()
  const onReady = vi.fn()
  const clip = wordPractice(vi.fn(), onReady)
  const wav = new Blob(['mock'], { type: 'audio/wav' })
  vi.mocked(capture).mockRejectedValueOnce(Error('silent')).mockResolvedValue(wav)
  await clip.record()
  const pending = clip.record()
  clip.clear()
  await pending
  expect(onReady).not.toHaveBeenCalled()
  await clip.record()
  expect(onReady).toHaveBeenCalledExactlyOnceWith(wav)
  clip.clear()
  expect(fetch).not.toHaveBeenCalled()
  expect(Array.from(saved)).toEqual([['karka:city:v2', 'unchanged']])
})
