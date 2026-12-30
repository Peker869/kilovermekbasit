// Veritabanı katmanı. Üretimde Neon Postgres (DATABASE_URL), yerelde/testte node:sqlite.
// SQL'de her yerde `?` yer tutucusu kullanılır; Postgres için $1,$2... biçimine çevrilir.
import { readFile } from 'node:fs/promises';
import path from 'node:path';

let impl = null;
let ready = null;

export const isPg = () => !!(process.env.DATABASE_URL || process.env.POSTGRES_URL);

async function open() {
  if (impl) return impl;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(url);
    impl = {
      dialect: 'pg',
      async all(text, params = []) {
        let i = 0;
        const t = text.replace(/\?/g, () => '$' + ++i), v = params.map(norm);
        // Neon sürümüne göre: yeni sürümde sql.query, eski sürümde sql(metin, değerler)
        const rows = typeof sql.query === 'function' ? await sql.query(t, v) : await sql(t, v);
        return rows;
      },
    };
  } else {
    if (process.env.VERCEL) { const e = new Error('Veritabani baglanmamis'); e.code = 'NO_DB'; throw e; }
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(process.env.KVB_SQLITE || ':memory:');
    db.exec('PRAGMA foreign_keys = ON');
    impl = {
      dialect: 'sqlite',
      async all(text, params = []) {
        return db.prepare(text).all(...params.map(norm)).map((r) => ({ ...r }));
      },
    };
  }
  return impl;
}

const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);

/** Sorgu çalıştırır ve satır dizisi döndürür. İlk çağrıda şemayı hazırlar. */
export async function q(text, params = []) {
  const d = await open();
  if (!ready) ready = prepare(d).catch((e) => { ready = null; throw e; });
  await ready;
  return d.all(text, params);
}

export const num = (v) => (v === null || v === undefined ? null : Number(v));

