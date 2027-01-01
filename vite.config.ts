import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import icons from 'unplugin-icons/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss(), icons({ compiler: 'jsx', jsx: 'react' })],
  build: { license: { fileName: 'licenses.md' } },
  resolve: {
    alias: {
      '@core': fileURLToPath(new URL('./packages/popmesh/src', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
