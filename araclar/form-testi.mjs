// Randevu formunu gerçek tarayıcıda dener. Kullanım: npm run test:form
// İki kez derler: gönderim adresi boşken ve yerel bir test sunucusuna bağlıyken.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { sunucuAc, tarayiciAc } from './tarayici.mjs';

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const derle = (adres) => execSync('npx astro build', { env: { ...process.env, PUBLIC_FORM_ENDPOINT: adres }, stdio: 'pipe' });
const gorunenHatalar = (s) => s.$$eval('.hata:not([hidden])', (h) => h.map((x) => x.id));
const odaktaki = (s) => s.evaluate(() => document.activeElement.id);

// Takvimi açar ve ilk boş günü seçer, bu ayda boş gün yoksa sonraki aya geçer
async function gunSec(s) {
  await s.click('#tarih');
  if (!(await s.$('[data-durum="bos"]'))) await s.click('[data-ay="1"]');
  await s.click('[data-durum="bos"]');
}

async function doldur(s) {
  await s.type('#adSoyad', 'Işıl Örnek');
  await s.type('#telefon', '0500 000 00 00');
  await s.type('#eposta', 'ad@example.com');
  await s.select('#hizmet', 'Akıllı Check-up');
  await gunSec(s);
  await s.click('#onay');
}

const tarayici = await tarayiciAc();
async function ac(sunucu, istekler) {
  const s = await tarayici.newPage();
  s.on('request', (i) => i.method() === 'POST' && istekler.push(i.url()));
  await s.goto(`${sunucu.adres}/randevu-iletisim/`, { waitUntil: 'networkidle0' });
  return s;
}
const gonder = (s) => s.click('[data-gonder]');

try {
  // 1) Adres boş
  derle('');
  let sunucu = await sunucuAc();
  let istekler = [];
  let s = await ac(sunucu, istekler);
  await gonder(s);
  assert.equal((await gorunenHatalar(s)).length, 6);
  assert.equal(await odaktaki(s), 'adSoyad');
  console.log('tamam: boş form 6 hata gösterdi, odak ilk alana gitti');

  await s.click('#tarih');
  if (!(await s.$('[data-durum="dolu"]'))) await s.click('[data-ay="1"]');
  await s.click('[data-durum="dolu"]');
  assert.equal(await s.$eval('#tarih', (t) => t.value), '');
  await s.keyboard.press('Escape');
  assert.equal(await s.$eval('[data-panel]', (p) => p.hidden), true);
  console.log('tamam: dolu gün seçilemedi, takvim Esc ile kapandı');

  await doldur(s);
  await s.$eval('#tarih', (t) => { t.dataset.iso = '2000-01-01'; });
  await s.$eval('#eposta', (t) => { t.value = 'yanlis'; });
  await gonder(s);
  assert.deepEqual(await gorunenHatalar(s), ['eposta-hata', 'tarih-hata']);
  assert.equal(await odaktaki(s), 'eposta');
  assert.match(await s.$eval('#eposta', (e) => e.getAttribute('aria-describedby')), /eposta-hata/);
  console.log('tamam: geçmiş tarih ve bozuk e-posta reddedildi');

  await s.$eval('#eposta', (t) => { t.value = ''; });
  await s.type('#eposta', 'ad@example.com');
  assert.deepEqual(await gorunenHatalar(s), ['tarih-hata']);
  await gunSec(s);
  await gonder(s);
  assert.match(await s.$eval('[data-basari]', (b) => (b.hidden ? '' : b.textContent)), /hiçbir yere gönderilmedi/);
  assert.equal(await s.$eval('[data-form]', (f) => f.checkVisibility()), false);
  assert.equal(istekler.length, 0);
  console.log('tamam: adres boşken veri gitmedi, öğrenci notu göründü');
  await s.close();
  await sunucu.kapat();

  // 2) Yerel test sunucusu
  let durum = 500;
  let gelen = '';
  const alici = createServer((istek, yanit) => {
    const parcalar = [];
    istek.on('data', (p) => parcalar.push(p)).on('end', async () => {
      gelen = Buffer.concat(parcalar).toString();
      await bekle(600);
      yanit.writeHead(durum, { 'Access-Control-Allow-Origin': '*' }).end('{}');
    });
  }).listen(4398);
  derle('http://localhost:4398/');
  sunucu = await sunucuAc(4397);
  istekler = [];
  s = await ac(sunucu, istekler);
  await doldur(s);
  await gonder(s);
  await bekle(150);
  assert.deepEqual(await s.$eval('[data-gonder]', (d) => [d.disabled, d.textContent]), [true, 'Gönderiliyor…']);
  await bekle(900);
  assert.match(await s.$eval('[data-gonderim-hatasi]', (h) => h.textContent), /gönderilemedi/);
  assert.equal(await s.$eval('#adSoyad', (a) => a.value), 'Işıl Örnek');
  console.log('tamam: gönderiliyor ve hata durumları göründü, yazılanlar silinmedi');
  durum = 200;
  await gonder(s);
  await bekle(1000);
  assert.match(gelen, /Işıl Örnek/);
  assert.match(await s.$eval('[data-basari]', (b) => (b.hidden ? '' : b.textContent)), /Talebin alındı/);
  console.log('tamam: veri sunucuya ulaştı, başarı ekranı göründü');
  alici.close();
  alici.closeAllConnections();
  await sunucu.kapat();
} finally {
  await tarayici.close();
  derle(''); // dist yine normal halinde kalsın
}
process.exit(0);
