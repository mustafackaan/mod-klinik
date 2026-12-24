// Sitenin tek ayar dosyası. İsim, adres ve iletişim bilgisi yalnızca buradan gelir.

// Yayın adresi belli olunca sadece bu satırı değiştir (sonunda / olmasın):
export const SITE_URL = 'https://mod-klinik.example.com';

export const ISIM = { tr: 'MOD Klinik', en: 'MOD Clinic' };

// Örnek olduğu belli değerler: gerçek bir yere ait değil.
export const ILETISIM = {
  telefon: '0000 000 00 00',
  telefonLink: 'tel:00000000000',
  eposta: 'ornek@example.com',
};

export const DILLER = ['tr', 'en'];

// Her sayfanın iki dildeki adresi
export const SAYFALAR = {
  anasayfa: { tr: '/', en: '/en/' },
  checkup: { tr: '/akilli-check-up/', en: '/en/smart-check-up/' },
  randevu: { tr: '/randevu-iletisim/', en: '/en/appointment-contact/' },
};
