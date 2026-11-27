import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Regras de validação compartilhadas com o backend (veja backend/src/validation/shared).
const sharedDir = fileURLToPath(new URL('../backend/src/validation/shared', import.meta.url))

export default defineConfig({
  plugins: [react()],
  define: {
    global: 'globalThis',
  },
  resolve: {
    alias: {
      buffer: 'buffer',
      '@shared': sharedDir,
    },
    // O arquivo compartilhado importa "zod": usa sempre a cópia do frontend, mesmo sem o backend instalado.
    dedupe: ['zod'],
  },
  server: {
    fs: { allow: ['.', sharedDir] },
  },
  optimizeDeps: {
    include: ['socket.io-client'],
  },
  build: {
    rollupOptions: {
      output: {
        // Bibliotecas em arquivos próprios: mudam pouco e ficam em cache entre versões do app.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          realtime: ['socket.io-client', 'axios'],
          dnd: ['@dnd-kit/core', '@dnd-kit/sortable', '@dnd-kit/utilities'],
        },
      },
    },
  },
})
