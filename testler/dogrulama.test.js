import assert from 'node:assert/strict';
import test from 'node:test';
import { bugun, gecerliMi } from '../src/betikler/dogrulama.js';
import { gunDurumu, isoYap } from '../src/config/takvim.js';

const gunler = Array.from({ length: 30 }, (_, i) => isoYap(new Date(new Date().setHours(12) + i * 864e5)));
const bosGun = gunler.find((g) => gunDurumu(g) === 'bos');

const dene = (ad, gecerliler, gecersizler) => test(`${ad} doğrulaması`, () => {
  for (const d of gecerliler) assert.equal(gecerliMi(ad, d), true, String(d));
  for (const d of gecersizler) assert.equal(gecerliMi(ad, d), false, String(d));
});

dene('adSoyad', ['Ada Örnek', ' Işıl  Çağrı Öz '], ['', '   ', 'Ada']);
dene('telefon', ['0500 000 00 00', '+90 500 000 00 00', '(0500) 000-0000'], ['', '123', '0500 abc 00 00']);
dene('eposta', ['ad@example.com'], ['', 'ad', 'ad@example', 'a d@example.com']);
dene('hizmet', ['Check-up'], ['']);
dene('tarih', [bosGun], ['', '2000-01-01', '2999-01-01']);

test('takvim geçmiş, kapalı, dolu ve uzak günleri kilitler', () => {
  const simdi = new Date(2026, 11, 29);
  const durum = (g) => gunDurumu(g, simdi);
  assert.equal(durum('2026-12-28'), 'gecmis');
  assert.equal(durum('2027-01-03'), 'kapali'); // pazar
  assert.equal(durum('2027-01-01'), 'kapali'); // yılbaşı
  assert.equal(durum('2027-01-05'), 'dolu');
  assert.equal(durum('2027-01-06'), 'bos');
  assert.equal(durum('2027-12-01'), 'uzak');
  assert.equal(durum('2027-02-30'), 'gecersiz');
});
dene('onay', [true], [false]);

test('bugun yerel tarihi yazar', () => assert.equal(bugun(new Date(2026, 0, 5, 0, 30)), '2026-01-05'));
