import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/complaint-tracking-system-2f30/',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
