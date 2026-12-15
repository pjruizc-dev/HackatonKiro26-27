import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Configuración de Vite: SPA estática sin backend (dist/index.html) lista para S3.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Rutas relativas para poder publicar los estáticos en cualquier prefijo de S3.
  base: './',
  server: {
    host: 'localhost',
  },
  build: {
    outDir: 'dist',
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
