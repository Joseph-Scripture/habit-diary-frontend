import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const HOSTED_API_URL = 'https://habit-diary-offw.onrender.com'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Local dev keeps requests same-origin so the session cookie is sent.
      '/v1': {
        target: HOSTED_API_URL,
        changeOrigin: true,
      },
    },
  },
})
