import crypto from 'node:crypto';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function send(res, code, body, headers = {}) {
  res.statusCode = code;
  const isObj = body !== null && typeof body === 'object' && !Buffer.isBuffer(body);
  if (isObj) headers = { 'Content-Type': 'application/json; charset=utf-8', ...headers };
  for (const [k, v] of Object.entries({ 'X-Content-Type-Options': 'nosniff', ...headers })) res.setHeader(k, v);
  res.end(isObj ? JSON.stringify(body) : body);
}

export function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export const clientIp = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim();

/** IP adresi ham hâliyle saklanmaz; yalnızca oran sınırı için karma kullanılır. */
export function ipHash(req) {
  return crypto.createHash('sha256').update((process.env.SESSION_SECRET || 'kvb') + '|' + clientIp(req)).digest('hex').slice(0, 24);
}

export function sameOrigin(req) {
  const o = req.headers.origin;
  if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

export const slugify = (s) => String(s).toLowerCase()
  .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

export function validContact(v, intl = false) {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return true;
  let d = v.replace(/[\s().-]/g, '');
  if (intl && /^\+[1-9]\d{7,14}$/.test(d) && !/(\d)\1{7,}/.test(d)) return true;
  if (!/^(\+?90|0)?5\d{9}$/.test(d)) return false;
  d = d.slice(-10);
  return !(/(\d)\1{5,}/.test(d) || d.slice(1) === '123456789' || d === '5012345678');
}

export const isoDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;

export async function readJson(req) {
  if (req.body !== undefined && req.body !== null && req.body !== '') return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 4_400_000) throw Object.assign(new Error('too large'), { status: 413 }); chunks.push(c); }
  const t = Buffer.concat(chunks).toString('utf8');
  return t ? JSON.parse(t) : {};
}
