import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages project site: https://<user>.github.io/cost-crime-atlas/
export default defineConfig({
  base: '/cost-crime-atlas/',
  plugins: [react()],
})