// Yönetim API'si. Tüm yollar /api/admin/<eylem> olarak gelir (vercel.json yeniden yazımı ?a=<eylem>).
import { getAvail, saveAvail } from '../lib/avail.js';
import crypto from 'node:crypto';
import { q, num, allow, audit } from '../lib/db.js';
import { send, readJson, sameOrigin, ipHash, slugify, isoDate } from '../lib/util.js';
import { configured, checkLogin, makeCookie, clearCookie, isAdmin } from '../lib/auth.js';
import { listBase, loadBase, mainInner, titleOf, validSlug } from '../lib/render.js';

const STATUSES = ['yeni', 'arandi', 'planlandi', 'tamamlandi', 'iptal'];
const bad = (res, msg, code = 400) => send(res, code, { error: msg });
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const int = (v, d, lo, hi) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const flag = (v) => (v === true || v === 1 || v === '1' ? 1 : 0);

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const action = String((req.query && req.query.a) || url.searchParams.get('a') || '');
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (action === 'login' && req.method === 'POST') return await login(req, res);
    if (action === 'me') return send(res, 200, { admin: isAdmin(req), configured: configured() });
    if (!isAdmin(req)) return bad(res, 'Giriş gerekli', 401);
    if (req.method !== 'GET') {
      // CSRF: SameSite=Strict çerez + özel başlık + aynı kaynak denetimi
      if (req.headers['x-admin'] !== '1' || !sameOrigin(req)) return bad(res, 'İstek reddedildi', 403);
    }
    const body = req.method === 'GET' || req.method === 'DELETE' ? {} : await readJson(req).catch(() => null);
    if (body === null) return bad(res, 'Geçersiz JSON');
    const id = url.searchParams.get('id');
    const key = `${req.method} ${action}`;
    switch (key) {
      case 'POST logout': res.setHeader('Set-Cookie', clearCookie()); return send(res, 200, { ok: true });
      case 'GET stats': return await stats(res);
      case 'GET appointments': return await listAppointments(res, url.searchParams.get('status'));
      case 'PATCH appointment': return await patchAppointment(res, id, body);
      case 'DELETE appointment': return await remove(res, 'appointments', id, 'randevu');
      case 'GET packages': return send(res, 200, { items: (await q(`SELECT * FROM packages ORDER BY position, id`)).map(fixInts) });
      case 'PUT package': return await savePackage(res, body);
      case 'DELETE package': return await remove(res, 'packages', id, 'paket');
      case 'GET posts': return send(res, 200, { items: (await q(`SELECT * FROM posts ORDER BY position, id DESC`)).map(fixInts) });
      case 'PUT post': return await savePost(res, body);
      case 'DELETE post': return await remove(res, 'posts', id, 'yazı');
      case 'GET pages': return await listPages(res);
      case 'GET page': return await getPage(res, url.searchParams.get('slug'));
      case 'PUT page': return await savePage(res, body);
      case 'DELETE page': return await resetPage(res, url.searchParams.get('slug'));
      case 'GET media': return send(res, 200, { items: (await q(`SELECT id, name, mime, size, created_at FROM media ORDER BY created_at DESC LIMIT 200`)).map(fixInts) });
      case 'POST media': return await uploadMedia(res, body);
      case 'GET availability': return send(res, 200, await getAvail());
      case 'PUT availability': { const v = await saveAvail(body); await audit('takvim-kaydet', 'availability'); return send(res, 200, { ok: true, ...v }); }
      case 'GET subscribers': return send(res, 200, { items: (await q(`SELECT id, email, lang, created_at FROM subscribers ORDER BY created_at DESC LIMIT 5000`)).map(fixInts) });
      case 'DELETE subscriber': return await remove(res, 'subscribers', id, 'abone');
      case 'GET videos': return send(res, 200, { items: (await q(`SELECT id, title, kind, src, mime, size, secs, created_at FROM videos ORDER BY created_at DESC LIMIT 200`)).map(fixInts) });
      case 'POST video': return await saveVideo(res, body);
      case 'DELETE video': return await deleteVideo(res, url.searchParams.get('id'));
      case 'DELETE media': return await deleteMedia(res, url.searchParams.get('id'));
      default: return bad(res, 'Bilinmeyen işlem', 404);
    }
  } catch (e) {
    console.error(e);
    if (e && e.code === 'NO_DB') return bad(res, 'Veritabanı bağlı değil. Vercel → Storage bölümünden Neon veritabanını bu projeye bağla, sonra Redeploy yap.', 503);
    if (e && /UNIQUE|unique|duplicate/i.test(e.message)) return bad(res, 'Bu adres (slug) zaten kullanılıyor.', 409);
    if (e && /CHECK|constraint/i.test(e.message)) return bad(res, 'Girilen değer kuralları sağlamıyor.');
    return bad(res, 'Sunucu hatası', 500);
  }
}

