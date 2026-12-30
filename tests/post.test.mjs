import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.KVB_SQLITE = ':memory:';
process.env.ADMIN_PASSWORD = 'deneme-parolasi-12';
process.env.SESSION_SECRET = 'x'.repeat(40);
const { route } = await import('../lib/app.js');
const { listBase } = await import('../lib/render.js');

let server, base;
after(() => server.close());
before(async () => { server = http.createServer((a, b) => route(a, b)); await new Promise((r) => server.listen(0, r)); base = 'http://localhost:' + server.address().port; });

test('TR yazı sayfası: içerik, video, paylaş, SEO', async () => {
  const r = await fetch(base + '/yazi/uyku-ve-kilo-iliskisi');
  assert.equal(r.status, 200);
  const t = await r.text();
  assert.equal(t.split('<title>').length - 1, 1);
  assert.equal(t.split('rel="canonical"').length - 1, 1);
  assert.equal(t.split('name="description"').length - 1, 1);
  assert.equal((t.match(/<h1/g) || []).length, 1);
  assert.match(t, /og:image" content="https?:\/\/[^"]+\/og\/uyku-ve-kilo-iliskisi\.jpg"/);
  assert.match(t, /hreflang="en" href="[^"]+\/article\/uyku-ve-kilo-iliskisi-en"/);
  assert.match(t, /<video[^>]+poster="\/video\/uyku-ve-kilo-iliskisi\.jpg"/);
  assert.match(t, /wa\.me\/\?text=/);
  assert.ok(!/wa\.me\/\d/.test(t), 'telefon numarası yok');
  for (const j of t.matchAll(/application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(j[1]);
  assert.match(t, /BlogPosting/); assert.match(t, /VideoObject/); assert.match(t, /BreadcrumbList/);
});

test('EN yazı sayfası ve bilinmeyen slug 404', async () => {
  const t = await (await fetch(base + '/article/scale-or-tape-measure')).text();
  assert.match(t, /<html lang="en">/); assert.match(t, /Scale or tape measure\?/);
  assert.match(t, /hreflang="tr" href="[^"]+\/yazi\/tarti-mi-mezura-mi"/);
  assert.equal((await fetch(base + '/yazi/yok-boyle-bir-yazi')).status, 404);
  assert.equal((await fetch(base + '/article/nope')).status, 404);
});

test('blog kartlarında yazı bağlantısı ve paylaş düğmesi, sitemap yazıları içerir', async () => {
  const tr = await (await fetch(base + '/blog')).text(), en = await (await fetch(base + '/en-blog')).text();
  assert.equal((tr.match(/class="plink"/g) || []).length, 20);
  assert.equal((en.match(/class="plink"/g) || []).length, 20);
  assert.match(en, /\/article\/scale-or-tape-measure/);
  const sm = await (await fetch(base + '/sitemap.xml')).text();
  assert.equal((sm.match(/<loc>[^<]+\/(yazi|article)\//g) || []).length, 40);
  for (const u of sm.matchAll(/<loc>[^<]+(\/(?:yazi|article)\/[^<]+)<\/loc>/g)) assert.equal((await fetch(base + u[1])).status, 200, u[1]);
});

test('yeniden yazılan yazı metinleri yayında', async () => {
  const t = await (await fetch(base + '/yazi/uyku-ve-kilo-iliskisi')).text();
  assert.match(t, /Uykusuz kalınca çoğu kişinin iştahı artar/);
  const e = await (await fetch(base + '/article/scale-or-tape-measure')).text();
  assert.match(e, /Do not let one morning's reading ruin your mood|Do not let one morning&#39;s reading ruin your mood/);
});
