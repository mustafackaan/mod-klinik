// Sembolün 2000x2000 şeffaf PNG'sini geliştirme sayfasından alır.
// Kullanım: önce `npm run dev`, sonra: npm run sembol-png [adres]
import { mkdirSync, writeFileSync } from 'node:fs';
import { tarayiciAc } from './tarayici.mjs';

const adres = process.argv[2] ?? 'http://localhost:4321';
const tarayici = await tarayiciAc();
const sayfa = await tarayici.newPage();
await sayfa.goto(`${adres}/dev/sembol/`);
await sayfa.waitForSelector('#sahne canvas');

// İndirme yerine dosyanın içeriğini yakala
const veri = await sayfa.evaluate(() => new Promise((bitti) => {
  HTMLAnchorElement.prototype.click = async function () {
    const blob = await (await fetch(this.href)).blob();
    const okuyucu = new FileReader();
    okuyucu.onload = () => bitti(okuyucu.result);
    okuyucu.readAsDataURL(blob);
  };
  document.getElementById('indir').click();
}));
await tarayici.close();

const png = Buffer.from(veri.split(',')[1], 'base64');
mkdirSync('../cikti', { recursive: true });
mkdirSync('src/assets', { recursive: true });
writeFileSync('src/assets/sembol.png', png);
writeFileSync('../cikti/sembol.png', png);
console.log(`sembol.png yazıldı (${Math.round(png.length / 1024)} KB)`);
