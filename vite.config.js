import { defineConfig } from 'vite';

// base relative pour pouvoir servir le jeu depuis n'importe quel sous-chemin (GitHub Pages, itch.io…)
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
});