const ID = (d) => (d.dialect === 'pg' ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT');

function ddl(d) {
  const id = ID(d);
  return [
    `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS pages (
       slug TEXT PRIMARY KEY CHECK (length(slug) BETWEEN 1 AND 60),
       body_html TEXT NOT NULL,
       updated_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS packages (
       id ${id},
       slug TEXT NOT NULL UNIQUE,
       name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
       duration_weeks INTEGER CHECK (duration_weeks IS NULL OR duration_weeks BETWEEN 1 AND 104),
       summary TEXT NOT NULL DEFAULT '',
       features TEXT NOT NULL DEFAULT '',
       is_free INTEGER NOT NULL DEFAULT 0 CHECK (is_free IN (0,1)),
       price_note TEXT NOT NULL DEFAULT '',
       position INTEGER NOT NULL DEFAULT 0,
       is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0,1)))`,
    `CREATE TABLE IF NOT EXISTS posts (
       id ${id},
       slug TEXT NOT NULL UNIQUE,
       title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
       summary TEXT NOT NULL DEFAULT '',
       body_html TEXT NOT NULL DEFAULT '',
       reading_minutes INTEGER NOT NULL DEFAULT 3 CHECK (reading_minutes BETWEEN 1 AND 120),
       position INTEGER NOT NULL DEFAULT 0,
       is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0,1)),
       created_at TEXT NOT NULL,
       updated_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS appointments (
       id ${id},
       name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
       contact TEXT NOT NULL CHECK (length(contact) BETWEEN 3 AND 120),
       preferred_date TEXT,
       preferred_slot TEXT NOT NULL DEFAULT '',
       package TEXT NOT NULL DEFAULT '',
       goal TEXT NOT NULL DEFAULT '' CHECK (length(goal) <= 1200),
       status TEXT NOT NULL DEFAULT 'yeni' CHECK (status IN ('yeni','arandi','planlandi','tamamlandi','iptal')),
       admin_note TEXT NOT NULL DEFAULT '' CHECK (length(admin_note) <= 2000),
       lang TEXT NOT NULL DEFAULT 'tr' CHECK (lang IN ('tr','en')),
       kvkk_consent_at TEXT NOT NULL,
       created_at TEXT NOT NULL,
       updated_at TEXT NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status, created_at)`,
    `CREATE TABLE IF NOT EXISTS media (
       id TEXT PRIMARY KEY,
       name TEXT NOT NULL,
       mime TEXT NOT NULL CHECK (mime IN ('image/jpeg','image/png','image/webp','image/gif')),
       size INTEGER NOT NULL,
       data TEXT NOT NULL,
       created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS videos (
       id TEXT PRIMARY KEY,
       title TEXT NOT NULL,
       kind TEXT NOT NULL CHECK (kind IN ('file','url')),
       src TEXT NOT NULL DEFAULT '',
       data TEXT NOT NULL DEFAULT '',
       mime TEXT NOT NULL DEFAULT '',
       size INTEGER NOT NULL DEFAULT 0,
       secs INTEGER NOT NULL DEFAULT 0,
       created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS subscribers (
       id ${id},
       email TEXT NOT NULL UNIQUE CHECK (length(email) BETWEEN 5 AND 120),
       lang TEXT NOT NULL DEFAULT 'tr' CHECK (lang IN ('tr','en')),
       consent_at TEXT NOT NULL,
       created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS rate_limits (bucket TEXT NOT NULL, at BIGINT NOT NULL)`,
    `CREATE INDEX IF NOT EXISTS idx_rate_limits ON rate_limits(bucket, at)`,
    `CREATE TABLE IF NOT EXISTS audit_log (id ${id}, at TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '')`,
  ];
}

async function prepare(d) {
  // Şema kurulu mu? meta tablosu varsa kurulumu atla (soğuk başlangıçta tek sorgu).
  let ver = 0;
  try { const r = await d.all(`SELECT value FROM meta WHERE key = 'schema'`); ver = r.length ? Number(r[0].value) : 0; } catch { ver = 0; }
  if (!ver) {
    for (const s of ddl(d)) await d.all(s);
    await d.all(`INSERT INTO meta(key,value) VALUES ('schema','4') ON CONFLICT (key) DO NOTHING`);
  } else if (ver < 2) {
    // v2: randevuya dil sütunu (İngilizce sayfadan gelenlere İngilizce yazabilmek için)
    try { await d.all(`ALTER TABLE appointments ADD COLUMN lang TEXT NOT NULL DEFAULT 'tr'`); } catch { /* sütun zaten var */ }
    await d.all(`UPDATE meta SET value = '2' WHERE key = 'schema'`);
  }
  if (ver && ver < 3) {
    // v3: yönetici panelinden yüklenen / bağlanan videolar
    for (const s of ddl(d)) if (/CREATE TABLE IF NOT EXISTS videos/.test(s)) await d.all(s);
    await d.all(`UPDATE meta SET value = '3' WHERE key = 'schema'`);
  }
  if (ver && ver < 4) {
    // v4: e-posta listesi
    for (const s of ddl(d)) if (/CREATE TABLE IF NOT EXISTS subscribers/.test(s)) await d.all(s);
    await d.all(`UPDATE meta SET value = '4' WHERE key = 'schema'`);
  }
  const seeded = await d.all(`SELECT value FROM meta WHERE key = 'seeded'`);
  if (!seeded.length) await seed(d);
  await addExtraPosts(d);
  await applyRewrite(d);
}

// seed.json içindeki sonradan eklenen yazılar: her yazı yalnızca bir kez eklenir (sen silersen geri gelmez).
async function addExtraPosts(d) {
  let data;
  try { data = JSON.parse(await readFile(path.join(process.cwd(), 'content', 'seed.json'), 'utf8')); } catch { return; }
  const now = new Date().toISOString();
  for (const p of data.extra_posts || []) {
    const key = 'xp:' + p.slug;
    if ((await d.all(`SELECT value FROM meta WHERE key = ?`, [key])).length) continue;
    await d.all(`INSERT INTO posts(slug,title,summary,body_html,reading_minutes,position,is_published,created_at,updated_at) VALUES (?,?,?,?,?,?,1,?,?) ON CONFLICT (slug) DO NOTHING`,
      [p.slug, p.title, p.summary, p.body_html, p.reading_minutes, p.position, now, now]);
    await d.all(`INSERT INTO meta(key,value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING`, [key, now]);
  }
}

// Yazıların yeniden yazılmış metinleri: bir kez uygulanır; admin panelinden düzenlenmiş yazılara dokunmaz.
async function applyRewrite(d) {
  const key = 'rw:2026-12-30';
  if ((await d.all(`SELECT value FROM meta WHERE key = ?`, [key])).length) return;
  let data;
  try { data = JSON.parse(await readFile(path.join(process.cwd(), 'content', 'rewrite.json'), 'utf8')); } catch { return; }
  for (const [slug, v] of Object.entries(data)) {
    await d.all(`UPDATE posts SET summary = ?, body_html = ? WHERE slug = ? AND updated_at = created_at`, [v.summary, v.body_html, slug]);
  }
  await d.all(`INSERT INTO meta(key,value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING`, [key, new Date().toISOString()]);
}

async function seed(d) {
  const file = path.join(process.cwd(), 'content', 'seed.json');
  const data = JSON.parse(await readFile(file, 'utf8'));
  const now = new Date().toISOString();
  const havePk = Number((await d.all(`SELECT COUNT(*) AS n FROM packages`))[0].n);
  if (!havePk) for (const p of data.packages) {
    await d.all(`INSERT INTO packages(slug,name,duration_weeks,summary,features,is_free,price_note,position,is_published) VALUES (?,?,?,?,?,?,?,?,1) ON CONFLICT (slug) DO NOTHING`,
      [p.slug, p.name, p.duration_weeks, p.summary, p.features.join('\n'), p.is_free, p.price_note, p.position]);
  }
  const havePo = Number((await d.all(`SELECT COUNT(*) AS n FROM posts`))[0].n);
  if (!havePo) for (const p of data.posts) {
    await d.all(`INSERT INTO posts(slug,title,summary,body_html,reading_minutes,position,is_published,created_at,updated_at) VALUES (?,?,?,?,?,?,1,?,?) ON CONFLICT (slug) DO NOTHING`,
      [p.slug, p.title, p.summary, p.body_html, p.reading_minutes, p.position, now, now]);
  }
  await d.all(`INSERT INTO meta(key,value) VALUES ('seeded', ?) ON CONFLICT (key) DO NOTHING`, [now]);
}

/** Ziyaretçi/IP başına oran sınırı. Sınır aşılmışsa false döner. */
export async function allow(bucket, limit, windowSec) {
  const now = Date.now();
  const rows = await q(`SELECT COUNT(*) AS n FROM rate_limits WHERE bucket = ? AND at > ?`, [bucket, now - windowSec * 1000]);
  if (Number(rows[0].n) >= limit) return false;
  await q(`INSERT INTO rate_limits(bucket, at) VALUES (?, ?)`, [bucket, now]);
  if (Math.random() < 0.05) await q(`DELETE FROM rate_limits WHERE at < ?`, [now - 86400000]);
  return true;
}

export async function audit(action, detail = '') {
  try { await q(`INSERT INTO audit_log(at, action, detail) VALUES (?,?,?)`, [new Date().toISOString(), action, String(detail).slice(0, 500)]); } catch { /* günlük hatası işlemi bozmasın */ }
}

export function resetForTests() { impl = null; ready = null; }
