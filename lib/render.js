// Sayfa üretimi: content/pages içindeki temel HTML + veritabanındaki düzenlemeler.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { q, num } from './db.js';
import { esc } from './util.js';
import { seoHead, counterpart } from './seo.js';

const DIR = () => path.join(process.cwd(), 'content', 'pages');
export const validSlug = (s) => /^[a-z0-9-]{1,60}$/.test(s);

export async function listBase() {
  return (await readdir(DIR())).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).sort();
}

export async function loadBase(slug) {
  if (!validSlug(slug)) return null;
  try { return await readFile(path.join(DIR(), slug + '.html'), 'utf8'); } catch { return null; }
}

export const titleOf = (html) => (html.match(/<title>([^<]*)<\/title>/) || [, ''])[1];

/** <main> iç HTML'ini döndürür (yoksa null). */
export function mainInner(html) {
  const a = html.indexOf('<main');
  if (a < 0) return null;
  const s = html.indexOf('>', a) + 1;
  const e = html.lastIndexOf('</main>');
  return e > s ? html.slice(s, e) : null;
}

export function withMain(html, inner) {
  const a = html.indexOf('<main');
  if (a < 0) return html;
  const s = html.indexOf('>', a) + 1;
  const e = html.lastIndexOf('</main>');
  return html.slice(0, s) + inner + html.slice(e);
}

/** `<div class="X">...</div>` bloğunu iç içe div'leri sayarak bulur. */
function blockRange(html, marker) {
  const start = html.indexOf(marker);
  if (start < 0) return null;
  const re = /<div\b|<\/div>/g;
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(html))) {
    depth += m[0] === '</div>' ? -1 : 1;
    if (depth === 0) return [start, re.lastIndex];
  }
  return null;
}

function replaceBlock(html, marker, markup) {
  const r = blockRange(html, marker);
  return r ? html.slice(0, r[0]) + markup + html.slice(r[1]) : html;
}

export function packageCard(p) {
  const title = esc(p.name) + (p.duration_weeks ? ' · ' + num(p.duration_weeks) + ' hafta' : '');
  const feats = String(p.features || '').split('\n').map((x) => x.trim()).filter(Boolean);
  return `<article class="pkg"><div><h3>${title}</h3><p>${esc(p.summary)}</p>${feats.length ? '<ul>' + feats.map((f) => `<li>${esc(f)}</li>`).join('') + '</ul>' : ''}</div>`
    + `<div class="side"><p class="${p.is_free ? 'tagfree' : 'price'}">${esc(p.price_note)}</p><a class="btn primary" href="/iletisim">Randevu talep et</a></div></article>`;
}

export function priceSummary(pk) {
  return pk.map((p) => {
    const w = p.duration_weeks ? ` (${num(p.duration_weeks)} hafta)` : '';
    return p.is_free ? `${p.name} ${String(p.price_note).toLowerCase()}.` : `${p.name}${w} ${p.price_note}.`;
  }).join(' ');
}

export function postCard(p) {
  return `<article class="post"><div class="meta">${num(p.reading_minutes)} dk okuma</div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>`
    + `<details><summary>Devamını oku</summary>${p.body_html}</details></article>`;
}

/** Göreli bağlantıları kök yoluna çevirir: olc.html -> /olc, kadin.jpg -> /kadin.jpg. */
export function fixLinks(html) {
  return html.replace(/\b(href|src|action)="(?![a-z][a-z0-9+.-]*:|\/|#)([^"]*)"/gi, (m, attr, v) => {
    if (v === '') return m;
    let [file, hash] = v.split('#');
    if (/\.html$/.test(file)) file = file === 'index.html' ? '' : file.slice(0, -5);
    return `${attr}="/${file}${hash ? '#' + hash : ''}"`;
  });
}

async function head(html, host, slug) {
  const { title, tags, lang } = await seoHead({ html, slug, host, alt: await counterpart(slug, html, loadBase), title: titleOf(html) });
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<html\b[^>]*>/, `<html lang="${lang}">`)
    .replace('</head>', tags + '</head>')
    .replace(/<head>(?![^]*rel="preconnect")/, (m) => html.includes('fonts.googleapis.com') ? m + '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' : m);
}

export async function renderPage(slug, host) {
  let html = await loadBase(slug);
  if (html === null) return null;
  let override = null, pk = null, posts = null;
  try {
    const rows = await q(`SELECT body_html FROM pages WHERE slug = ?`, [slug]);
    if (rows.length) override = rows[0].body_html;
    if (slug === 'paketler') pk = await q(`SELECT * FROM packages WHERE is_published = 1 ORDER BY position, id`);
    if (slug === 'blog') posts = await q(`SELECT * FROM posts WHERE is_published = 1 ORDER BY position, id DESC`);
  } catch (e) { console.error('DB okunamadı, temel sayfa gösteriliyor:', e.message); }
  if (override !== null) html = withMain(html, override);
  if (pk) {
    html = replaceBlock(html, '<div class="pkgs">', `<div class="pkgs">${pk.map(packageCard).join('')}</div>`);
    html = html.replace('{{FIYAT_OZETI}}', esc(priceSummary(pk)));
  } else if (slug === 'paketler') {
    html = html.replace('{{FIYAT_OZETI}}', 'Fiyatlar için bize yazabilirsin.');
  }
  if (posts) html = replaceBlock(html, '<div class="posts">', `<div class="posts">${posts.map(postCard).join('')}</div>`);
  return await head(fixLinks(html), host, slug);
}
