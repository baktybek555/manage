import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// /api проксируется на Django (порт 8000), поэтому в dev CORS не нужен
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
