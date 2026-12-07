import { defineConfig } from 'vite'
import playgamaBridge from '@playgama/bridge/vite'

// base './' -> relative paths (CrazyGames rule); Bridge shipped inside the build (Playgama 1.2.5)
export default defineConfig({
  base: './',
  plugins: [playgamaBridge({ mode: 'local' })],
  build: { target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
})
