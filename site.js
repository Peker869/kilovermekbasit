import { q } from '../lib/db.js';
import { renderPage, listBase, validSlug } from '../lib/render.js';
import { send } from '../lib/util.js';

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
    let p = String(get('p') || 'index').replace(/\.html$/, '');
    if (p === '__robots') return send(res, 200, `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\nSitemap: https://${host}/sitemap.xml\n`, { 'Content-Type': 'text/plain; charset=utf-8' });
    if (p === '__sitemap') {
      const slugs = await listBase();
      const urls = slugs.map((s) => `<url><loc>https://${host}${s === 'index' ? '/' : '/' + s}</loc></url>`).join('');
      return send(res, 200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { 'Content-Type': 'application/xml; charset=utf-8' });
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
  send(res, 404, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sayfa bulunamadı</title><body style="font-family:system-ui;max-width:520px;margin:15vh auto;padding:0 16px"><h1>Sayfa bulunamadı</h1><p><a href="/">Ana sayfaya dön</a></p></body>`, { 'Content-Type': 'text/html; charset=utf-8' });
}
