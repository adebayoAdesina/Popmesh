import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  build: {
    lib: { entry: { index: 'src/index.ts', react: 'src/react.tsx' }, formats: ['es'] },
    minify: false,
    rollupOptions: {
      external: [/^three(\/|$)/, /^react(\/|$)/],
      // Next.js needs to be told that the component runs in the browser.
      output: { banner: (chunk) => (chunk.name === 'react' ? "'use client'" : '') },
    },
  },
})
