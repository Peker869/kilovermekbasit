import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.KVB_SQLITE = ':memory:';
process.env.ADMIN_PASSWORD = 'deneme-parolasi-12';
process.env.SESSION_SECRET = 'x'.repeat(40);
const { route } = await import('../lib/app.js');

let server, base;
before(async () => { server = http.createServer((a, b) => route(a, b)); await new Promise((r) => server.listen(0, r)); base = 'http://localhost:' + server.address().port; });
after(() => server.close());

const J = (path, { method = 'GET', body, cookie, headers = {} } = {}) => fetch(base + path, {
  method, redirect: 'manual',
  headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
  body: body !== undefined ? JSON.stringify(body) : undefined,
});
const ADM = (cookie) => ({ cookie, headers: { 'X-Admin': '1' } });
let cookie;
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(200, 1)]).toString('base64');

test('herkese açık sayfalar açılır, bağlantılar yeniden yazılır', async () => {
  for (const p of ['/', '/paketler', '/blog', '/olc', '/olc.html', '/iletisim', '/gizlilik', '/en']) {
    const r = await J(p); assert.equal(r.status, 200, p);
    const t = await r.text();
    assert.ok(!/href="[a-z0-9-]+\.html"/.test(t), p + ' içinde .html bağlantısı kalmış');
    assert.match(t, /<link rel="canonical"/);
  }
  assert.equal((await J('/yok-boyle-sayfa')).status, 404);
  assert.equal((await J('/..%2f..%2fetc%2fpasswd')).status, 404);
  assert.equal((await J('/kadin.jpg')).status, 200);
  assert.match(await (await J('/robots.txt')).text(), /Disallow: \/admin/);
  assert.match(await (await J('/sitemap.xml')).text(), /<urlset/);
});

test('paketler ve blog veritabanından gelir; fiyat özeti üretilir', async () => {
  const t = await (await J('/paketler')).text();
  assert.match(t, /2\.000 TL/); assert.match(t, /5\.000 TL/); assert.ok(!t.includes('{{FIYAT_OZETI}}'));
  assert.match(await (await J('/blog')).text(), /class="posts"/);
});

