import { afterEach, expect, test, vi } from 'vitest'
import { capture } from '../src/services/recording'
import { wordPractice } from '../src/services/wordPractice'

vi.mock('../src/services/recording', () => ({ capture: vi.fn() }))

const sample = new Blob([new Uint8Array(32)], { type: 'audio/wav' })

function setup() {
  const changed = vi.fn()
  const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:local-clip')
  const revoke = vi.spyOn(URL, 'revokeObjectURL')
  const player = {
    pause: vi.fn(),
    play: vi.fn().mockResolvedValue(undefined),
    removeAttribute: vi.fn(),
    load: vi.fn(),
    onended: null as (() => void) | null,
  }
  vi.stubGlobal('Audio', class {
    constructor(url: string) {
      expect(url).toBe('blob:local-clip')
      return player
    }
  })
  vi.stubGlobal('fetch', vi.fn())
  return { session: wordPractice(changed), player, changed, create, revoke }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

test('a word clip plays locally, excludes recording during playback, and leaves no audio after clearing', async () => {
  const { session, player, changed, create, revoke } = setup()
  vi.mocked(capture).mockImplementation((_signal, start) => new Promise(resolve => start(() => resolve(sample))))
  const recording = session.record()
  await session.record()
  session.play()
  expect(player.play).not.toHaveBeenCalled()
  session.stop()
  await recording
  expect(create).toHaveBeenCalledWith(sample)
  session.play()
  await session.record()
  expect(capture).toHaveBeenCalledTimes(1)
  expect(player.play).toHaveBeenCalledOnce()
  player.onended?.()
  expect(changed.mock.calls.flat()).toEqual(['permission', 'recording', 'processing', 'ready', 'playing', 'ready'])
  session.play()
  session.clear()
  expect(player.pause).toHaveBeenCalledTimes(2)
  expect(player.removeAttribute).toHaveBeenCalledWith('src')
  expect(revoke).toHaveBeenCalledWith('blob:local-clip')
  expect(fetch).not.toHaveBeenCalled()
})

test('leaving during microphone permission ignores late recordings', async () => {
  const { session, create, changed } = setup()
  vi.mocked(capture).mockResolvedValue(sample)
  const pending = session.record()
  session.clear()
  await pending
  expect(vi.mocked(capture).mock.calls[0][0].aborted).toBe(true)
  expect(create).not.toHaveBeenCalled()
  expect(changed).toHaveBeenCalledOnce()
})

test('microphone and playback failures recover without saving or uploading', async () => {
  const { session, changed, player, revoke } = setup()
  vi.mocked(capture).mockRejectedValueOnce(new Error('denied')).mockResolvedValue(sample)
  await session.record()
  expect(changed).toHaveBeenLastCalledWith('error')
  await session.record()
  expect(changed).toHaveBeenLastCalledWith('ready')
  player.play.mockRejectedValueOnce(new Error('codec unavailable'))
  session.play()
  await Promise.resolve()
  expect(changed).toHaveBeenLastCalledWith('playbackError')
  expect(revoke).toHaveBeenCalledOnce()
  await session.record()
  expect(changed).toHaveBeenLastCalledWith('ready')
  session.clear()
  expect(fetch).not.toHaveBeenCalled()
})
