// İki dil dosyasının anahtarları ve liste uzunlukları birebir aynı olmalı.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const oku = (dil) => JSON.parse(readFileSync(new URL(`../src/i18n/${dil}.json`, import.meta.url)));

function anahtarlar(deger, yol = '') {
  if (typeof deger === 'string') return [yol];
  return Object.entries(deger).flatMap(([k, d]) => anahtarlar(d, yol ? `${yol}.${k}` : k));
}
function bosMetinler(deger, yol = '') {
  if (typeof deger === 'string') return deger.trim() ? [] : [yol];
  return Object.entries(deger).flatMap(([k, d]) => bosMetinler(d, `${yol}.${k}`));
}

test('TR ve EN anahtarları aynı', () => {
  assert.deepEqual(anahtarlar(oku('en')).sort(), anahtarlar(oku('tr')).sort());
});

test('Boş metin yok', () => {
  for (const dil of ['tr', 'en']) assert.deepEqual(bosMetinler(oku(dil)), [], dil);
});

test('Klinik adı metinlere elle yazılmamış', () => {
  for (const dil of ['tr', 'en']) assert.doesNotMatch(JSON.stringify(oku(dil)), /MOD (Klinik|Clinic)/);
});