const fixInts = (r) => { const o = { ...r }; for (const k of ['id', 'duration_weeks', 'is_free', 'position', 'is_published', 'reading_minutes', 'size']) if (k in o && typeof o[k] !== 'string') o[k] = num(o[k]); else if (k in o && /^\d+$/.test(o[k]) && k !== 'id') o[k] = Number(o[k]); return o; };

async function login(req, res) {
  if (!configured()) return bad(res, 'Yönetici girişi ayarlanmamış. Vercel ortam değişkenlerine ADMIN_PASSWORD (en az 10 karakter) ve SESSION_SECRET (en az 32 karakter) ekle.', 503);
  if (!sameOrigin(req)) return bad(res, 'İstek reddedildi', 403);
  const b = await readJson(req).catch(() => ({}));
  const ip = ipHash(req);
  const failed = async () => Number((await q(`SELECT COUNT(*) AS n FROM rate_limits WHERE bucket = ? AND at > ?`, ['login-fail:' + ip, Date.now() - 600000]))[0].n);
  if ((await failed()) >= 8) return bad(res, 'Çok fazla hatalı deneme. 10 dakika sonra tekrar dene.', 429);
  if (!checkLogin(String(b.user ?? ''), String(b.password ?? ''))) {
    await q(`INSERT INTO rate_limits(bucket, at) VALUES (?, ?)`, ['login-fail:' + ip, Date.now()]);
    return bad(res, 'Kullanıcı adı ya da parola hatalı.', 401);
  }
  res.setHeader('Set-Cookie', makeCookie(req));
  await audit('giris', '');
  return send(res, 200, { ok: true });
}

async function stats(res) {
  const one = async (sql) => Number((await q(sql))[0].n);
  const byStatus = Object.fromEntries((await q(`SELECT status, COUNT(*) AS n FROM appointments GROUP BY status`)).map((r) => [r.status, Number(r.n)]));
  return send(res, 200, {
    appointments: byStatus, posts: await one(`SELECT COUNT(*) AS n FROM posts`), packages: await one(`SELECT COUNT(*) AS n FROM packages`),
    media: await one(`SELECT COUNT(*) AS n FROM media`), pages_edited: await one(`SELECT COUNT(*) AS n FROM pages`),
  });
}

async function listAppointments(res, status) {
  const ok = STATUSES.includes(status);
  const rows = await q(`SELECT * FROM appointments ${ok ? 'WHERE status = ?' : ''} ORDER BY created_at DESC LIMIT 300`, ok ? [status] : []);
  return send(res, 200, { items: rows.map(fixInts), statuses: STATUSES });
}

async function patchAppointment(res, id, b) {
  if (!/^\d+$/.test(String(id))) return bad(res, 'Geçersiz kayıt');
  if (!STATUSES.includes(b.status)) return bad(res, 'Geçersiz durum');
  const rows = await q(`UPDATE appointments SET status = ?, admin_note = ?, updated_at = ? WHERE id = ? RETURNING id`, [b.status, str(b.admin_note, 2000), new Date().toISOString(), Number(id)]);
  if (!rows.length) return bad(res, 'Kayıt bulunamadı', 404);
  await audit('randevu-guncelle', `#${id} → ${b.status}`);
  return send(res, 200, { ok: true });
}

async function remove(res, table, id, label) {
  if (!/^\d+$/.test(String(id))) return bad(res, 'Geçersiz kayıt');
  const rows = await q(`DELETE FROM ${table} WHERE id = ? RETURNING id`, [Number(id)]);
  if (!rows.length) return bad(res, 'Kayıt bulunamadı', 404);
  await audit(label + '-sil', `#${id}`);
  return send(res, 200, { ok: true });
}

