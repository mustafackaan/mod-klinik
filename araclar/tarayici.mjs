// Betiklerin ortak tarayıcı açma yardımcısı. Bilgisayardaki Chrome'u kullanır, indirme yapmaz.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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

// Derlenmiş siteyi (dist) yerelde açar ve hazır olana kadar bekler.
export async function sunucuAc(port = 4399) {
  const { preview } = await import('astro');
  const s = await preview({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port }, logLevel: 'error' });
  return { adres: `http://localhost:${s.port}`, kapat: () => s.stop() };
}
