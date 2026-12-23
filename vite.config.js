import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Birden fazla HTML sayfası olduğu için build'e ikisini de tanıtıyoruz
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        sembol: resolve(import.meta.dirname, 'sembol.html'),
      },
    },
  },
});
