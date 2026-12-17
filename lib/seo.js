// SEO: başlık/açıklama, canonical, hreflang, Open Graph, Twitter, JSON-LD, sitemap, robots.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { esc } from './util.js';

const SITE = 'Kilo Vermek Basit';
let META = null;
async function meta() {
  if (META) return META;
  try { META = JSON.parse(await readFile(path.join(process.cwd(), 'content', 'seo.json'), 'utf8')); } catch { META = {}; }
  return META;
}
const pagePath = (s) => (s === 'index' ? '/' : '/' + s);
export const isEn = (s) => s === 'en' || s.startsWith('en-');

/** Kanonik site adresi: SITE_URL > Vercel üretim adresi > gelen istek. */
export function siteBase(host) {
  const e = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (e) return /^https?:\/\//.test(e) ? e.replace(/\/+$/, '') : 'https://' + e.replace(/\/+$/, '');
  return 'https://' + host;
}

function langswTarget(html) {
  const m = html.match(/<a\b[^>]*\bclass="langsw"[^>]*>/) || html.match(/<a\b[^>]*\bhref="[^"]*"[^>]*\bclass="langsw"[^>]*>/);
  const h = m && m[0].match(/href="([^"]*)"/);
  if (!h) return null;
  const f = h[1].split('#')[0].replace(/^\//, '').replace(/\.html$/, '');
  return f === 'index' || f === '' ? 'index' : f;
}

/** Karşılıklı (iki yönlü) TR<->EN eşleşmesi varsa karşı slug'ı döndürür. */
export async function counterpart(slug, html, loadBase) {
  const t = langswTarget(html);
  if (!t || t === slug || isEn(t) === isEn(slug)) return null;
  const other = await loadBase(t);
  if (other === null) return null;
  return langswTarget(other) === slug ? t : null;
}

function faqFrom(html) {
  const out = [];
  const re = /<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g;
  let m;
  const txt = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
  while ((m = re.exec(html))) { const q = txt(m[1]), a = txt(m[2]); if (q && a) out.push({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }); }
  return out;
}

const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

