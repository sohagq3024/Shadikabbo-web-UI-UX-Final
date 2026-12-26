import path from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// UI-only preview project. The real site has its own config on Replit.
const root = import.meta.dirname;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@workspace/api-client-react': path.resolve(root, 'vendor/api-client-react/src/index.ts'),
      '@': path.resolve(root, 'src'),
    },
    dedupe: ['react', 'react-dom', '@tanstack/react-query'],
  },
  // Sample photos must stay real URLs: the UI treats inline SVG as "no photo".
  build: { assetsInlineLimit: 0 },
  server: {
    port: 3000,
    host: '0.0.0.0',
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR !== 'true',
  },
  preview: { port: 3000, host: '0.0.0.0', allowedHosts: true },
});
