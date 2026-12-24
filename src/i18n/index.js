import { ISIM } from '../config/site.js';
import tr from './tr.json' with { type: 'json' };
import en from './en.json' with { type: 'json' };

const dosyalar = { tr, en };

// Metinlerdeki {isim} yerine ayar dosyasındaki klinik adını koyar.
function doldur(deger, isim) {
  if (typeof deger === 'string') return deger.replaceAll('{isim}', isim);
  if (Array.isArray(deger)) return deger.map((d) => doldur(d, isim));
  return Object.fromEntries(Object.entries(deger).map(([k, d]) => [k, doldur(d, isim)]));
}

export const metinler = (dil) => doldur(dosyalar[dil], ISIM[dil]);
