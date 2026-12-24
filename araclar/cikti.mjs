// Photoshop için referanslar: ekran görüntüleri, ölçü tablosu, ikonlar.
// Tasarım değişince: npm run build && npm run cikti   (sonuçlar ../cikti içinde)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { sunucuAc, tarayiciAc } from './tarayici.mjs';
import { IKONLAR } from '../src/ikonlar.js';

const CIKTI = '../cikti';
for (const k of ['referans', 'ikonlar']) mkdirSync(`${CIKTI}/${k}`, { recursive: true });

// --- İkonlar ---
rmSync(`${CIKTI}/ikonlar`, { recursive: true });
mkdirSync(`${CIKTI}/ikonlar`);
for (const [ad, ic] of Object.entries(IKONLAR)) {
  writeFileSync(`${CIKTI}/ikonlar/ikon-${ad}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0B1F3F" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ic}</svg>\n`);
}

// Sayfanın içinde çalışır: kok altındaki görünen kutuları ve yazıları ölçer
function olc(kokSecici, enAlt) {
  const hex = (renk) => {
    const [r, g, b, a = 1] = renk.match(/[\d.]+/g).map(Number);
    if (a === 0) return '';
    return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase() + (a < 1 ? ` %${Math.round(a * 100)}` : '');
  };
  const sade = (m) => m.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (h) => 'cgiosu'['çğıöşü'.indexOf(h)]);
  const ADLAR = { H1: 'baslik H1', H2: 'baslik H2', H3: 'baslik H3', DT: 'bilgi basligi', DD: 'bilgi', OPTION: 'secenek' };
  const satirlar = [];
  const yer = (k) => ({ x: Math.round(k.left + scrollX), y: Math.round(k.top + scrollY), g: Math.round(k.width), v: Math.round(k.height) });

  for (const e of document.querySelectorAll(`${kokSecici}, ${kokSecici} *`)) {
    if (!e.checkVisibility({ visibilityProperty: true }) || e.closest('.atla, option') || (e.closest('svg') && !e.matches('svg'))) continue;
    const kutu = e.getBoundingClientRect();
    if (kutu.width < 2 || kutu.top + scrollY >= enAlt) continue;
    const c = getComputedStyle(e);
    const bolum = sade(e.closest('header, footer')?.dataset.olcu ?? e.closest('section')?.dataset.olcu ?? '');
    const zemin = hex(c.backgroundColor);
    const kenar = parseFloat(c.borderTopWidth) || parseFloat(c.borderBottomWidth)
      ? hex(parseFloat(c.borderBottomWidth) ? c.borderBottomColor : c.borderTopColor) : '';
    const zeminsizUst = parseFloat(c.borderBottomWidth) > 0;
    const ad = e.dataset.olcu ?? '';

    if (ad || zemin || kenar || e.matches('img')) {
      const kalinlik = parseFloat(c.borderBottomWidth) || parseFloat(c.borderTopWidth);
      const kenarAdi = parseFloat(c.borderLeftWidth) ? 'kenar' : zeminsizUst ? 'alt cizgi' : 'ust cizgi';
      satirlar.push({
        bolum, ad: ad || (e.matches('img') ? 'gorsel' : 'kutu'), tur: 'kutu', ...yer(kutu),
        renk: [zemin && `zemin ${zemin}`, kenar && `${kenarAdi} ${kenar} ${kalinlik} px`, e.matches('svg.ikon') && `cizgi ${hex(c.color)}`, c.boxShadow !== 'none' && 'golge var'].filter(Boolean).join(', '),
        kose: c.borderTopLeftRadius === '50%' ? 'daire' : Math.round(parseFloat(c.borderTopLeftRadius)) || '',
      });
    }
    const dugumler = [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim());
    let metin = dugumler.map((n) => n.data.trim()).join(' ');
    let alan;
    if (dugumler.length) {
      const r = document.createRange();
      r.setStartBefore(dugumler[0]);
      r.setEndAfter(dugumler.at(-1));
      alan = r.getBoundingClientRect();
    } else if (e.matches('select')) {
      metin = e.selectedOptions[0].textContent;
      alan = new DOMRect(kutu.left + parseFloat(c.paddingLeft) + 1, kutu.top + (kutu.height - parseFloat(c.lineHeight)) / 2, kutu.width - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - 2, parseFloat(c.lineHeight));
    }
    if (!metin) continue;
    const punto = parseFloat(c.fontSize);
    const satirY = parseFloat(c.lineHeight);
    // Satır sayısını yazının gerçek satırlarından bul, yüksekliği satır aralığına oturt
    const satirSayisi = Math.max(1, Math.round(alan.height / satirY));
    const orta = alan.top + alan.height / 2;
    satirlar.push({
      bolum, ad: ADLAR[(e.closest('h1, h2, h3') ?? e).tagName] ?? (ad ? `${ad} yazisi`.replace('yazisi yazisi', 'yazisi') : 'metin'), tur: 'yazi',
      ...yer(new DOMRect(alan.left, orta - (satirSayisi * satirY) / 2, alan.width, satirSayisi * satirY)),
      renk: hex(c.color) + (c.textDecorationLine === 'underline' ? `, alti cizili ${hex(c.textDecorationColor)} ${c.textDecorationThickness}` : ''), kalinlik: c.fontWeight, punto, satirY, harf: Math.round((parseFloat(c.letterSpacing) || 0) / punto * 1000), metin: metin.replaceAll('\u2060', ''),
    });
  }
  return satirlar;
}

