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


const SIGNUP_SLUGS = new Set(['index', 'en', 'blog', 'en-blog']);
const signup = (en) => {
  const t = en
    ? { h: 'New posts and tips by email', p: 'Leave your email and I will let you know when there is a new post or tip. No spam; you can ask to be removed at any time.', ph: 'Your email address', btn: 'Subscribe', k: 'I have read the <a href="/gizlilik">privacy and KVKK notice</a> and agree to my email address being used to send me posts and tips.', ok: 'Thank you. You are on the list.', bad: 'Please enter a valid email address and tick the consent box.', err: 'Could not save. Please try again in a moment.' }
    : { h: 'Yeni yazı ve ipuçları e-postana gelsin', p: 'E-postanı bırak, yeni yazı ya da ipucu olunca sana haber vereyim. Gereksiz mesaj yok; istediğin zaman listeden çıkarılmamı isteyebilirsin.', ph: 'E-posta adresin', btn: 'Listeye katıl', k: '<a href="/gizlilik">Gizlilik ve KVKK metnini</a> okudum; e-posta adresimin bana yazı ve ipucu göndermek için kullanılmasına izin veriyorum.', ok: 'Teşekkürler. Listeye eklendin.', bad: 'Geçerli bir e-posta yaz ve onay kutusunu işaretle.', err: 'Kaydedilemedi. Biraz sonra tekrar dene.' };
  return `<section class="abone" aria-labelledby="ab-h"><style>.abone{max-width:640px;margin:56px auto 24px;padding:24px;border:1px solid #d7e4dd;border-radius:16px;background:#f3f8f5}.abone h2{font-size:24px;margin:0 0 8px}.abone p{margin:0 0 14px;color:#33463e}.abone .ab-row{display:flex;gap:10px;flex-wrap:wrap}.abone input[type=email]{flex:1 1 220px;min-width:0;padding:12px 14px;border:1px solid #b9cfc4;border-radius:10px;font:inherit}.abone button{padding:12px 20px;border:0;border-radius:10px;background:#0d5c45;color:#fff;font-weight:600;font-size:16px;font-family:inherit;cursor:pointer}.abone button:disabled{opacity:.6}.abone .ab-k{display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:14px}.abone .ab-m{margin-top:10px;min-height:1.2em;font-size:15px}.abone .hp{position:absolute;left:-9999px}</style>
<h2 id="ab-h">${t.h}</h2><p>${t.p}</p>
<form id="ab-f" novalidate><div class="ab-row"><input id="ab-e" type="email" autocomplete="email" placeholder="${t.ph}" aria-label="${t.ph}"><button type="submit">${t.btn}</button></div>
<input class="hp" id="ab-w" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
<label class="ab-k" for="ab-c"><input type="checkbox" id="ab-c"><span>${t.k}</span></label><p class="ab-m" id="ab-m" aria-live="polite"></p></form>
<script>(function(){var f=document.getElementById("ab-f");f.addEventListener("submit",function(e){e.preventDefault();var m=document.getElementById("ab-m"),b=f.querySelector("button"),v=document.getElementById("ab-e").value.trim();
if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v)||!document.getElementById("ab-c").checked){m.textContent=${JSON.stringify(t.bad)};return}
b.disabled=true;fetch("/api/abone",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:v,kvkk:true,lang:${JSON.stringify(en ? 'en' : 'tr')},website:document.getElementById("ab-w").value})})
.then(function(r){return r.json().catch(function(){return{}}).then(function(d){return{ok:r.ok,d:d}})}).then(function(x){if(x.ok){f.reset();m.textContent=${JSON.stringify(t.ok)}}else{m.textContent=x.d.error||${JSON.stringify(t.err)}}b.disabled=false})
.catch(function(){m.textContent=${JSON.stringify(t.err)};b.disabled=false})})})();</script></section>`;
};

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
  if (SIGNUP_SLUGS.has(slug) && !html.includes('class="abone"')) html = html.replace('</main>', signup(slug === 'en' || slug.startsWith('en-')) + '</main>');
  return await head(fixLinks(html), host, slug);
}
