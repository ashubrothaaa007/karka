// Playwright fixture only. Chromium's default intermittent beep can miss
// a short recording. Feed a repeating, non-silent synthetic signal through
// the browser's real capture, MediaRecorder, decoding and WAV conversion.
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

export async function microphoneArgs() {
  const rate = 16000
  const data = Buffer.alloc(44 + 2 * rate)
  data.write('RIFF')
  data.writeUInt32LE(data.length - 8, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(1, 22)
  data.writeUInt32LE(rate, 24)
  data.writeUInt32LE(2 * rate, 28)
  data.writeUInt16LE(2, 32)
  data.writeUInt16LE(16, 34)
  data.write('data', 36)
  data.writeUInt32LE(data.length - 44, 40)
  for (let i = 0; i < rate; i++) {
    const t = i * 2 * Math.PI / rate
    data.writeInt16LE(Math.round(9000 * Math.sin(337 * t + 11 * Math.sin(8 * t))), 44 + 2 * i)
  }
  const dir = resolve('tmp', 'synthetic-capture')
  await mkdir(dir, { recursive: true })
  const file = resolve(dir, 'fixture-' + process.pid + '.wav')
  await writeFile(file, data)
  return ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
    '--disable-background-networking', '--use-file-for-fake-audio-capture=' + file]
}
