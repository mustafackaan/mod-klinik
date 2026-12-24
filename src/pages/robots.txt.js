import { SITE_URL } from '../config/site.js';
export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