export async function seoHead({ html, slug, host, alt, title: fallbackTitle }) {
  const M = (await meta())[slug] || {};
  const en = isEn(slug);
  const title = M.title || fallbackTitle || SITE;
  const m = html.match(/<section[\s\S]*?<p class="(?:section-intro|lead)">([^<]{20,})</);
  const desc = M.description || (m ? m[1].slice(0, 155) : 'Kilo vermek basit: dört alışkanlık, bir mezura ve haftalık ölçümlerle ilerle.');
  const base = siteBase(host);
  const url = base + pagePath(slug);
  const img = base + (en ? '/og-en.jpg' : '/og-tr.jpg');
  const imgAlt = en ? 'Kilo Vermek Basit: four habits, a tape measure and one number a week' : 'Kilo Vermek Basit: dört alışkanlık, bir mezura ve haftada bir rakam';
  const noindex = slug === '__404';
  const lang = en ? 'en' : 'tr';

  let t = `<meta name="description" content="${esc(desc)}">`
    + `<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-snippet:-1'}">`
    + `<meta name="theme-color" content="#0d5c43">`
    + `<link rel="canonical" href="${esc(url)}">`
    + `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`;
  if (alt) {
    const trSlug = en ? alt : slug, enSlug = en ? slug : alt;
    t += `<link rel="alternate" hreflang="tr" href="${esc(base + pagePath(trSlug))}">`
      + `<link rel="alternate" hreflang="en" href="${esc(base + pagePath(enSlug))}">`
      + `<link rel="alternate" hreflang="x-default" href="${esc(base + pagePath(trSlug))}">`;
  }
  t += `<meta property="og:type" content="${slug === 'index' || slug === 'en' ? 'website' : 'article'}">`
    + `<meta property="og:site_name" content="${SITE}">`
    + `<meta property="og:locale" content="${en ? 'en_US' : 'tr_TR'}">`
    + (alt ? `<meta property="og:locale:alternate" content="${en ? 'tr_TR' : 'en_US'}">` : '')
    + `<meta property="og:url" content="${esc(url)}">`
    + `<meta property="og:title" content="${esc(title)}">`
    + `<meta property="og:description" content="${esc(desc)}">`
    + `<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`
    + `<meta property="og:image:alt" content="${esc(imgAlt)}">`
    + `<meta name="twitter:card" content="summary_large_image">`
    + `<meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}">`
    + `<meta name="twitter:image" content="${esc(img)}"><meta name="twitter:image:alt" content="${esc(imgAlt)}">`;

  const orgId = base + '/#org', siteId = base + '/#site';
  const graph = [];
  if (slug === 'index' || slug === 'en') {
    graph.push({ '@type': 'Organization', '@id': orgId, name: SITE, url: base + '/', logo: base + '/og-tr.jpg',
      address: { '@type': 'PostalAddress', streetAddress: 'Atatürk, Sütçü İmam Cd. No:67', postalCode: '34764', addressLocality: 'Ümraniye', addressRegion: 'İstanbul', addressCountry: 'TR' },
      description: en ? 'Healthy living and frequency systems specialist. Habit-based weight loss support.' : 'Sağlıklı yaşam ve frekans sistemleri uzmanı. Alışkanlık temelli kilo verme desteği.' });
    graph.push({ '@type': 'WebSite', '@id': siteId, url: base + '/', name: SITE, inLanguage: lang, publisher: { '@id': orgId } });
  }
  if (slug === 'iletisim' || slug === 'en-contact') {
    graph.push({ '@type': 'ProfessionalService', '@id': base + '/#place', name: SITE, url: base + '/', image: base + '/og-tr.jpg',
      address: { '@type': 'PostalAddress', streetAddress: 'Atatürk, Sütçü İmam Cd. No:67', postalCode: '34764', addressLocality: 'Ümraniye', addressRegion: 'İstanbul', addressCountry: 'TR' },
      hasMap: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Atatürk, Sütçü İmam Cd. No:67, 34764 Ümraniye/İstanbul'), parentOrganization: { '@id': orgId } });
  }
  graph.push({ '@type': 'WebPage', '@id': url + '#page', url, name: title, description: desc, inLanguage: lang, isPartOf: { '@id': siteId }, primaryImageOfPage: { '@type': 'ImageObject', url: img, width: 1200, height: 630 } });
  if (slug !== 'index' && slug !== 'en') {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: en ? 'Home' : 'Ana sayfa', item: base + (en ? '/en' : '/') },
      { '@type': 'ListItem', position: 2, name: title.split(' | ')[0], item: url }] });
  }
  if (slug === 'sss' || slug === 'en-faq') {
    const f = faqFrom(html);
    if (f.length) graph.push({ '@type': 'FAQPage', '@id': url + '#faq', inLanguage: lang, mainEntity: f });
  }
  t += ld({ '@context': 'https://schema.org', '@graph': graph });
  return { title, tags: t, lang };
}

export async function sitemapXml(slugs, host, loadBase) {
  const base = siteBase(host);
  const rows = [];
  for (const s of slugs) {
    const html = await loadBase(s);
    const alt = html ? await counterpart(s, html, loadBase) : null;
    let links = '';
    if (alt) {
      const tr = isEn(s) ? alt : s, en = isEn(s) ? s : alt;
      links = `<xhtml:link rel="alternate" hreflang="tr" href="${base + pagePath(tr)}"/><xhtml:link rel="alternate" hreflang="en" href="${base + pagePath(en)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${base + pagePath(tr)}"/>`;
    }
    rows.push(`<url><loc>${base + pagePath(s)}</loc>${links}</url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${rows.join('')}</urlset>`;
}

export const robotsTxt = (host) => `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${siteBase(host)}/sitemap.xml\n`;