function kolonlar(s, en) {
  if (en !== 1440) return s.x <= 0 && s.g >= en ? 'tam genislik' : 'tek kolon';
  if (s.x <= 0 && s.g >= en) return 'tam genislik';
  const bas = Math.floor((s.x - 120) / 102) + 1;
  const son = Math.min(12, Math.ceil((s.x + s.g - 120 + 24) / 102 - 0.02));
  return bas < 1 ? '' : bas >= son ? `${bas}` : `${bas}-${son}`;
}

function tablo(satirlar, en) {
  const sayac = {};
  const govde = satirlar.map((s, i) => {
    const temel = [s.bolum, s.ad].filter((p, k, l) => p && l.indexOf(p) === k).join(' / ');
    sayac[temel] = (sayac[temel] ?? 0) + 1;
    s.tam = temel;
    s.no = sayac[temel];
    return s;
  }).map((s, i) => [
    i + 1, sayac[s.tam] > 1 ? `${s.tam} ${s.no}` : s.tam, s.x, s.y, s.g, s.v, s.renk || '-', s.kalinlik ?? '-', s.punto ?? '-', s.satirY ?? '-', s.tur === 'yazi' ? s.harf : '-', s.kose || '-', kolonlar(s, en) || '-', s.metin?.replaceAll('|', '\\|') ?? '-',
  ]);
  return `| # | Ad | X | Y | G | Y\u00fck. | Renk | Kalınlık | Punto | Satır | Harf ar. | Köşe | Kolon | Metin |\n|${'---|'.repeat(14)}\n${govde.map((g) => `| ${g.join(' | ')} |`).join('\n')}\n`;
}

const sunucu = await sunucuAc();
const tarayici = await tarayiciAc();
async function ac(yol, en, boy) {
  const s = await tarayici.newPage();
  // Hareket azaltma açık: animasyonlar bitmiş, sembol sabit duruşunda
  await s.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await s.setViewport({ width: en, height: boy, deviceScaleFactor: 1 });
  await s.goto(sunucu.adres + yol, { waitUntil: 'networkidle0' });
  await s.evaluate(async () => {
    await document.fonts.ready;
    for (const g of document.images) { g.loading = 'eager'; await g.decode().catch(() => {}); }
  });
  return s;
}
const cek = (s, ad, tam) => s.screenshot({ path: `${CIKTI}/referans/${ad}.png`, fullPage: tam });
const md = [];
async function ekran(ad, aciklama, s, en, kok = 'body', enAlt = Infinity) {
  const satirlar = await s.evaluate(olc, kok, enAlt === Infinity ? 1e9 : enAlt);
  const boy = enAlt === Infinity ? await s.evaluate(() => document.documentElement.scrollHeight) : enAlt;
  md.push(`## ${ad}\n\n${aciklama} Artboard: **${en} x ${boy} px**, ${satirlar.length} öğe.\n\n${tablo(satirlar, en)}`);
}

