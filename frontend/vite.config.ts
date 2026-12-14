import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In development the API runs in Docker on port 8080; Vite forwards /api calls there.
// GitHub Pages serves the site from /morocco-salary-map/, so the build sets BASE_PATH; Docker serves it from /.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
