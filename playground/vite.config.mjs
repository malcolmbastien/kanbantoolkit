import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

// A standalone page: no React, no Tailwind, no imports from `src/`. Vite only serves it on a
// separate port so the playground can be opened beside the app without changing its build.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  server: { port: 5180, strictPort: false },
})
