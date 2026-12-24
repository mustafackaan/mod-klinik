# MOD Klinik

Randevu, ön değerlendirme ve sonuç bilgilendirmesini kolaylaştıran kurgusal bir akıllı kliniğin iki dilli (TR/EN) web sitesi. Akdeniz Üniversitesi Web Tasarımının Temelleri dersi final projesidir.

**Canlı site:** _yayınlanınca buraya eklenecek_

## Teknolojiler

- [Astro 6](https://astro.build): sayfalar hazır HTML olarak üretilir, parçalar bileşen olarak bir kez yazılır
- Sade CSS ve CSS değişkenleri, sade JavaScript
- [Three.js](https://threejs.org): ana sayfadaki 3D sembol
- [Manrope](https://github.com/googlefonts/manrope) yazı tipi (SIL OFL), projenin içinde
- Puppeteer Core: yalnızca test ve ekran görüntüsü betikleri için

## Kurulum

Node.js 22.12 veya üstü gerekir.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # dist/ klasörüne derler
npm run preview    # derlenmiş siteyi açar
```

## Ayarlar

| Ne | Nerede |
|---|---|
| Klinik adı, site adresi, iletişim | `src/config/site.js` |
| Renk, yazı, boşluk, köşe | `src/styles/tokens.css` |
| Metinler | `src/i18n/tr.json`, `src/i18n/en.json` |
| Formun gönderileceği adres | `.env` içinde `PUBLIC_FORM_ENDPOINT` (örnek: `.env.example`) |

`PUBLIC_FORM_ENDPOINT` boşsa form hiçbir yere veri göndermez.

## Klasörler

```
src/
  components/     header, footer, buton, kart, form gibi parçalar
  config/         sitenin ayar dosyası
  i18n/           Türkçe ve İngilizce metinler
  layouts/        her sayfanın ortak iskeleti
  pages/          adresler (her dosya bir sayfa)
  sayfa-icerik/   sayfaların içeriği, iki dil aynı dosyayı kullanır
  betikler/       menü, form, belirme ve sembol yükleme
  dev/            yalnızca geliştirirken açılan araçlar
  sembol.js       3D sembol
testler/          birim testleri
araclar/          tarayıcı testleri ve çıktı betikleri
```

## Testler ve araçlar

Tarayıcı kullanan komutlar bilgisayardaki Chrome ile çalışır.

```bash
npm test             # dil anahtarları ve form kuralları
npm run test:site    # derlenmiş sitenin tamamını gezer (önce npm run build)
npm run test:form    # formu gerçek tarayıcıda dener
npm run cikti        # ölçü tablosu, referans görüntüler ve ikonlar (../cikti)
```

Geliştirme sırasında `http://localhost:4321/dev/sembol/` sembolü gösterir ve 2000x2000 şeffaf PNG indirir. Bu sayfa canlı siteye girmez.
