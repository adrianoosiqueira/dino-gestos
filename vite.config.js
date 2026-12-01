import { defineConfig } from 'vite';
export default defineConfig({
  // Caminhos relativos: o build funciona no GitHub Pages em qualquer nome de repositório
  base: './',
  build: {
    // OpenCV.js + TensorFlow.js geram um bundle grande (~17 MB); o aviso é esperado
    chunkSizeWarningLimit: 20000,
  },
});
