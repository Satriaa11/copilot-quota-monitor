import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/proxy/github': {
        target: 'https://api.github.com',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/proxy\/github/, ''),
        headers: {
          'X-GitHub-Api-Version': '2022-11-28',
        },
      },
    },
  },
})