// Masaüstü sayfaları
for (const [ad, yol, aciklama] of [
  ['web-anasayfa', '/', 'Ana sayfa, masaüstü.'],
  ['web-icsayfa1', '/akilli-check-up/', 'Akıllı Check-up, masaüstü.'],
  ['web-icsayfa2', '/randevu-iletisim/', 'Randevu ve İletişim, masaüstü.'],
]) {
  const s = await ac(yol, 1440, 900);
  await cek(s, ad, true);
  await ekran(ad, aciklama, s, 1440);
  await s.close();
}

// Ana sayfanın 3 hali (Layer Comps)
let s = await ac('/', 1440, 900);
await cek(s, 'web-anasayfa-hal1-normal', true);
await s.hover('.karsilama .buton');
await cek(s, 'web-anasayfa-hal2-buton-hover', true);
await ekran('web-anasayfa-hal2-buton-hover', 'Yalnızca değişen öğe: fare "Randevu al" düğmesinin üstünde.', s, 1440, '.karsilama .buton');
await s.mouse.move(700, 880);
await s.click('[data-dil-menusu] summary');
await s.mouse.move(700, 880);
await cek(s, 'web-anasayfa-hal3-dil-menusu', true);
await ekran('web-anasayfa-hal3-dil-menusu', 'Yalnızca değişen öğeler: dil menüsü açık.', s, 1440, '[data-dil-menusu]');
await s.close();

// Mobil ekranlar
for (const [ad, yol, aciklama, menu] of [
  ['mobil-ekran1', '/', 'Ana sayfa, mobil.'],
  ['mobil-ekran2', '/', 'Açık hamburger menü, mobil.', true],
  ['mobil-ekran3', '/akilli-check-up/', 'Akıllı Check-up, mobil.'],
]) {
  s = await ac(yol, 390, 844);
  if (menu) await s.click('[data-hamburger]');
  await cek(s, ad, false);
  await ekran(ad, aciklama, s, 390, menu ? '[data-header]' : 'body', 844);
  await s.close();
}
await tarayici.close();
await sunucu.kapat();

writeFileSync(`${CIKTI}/olculer.md`, `# Ölçüler

Bu dosya tarayıcıdan ölçülerek üretildi, elle düzenleme. Yenilemek için \`web\` klasöründe: \`npm run build\` ve \`npm run cikti\`.

## Nasıl okunur

- **X, Y:** Artboard'un sol üst köşesinden uzaklık. **G, Yük.:** genişlik ve yükseklik. Hepsi px, tam sayı.
- **zemin** dolgu (Fill), **kenar** dört yandaki çizgi (Stroke, Inside), **alt cizgi** ve **ust cizgi** tek kenardaki çizgi, **cizgi** ikonun çizgi rengi.
- **golge var:** Drop Shadow; renk #0B1F3F, Opacity %22, Angle 90, Distance 12, Spread 0, Size 28 (tarayıcıdaki gölge kutudan 12 px dardır, Photoshop'ta biraz küçült).
- Yazı satırlarında G ve Yük. yazının kapladığı alandır. Photoshop'ta metin kutusunu biraz daha geniş açabilirsin.
- **Kalınlık:** Manrope 400 Regular, 500 Medium, 700 Bold, 800 ExtraBold. **Satır:** Leading.
- **Harf ar.:** Photoshop'taki Tracking değeri (VA simgesi).
- **Kolon:** 12 kolonluk grid'de kapladığı yer. Kolon 78, ara 24, kenar 120 px.
- Mobil tablolarda yalnızca 844 px'lik ekranda görünen öğeler var. Alt kenarda kesilen öğe artboard'dan taşar, bu normal.

${md.join('\n')}`);
console.log(`olculer.md, ${Object.keys(IKONLAR).length} ikon ve 9 ekran görüntüsü yazıldı`);
process.exit(0);
