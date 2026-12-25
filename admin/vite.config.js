import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // In development, forward API and uploaded-image requests to the backend.
  const backend = env.BACKEND_URL || 'http://localhost:3030'
  const proxy = { '/api': backend, '/uploads': backend, '/media': backend, '/photos': backend }

  return {
    plugins: [react()],
    // Relative asset paths, so the build works at a domain root
    // (admin.example.com) or under a sub-path (example.com/admin/).
    base: './',
    server: { port: 5174, proxy },
    preview: { port: 4174, proxy },
  }
})
