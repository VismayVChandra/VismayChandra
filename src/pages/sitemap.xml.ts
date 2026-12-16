/**
 * sitemap.xml: the home sheet, every project sheet and the certificate register (404 and OG images excluded).
 */
import type { APIRoute } from 'astro';
import { hardware, hardwareHref, projectHref, projects } from '../lib/data';
import { getBuildDate } from '../lib/rev';

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://vismaychandra.com');
  const lastmod = getBuildDate();
  const urls = [
    { loc: new URL('/', base).href, priority: '1.0' },
    ...hardware.map((h) => ({ loc: new URL(hardwareHref(h), base).href, priority: '0.9' })),
    ...projects.map((p) => ({ loc: new URL(projectHref(p), base).href, priority: '0.8' })),
    { loc: new URL('/certificates', base).href, priority: '0.5' },
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${lastmod}</lastmod><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
