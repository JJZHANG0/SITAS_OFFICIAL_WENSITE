import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(),tailwindcss()],
  build: {
    outDir: 'dist/introduce-experience',
    emptyOutDir: true,
    rolldownOptions: {input:fileURLToPath(new URL('./index.html',import.meta.url))},
  },
})
