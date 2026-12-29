import { gunDurumu, isoYap } from '../config/takvim.js';

// Formun kuralları. Tarayıcıdan bağımsız olduğu için testler/dogrulama.test.js ile denenir.
export const bugun = (simdi = new Date()) => isoYap(simdi);

const kurallar = {
  adSoyad: (d) => d.trim().split(/\s+/).length >= 2,
  telefon: (d) => /^[\d\s()+-]+$/.test(d) && /^\d{10,15}$/.test(d.replace(/\D/g, '')),
  eposta: (d) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.trim()),
  hizmet: (d) => d !== '',
  tarih: (d) => gunDurumu(d) === 'bos',
  onay: (d) => d === true,
};

export const gecerliMi = (ad, deger) => kurallar[ad]?.(deger) ?? true;
