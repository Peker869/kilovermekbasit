// Sayfa üretimi: content/pages içindeki temel HTML + veritabanındaki düzenlemeler.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { q, num } from './db.js';
import { esc } from './util.js';
import { seoHead, counterpart, siteBase } from './seo.js';
import { allPosts, postPath } from './post.js';
import { SHARE_CSS, SHARE_JS } from './share.js';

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

const T = {
  tr: { page: 'Yazı sayfası', share: 'Paylaş', copied: 'Bağlantı kopyalandı', min: 'dk okuma', home: 'Ana sayfa', blog: 'Blog', homeHref: '/', blogHref: '/blog', rel: 'Bunları da oku', cta: 'Kendi planın için konuşalım', ctaP: 'Bu yazıdaki fikirleri sana göre düzenlemek istersen kısa bir görüşme için randevu talep edebilirsin.', ctaB: 'Randevu talep et', ctaHref: '/iletisim', shareH: 'Bu yazıyı paylaş', copy: 'Bağlantıyı kopyala', copyS: 'Kopyala', mail: 'E-posta', vid: 'Bu yazının kısa videosu', nav: 'Sayfa yolu' },
  en: { page: 'Read article', share: 'Share', copied: 'Link copied', min: 'min read', home: 'Home', blog: 'Blog', homeHref: '/en', blogHref: '/en-blog', rel: 'Keep reading', cta: 'Let us talk about your own plan', ctaP: 'If you would like these ideas fitted to you, you can book a short call.', ctaB: 'Book a call', ctaHref: '/en-contact', shareH: 'Share this article', copy: 'Copy link', copyS: 'Copy link', mail: 'Email', vid: 'Short video for this article', nav: 'Breadcrumb' },
};
const links = (url, title) => {
  const u = encodeURIComponent(url), x = encodeURIComponent(title);
  return [['WhatsApp', `https://wa.me/?text=${x}%20${u}`], ['X', `https://twitter.com/intent/tweet?text=${x}&url=${u}`], ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`]];
};
const cardRow = (en, slug, title, base = '') => {
  const t = T[en ? 'en' : 'tr'];
  const path = postPath(en ? 'en' : 'tr', slug), url = base + path;
  return `<div class="prow"><a class="plink" href="${esc(path)}">${t.page} →</a><div class="pshr"><small>${t.share}</small>`
    + links(url, title).map(([n, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${n}</a>`).join('')
    + `<button type="button" data-copy data-url="${esc(url)}" data-copied="${t.copied}">${t.copyS}</button></div></div>`;
};

