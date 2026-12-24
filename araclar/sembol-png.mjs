// Sembolün 2000x2000 şeffaf PNG'sini geliştirme sayfasından alır.
// Kullanım: önce `npm run dev`, sonra: npm run sembol-png [adres]
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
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
writeFileSync('../cikti/sembol.png', png);

// Site görselleri: karşılama için ortadan kesilmiş hali (betikteki YAKINLIK ile aynı oran), logo için kenarsız hali
await sharp(png).extract({ left: 220, top: 220, width: 1560, height: 1560 }).toFile('src/assets/sembol.png');
const kenarsiz = await sharp(png).trim().toBuffer();
await sharp(kenarsiz)
  .resize(1000, 1000, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .toFile('src/assets/sembol-kirpik.png');
console.log(`sembol.png yazıldı (${Math.round(png.length / 1024)} KB)`);
