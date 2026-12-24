// Hızlı görsel kontrol. Derlenmiş siteyi açar, sayfaların tam boy görüntüsünü alır.
// Kullanım: node araclar/goruntu.mjs <klasör> @1440 en/@390 ... (baştaki / olmadan)
import { sunucuAc, tarayiciAc } from './tarayici.mjs';
const [klasor, ...isler] = process.argv.slice(2);
const sunucu = await sunucuAc();
const tarayici = await tarayiciAc();
for (const [i, is] of isler.entries()) {
  const [adres, en] = is.split('@');
  const sayfa = await tarayici.newPage();
  sayfa.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.log(is, m.type(), m.text(), m.location().url));
  sayfa.on('pageerror', (e) => console.log(is, 'HATA', e.message));
  await sayfa.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await sayfa.setViewport({ width: Number(en), height: 900 });
  await sayfa.goto(`${sunucu.adres}/${adres}`, { waitUntil: 'networkidle0' });
  const tasma = await sayfa.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (tasma > 0) console.log(is, 'YATAY TAŞMA', tasma);
  await sayfa.screenshot({ path: `${klasor}/${i}.png`, fullPage: true });
  await sayfa.close();
}
await tarayici.close();
sunucu.kapat();
