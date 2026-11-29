import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    /** App version from package.json (also used by android/app/build.gradle as versionName). */
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
})
