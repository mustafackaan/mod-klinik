// Lighthouse mobil ölçümü. Kullanım: npm run build && npm run lighthouse
// Raporlar ../cikti/lighthouse içine yazılır. Lighthouse npx ile çalışır, projeye kurulmaz.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { sunucuAc } from './tarayici.mjs';
import { SAYFALAR } from '../src/config/site.js';

const klasor = '../cikti/lighthouse';
mkdirSync(klasor, { recursive: true });
const { fork } = await import('node:child_process');
if (process.argv[2] === 'sunucu') {
  await sunucuAc(4396);
  process.send('hazir');
} else {
  const sunucu = fork(process.argv[1], ['sunucu']);
  await new Promise((r) => sunucu.once('message', r));
  const satirlar = [];
  for (const [ad, yollar] of Object.entries(SAYFALAR)) {
    for (const dil of ['tr', 'en']) {
      const dosya = `${klasor}/${ad}-${dil}`;
      spawnSync(`npx --yes lighthouse@13 http://localhost:4396${yollar[dil]} --quiet --output=json --output=html --output-path=${dosya} --chrome-flags="--headless=new"`, { shell: true, stdio: 'ignore' });
      if (!existsSync(`${dosya}.report.json`)) { console.log(`${ad}-${dil}: ölçülemedi`); continue; }
      const r = JSON.parse(readFileSync(`${dosya}.report.json`));
      const puan = (k) => Math.round(r.categories[k].score * 100);
      const m = (k) => r.audits[k].displayValue;
      const s = `| ${ad} | ${dil} | ${puan('performance')} | ${puan('accessibility')} | ${puan('best-practices')} | ${puan('seo')} | ${m('largest-contentful-paint')} | ${m('total-blocking-time')} | ${m('cumulative-layout-shift')} |`;
      satirlar.push(s);
      console.log(s);
      for (const k of ['accessibility', 'best-practices', 'seo'])
        for (const a of r.categories[k].auditRefs) if (r.audits[a.id].score !== null && r.audits[a.id].score < 1) console.log('   eksik:', a.id);
    }
  }
  sunucu.kill();
  writeFileSync(`${klasor}/ozet.md`, `# Lighthouse mobil sonuçları\n\nÖlçüm: ${new Date().toLocaleString('tr-TR')}, bilgisayarda derlenmiş site (npm run preview ile aynı).\n\n| Sayfa | Dil | Performans | Erişilebilirlik | En iyi uygulamalar | SEO | LCP | TBT | CLS |\n|---|---|---|---|---|---|---|---|---|\n${satirlar.join('\n')}\n`);
  process.exit(0);
}
