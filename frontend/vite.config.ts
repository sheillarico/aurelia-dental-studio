import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Same-origin browser URLs (/api, /sanctum, /auth) are proxied to the Laravel
// container on port 8000 during local development. changeOrigin stays false so
// Laravel/Sanctum see the SPA Origin (localhost:5173) for stateful cookie + CSRF checks.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: false,
      },
      '/sanctum': {
        target: 'http://localhost:8000',
        changeOrigin: false,
      },
      '/auth': {
        target: 'http://localhost:8000',
        changeOrigin: false,
      },
    },
  },
})