async function savePackage(res, b) {
  const name = str(b.name, 120);
  if (!name) return bad(res, 'Paket adı gerekli.');
  const isFree = flag(b.is_free);
  const price = str(b.price_note, 60);
  if (!isFree && !price) return bad(res, 'Ücretli paket için fiyat yaz.');
  const weeks = b.duration_weeks === '' || b.duration_weeks == null ? null : int(b.duration_weeks, null, 1, 104);
  const f = [name, weeks, str(b.summary, 600), str(b.features, 1500), isFree, isFree && !price ? 'Ücretsiz' : price, int(b.position, 0, -1000, 1000), flag(b.is_published)];
  if (b.id) {
    const rows = await q(`UPDATE packages SET name=?, duration_weeks=?, summary=?, features=?, is_free=?, price_note=?, position=?, is_published=? WHERE id=? RETURNING id`, [...f, Number(b.id)]);
    if (!rows.length) return bad(res, 'Paket bulunamadı', 404);
    await audit('paket-guncelle', `#${b.id} ${name}`);
    return send(res, 200, { ok: true, id: Number(b.id) });
  }
  const slug = slugify(b.slug || name) || 'paket-' + crypto.randomBytes(3).toString('hex');
  const rows = await q(`INSERT INTO packages(name,duration_weeks,summary,features,is_free,price_note,position,is_published,slug) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id`, [...f, slug]);
  await audit('paket-ekle', name);
  return send(res, 200, { ok: true, id: Number(rows[0].id) });
}

async function savePost(res, b) {
  const title = str(b.title, 200);
  if (!title) return bad(res, 'Başlık gerekli.');
  const now = new Date().toISOString();
  const f = [title, str(b.summary, 500), String(b.body_html ?? '').slice(0, 60000), int(b.reading_minutes, 3, 1, 120), int(b.position, 0, -1000, 1000), flag(b.is_published)];
  if (b.id) {
    const rows = await q(`UPDATE posts SET title=?, summary=?, body_html=?, reading_minutes=?, position=?, is_published=?, updated_at=? WHERE id=? RETURNING id`, [...f, now, Number(b.id)]);
    if (!rows.length) return bad(res, 'Yazı bulunamadı', 404);
    await audit('yazi-guncelle', `#${b.id} ${title}`);
    return send(res, 200, { ok: true, id: Number(b.id) });
  }
  const slug = slugify(b.slug || title) || 'yazi-' + crypto.randomBytes(3).toString('hex');
  const rows = await q(`INSERT INTO posts(title,summary,body_html,reading_minutes,position,is_published,slug,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id`, [...f, slug, now, now]);
  await audit('yazi-ekle', title);
  return send(res, 200, { ok: true, id: Number(rows[0].id) });
}

async function listPages(res) {
  const edited = new Set((await q(`SELECT slug FROM pages`)).map((r) => r.slug));
  const out = [];
  for (const slug of await listBase()) {
    const html = await loadBase(slug);
    out.push({ slug, title: titleOf(html).replace(/ · Kilo Vermek Basit.*/, ''), edited: edited.has(slug) });
  }
  return send(res, 200, { items: out });
}

async function getPage(res, slug) {
  if (!validSlug(slug || '')) return bad(res, 'Geçersiz sayfa');
  const base = await loadBase(slug);
  if (base === null) return bad(res, 'Sayfa bulunamadı', 404);
  const rows = await q(`SELECT body_html FROM pages WHERE slug = ?`, [slug]);
  const original = mainInner(base);
  if (original === null) return bad(res, 'Bu sayfanın düzenlenebilir bir ana bölümü yok.', 422);
  return send(res, 200, { slug, edited: rows.length > 0, original, html: rows.length ? rows[0].body_html : original });
}

async function savePage(res, b) {
  const slug = str(b.slug, 60);
  if (!validSlug(slug)) return bad(res, 'Geçersiz sayfa');
  const base = await loadBase(slug);
  if (base === null || mainInner(base) === null) return bad(res, 'Sayfa bulunamadı', 404);
  const html = String(b.html ?? '');
  if (html.trim().length < 20) return bad(res, 'İçerik çok kısa; sayfayı boşaltmamak için en az 20 karakter olmalı.');
  if (html.length > 300000) return bad(res, 'İçerik çok uzun.');
  await q(`INSERT INTO pages(slug, body_html, updated_at) VALUES (?,?,?) ON CONFLICT (slug) DO UPDATE SET body_html = excluded.body_html, updated_at = excluded.updated_at`, [slug, html, new Date().toISOString()]);
  await audit('sayfa-kaydet', slug);
  return send(res, 200, { ok: true });
}

async function resetPage(res, slug) {
  if (!validSlug(slug || '')) return bad(res, 'Geçersiz sayfa');
  await q(`DELETE FROM pages WHERE slug = ?`, [slug]);
  await audit('sayfa-varsayilan', slug);
  return send(res, 200, { ok: true });
}

