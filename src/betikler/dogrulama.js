// Formun kuralları. Tarayıcıdan bağımsız olduğu için testler/dogrulama.test.js ile denenir.
export function bugun(simdi = new Date()) {
  const iki = (n) => String(n).padStart(2, '0');
  return `${simdi.getFullYear()}-${iki(simdi.getMonth() + 1)}-${iki(simdi.getDate())}`;
}

const kurallar = {
  adSoyad: (d) => d.trim().split(/\s+/).length >= 2,
  telefon: (d) => /^[\d\s()+-]+$/.test(d) && /^\d{10,15}$/.test(d.replace(/\D/g, '')),
  eposta: (d) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.trim()),
  hizmet: (d) => d !== '',
  tarih: (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= bugun(),
  onay: (d) => d === true,
};

export const gecerliMi = (ad, deger) => kurallar[ad]?.(deger) ?? true;
