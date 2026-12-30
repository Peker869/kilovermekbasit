import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.KVB_SQLITE = ':memory:';
process.env.ADMIN_PASSWORD = 'deneme-parolasi-12';
process.env.SESSION_SECRET = 'x'.repeat(40);
const { route } = await import('../lib/app.js');
let server, base, cookie;
before(async () => {
  server = http.createServer((a, b) => route(a, b)); await new Promise((r) => server.listen(0, r)); base = 'http://localhost:' + server.address().port;
  const r = await fetch(base + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base }, body: JSON.stringify({ user: 'admin', password: process.env.ADMIN_PASSWORD }) });
  cookie = r.headers.get('set-cookie').split(';')[0];
});
after(() => server.close());
const A = (path, method = 'GET', body) => fetch(base + path, { method, headers: { Cookie: cookie, 'X-Admin': '1', Origin: base, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });

test('yeni yazılar eklenir, video yükle/bağla/sil ve Range çalışır', async () => {
  const blog = await (await fetch(base + '/blog')).text();
  assert.match(blog, /Su içmeyi alışkanlık hâline getirmek/);
  assert.match(blog, /Haftalık alışverişte nelere dikkat etmeli/);
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypmp42'), Buffer.alloc(200, 1)]);
  assert.equal((await A('/api/admin/video', 'POST', { kind: 'file', title: 'T1', data: Buffer.alloc(300, 7).toString('base64') })).status, 415);
  const ok = await A('/api/admin/video', 'POST', { kind: 'file', title: 'T1', secs: 30, data: mp4.toString('base64') });
  assert.equal(ok.status, 200); const { id } = await ok.json();
  assert.equal((await A('/api/admin/video', 'POST', { kind: 'url', title: 'T2', src: 'http://x.com/a.mp4' })).status, 400);
  assert.equal((await A('/api/admin/video', 'POST', { kind: 'url', title: 'T2', src: 'https://evil.example/x.html' })).status, 400);
  assert.equal((await A('/api/admin/video', 'POST', { kind: 'url', title: 'T2', src: 'https://youtu.be/dQw4w9WgXcQ' })).status, 200);
  const list = await (await fetch(base + '/videolar.json')).json();
  assert.equal(list.length, 2); assert.equal(list.find((v) => v.title === 'T1').src, '/vid/' + id);
  const full = await fetch(base + '/vid/' + id); assert.equal(full.status, 200); assert.equal(full.headers.get('content-type'), 'video/mp4');
  assert.equal((await full.arrayBuffer()).byteLength, mp4.length);
  const part = await fetch(base + '/vid/' + id, { headers: { Range: 'bytes=0-9' } });
  assert.equal(part.status, 206); assert.equal(part.headers.get('content-range'), `bytes 0-9/${mp4.length}`); assert.equal((await part.arrayBuffer()).byteLength, 10);
  assert.equal((await fetch(base + '/api/admin/video', { method: 'POST' })).status, 401);
  assert.equal((await A('/api/admin/video?id=' + id, 'DELETE')).status, 200);
  assert.equal((await fetch(base + '/vid/' + id)).status, 404);
});

test('randevu takvimi: kapalı gün, dolu gün ve saat kısıtı', async () => {
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const dow = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay();
  const d1 = day(20), d2 = day(21), d3 = day(22), d4 = day(23);
  const days = [true, true, true, true, true, true, true]; days[dow(d1)] = false;
  assert.equal((await A('/api/admin/availability', 'PUT', { days, slots: { sabah: true, ogleden: false, aksam: true }, closed: [d2], min: 0, max: 365, perDay: 1 })).status, 200);
  const pub = await (await fetch(base + '/api/randevu')).json();
  assert.equal(pub.days[dow(d1)], false); assert.equal(pub.slots.ogleden, false);
  const post = (date, slot, lang = 'tr') => fetch(base + '/api/randevu', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base, 'X-Forwarded-For': '9.9.9.' + Math.floor(Math.random() * 250) }, body: JSON.stringify({ name: 'Deneme', contact: 'deneme@example.com', date, slot, kvkk: true, lang, website: '' }) });
  assert.equal((await post(d1, 'sabah saatleri uygun')).status, 409);   // kapalı hafta günü
  assert.equal((await post(d2, 'sabah saatleri uygun')).status, 409);   // kapalı tarih
  assert.equal((await post(d3, 'öğleden sonra uygun')).status, 409);   // kapalı saat
  const en = await post(d1, 'morning', 'en'); assert.equal(en.status, 409); assert.match((await en.json()).error, /available/);
  assert.equal((await post(d3, 'sabah saatleri uygun')).status, 200);   // uygun
  assert.equal((await post(d3, 'akşam saatleri uygun')).status, 409);   // günlük sınır doldu
  assert.ok((await (await fetch(base + '/api/randevu')).json()).full.includes(d3));
  assert.equal((await post(d4, 'saat fark etmez')).status, 200);
});

test('e-posta listesi: kayıt, tekrar, doğrulama, admin listeleme ve silme', async () => {
  const post = (b) => fetch(base + '/api/abone', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base }, body: JSON.stringify(b) });
  assert.equal((await post({ email: 'bozuk', kvkk: true })).status, 400);
  assert.equal((await post({ email: 'a@example.com', kvkk: false })).status, 400);
  assert.equal((await post({ email: 'Ali@Example.com', kvkk: true, lang: 'en' })).status, 200);
  assert.equal((await post({ email: 'ali@example.com', kvkk: true })).status, 200);      // tekrar: yine 200, çift kayıt yok
  assert.equal((await post({ email: 'bot@example.com', kvkk: true, website: 'x' })).status, 200);
  const L = await (await A('/api/admin/subscribers')).json();
  assert.equal(L.items.length, 1); assert.equal(L.items[0].email, 'ali@example.com'); assert.equal(L.items[0].lang, 'en');
  assert.equal((await fetch(base + '/api/admin/subscribers')).status, 401);
  assert.equal((await A('/api/admin/subscriber?id=' + L.items[0].id, 'DELETE')).status, 200);
  for (const [p, re] of [['/blog', /^(?![\s\S]*class="abone")/], ['/en-blog', /^(?![\s\S]*class="abone")/], ['/', /^(?![\s\S]*class="abone")/], ['/hesaplayici', /^(?![\s\S]*class="abone")/]]) assert.match(await (await fetch(base + p)).text(), re, p);
});
