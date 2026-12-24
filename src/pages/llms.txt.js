import { DILLER, ISIM, SAYFALAR, SITE_URL } from '../config/site.js';
import { metinler } from '../i18n/index.js';

// Yapay zekâ arama motorları için sitenin kısa özeti (llmstxt.org düzeni)
export function GET() {
  const bolum = (dil) => {
    const t = metinler(dil);
    const sayfalar = Object.entries(SAYFALAR)
      .map(([ad, yol]) => `- [${t.ortak.menu[ad]}](${SITE_URL}${yol[dil]}): ${t.seo[ad].aciklama}`);
    return `## ${t.footer.baglantilar} (${t.ortak.dilAdi})\n\n${sayfalar.join('\n')}`;
  };
  const sss = metinler('tr').checkup.sss;
  return new Response([
    `# ${ISIM.tr}`,
    `> ${metinler('tr').seo.anasayfa.aciklama}`,
    `${metinler('tr').footer.kurgusal}\n${metinler('en').footer.kurgusal}`,
    ...DILLER.map(bolum),
    `## ${sss.baslik}\n\n${sss.sorular.map((s) => `- **${s.soru}** ${s.cevap}`).join('\n')}`,
  ].join('\n\n') + '\n');
}
