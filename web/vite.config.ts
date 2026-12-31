import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // In development the page runs on Vite's port, so API calls are passed to the server.
  server: { proxy: { '/api': 'http://localhost:3000' } },
  test: { environment: 'jsdom' },
})