test('randevu: doğrulama, bal küpü, KVKK, hız sınırı', async () => {
  const ok = { name: 'Deneme Kişi', contact: '0532 456 78 90', date: '2027-01-15', slot: 'Sabah', package: 'Tanışma', goal: '<b>hedef</b>', kvkk: true, website: '' };
  assert.equal((await J('/api/randevu', { method: 'POST', body: { ...ok, kvkk: false } })).status, 400);
  assert.equal((await J('/api/randevu', { method: 'POST', body: { ...ok, contact: '123' } })).status, 400);
  assert.equal((await J('/api/randevu', { method: 'POST', body: { ...ok, date: '2027-02-31' } })).status, 400);
  assert.equal((await J('/api/randevu', { method: 'POST', body: { ...ok, name: ' ' } })).status, 400);
  assert.equal((await J('/api/randevu', { method: 'POST', body: { ...ok, website: 'spam.com' } })).status, 200);
  assert.equal((await J('/api/randevu', { method: 'POST', body: ok, headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await fetch(base + '/api/randevu', { method: 'PUT' })).status, 405);
  const r = await J('/api/randevu', { method: 'POST', body: ok }); assert.equal(r.status, 200);
  let last; for (let i = 0; i < 6; i++) last = await J('/api/randevu', { method: 'POST', body: ok });
  assert.equal(last.status, 429);
});

test('yönetim: giriş olmadan erişim yok, yanlış parola 401', async () => {
  assert.equal((await J('/api/admin/appointments')).status, 401);
  assert.equal((await J('/api/admin/stats')).status, 401);
  assert.deepEqual(await (await J('/api/admin/me')).json(), { admin: false, configured: true });
  assert.equal((await J('/api/admin/login', { method: 'POST', body: { user: 'admin', password: 'yanlis' } })).status, 401);
  assert.equal((await J('/api/admin/login', { method: 'POST', body: { user: 'admin', password: 'x', }, headers: { Origin: 'https://evil.example' } })).status, 403);
});

test('yönetim: giriş, CSRF koruması, sahte çerez', async () => {
  const r = await J('/api/admin/login', { method: 'POST', body: { user: 'admin', password: process.env.ADMIN_PASSWORD } });
  assert.equal(r.status, 200);
  const sc = r.headers.get('set-cookie'); assert.match(sc, /HttpOnly/); assert.match(sc, /SameSite=Strict/);
  cookie = sc.split(';')[0];
  assert.equal((await J('/api/admin/stats', { cookie })).status, 200);
  assert.equal((await J('/api/admin/stats', { cookie: cookie.slice(0, -3) + 'abc' })).status, 401);
  // değiştirme istekleri X-Admin ve aynı kaynak ister
  assert.equal((await J('/api/admin/package', { method: 'PUT', cookie, body: { name: 'X', price_note: '1 TL' } })).status, 403);
  assert.equal((await J('/api/admin/package', { method: 'PUT', cookie, headers: { 'X-Admin': '1', Origin: 'https://evil.example' }, body: { name: 'X', price_note: '1 TL' } })).status, 403);
});

test('yönetim: randevu listele / durum / sil; kötü amaçlı metin ham saklanır, panel textContent kullanır', async () => {
  const L = await (await J('/api/admin/appointments', { cookie })).json();
  assert.ok(L.items.length >= 1);
  const a = L.items[0]; assert.equal(a.status, 'yeni');
  assert.equal((await J('/api/admin/appointment?id=' + a.id, { method: 'PATCH', ...ADM(cookie), body: { status: 'hack' } })).status, 400);
  assert.equal((await J('/api/admin/appointment?id=' + a.id, { method: 'PATCH', ...ADM(cookie), body: { status: 'arandi', admin_note: 'aradım' } })).status, 200);
  const f = await (await J('/api/admin/appointments?status=arandi', { cookie })).json();
  assert.equal(f.items[0].admin_note, 'aradım');
  assert.equal((await J('/api/admin/appointment?id=' + a.id, { method: 'DELETE', ...ADM(cookie) })).status, 200);
  assert.equal((await J('/api/admin/appointment?id=999999', { method: 'DELETE', ...ADM(cookie) })).status, 404);
  const app = await (await fetch(base + '/admin/app.js')).text();
  assert.ok(!/innerHTML/.test(app), 'panel innerHTML kullanmamalı');
});

test('yönetim: paket ekle/güncelle sitede görünür; ücretli pakette fiyat şart', async () => {
  assert.equal((await J('/api/admin/package', { method: 'PUT', ...ADM(cookie), body: { name: 'Boş fiyat' } })).status, 400);
  const r = await J('/api/admin/package', { method: 'PUT', ...ADM(cookie), body: { name: 'Deneme Paketi <i>', price_note: '777 TL', summary: 'özet', features: 'a\nb', duration_weeks: 6, position: 5, is_published: true } });
  assert.equal(r.status, 200); const { id } = await r.json();
  let t = await (await J('/paketler')).text();
  assert.match(t, /777 TL/); assert.ok(!t.includes('Deneme Paketi <i>'), 'HTML kaçırılmalı'); assert.match(t, /Deneme Paketi &lt;i&gt;/);
  assert.equal((await J('/api/admin/package', { method: 'PUT', ...ADM(cookie), body: { id, name: 'Deneme Paketi', price_note: '888 TL', is_published: false } })).status, 200);
  t = await (await J('/paketler')).text(); assert.ok(!t.includes('888 TL'));
  assert.equal((await J('/api/admin/package?id=' + id, { method: 'DELETE', ...ADM(cookie) })).status, 200);
});

test('yönetim: blog yazısı ekle, sitede görün, sil', async () => {
  const r = await J('/api/admin/post', { method: 'PUT', ...ADM(cookie), body: { title: 'Yeni Yazı Başlığı', summary: 'özet', body_html: '<p>x</p>', is_published: true } });
  assert.equal(r.status, 200); const { id } = await r.json();
  assert.match(await (await J('/blog')).text(), /Yeni Yazı Başlığı/);
  assert.equal((await J('/api/admin/post', { method: 'PUT', ...ADM(cookie), body: { title: '' } })).status, 400);
  assert.equal((await J('/api/admin/post?id=' + id, { method: 'DELETE', ...ADM(cookie) })).status, 200);
  assert.ok(!(await (await J('/blog')).text()).includes('Yeni Yazı Başlığı'));
});

test('yönetim: sayfa metni değiştir ve varsayılana dön', async () => {
  const g = await (await J('/api/admin/page?slug=sss', { cookie })).json();
  assert.equal(g.edited, false); assert.ok(g.original.length > 100);
  assert.equal((await J('/api/admin/page', { method: 'PUT', ...ADM(cookie), body: { slug: 'sss', html: 'kısa' } })).status, 400);
  assert.equal((await J('/api/admin/page', { method: 'PUT', ...ADM(cookie), body: { slug: '../x', html: '<p>' + 'a'.repeat(40) + '</p>' } })).status, 400);
  assert.equal((await J('/api/admin/page', { method: 'PUT', ...ADM(cookie), body: { slug: 'sss', html: '<section><h1>ÖZEL BAŞLIK 123</h1><p>' + 'b'.repeat(40) + '</p></section>' } })).status, 200);
  const t = await (await J('/sss')).text();
  assert.match(t, /ÖZEL BAŞLIK 123/); assert.match(t, /<nav|<header/); // iskelet korunur
  assert.equal((await J('/api/admin/page?slug=sss', { method: 'DELETE', ...ADM(cookie) })).status, 200);
  assert.ok(!(await (await J('/sss')).text()).includes('ÖZEL BAŞLIK 123'));
  const pages = await (await J('/api/admin/pages', { cookie })).json(); assert.ok(pages.items.length >= 25);
});

test('yönetim: görsel yükle, sun, sil; sahte dosya ve SVG reddedilir', async () => {
  assert.equal((await J('/api/admin/media', { method: 'POST', ...ADM(cookie), body: { name: 'a.png', data: Buffer.from('<svg onload=alert(1)>'.repeat(10)).toString('base64') } })).status, 415);
  assert.equal((await J('/api/admin/media', { method: 'POST', ...ADM(cookie), body: { name: 'a.png', data: 'abc' } })).status, 400);
  const r = await J('/api/admin/media', { method: 'POST', ...ADM(cookie), body: { name: 'r<b>.png', data: 'data:image/png;base64,' + png } });
  assert.equal(r.status, 200); const { id, url } = await r.json();
  const img = await J(url); assert.equal(img.status, 200); assert.equal(img.headers.get('content-type'), 'image/png');
  assert.match(img.headers.get('cache-control'), /immutable/);
  assert.equal((await J('/img/zzzz')).status, 404);
  assert.equal((await J('/api/admin/media?id=' + id, { method: 'DELETE', ...ADM(cookie) })).status, 200);
  assert.equal((await J(url)).status, 404);
});

test('yönetim: çıkış çerezi siler; çok sayıda hatalı giriş engellenir', async () => {
  const o = await J('/api/admin/logout', { method: 'POST', ...ADM(cookie), body: {} });
  assert.match(o.headers.get('set-cookie'), /Max-Age=0/);
  let last; for (let i = 0; i < 10; i++) last = await J('/api/admin/login', { method: 'POST', body: { user: 'admin', password: 'yanlis' + i } });
  assert.equal(last.status, 429);
  // kilit varken doğru parola da geçmez
  assert.equal((await J('/api/admin/login', { method: 'POST', body: { user: 'admin', password: process.env.ADMIN_PASSWORD } })).status, 429);
});
