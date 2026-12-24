// Hızlı kontrol: node araclar/goruntu.mjs <adres> <genişlik> <çıktı.png>
import { tarayiciAc } from './tarayici.mjs';
const [adres, en, cikti] = process.argv.slice(2);
const tarayici = await tarayiciAc();
const sayfa = await tarayici.newPage();
sayfa.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.log(m.type(), m.text()));
sayfa.on('pageerror', (e) => console.log('HATA', e.message));
await sayfa.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await sayfa.setViewport({ width: Number(en), height: 900 });
await sayfa.goto(adres, { waitUntil: 'networkidle0' });
await sayfa.screenshot({ path: cikti, fullPage: true });
await tarayici.close();
