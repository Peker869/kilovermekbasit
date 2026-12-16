// Herkese açık randevu talebi: iletişim formu burayı çağırır.
// Herkese açık randevu talebi: iletişim formu burayı çağırır.
import { q, allow } from '../lib/db.js';
import { send, readJson, sameOrigin, ipHash, validContact, isoDate } from '../lib/util.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CUSTOMER_TEMPLATE_ID =
  process.env.EMAILJS_AUTO_REPLY_TEMPLATE_ID ||
  process.env.EMAILJS_CUSTOMER_TEMPLATE_ID ||
  'template_7ncpfx7';

async function sendEmailJs(templateId, templateParams) {
  const serviceId = process.env.EMAILJS_SERVICE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY;
  if (!serviceId || !templateId || !publicKey) return;

  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: templateParams,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`EmailJS hatası (${res.status}): ${errText}`);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Yalnızca POST' }, { Allow: 'POST' });
  if (!String(req.headers['content-type'] || '').includes('application/json') || !sameOrigin(req)) {
    return send(res, 403, { error: 'İstek reddedildi' });
  }

  let b;
  try {
    b = await readJson(req);
  } catch (e) {
    return send(res, e.status || 400, { error: 'Geçersiz istek' });
  }

  if (b.website) return send(res, 200, { ok: true });

  const str = (v, n) => String(v ?? '').trim().slice(0, n);
  const name = str(b.name, 80);
  const contact = str(b.contact, 120);
  const goal = str(b.goal, 1200);
  const date = str(b.date, 10);
  const slot = str(b.slot, 40);
  const pkg = str(b.package, 120);
  const en = b.lang === 'en';
  const errors = [];

  if (!name) errors.push(en ? 'Name is required.' : 'Ad gerekli.');
  if (!validContact(contact, en)) {
    errors.push(
      en
        ? 'Please enter a valid phone number (with country code, e.g. +44 7700 900123) or an email address.'
        : 'Geçerli bir cep telefonu ya da e-posta yaz.'
    );
  }
  if (b.kvkk !== true) errors.push(en ? 'Consent is required.' : 'KVKK onayı gerekli.');
  if (date && !isoDate(date)) errors.push('Tarih geçersiz.');
  if (errors.length) return send(res, 400, { error: errors.join(' ') });

  try {
    if (!(await allow('randevu:' + ipHash(req), 5, 3600))) {
      return send(res, 429, { error: 'Kısa sürede çok fazla talep. Daha sonra tekrar dene.' });
    }

    const now = new Date().toISOString();
    const rows = await q(
      `INSERT INTO appointments(name,contact,preferred_date,preferred_slot,package,goal,lang,kvkk_consent_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id`,
      [name, contact, date || null, slot, pkg, goal, b.lang === 'en' ? 'en' : 'tr', now, now, now]
    );

    const isEmail = EMAIL_RE.test(contact);
    const formattedDate = date ? (slot ? `${date} (${slot})` : date) : slot || '-';
    const params = {
      name,
      email: isEmail ? contact : '-',
      phone: isEmail ? '-' : contact,
      date: formattedDate,
      slot: slot || '-',
      package: pkg || '-',
      message: goal || '-',
    };

    try {
      await sendEmailJs(process.env.EMAILJS_TEMPLATE_ID, params);
      if (isEmail && CUSTOMER_TEMPLATE_ID) {
        await sendEmailJs(CUSTOMER_TEMPLATE_ID, params);
      }
    } catch (mailErr) {
      console.error(mailErr);
    }

    return send(res, 200, { ok: true, id: Number(rows[0].id) });
  } catch (e) {
    console.error(e);
    return send(res, e && e.code === 'NO_DB' ? 503 : 500, { error: 'Kaydedilemedi' });
  }
}