/** en-blog kartlarının altına "Yazı sayfası" ve "Paylaş" satırı ekler. */
async function decorateEn(html, base) {
  const posts = await allPosts('en', html);
  const by = new Map(posts.map((p) => [p.title, p]));
  return html.replace(/<article class="post"[\s\S]*?<\/article>/g, (a) => {
    const h = a.match(/<h3>([\s\S]*?)<\/h3>/);
    const p = h && by.get(h[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").trim());
    return p ? a.replace(/<\/article>$/, cardRow(true, p.slug, p.title, base) + '</article>') : a;
  });
}
const withShare = (html) => html.replace('</head>', SHARE_CSS + '</head>').replace('</body>', SHARE_JS + '</body>');

export function postCard(p, base = '') {
  return `<article class="post"><div class="meta">${num(p.reading_minutes)} dk okuma</div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>`
    + `<details><summary>Devamını oku</summary>${p.body_html}</details>${cardRow(false, p.slug, p.title, base)}</article>`;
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


const SIGNUP_SLUGS = new Set([]); // e-posta kayıt kutusu şimdilik kapalı (açmak için sayfa adlarını ekle)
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
  if (posts) html = replaceBlock(html, '<div class="posts">', `<div class="posts">${posts.map((x) => postCard(x, siteBase(host))).join('')}</div>`);
  if (slug === 'en-blog') html = await decorateEn(html, siteBase(host));
  if (slug === 'blog' || slug === 'en-blog') html = withShare(html);
  if (SIGNUP_SLUGS.has(slug) && !html.includes('class="abone"')) html = html.replace('</main>', signup(slug === 'en' || slug.startsWith('en-')) + '</main>');
  return await head(fixLinks(html), host, slug);
}

const LD = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const shareLinks = (t, url, title) => {
  const u = encodeURIComponent(url), x = encodeURIComponent(title);
  return `<a href="https://wa.me/?text=${x}%20${u}" target="_blank" rel="noopener">WhatsApp</a>`
    + `<a href="https://twitter.com/intent/tweet?text=${x}&url=${u}" target="_blank" rel="noopener">X</a>`
    + `<a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a>`
    + `<a href="https://t.me/share/url?url=${u}&text=${x}" target="_blank" rel="noopener">Telegram</a>`
    + `<a href="mailto:?subject=${x}&body=${x}%0A${u}">${t.mail}</a>`;
};

/** Tek yazı sayfası. lang: 'tr' | 'en'. */
export async function renderPost(lang, slug, host) {
  if (!validSlug(slug)) return null;
  const en = lang === 'en', t = T[lang];
  const pageSlug = en ? 'en-blog' : 'blog';
  let shell = await loadBase(pageSlug);
  if (shell === null) return null;
  let enHtml = null;
  if (en) {
    enHtml = shell;
    try { const r = await q(`SELECT body_html FROM pages WHERE slug = ?`, [pageSlug]); if (r.length) enHtml = withMain(shell, r[0].body_html); } catch { /* temel sayfa */ }
  }
  const posts = await allPosts(lang, enHtml);
  const p = posts.find((x) => x.slug === slug);
  if (!p) return null;
  const base = siteBase(host), url = base + postPath(lang, p.slug);
  const other = p.pair ? base + postPath(en ? 'tr' : 'en', p.pair) : null;
  const img = base + (p.video ? '/og/' + p.video.slug + '.jpg' : en ? '/og-en.jpg' : '/og-tr.jpg');
  const desc = p.summary.slice(0, 200);
  const title = `${p.title} | Kilo Vermek Basit`;
  const related = posts.filter((x) => x.slug !== p.slug).slice(0, 3);
  const orgId = base + '/#org';
  const graph = [
    { '@type': 'Organization', '@id': orgId, name: 'Kilo Vermek Basit', url: base + '/' },
    { '@type': 'BlogPosting', '@id': url + '#post', headline: p.title, description: desc, inLanguage: lang, url, mainEntityOfPage: url, image: img,
      ...(p.video && p.video.uploadDate ? { datePublished: p.video.uploadDate, dateModified: p.video.uploadDate } : {}), author: { '@id': orgId }, publisher: { '@id': orgId } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.home, item: base + t.homeHref },
      { '@type': 'ListItem', position: 2, name: t.blog, item: base + t.blogHref },
      { '@type': 'ListItem', position: 3, name: p.title, item: url }] },
  ];
  if (p.video) graph.push({ '@type': 'VideoObject', name: p.title, description: p.video.description || desc, thumbnailUrl: base + '/video/' + p.video.slug + '.jpg',
    contentUrl: base + '/video/' + p.video.slug + '.mp4', uploadDate: p.video.uploadDate, duration: 'PT' + p.video.secs + 'S', inLanguage: lang, publisher: { '@id': orgId } });
  const tags = `<meta name="description" content="${esc(desc)}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">`
    + `<meta name="theme-color" content="#0d5c43"><link rel="canonical" href="${esc(url)}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">`
    + (other ? `<link rel="alternate" hreflang="${en ? 'en' : 'tr'}" href="${esc(url)}"><link rel="alternate" hreflang="${en ? 'tr' : 'en'}" href="${esc(other)}"><link rel="alternate" hreflang="x-default" href="${esc(en ? other : url)}">` : '')
    + `<meta property="og:type" content="article"><meta property="og:site_name" content="Kilo Vermek Basit"><meta property="og:locale" content="${en ? 'en_US' : 'tr_TR'}">`
    + `<meta property="og:url" content="${esc(url)}"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(desc)}">`
    + `<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(p.title)}">`
    + `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">`
    + SHARE_CSS + LD({ '@context': 'https://schema.org', '@graph': graph });
  const inner = `<section class="postpage"><nav class="crumbs" aria-label="${t.nav}"><a href="${t.homeHref}">${t.home}</a> › <a href="${t.blogHref}">${t.blog}</a> › <span>${esc(p.title)}</span></nav>`
    + `<article><div class="meta">${num(p.minutes)} ${t.min}</div><h1 class="pt">${esc(p.title)}</h1><p class="section-intro">${esc(p.summary)}</p>`
    + (p.video ? `<figure class="pvid"><video controls playsinline preload="none" poster="/video/${esc(p.video.slug)}.jpg" aria-label="${t.vid}"><source src="/video/${esc(p.video.slug)}.mp4" type="video/mp4"></video></figure>` : '')
    + `<div class="pbody">${p.body}</div>`
    + `<div class="pshare-box"><h2>${t.shareH}</h2><div class="plinks">${shareLinks(t, url, p.title)}<button type="button" data-copy data-url="${esc(url)}" data-copied="${t.copied}">${t.copy}</button><button type="button" data-native hidden data-url="${esc(url)}" data-title="${esc(p.title)}">${t.share}</button></div></div>`
    + `<div class="pcta"><h2>${t.cta}</h2><p>${t.ctaP}</p><a class="btn primary" href="${t.ctaHref}">${t.ctaB}</a></div>`
    + (related.length ? `<h2 class="prel">${t.rel}</h2><ul class="prelist">${related.map((r) => `<li><a href="${postPath(lang, esc(r.slug))}">${esc(r.title)}</a><span>${esc(r.summary)}</span></li>`).join('')}</ul>` : '')
    + `</article></section>`;
  let html = withMain(shell, inner)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<html\b[^>]*>/, `<html lang="${lang}">`)
    .replace('</head>', tags + '</head>')
    .replace('</body>', SHARE_JS + '</body>');
  return fixLinks(html);
}
