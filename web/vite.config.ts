import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/BBA-4th-SEM/',
  plugins: [react()],
  // study content (notes, MCQs, Q&A) lives in ../content and is imported by src/content.ts
  server: { fs: { allow: ['..'] } },
})
