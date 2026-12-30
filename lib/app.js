// Yerel geliştirme ve testler için: vercel.json yeniden yazımlarını ve public/ klasörünü taklit eder.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import site from '../api/site.js';
import randevu from '../api/randevu.js';
import abone from '../api/abone.js';
import admin from '../api/admin.js';

const PUB = path.join(process.cwd(), 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png' };

async function staticFile(res, urlPath) {
  const rel = decodeURIComponent(urlPath).replace(/^\/+/, '');
  const full = path.join(PUB, rel);
  if (!full.startsWith(PUB + path.sep)) return false;
  try {
    const buf = await readFile(full);
    res.statusCode = 200;
    res.setHeader('Content-Type', TYPES[path.extname(full)] || 'application/octet-stream');
    if (rel.startsWith('admin')) res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'");
    res.end(buf);
    return true;
  } catch { return false; }
}

export async function route(req, res) {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  const go = (fn, query) => { req.url = fn + '?' + new URLSearchParams(query).toString(); req.query = Object.fromEntries(new URLSearchParams(query)); };
  if (p === '/admin' || p === '/admin/') { if (await staticFile(res, '/admin/index.html')) return; }
  if (p !== '/' && (await staticFile(res, p))) return;
  let m;
  if ((m = p.match(/^\/img\/([^/]+)$/))) { go('/api/site', { img: m[1] }); return site(req, res); }
  if ((m = p.match(/^\/vid\/([^/]+)$/))) { go('/api/site', { vid: m[1] }); return site(req, res); }
  if (p === '/videolar.json') { go('/api/site', { p: '__videos' }); return site(req, res); }
  if ((m = p.match(/^\/yazi\/([^/]+)$/))) { go('/api/site', { post: m[1], lang: 'tr' }); return site(req, res); }
  if ((m = p.match(/^\/article\/([^/]+)$/))) { go('/api/site', { post: m[1], lang: 'en' }); return site(req, res); }
  if (p === '/robots.txt') { go('/api/site', { p: '__robots' }); return site(req, res); }
  if (p === '/sitemap.xml') { go('/api/site', { p: '__sitemap' }); return site(req, res); }
  if (p === '/api/randevu') return randevu(req, res);
  if (p === '/api/abone') return abone(req, res);
  if ((m = p.match(/^\/api\/admin\/([a-z]+)$/))) {
    const query = Object.fromEntries(u.searchParams); query.a = m[1];
    req.url = '/api/admin?' + new URLSearchParams(query).toString(); req.query = query;
    return admin(req, res);
  }
  if (p === '/') { go('/api/site', { p: 'index' }); return site(req, res); }
  if ((m = p.match(/^\/([^/]+)$/))) { go('/api/site', { p: m[1] }); return site(req, res); }
  res.statusCode = 404; res.end('404');
}
