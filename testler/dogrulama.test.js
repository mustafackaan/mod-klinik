import assert from 'node:assert/strict';
import test from 'node:test';
import { bugun, gecerliMi } from '../src/betikler/dogrulama.js';

const dene = (ad, gecerliler, gecersizler) => test(`${ad} doğrulaması`, () => {
  for (const d of gecerliler) assert.equal(gecerliMi(ad, d), true, String(d));
  for (const d of gecersizler) assert.equal(gecerliMi(ad, d), false, String(d));
});

dene('adSoyad', ['Ada Örnek', ' Işıl  Çağrı Öz '], ['', '   ', 'Ada']);
dene('telefon', ['0500 000 00 00', '+90 500 000 00 00', '(0500) 000-0000'], ['', '123', '0500 abc 00 00']);
dene('eposta', ['ad@example.com'], ['', 'ad', 'ad@example', 'a d@example.com']);
dene('hizmet', ['Check-up'], ['']);
dene('tarih', [bugun(), '2999-01-01'], ['', '2000-01-01']);
dene('onay', [true], [false]);

test('bugun yerel tarihi yazar', () => assert.equal(bugun(new Date(2026, 0, 5, 0, 30)), '2026-01-05'));
