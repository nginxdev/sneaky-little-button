import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  build: {
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/content/aiBridge.ts'),
      name: 'SneakyBridge',
      formats: ['iife'],
      fileName: () => 'assets/aiBridge.js',
    },
  },
});
