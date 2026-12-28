import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.KVB_SQLITE = ':memory:';
process.env.ADMIN_PASSWORD = 'deneme-parolasi-12';
process.env.SESSION_SECRET = 'x'.repeat(40);
const { route } = await import('../lib/app.js');
const { listBase } = await import('../lib/render.js');

let server, base;
before(async () => { server = http.createServer((a, b) => route(a, b)); await new Promise((r) => server.listen(0, r)); base = 'http://localhost:' + server.address().port; });
after(() => server.close());

test('her sayfada tek title, description, canonical, og, geçerli JSON-LD var', async () => {
  for (const s of await listBase()) {
    const t = await (await fetch(base + (s === 'index' ? '/' : '/' + s))).text();
    assert.equal(t.split('<title>').length - 1, 1, s + ' title');
    assert.equal(t.split('rel="canonical"').length - 1, 1, s + ' canonical');
    const d = t.match(/name="description" content="([^"]*)"/);
    assert.ok(d && d[1].length >= 80 && d[1].length <= 165, s + ' description uzunluğu');
    assert.match(t, /property="og:image" content="https:\/\/[^"]+\/og-(tr|en)\.jpg"/);
    assert.match(t, /name="twitter:card" content="summary_large_image"/);
    for (const j of t.matchAll(/application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(j[1]);
    assert.match(t, s.startsWith('en') ? /<html lang="en">/ : /<html lang="tr">/, s + ' lang');
  }
});

test('hreflang karşılıklı, sitemap ve robots doğru', async () => {
  const tr = await (await fetch(base + '/sss')).text(), en = await (await fetch(base + '/en-faq')).text();
  for (const t of [tr, en]) { assert.match(t, /hreflang="tr" href="[^"]+\/sss"/); assert.match(t, /hreflang="en" href="[^"]+\/en-faq"/); assert.match(t, /hreflang="x-default"/); }
  assert.match(tr, /"@type":"FAQPage"/);
  const sm = await (await fetch(base + '/sitemap.xml')).text();
  assert.match(sm, /<loc>[^<]+\/en-habits<\/loc>/); assert.match(sm, /xhtml:link/);
  const rb = await (await fetch(base + '/robots.txt')).text();
  assert.match(rb, /Disallow: \/admin/); assert.match(rb, /Sitemap: https:\/\/[^\s]+\/sitemap\.xml/);
});

test('yeni araç sayfaları, blog yapılandırılmış verisi ve video sitemap', async () => {
  const sm = await (await fetch(base + '/sitemap.xml')).text();
  for (const s of ['hedef', 'adim', 'en-goal', 'en-steps']) assert.match(sm, new RegExp('<loc>[^<]+/' + s + '</loc>'));
  assert.match(sm, /<video:video>/);
  const g = await (await fetch(base + '/hedef')).text();
  assert.match(g, /hreflang="en" href="[^"]+\/en-goal"/);
  for (const [p, n] of [['/blog', 20], ['/en-blog', 20]]) {
    const t = await (await fetch(base + p)).text();
    const ld = [...t.matchAll(/application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
    const nodes = ld.flatMap((x) => x['@graph'] || [x]);
    assert.equal(nodes.filter((x) => x['@type'] === 'VideoObject').length, n, p + ' VideoObject');
    assert.equal(nodes.find((x) => x['@type'] === 'Blog').blogPost.length, n, p + ' BlogPosting');
  }
});
