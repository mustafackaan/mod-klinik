import { DILLER, SAYFALAR, SITE_URL } from '../config/site.js';

// Her sayfa iki dilde yazılır ve diğer dildeki karşılığını gösterir.
export function GET() {
  const satirlar = Object.values(SAYFALAR).flatMap((adresler) => {
    const esler = [...DILLER.map((d) => [d, adresler[d]]), ['x-default', adresler.tr]]
      .map(([d, yol]) => `    <xhtml:link rel="alternate" hreflang="${d}" href="${SITE_URL}${yol}"/>`)
      .join('\n');
    return DILLER.map((d) => `  <url>\n    <loc>${SITE_URL}${adresler[d]}</loc>\n${esler}\n  </url>`);
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${satirlar.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