function sniff(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (buf.length > 6 && /^GIF8[79]a/.test(buf.subarray(0, 6).toString())) return 'image/gif';
  return null;
}

async function uploadMedia(res, b) {
  const data = String(b.data || '').replace(/^data:[^,]*,/, '');
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(data) || data.length < 100) return bad(res, 'Geçersiz görsel verisi');
  if (data.length > 3_400_000) return bad(res, 'Görsel çok büyük (en fazla yaklaşık 2,5 MB). Panel yüklemeden önce küçültür; yine de büyükse daha küçük bir dosya seç.', 413);
  const buf = Buffer.from(data, 'base64');
  const mime = sniff(buf);
  if (!mime) return bad(res, 'Yalnızca JPG, PNG, WebP ya da GIF yüklenebilir.', 415);
  const id = crypto.randomBytes(10).toString('hex');
  await q(`INSERT INTO media(id,name,mime,size,data,created_at) VALUES (?,?,?,?,?,?)`, [id, str(b.name, 120).replace(/[^\w .()-]/g, '_') || 'gorsel', mime, buf.length, buf.toString('base64'), new Date().toISOString()]);
  await audit('gorsel-yukle', id);
  return send(res, 200, { ok: true, id, url: '/img/' + id });
}

async function deleteMedia(res, id) {
  if (!/^[a-f0-9]{16,40}$/.test(id || '')) return bad(res, 'Geçersiz görsel');
  await q(`DELETE FROM media WHERE id = ?`, [id]);
  await audit('gorsel-sil', id);
  return send(res, 200, { ok: true });
}

// ---- Videolar: ya mp4 dosyası (en fazla ~3 MB, veritabanında saklanır) ya da bağlantı (YouTube / doğrudan mp4) ----
function sniffVideo(buf) {
  if (buf.length > 12 && buf.subarray(4, 8).toString() === 'ftyp') return 'video/mp4';
  if (buf.length > 4 && buf.subarray(0, 4).toString('hex') === '1a45dfa3') return 'video/webm';
  return null;
}
const YT = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/)|youtu\.be\/)[\w-]{11}/;

async function saveVideo(res, b) {
  const title = str(b.title, 200);
  if (!title) return bad(res, 'Hangi yazıya ait olduğunu (yazı başlığını) yaz.');
  const secs = int(b.secs, 0, 0, 7200);
  const id = crypto.randomBytes(10).toString('hex');
  const now = new Date().toISOString();
  if (b.kind === 'url') {
    const src = str(b.src, 500);
    if (!/^https:\/\//.test(src)) return bad(res, 'Bağlantı https:// ile başlamalı.');
    if (!YT.test(src) && !/\.(mp4|webm)(\?.*)?$/i.test(src)) return bad(res, 'Bağlantı bir YouTube adresi ya da .mp4 / .webm dosyasına giden doğrudan bağlantı olmalı.');
    await q(`DELETE FROM videos WHERE title = ?`, [title]);
    await q(`INSERT INTO videos(id,title,kind,src,secs,created_at) VALUES (?,?,?,?,?,?)`, [id, title, 'url', src, secs, now]);
  } else {
    const data = String(b.data || '').replace(/^data:[^,]*,/, '');
    if (!/^[A-Za-z0-9+/=\r\n]+$/.test(data) || data.length < 100) return bad(res, 'Geçersiz video verisi');
    if (data.length > 4_000_000) return bad(res, 'Video çok büyük (en fazla yaklaşık 3 MB). Daha küçük bir dosya seç ya da videoyu YouTube’a yükleyip bağlantısını yapıştır.', 413);
    const buf = Buffer.from(data, 'base64');
    const mime = sniffVideo(buf);
    if (!mime) return bad(res, 'Yalnızca MP4 ya da WebM video yüklenebilir.', 415);
    await q(`DELETE FROM videos WHERE title = ?`, [title]);
    await q(`INSERT INTO videos(id,title,kind,data,mime,size,secs,created_at) VALUES (?,?,?,?,?,?,?,?)`, [id, title, 'file', buf.toString('base64'), mime, buf.length, secs, now]);
  }
  await audit('video-kaydet', id);
  return send(res, 200, { ok: true, id });
}

async function deleteVideo(res, id) {
  if (!/^[a-f0-9]{16,40}$/.test(id || '')) return bad(res, 'Geçersiz video');
  await q(`DELETE FROM videos WHERE id = ?`, [id]);
  await audit('video-sil', id);
  return send(res, 200, { ok: true });
}
