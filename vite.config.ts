import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './client/src'),
    },
  },
  root: './client',
  server: {
    host: '0.0.0.0',      // [CRITICAL] Required for Replit - bind all interfaces
    port: 5000,            // [CRITICAL] Replit port
    proxy: {               // [CRITICAL] API proxy configuration
      '/api': {
        target: 'http://localhost:3001',  // Express dev server port
        changeOrigin: true,
      },
    },
    watch: {
      usePolling: true,    // [CRITICAL] Required for Replit filesystem
      interval: 1000,      // [HIGH] Reduce CPU usage
      ignored: [           // [HIGH] Performance critical
        '**/node_modules/**',
        '**/.git/**',
        '**/dist/**'
      ],
    },
  },
  build: {
    outDir: '../dist/public',
    emptyOutDir: true,
  },
});
