// Private workspace outside Vite's source tree, static assets and game saves.
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { languages, type Course } from '../../supabase/functions/tea/languages.ts'

export const digest = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
export const pretty = (data: unknown) => JSON.stringify(data, null, 2) + '\n'
export function courseId(value: string): Course {
  if (!Object.hasOwn(languages, value)) throw Error('Supply one KARKA course code.')
  return value as Course
}

export function workspace(course: Course, name: 'studio' | 'review') {
  const root = join(homedir(), '.karka-authoring')
  const dir = join(root, name + '-' + course)
  for (const path of [root, dir]) {
    mkdirSync(path, { recursive: true, mode: 0o700 })
    const stat = lstatSync(path)
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error('Expected a private authoring directory.')
  }
  return {
    read(file: string, limit = 128_000) {
      const path = join(dir, file)
      const stat = lstatSync(path)
      if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size > limit)
        throw Error('Invalid authoring input.')
      return readFileSync(path)
    },
    save(file: string, data: Buffer | string) {
      writeFileSync(join(dir, file), data, { flag: 'wx', mode: 0o600 })
    },
  }
}

// No request bodies, signed URLs, account IDs, CLI stderr or filesystem paths
// should appear in log output, including provider exceptions.
export function failure(error: unknown) {
  console.error(error instanceof AuthoringError ? error.message :
    'Authoring stopped. Check the private inputs, approvals and access. Existing files are never overwritten.')
  process.exitCode = 1
}
export class AuthoringError extends Error {}
