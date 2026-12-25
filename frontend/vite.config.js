import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import seoPlugin from './seo-plugin.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // In development, forward API and uploaded-image requests to the backend.
  const backend = env.BACKEND_URL || 'http://localhost:3030'

  return {
    plugins: [
      react(),
      seoPlugin({
        apiUrl: env.VITE_API_URL,
        contentUrl: env.SEO_CONTENT_URL,
        // Netlify sets URL to the site's main address during its builds.
        siteUrl: env.SITE_URL || env.URL,
        devBackend: backend,
      }),
    ],
    server: {
      proxy: { '/api': backend, '/uploads': backend, '/media': backend, '/photos': backend },
    },
    preview: {
      proxy: { '/api': backend, '/uploads': backend, '/media': backend, '/photos': backend },
    },
  }
})
