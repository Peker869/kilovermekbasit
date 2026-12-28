// Randevu takvimi: yönetici panelinden belirlenen müsait gün ve saatler (meta tablosunda 'availability' anahtarı).
import { q } from './db.js';

export const DEFAULT_AVAIL = { days: [true, true, true, true, true, true, true], slots: { sabah: true, ogleden: true, aksam: true }, closed: [], min: 0, max: 90, perDay: 0, note: '' };
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function normalize(b = {}) {
  const n = (v, d, lo, hi) => { const x = parseInt(v, 10); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
  const days = Array.isArray(b.days) && b.days.length === 7 ? b.days.map(Boolean) : DEFAULT_AVAIL.days.slice();
  const s = b.slots || {};
  const slots = { sabah: s.sabah !== false, ogleden: s.ogleden !== false, aksam: s.aksam !== false };
  const closed = [...new Set((Array.isArray(b.closed) ? b.closed : []).map(String).filter((d) => ISO.test(d)))].sort().slice(0, 400);
  return { days, slots, closed, min: n(b.min, 0, 0, 60), max: n(b.max, 90, 1, 365), perDay: n(b.perDay, 0, 0, 50), note: String(b.note || '').slice(0, 200) };
}

export async function getAvail() {
  try {
    const r = await q(`SELECT value FROM meta WHERE key = 'availability'`);
    if (r.length) return normalize(JSON.parse(r[0].value));
  } catch { /* yoksa varsayılan */ }
  return { ...DEFAULT_AVAIL, days: DEFAULT_AVAIL.days.slice(), slots: { ...DEFAULT_AVAIL.slots }, closed: [] };
}

export async function saveAvail(b) {
  const v = normalize(b);
  await q(`INSERT INTO meta(key,value) VALUES ('availability', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, [JSON.stringify(v)]);
  return v;
}

export const todayTR = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const slotKey = (t = '') => (/sabah/i.test(t) ? 'sabah' : /öğleden/i.test(t) ? 'ogleden' : /ak[sş]am/i.test(t) ? 'aksam' : null);

/** Dolu (günlük sınıra ulaşmış) günler. */
export async function fullDates(a) {
  if (!a.perDay) return [];
  const rows = await q(`SELECT preferred_date AS d, COUNT(*) AS c FROM appointments WHERE status <> 'iptal' AND preferred_date >= ? GROUP BY preferred_date`, [todayTR()]);
  return rows.filter((r) => Number(r.c) >= a.perDay).map((r) => r.d);
}

/** Seçilen gün/saat uygun değilse hata metni döndürür (en=true ise İngilizce), uygunsa null. */
export async function checkSlot(a, date, slot, en = false) {
  const m = (tr, e) => (en ? e : tr);
  if (!date) return null;
  const t = todayTR();
  if (date < addDays(t, a.min)) return m('Bu gün için çok geç. Daha ileri bir gün seç.', 'That day is too soon. Please choose a later day.');
  if (date > addDays(t, a.max)) return m('Bu kadar ilerisi için randevu alınamıyor. Daha yakın bir gün seç.', 'That day is too far ahead. Please choose a nearer day.');
  if (!a.days[new Date(date + 'T12:00:00Z').getUTCDay()]) return m('Bu gün müsait değilim. Müsait günlerden birini seç.', 'I am not available on that day. Please choose one of the available days.');
  if (a.closed.includes(date)) return m('Bu gün müsait değilim. Başka bir gün seç.', 'I am not available on that day. Please choose another day.');
  if ((await fullDates(a)).includes(date)) return m('Bu günün randevuları dolu. Başka bir gün seç.', 'That day is fully booked. Please choose another day.');
  const k = slotKey(slot);
  if (k && !a.slots[k]) return m('Bu saat aralığı müsait değil. Başka bir aralık seç.', 'That time of day is not available. Please choose another.');
  return null;
}
