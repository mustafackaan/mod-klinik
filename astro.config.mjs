import { defineConfig } from 'astro/config';
import { SITE_URL } from './src/config/site.js';

// Geliştirme sayfaları yalnızca `npm run dev` ile açılır; derlemeye girmez.
const gelistirmeSayfalari = {
  name: 'gelistirme-sayfalari',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev') return;
      injectRoute({ pattern: '/dev/sembol', entrypoint: './src/dev/sembol.astro' });
      injectRoute({ pattern: '/dev/paylasim', entrypoint: './src/dev/paylasim.astro' });
    },
  },
};

export default defineConfig({
  site: SITE_URL,
  build: { inlineStylesheets: 'always' },
  vite: { worker: { format: 'es' } }, // sembol işçisi kendi içinde import() kullanır
  devToolbar: { enabled: false },
  integrations: [gelistirmeSayfalari],
});
