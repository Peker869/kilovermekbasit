import { q } from '../lib/db.js';
import { renderPage, renderPost, listBase, validSlug } from '../lib/render.js';
import { send } from '../lib/util.js';
import { sitemapXml, robotsTxt, siteBase } from '../lib/seo.js';
import { allPosts, postPath } from '../lib/post.js';
import { loadBase } from '../lib/render.js';

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const get = (k) => (req.query && req.query[k]) ?? url.searchParams.get(k);
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
  try {
    const img = get('img');
    if (img) {
      if (!/^[a-f0-9]{16,40}$/.test(img)) return send(res, 404, 'Bulunamadı');
      const rows = await q(`SELECT mime, data FROM media WHERE id = ?`, [img]);
      if (!rows.length) return send(res, 404, 'Bulunamadı');
      return send(res, 200, Buffer.from(rows[0].data, 'base64'), { 'Content-Type': rows[0].mime, 'Cache-Control': 'public, max-age=31536000, immutable' });
    }
    const post = get('post');
    if (post) {
      const lang = get('lang') === 'en' ? 'en' : 'tr';
      const ph = await renderPost(lang, String(post), host);
      if (ph === null) return notFound(res);
      return send(res, 200, ph, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120' });
    }
    const vid = get('vid');
    if (vid) return await serveVideo(req, res, String(vid).replace(/\.\w+$/, ''));
    let p = String(get('p') || 'index').replace(/\.html$/, '');
    if (p === '__videos') {
      const rows = await q(`SELECT id, title, kind, src, secs FROM videos ORDER BY created_at`);
      const items = rows.map((r) => ({ title: r.title, secs: Number(r.secs) || 0, src: r.kind === 'file' ? '/vid/' + r.id : r.src }));
      return send(res, 200, items, { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=60' });
    }
    if (p === '__robots') return send(res, 200, robotsTxt(host), { 'Content-Type': 'text/plain; charset=utf-8' });
    if (p === '__sitemap') {
      const slugs = await listBase();
      const extra = [];
      try {
        const base = siteBase(host);
        const enHtml = await loadBase('en-blog');
        const tr = await allPosts('tr'), en = await allPosts('en', enHtml);
        for (const [lang, list] of [['tr', tr], ['en', en]]) for (const p of list) {
          const u = base + postPath(lang, p.slug);
          const alt = p.pair ? `<xhtml:link rel="alternate" hreflang="${lang}" href="${u}"/><xhtml:link rel="alternate" hreflang="${lang === 'tr' ? 'en' : 'tr'}" href="${base + postPath(lang === 'tr' ? 'en' : 'tr', p.pair)}"/>` : '';
          extra.push(`<url><loc>${u}</loc>${alt}</url>`);
        }
      } catch (e) { console.error(e); }
      return send(res, 200, await sitemapXml(slugs, host, loadBase, extra), { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600' });
    }
    if (!validSlug(p)) return notFound(res);
    const html = await renderPage(p, host);
    if (html === null) return notFound(res);
    return send(res, 200, html, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120' });
  } catch (e) {
    console.error(e);
    return send(res, 500, 'Sunucu hatası', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
}

function notFound(res) {
  send(res, 404, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Sayfa bulunamadı</title><body style="font-family:system-ui;max-width:520px;margin:15vh auto;padding:0 16px"><h1>Sayfa bulunamadı</h1><p><a href="/">Ana sayfaya dön</a></p></body>`, { 'Content-Type': 'text/html; charset=utf-8' });
}

// Veritabanındaki videoyu Range destekli sunar (Safari/iOS video için bayt aralığı ister).
async function serveVideo(req, res, id) {
  if (!/^[a-f0-9]{16,40}$/.test(id)) return send(res, 404, 'Bulunamadı');
  const rows = await q(`SELECT mime, data FROM videos WHERE id = ? AND kind = 'file'`, [id]);
  if (!rows.length) return send(res, 404, 'Bulunamadı');
  const buf = Buffer.from(rows[0].data, 'base64'), total = buf.length;
  const base = { 'Content-Type': rows[0].mime, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=3600' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
  if (m && (m[1] || m[2])) {
    let a = m[1] === '' ? Math.max(0, total - Number(m[2])) : Number(m[1]);
    let b = m[1] === '' || m[2] === '' ? total - 1 : Math.min(Number(m[2]), total - 1);
    if (a > b || a >= total) return send(res, 416, 'Aralık geçersiz', { 'Content-Range': 'bytes */' + total });
    return send(res, 206, buf.subarray(a, b + 1), { ...base, 'Content-Range': `bytes ${a}-${b}/${total}` });
  }
  return send(res, 200, buf, base);
}
