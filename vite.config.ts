import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { agentSdk } from './scripts/agent-sdk.ts'

// Match this workspace's backup directory, even if the project itself is
// checked out beneath a temporary directory on another operating system.
const privateTmp = resolve('tmp').replaceAll('\\', '/') + '/**'

export default defineConfig(({ command }) => ({
  // Production takes public settings only from the build environment.
  // Local Supabase settings and the private WAV pair stay on this machine.
  envDir: command === 'build' ? false : undefined,
  define: {
    'import.meta.env.KARKA_WELCOME_DIR': JSON.stringify(command === 'serve' &&
      ['en', 'ta'].every(lang => existsSync('src/data/narration/chennai-intro-' + lang + '.wav'))
      ? '/src/data/narration/' : ''),
  },
  plugins: [agentSdk(), react(), tailwindcss()],
  server: {
    watch: { ignored: [privateTmp] },
    fs: { deny: ['.env', '.env.*', '**/.env*', '*.{crt,pem}', '**/.git/**', '**/*.pdf', '**/*.sqlite*', privateTmp] },
  },
}))
