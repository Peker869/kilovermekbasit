// Herkese açık e-posta listesi kaydı: blog ve ana sayfadaki form burayı çağırır.
import { q, allow } from '../lib/db.js';
import { send, readJson, sameOrigin, ipHash } from '../lib/util.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Yalnızca POST' }, { Allow: 'POST' });
  if (!String(req.headers['content-type'] || '').includes('application/json') || !sameOrigin(req)) return send(res, 403, { error: 'İstek reddedildi' });
  let b;
  try { b = await readJson(req); } catch (e) { return send(res, e.status || 400, { error: 'Geçersiz istek' }); }
  if (b.website) return send(res, 200, { ok: true });            // bal küpü
  const en = b.lang === 'en';
  const email = String(b.email ?? '').trim().toLowerCase().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return send(res, 400, { error: en ? 'Please enter a valid email address.' : 'Geçerli bir e-posta adresi yaz.' });
  if (b.kvkk !== true) return send(res, 400, { error: en ? 'Consent is required.' : 'Onay gerekli.' });
  try {
    if (!(await allow('abone:' + ipHash(req), 5, 3600))) return send(res, 429, { error: en ? 'Too many attempts. Please try again later.' : 'Kısa sürede çok fazla deneme. Daha sonra tekrar dene.' });
    const now = new Date().toISOString();
    await q(`INSERT INTO subscribers(email,lang,consent_at,created_at) VALUES (?,?,?,?) ON CONFLICT (email) DO NOTHING`, [email, en ? 'en' : 'tr', now, now]);
    return send(res, 200, { ok: true });          // zaten kayıtlıysa da aynı cevap (adres sızdırmaz)
  } catch (e) {
    console.error(e);
    return send(res, e && e.code === 'NO_DB' ? 503 : 500, { error: en ? 'Could not save.' : 'Kaydedilemedi' });
  }
}
