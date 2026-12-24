// Paylaşım görselleri ve favicon. Önce `npm run dev`, sonra: npm run paylasim [adres]
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { tarayiciAc } from './tarayici.mjs';

mkdirSync('public', { recursive: true });
const tarayici = await tarayiciAc();
const sayfa = await tarayici.newPage();
await sayfa.setViewport({ width: 1200, height: 1260 });
await sayfa.goto(`${process.argv[2] ?? 'http://localhost:4321'}/dev/paylasim/`, { waitUntil: 'networkidle0' });
for (const dil of ['tr', 'en']) {
  const kare = await sayfa.$(`[data-paylasim="${dil}"]`);
  await sharp(await kare.screenshot()).jpeg({ quality: 88 }).toFile(`public/paylasim-${dil}.jpg`);
}
await tarayici.close();

await sharp('src/assets/sembol-kirpik.png').resize(96).png().toFile('public/favicon.png');
await sharp('src/assets/sembol-kirpik.png').resize(148)
  .extend({ top: 16, bottom: 16, left: 16, right: 16, background: '#ffffff' })
  .flatten({ background: '#ffffff' }).png().toFile('public/apple-touch-icon.png');
console.log('public/ içine paylaşım görselleri ve ikonlar yazıldı');
