import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    watch: {
      // Docker on Windows often needs polling for mounted volumes
      usePolling: true
    }
  }
})
