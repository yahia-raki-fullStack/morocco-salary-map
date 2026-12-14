import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In development the API runs in Docker on port 8080; Vite forwards /api calls there.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
