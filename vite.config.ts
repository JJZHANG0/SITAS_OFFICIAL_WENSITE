import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const staticRoutes = [
  'introduce', 'product', 'product/basic', 'product/pro', 'cases',
  'try-sitas', 'verify', 'partnership', 'development', 'about',
]

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), {
    name: 'sitas-static-route-entries',
    apply: 'build',
    async writeBundle({ dir }) {
      if (!dir) return

      // GitHub Pages serves these entry points on direct visits and refreshes.
      const index = join(dir, 'index.html')
      await Promise.all(staticRoutes.map(async route => {
        const directory = join(dir, route)
        await mkdir(directory, { recursive: true })
        await copyFile(index, join(directory, 'index.html'))
      }))
    },
  }],
})
