/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Un solo dist/index.html con todo adentro (JS y CSS): se abre con doble clic, sin servidor y sin internet.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  // Los comentarios legales (/*! ... */) quedan en el build: ahí va la licencia MIT de lo adaptado de PC Anatomy
  build: { assetsInlineLimit: 100000000, cssCodeSplit: false, rolldownOptions: { output: { comments: { legal: true } } } },
  test: { environment: 'node', include: ['src/tests/**/*.test.ts'] },
});
