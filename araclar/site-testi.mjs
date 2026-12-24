// Derlenmiş sitenin tamamını gerçek tarayıcıda gezer. Kullanım: npm run build && npm run test:site
import { sunucuAc, tarayiciAc } from './tarayici.mjs';
import { SAYFALAR } from '../src/config/site.js';

const hatalar = [];
const kontrol = (sart, mesaj) => { if (!sart) hatalar.push(mesaj); };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const sunucu = await sunucuAc();
const tarayici = await tarayiciAc();
const adresler = [...Object.values(SAYFALAR).flatMap((a) => [a.tr, a.en]), '/yok-boyle/', '/en/nope/'];
const baglantilar = new Set();

// Sayfanın içinde çalışır: kontrast, dokunma alanı, başlık sırası, görseller, tekrar eden id
function incele() {
  const gorunur = (e) => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length;
  const sayilar = (r) => r.match(/[\d.]+/g).map(Number);
  const parlaklik = ([r, g, b]) => {
    const [x, y, z] = [r, g, b].map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const zemin = (e) => {
    for (; e; e = e.parentElement) {
      const c = sayilar(getComputedStyle(e).backgroundColor);
      if (c.length === 3 || c[3] > 0) return c;
    }
    return [255, 255, 255];
  };
  const s = { kontrast: [], enDusuk: 99, kucuk: [], tasan: [] };
  const gezgin = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (gezgin.nextNode()) {
    const e = gezgin.currentNode.parentElement;
    if (!gezgin.currentNode.data.trim() || !gorunur(e) || e.closest('script,style,.atla,option')) continue;
    const [a, b] = [parlaklik(sayilar(getComputedStyle(e).color)), parlaklik(zemin(e))].sort((x, y) => y - x);
    const oran = (a + 0.05) / (b + 0.05);
    s.enDusuk = Math.min(s.enDusuk, oran);
    if (oran < 4.5) s.kontrast.push(`${gezgin.currentNode.data.trim()} ${oran.toFixed(2)}`);
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') s.tasan.push(gezgin.currentNode.data.trim());
  }
  for (const e of document.querySelectorAll('a, button, summary, input, select, textarea')) {
    if (!gorunur(e) || e.matches('.atla')) continue;
    // Kartta tıklanan alan kartın tamamı, onay kutusunda etiketin tamamıdır
    const k = (e.closest('.kart') ?? (e.type === 'checkbox' ? e.closest('label') : e)).getBoundingClientRect();
    if (k.height < 43.9 || k.width < 43.9) s.kucuk.push(`${e.textContent.trim() || e.name} ${Math.round(k.width)}x${Math.round(k.height)}`);
  }
  const basliklar = [...document.querySelectorAll('h1,h2,h3,h4')].filter(gorunur).map((h) => Number(h.tagName[1]));
  const idler = [...document.querySelectorAll('[id]')].map((e) => e.id);
  return {
    ...s,
    yatay: document.documentElement.scrollWidth - innerWidth,
    h1: basliklar.filter((b) => b === 1).length,
    atlama: basliklar.some((b, i) => i && b > basliklar[i - 1] + 1),
    altsiz: [...document.images].filter((i) => !i.hasAttribute('alt') || !i.getAttribute('width') || !i.getAttribute('height')).length,
    tekrar: idler.filter((id, i) => idler.indexOf(id) !== i),
    headerY: Math.max(...[...document.querySelectorAll('[data-header]')].map((h) => h.offsetHeight)),
    dil: document.documentElement.lang,
    baslik: document.title,
    aciklama: document.querySelector('meta[name=description]')?.content,
    linkler: [...document.links].map((l) => l.href),
  };
}

const basliklar = new Map();
let enDusuk = 99;
for (const adres of adresler) {
  for (const en of [320, 390, 768, 1200, 1440]) {
    const yer = `${adres} @${en}`;
    const s = await tarayici.newPage();
    s.on('pageerror', (e) => hatalar.push(`${yer} JS hatası: ${e.message}`));
    s.on('console', (m) => ['error', 'warn'].includes(m.type()) && m.location().url !== sunucu.adres + adres && hatalar.push(`${yer} konsol: ${m.text()}`));
    s.on('response', (r) => r.status() >= 400 && r.url() !== sunucu.adres + adres && hatalar.push(`${yer} ${r.status()} ${r.url()}`));
    await s.setViewport({ width: en, height: 844 });
    await s.goto(sunucu.adres + adres, { waitUntil: 'load' });
    await bekle(400);
    await s.$$eval('details:not([data-dil-menusu])', (d) => d.forEach((x) => { x.open = true; }));
    await bekle(250); // ok simgesinin dönüşü bitsin
    const r = await s.evaluate(incele);
    enDusuk = Math.min(enDusuk, r.enDusuk);
    kontrol(r.yatay <= 0, `${yer} yatay taşma ${r.yatay}px`);
    kontrol(r.h1 === 1 && !r.atlama, `${yer} başlık sırası bozuk (h1: ${r.h1})`);
    kontrol(r.headerY <= 89, `${yer} header satır atladı (${r.headerY}px)`);
    kontrol(!r.altsiz, `${yer} alt/ölçüsüz görsel`);
    kontrol(!r.tekrar.length, `${yer} tekrar eden id: ${r.tekrar}`);
    kontrol(r.dil === (adres.startsWith('/en/') ? 'en' : 'tr'), `${yer} lang yanlış`);
    for (const k of r.kontrast) hatalar.push(`${yer} kontrast: ${k}`);
    for (const k of r.kucuk) hatalar.push(`${yer} dokunma alanı: ${k}`);
    for (const k of r.tasan) hatalar.push(`${yer} metin taşıyor: ${k}`);
    r.linkler.forEach((l) => baglantilar.add(l));
    if (en === 390) basliklar.set(adres, [r.baslik, r.aciklama]);
    await s.close();
  }
}
const gercek = [...basliklar].filter(([a]) => !/yok|nope/.test(a)).map(([, b]) => b);
kontrol(new Set(gercek.map((b) => b[0])).size === 6 && new Set(gercek.map((b) => b[1])).size === 6, 'title/description tekrar ediyor');
console.log(`Görsel ve yapı: ${adresler.length} sayfa x 5 genişlik, en düşük kontrast ${enDusuk.toFixed(2)}:1`);

// Bağlantılar
let ic = 0;
for (const l of baglantilar) {
  if (/yok-boyle|nope/.test(l)) continue; // 404 sayfasının kendi içi
  if (!l.startsWith(sunucu.adres)) { kontrol(/^(tel|mailto):/.test(l), `beklenmeyen dış bağlantı ${l}`); continue; }
  ic++;
  const y = await fetch(l);
  kontrol(y.ok, `kırık bağlantı ${l}`);
  const hedef = new URL(l).hash.slice(1);
  if (hedef && y.ok) kontrol((await y.text()).includes(`id="${hedef}"`), `hedef yok ${l}`);
}
for (const yol of ['/robots.txt', '/sitemap.xml', '/llms.txt', '/paylasim-tr.jpg', '/paylasim-en.jpg', '/favicon.png']) kontrol((await fetch(sunucu.adres + yol)).ok, `${yol} yok`);
for (const yol of ['/dev/sembol/', '/sembol.html']) kontrol((await fetch(sunucu.adres + yol)).status === 404, `${yol} canlıya çıkmış`);
console.log(`Bağlantılar: ${ic} iç adres denendi`);

// Klavye
const s = await tarayici.newPage();
const odak = () => s.evaluate(() => {
  const e = document.activeElement;
  return { yazi: e.textContent.trim() || e.id || e.tagName, icinde: Boolean(e.closest('[data-menu]')), hamburger: e.matches('[data-hamburger]'), halka: getComputedStyle(e).outlineStyle !== 'none' || getComputedStyle(e, '::after').outlineStyle !== 'none' };
});
await s.setViewport({ width: 390, height: 844 });
await s.goto(`${sunucu.adres}/`, { waitUntil: 'load' });
await s.keyboard.press('Tab');
kontrol((await odak()).yazi === 'İçeriğe geç', 'ilk Tab "İçeriğe geç" değil');
await s.focus('[data-hamburger]');
await s.keyboard.press('Enter');
kontrol(await s.$eval('[data-hamburger]', (d) => d.getAttribute('aria-expanded')) === 'true', 'menü Enter ile açılmadı');
kontrol((await odak()).icinde, 'menü açılınca odak menüye gitmedi');
for (let i = 0; i < 10; i++) {
  await s.keyboard.press('Tab');
  const o = await odak();
  kontrol(o.icinde || o.hamburger, `odak menüden kaçtı: ${o.yazi}`);
  kontrol(o.halka, `odak halkası yok: ${o.yazi}`);
}
await s.keyboard.press('Escape');
kontrol((await odak()).hamburger, 'Esc sonrası odak düğmeye dönmedi');
kontrol(await s.$eval('[data-hamburger]', (d) => d.getAttribute('aria-expanded')) === 'false', 'Esc menüyü kapatmadı');

await s.setViewport({ width: 1440, height: 900 });
await s.goto(`${sunucu.adres}/akilli-check-up/`, { waitUntil: 'load' });
await s.focus('[data-dil-menusu] summary');
await s.keyboard.press('Enter');
kontrol(await s.$eval('[data-dil-menusu]', (d) => d.open), 'dil menüsü açılmadı');
await s.keyboard.press('Escape');
kontrol(!(await s.$eval('[data-dil-menusu]', (d) => d.open)), 'dil menüsü Esc ile kapanmadı');
await s.keyboard.press('Enter');
await s.keyboard.press('Tab');
await s.keyboard.press('Tab');
await Promise.all([s.waitForNavigation(), s.keyboard.press('Enter')]);
kontrol(s.url().endsWith('/en/smart-check-up/'), `dil aynı sayfada kalmadı: ${s.url()}`);
await s.focus('.sorular summary');
await s.keyboard.press('Enter');
kontrol(await s.$eval('.sorular details', (d) => d.open), 'soru klavyeyle açılmadı');
// Baştan sona Tab: her durakta odak halkası görünmeli
await s.goto(`${sunucu.adres}/randevu-iletisim/`, { waitUntil: 'load' });
let durak = 0;
for (; durak < 60; durak++) {
  await s.keyboard.press('Tab');
  if (await s.evaluate(() => document.activeElement === document.body)) break;
  const o = await odak();
  kontrol(o.halka, `odak halkası yok: ${o.yazi}`);
}
console.log(`Klavye: menü, dil menüsü, sorular ve randevu sayfası (${durak} durak) gezildi`);

await tarayici.close();
sunucu.kapat();
if (hatalar.length) {
  console.log(`\n${hatalar.length} SORUN:\n${[...new Set(hatalar)].slice(0, 60).join('\n')}`);
  process.exit(1);
}
console.log('\nHepsi geçti.');
process.exit(0);
