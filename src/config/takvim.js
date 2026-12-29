// Randevu takviminin kuralları. Klinik kurgusal olduğu için dolu günler örnektir:
// gerçek bir klinikte `doluMu` yerine randevu sisteminden gelen liste kullanılır.
export const ILERI_GUN = 90; // en fazla kaç gün sonrası seçilebilir
export const KAPALI_HAFTA_GUNLERI = [0]; // 0 = pazar
export const TATILLER = ['01-01', '04-23', '05-01', '05-19', '07-15', '08-30', '10-29']; // ay-gün

const iki = (n) => String(n).padStart(2, '0');
export const isoYap = (t) => `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
export const tarihYap = (iso) => { const [y, a, g] = iso.split('-').map(Number); return new Date(y, a - 1, g); };

// Örnek doluluk: tarihten hesaplanır, böylece her ziyarette aynı günler dolu görünür.
const doluMu = (t) => (t.getDate() * 7 + t.getMonth() * 3) % 5 === 0;

// Bir günün durumu: bos, dolu, kapali, gecmis veya uzak
export function gunDurumu(iso, bugun = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'gecersiz';
  const gun = tarihYap(iso);
  if (isoYap(gun) !== iso) return 'gecersiz';
  if (iso < isoYap(bugun)) return 'gecmis';
  if (gun > new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + ILERI_GUN)) return 'uzak';
  if (KAPALI_HAFTA_GUNLERI.includes(gun.getDay()) || TATILLER.includes(iso.slice(5))) return 'kapali';
  return doluMu(gun) ? 'dolu' : 'bos';
}
