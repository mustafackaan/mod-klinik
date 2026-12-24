// Betiklerin ortak tarayıcı açma yardımcısı. Bilgisayardaki Chrome'u kullanır, indirme yapmaz.
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const ADAYLAR = [
  process.env.CHROME_YOLU,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean);

export function tarayiciAc(secenek = {}) {
  const executablePath = ADAYLAR.find((yol) => existsSync(yol));
  if (!executablePath) throw new Error('Chrome bulunamadı. CHROME_YOLU ortam değişkenine yolunu yaz.');
  return puppeteer.launch({ executablePath, headless: true, args: ['--hide-scrollbars'], ...secenek });
}
