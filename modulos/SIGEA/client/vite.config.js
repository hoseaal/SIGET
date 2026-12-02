import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

export default defineConfig({
  plugins: [react()],
  base: '/SIGEA/',
  server: {
    port: 5175,
    proxy: {
      '/api/sigea': {
        target: 'http://localhost:5005',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/sigea/, '/api'),
      },
    },
  },
})
