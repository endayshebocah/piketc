import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Konfigurasi Vite untuk membangun aplikasi React
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
  },
});
