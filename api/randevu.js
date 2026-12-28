// Herkese açık randevu talebi: iletişim formu burayı çağırır.
import { q, allow } from '../lib/db.js';
import { getAvail, fullDates, checkSlot } from '../lib/avail.js';
import { send, readJson, sameOrigin, ipHash, validContact, isoDate } from '../lib/util.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try { const a = await getAvail(); return send(res, 200, { ...a, full: await fullDates(a) }, { 'Cache-Control': 'no-store' }); }
    catch (e) { return send(res, 200, {}, { 'Cache-Control': 'no-store' }); }
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Yalnızca POST' }, { Allow: 'GET, POST' });
  if (!String(req.headers['content-type'] || '').includes('application/json') || !sameOrigin(req)) return send(res, 403, { error: 'İstek reddedildi' });
  let b;
  try { b = await readJson(req); } catch (e) { return send(res, e.status || 400, { error: 'Geçersiz istek' }); }
  if (b.website) return send(res, 200, { ok: true });            // bal küpü: botlara başarılı görün
  const str = (v, n) => String(v ?? '').trim().slice(0, n);
  const name = str(b.name, 80), contact = str(b.contact, 120), goal = str(b.goal, 1200);
  const date = str(b.date, 10), slot = str(b.slot, 40), pkg = str(b.package, 120);
  const en = b.lang === 'en';
  const errors = [];
  if (!name) errors.push(en ? 'Name is required.' : 'Ad gerekli.');
  if (!validContact(contact, en)) errors.push(en ? 'Please enter a valid phone number (with country code, e.g. +44 7700 900123) or an email address.' : 'Geçerli bir cep telefonu ya da e-posta yaz.');
  if (b.kvkk !== true) errors.push(en ? 'Consent is required.' : 'KVKK onayı gerekli.');
  if (date && !isoDate(date)) errors.push('Tarih geçersiz.');
  if (errors.length) return send(res, 400, { error: errors.join(' ') });
  try {
    const why = await checkSlot(await getAvail(), date, slot, en);
    if (why) return send(res, 409, { error: why, code: 'unavailable' });
    if (!(await allow('randevu:' + ipHash(req), 5, 3600))) return send(res, 429, { error: 'Kısa sürede çok fazla talep. Daha sonra tekrar dene.' });
    const now = new Date().toISOString();
    const rows = await q(`INSERT INTO appointments(name,contact,preferred_date,preferred_slot,package,goal,lang,kvkk_consent_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id`,
      [name, contact, date || null, slot, pkg, goal, b.lang === 'en' ? 'en' : 'tr', now, now, now]);
    return send(res, 200, { ok: true, id: Number(rows[0].id) });
  } catch (e) {
    console.error(e);
    return send(res, e && e.code === 'NO_DB' ? 503 : 500, { error: 'Kaydedilemedi' });
  }
}
