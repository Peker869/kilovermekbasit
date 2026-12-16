/* Blog hikâyeleri: yazıları dokunarak ilerleyen kısa hikâyelere çevirir. Yazı metni sayfada kalır (SEO). */
(function () {
  'use strict';
  var EN = (document.documentElement.lang || 'tr').toLowerCase().indexOf('en') === 0;
  var T = EN ? {
    label: 'Watch the stories', tape: 'Measure · once a week · same place', watch: 'Watch the story', sec: 's', story: 'Story',
    tap: 'Tap to continue', close: 'Close', prev: 'Previous', next: 'Next', pause: 'Paused',
    ctaT: 'Let’s build a plan that suits you.', ctaS: 'Leave your contact details and I will reach out. The first call is free.',
    ctaB: 'Request an appointment', ctaHref: '/en-contact', nextStory: 'Next story →', full: 'Read the full article', go: 'Open the related page',
    dis: 'General information, not medical advice.', open: 'Open story: ', video: 'Watch the video', again: 'Watch again', read: 'Read the article'
  } : {
    label: 'Hikâyeleri izle', tape: 'Ölç · haftada bir · aynı yerden', watch: 'Hikâyeyi izle', sec: ' sn', story: 'Hikâye',
    tap: 'İlerlemek için dokun', close: 'Kapat', prev: 'Önceki', next: 'Sonraki', pause: 'Duraklatıldı',
    ctaT: 'Sana uygun planı birlikte kuralım.', ctaS: 'İletişim bilgini bırak, sana ben ulaşırım. İlk görüşme ücretsiz.',
    ctaB: 'Randevu talep et', ctaHref: '/iletisim', nextStory: 'Sonraki hikâye →', full: 'Yazının tamamını oku', go: 'İlgili sayfaya git',
    dis: 'Genel bilgidir, tıbbi tavsiye yerine geçmez.', open: 'Hikâyeyi aç: ', video: 'Videoyu izle', again: 'Tekrar izle', read: 'Yazıyı oku'
  };
  var THEMES = {
    yuru:   { img: '/blog-yuru.jpg', pos: '50% 50%', re: /yürü|hareket|spor|egzersiz|masa b|walk|move|exercise|desk|active|steps/i },
    uyku:   { img: '/blog-uyku.jpg', pos: '78% 50%', re: /uyku|sleep|rest/i },
    olc:    { img: '/blog-olc.jpg', pos: '50% 40%', re: /tartı|mezura|bel |bel\b|ölç|scale|tape|waist|measure/i },
    tabak:  { img: '/blog-tabak.jpg', pos: '50% 50%', re: /tabak|porsiyon|et yemeden|baklagil|plate|portion|vegetarian|meat|legume|protein/i },
    mutfak: { img: '/blog-mutfak.jpg', pos: '60% 40%', re: /atıştır|akşam|dışarıda|yemek|ramazan|iftar|sahur|snack|evening|restaurant|eating out|ramadan|meal/i },
    su:     { img: null, pos: 'center', re: /içecek|şeker|soda|drink|sugar|beverage|juice|water/i }
  };
  var ORDER = ['su', 'yuru', 'uyku', 'olc', 'tabak', 'mutfak'], REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pick(text, i) {
    for (var k = 0; k < ORDER.length; k++) if (THEMES[ORDER[k]].re.test(text)) return THEMES[ORDER[k]];
    return THEMES[ORDER[(i + 2) % ORDER.length]];
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function bgStyle(th) { return th.img ? 'background-image:url(' + th.img + ');--pos:' + th.pos : ''; }

  var GLASS = '<svg viewBox="0 0 200 260" aria-hidden="true" style="position:absolute;right:6%;bottom:8%;width:min(46%,230px);height:auto;opacity:.95"><defs><linearGradient id="bsw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff3dc" stop-opacity=".85"/><stop offset="1" stop-color="#4fd1a0" stop-opacity=".9"/></linearGradient></defs><path d="M40 20h120l-14 220a14 14 0 0 1-14 13H68a14 14 0 0 1-14-13z" fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.75)" stroke-width="4" stroke-linejoin="round"/><path d="M47 92c18-9 32 9 53 0s37 9 53 0l-8 148a10 10 0 0 1-10 9H65a10 10 0 0 1-10-9z" fill="url(#bsw)"/><circle cx="85" cy="150" r="7" fill="rgba(255,255,255,.7)"/><circle cx="116" cy="190" r="5" fill="rgba(255,255,255,.7)"/><circle cx="104" cy="120" r="4" fill="rgba(255,255,255,.7)"/><path d="M58 40l-6 70" stroke="rgba(255,255,255,.7)" stroke-width="5" stroke-linecap="round"/></svg>';
  function chunk(text) {
    text = text.replace(/\s+/g, ' ').trim();
    if (text.length <= 190) return [text];
    var parts = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [text], out = [], cur = '';
    parts.forEach(function (p) { if ((cur + p).length > 170 && cur) { out.push(cur.trim()); cur = p; } else cur += p; });
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function collect(art, i) {
    var title = (art.querySelector('h3') || {}).textContent || '';
    var meta = (art.querySelector('.meta') || {}).textContent || '';
    var sum = (art.querySelector(':scope > p') || {}).textContent || '';
    var det = art.querySelector('details');
    var slides = [], link = null;
    if (det) {
      var a = det.querySelector('a[href]'); if (a) link = a.getAttribute('href');
      det.querySelectorAll('p, li').forEach(function (n) { chunk(n.textContent).forEach(function (c) { if (c) slides.push(c); }); });
    }
    slides = slides.filter(function (s) { return !/^(Ayrıntılar için|Daha fazlası için|For more|For details)/i.test(s); }).slice(0, 9);
    var th = pick(title + ' ' + sum, i);
    var ms = 5200 + slides.reduce(function (n, s) { return n + Math.min(9000, Math.max(4600, 3000 + s.length * 45)); }, 0) + 6000;
    return { art: art, title: title, meta: meta, sum: sum, slides: slides, link: link, th: th, secs: Math.round(ms / 10000) * 10 || 10 };
  }

  var stories = [], ov = null, cur = null, si = 0, t0 = 0, elapsed = 0, dur = 5000, raf = 0, held = false, lastFocus = null;

  function open(i, from) {
    if (stories[i].video) return openVideo(i, from);
    close(true);
    cur = i; si = 0; lastFocus = from || document.activeElement;
    var s = stories[i];
    ov = el('div', 'bs-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', s.title);
    ov.innerHTML = '';
    var stage = el('div', 'bs-stage'); ov.appendChild(stage);
    stage.appendChild(el('div', 'bs-pause', T.pause));
    var bars = el('div', 'bs-bars'); var total = s.slides.length + 2;
    for (var k = 0; k < total; k++) { var seg = el('i'); seg.appendChild(el('b')); bars.appendChild(seg); }
    stage.appendChild(bars);
    var top = el('div', 'bs-top'), lg = el('span', 'lg'); lg.appendChild(el('i')); top.appendChild(lg);
    top.appendChild(el('span', 'nm', 'Kilo Vermek Basit · ' + T.story));
    var cl = el('button', null, '×'); cl.type = 'button'; cl.setAttribute('aria-label', T.close); cl.addEventListener('click', function () { close(); }); top.appendChild(cl);
    stage.appendChild(top);
    var layer = el('div', 'bs-layer'); layer.style.cssText = 'position:absolute;inset:0'; stage.appendChild(layer);
    var l = el('button', 'bs-hit l'); l.type = 'button'; l.setAttribute('aria-label', T.prev);
    var r = el('button', 'bs-hit r'); r.type = 'button'; r.setAttribute('aria-label', T.next);
    stage.appendChild(l); stage.appendChild(r);
    [l, r].forEach(function (h, idx) {
      var down = 0;
      h.addEventListener('pointerdown', function () { down = Date.now(); hold(true); });
      h.addEventListener('pointerup', function () { var tap = Date.now() - down < 260; hold(false); if (tap) go(idx ? 1 : -1); });
      h.addEventListener('pointerleave', function () { if (held) hold(false); });
      h.addEventListener('click', function (e) { if (e.detail === 0) go(idx ? 1 : -1); });
    });
    var sx = 0, sy = 0;
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) { var dy = e.changedTouches[0].clientY - sy, dx = e.changedTouches[0].clientX - sx; if (dy > 90 && Math.abs(dx) < 70) close(); }, { passive: true });
    var pa = el('button', 'bs-arrow l', '‹'); pa.type = 'button'; pa.setAttribute('aria-label', T.prev); pa.addEventListener('click', function () { go(-1); });
    var na = el('button', 'bs-arrow r', '›'); na.type = 'button'; na.setAttribute('aria-label', T.next); na.addEventListener('click', function () { go(1); });
    ov.appendChild(pa); ov.appendChild(na);
    ov.addEventListener('pointerdown', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    try { history.replaceState(null, '', '#story-' + (i + 1)); } catch (e) {}
    cl.focus();
    show(0);
  }


  function openVideo(i, from) {
    close(true);
    cur = i; lastFocus = from || document.activeElement;
    var s = stories[i];
    ov = el('div', 'bs-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', s.title);
    var stage = el('div', 'bs-stage bs-vstage'); ov.appendChild(stage);
    var v = document.createElement('video');
    v.src = s.video.src; v.poster = s.video.poster; v.autoplay = true; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('aria-label', s.title);
    v.className = 'bs-video'; stage.appendChild(v);
    var bar = el('div', 'bs-vbar'), fill = el('b'); bar.appendChild(fill); stage.appendChild(bar);
    var top = el('div', 'bs-top bs-vtop');
    var cl = el('button', null, '\u00d7'); cl.type = 'button'; cl.setAttribute('aria-label', T.close); cl.addEventListener('click', function () { close(); });
    top.appendChild(el('span', 'nm', '')); top.appendChild(cl); stage.appendChild(top);
    var tap = el('button', 'bs-vtap'); tap.type = 'button'; tap.setAttribute('aria-label', 'Oynat / Duraklat');
    tap.addEventListener('click', function () { if (v.paused) v.play(); else v.pause(); });
    stage.appendChild(tap);
    var pz = el('div', 'bs-pause', T.pause); stage.appendChild(pz);
    v.addEventListener('pause', function () { if (!v.ended) stage.classList.add('paused'); });
    v.addEventListener('play', function () { stage.classList.remove('paused'); end.hidden = true; });
    v.addEventListener('timeupdate', function () { if (v.duration) fill.style.transform = 'scaleX(' + (v.currentTime / v.duration) + ')'; });
    var end = el('div', 'bs-vend'); end.hidden = true;
    var cta = el('div', 'bs-cta');
    var a1 = el('a', 'pri', T.ctaB); a1.href = T.ctaHref; cta.appendChild(a1);
    var b0 = el('button', null, T.again); b0.type = 'button'; b0.addEventListener('click', function () { v.currentTime = 0; v.play(); }); cta.appendChild(b0);
    if (cur < stories.length - 1) { var b2 = el('button', null, T.nextStory); b2.type = 'button'; b2.addEventListener('click', function () { open(cur + 1); }); cta.appendChild(b2); }
    var b3 = el('button', null, T.read); b3.type = 'button'; b3.addEventListener('click', function () { var a = s.art; close(); var d = a.querySelector('details'); if (d) d.open = true; a.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' }); }); cta.appendChild(b3);
    end.appendChild(cta); stage.appendChild(end);
    v.addEventListener('ended', function () { end.hidden = false; stage.classList.remove('paused'); b0.focus(); });
    var pa = el('button', 'bs-arrow l', '\u2039'); pa.type = 'button'; pa.setAttribute('aria-label', T.prev); pa.addEventListener('click', function () { if (cur > 0) open(cur - 1); });
    var na = el('button', 'bs-arrow r', '\u203a'); na.type = 'button'; na.setAttribute('aria-label', T.next); na.addEventListener('click', function () { if (cur < stories.length - 1) open(cur + 1); });
    ov.appendChild(pa); ov.appendChild(na);
    ov.addEventListener('pointerdown', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    try { history.replaceState(null, '', '#story-' + (i + 1)); } catch (e) {}
    cl.focus();
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () { stage.classList.add('paused'); });
  }

  function show(n) {
    var s = stories[cur], total = s.slides.length + 2;
    si = Math.max(0, Math.min(total - 1, n));
    var stage = ov.querySelector('.bs-stage'), layer = ov.querySelector('.bs-layer');
    var bars = ov.querySelectorAll('.bs-bars i b');
    bars.forEach(function (b, k) { b.style.transform = k < si ? 'scaleX(1)' : 'scaleX(0)'; });
    layer.textContent = '';
    var bg = el('div', s.th.img ? 'bs-bg' : 'bs-grad'); if (s.th.img) { bg.style.cssText = bgStyle(s.th); bg.style.setProperty('--ko', (si % 2 ? '30% 60%' : '70% 40%')); }
    layer.appendChild(bg); if (!s.th.img) bg.insertAdjacentHTML('beforeend', GLASS); layer.appendChild(el('div', 'bs-shade'));
    var body = el('div', 'bs-body'); layer.appendChild(body);
    var last = si === total - 1;
    if (si === 0) {
      body.appendChild(el('span', 'bs-chip', s.meta || T.story));
      body.appendChild(el('h2', 'bs-h', s.title));
      if (s.sum) body.appendChild(el('p', 'bs-s', s.sum));
      body.appendChild(el('p', 'bs-hint', T.tap + ' →'));
      dur = 5200;
    } else if (!last) {
      var txt = s.slides[si - 1];
      body.appendChild(el('span', 'bs-chip', s.title));
      body.appendChild(el('div', 'bs-num', (si < 10 ? '0' : '') + si));
      body.appendChild(el('p', 'bs-t', txt));
      dur = Math.min(9000, Math.max(4600, 3000 + txt.length * 45));
    } else {
      body.appendChild(el('h2', 'bs-h', T.ctaT));
      body.appendChild(el('p', 'bs-s', T.ctaS));
      var cta = el('div', 'bs-cta');
      var a1 = el('a', 'pri', T.ctaB); a1.href = T.ctaHref; cta.appendChild(a1);
      if (s.link) { var a2 = el('a', null, T.go); a2.href = s.link; cta.appendChild(a2); }
      if (cur < stories.length - 1) { var b2 = el('button', null, T.nextStory); b2.type = 'button'; b2.addEventListener('click', function () { open(cur + 1); }); cta.appendChild(b2); }
      var b3 = el('button', null, T.full); b3.type = 'button'; b3.addEventListener('click', function () { var a = s.art; close(); var d = a.querySelector('details'); if (d) d.open = true; a.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' }); }); cta.appendChild(b3);
      body.appendChild(cta); body.appendChild(el('p', 'bs-dis', T.dis));
      dur = 0;
    }
    stage.classList.remove('paused');
    elapsed = 0; t0 = performance.now(); held = false;
    cancelAnimationFrame(raf);
    if (dur && !REDUCED) raf = requestAnimationFrame(tick); else if (dur) bars[si].style.transform = 'scaleX(1)';
  }

  function tick(now) {
    if (!ov) return;
    var bars = ov.querySelectorAll('.bs-bars i b');
    if (!held) elapsed += now - t0;
    t0 = now;
    var p = Math.min(1, elapsed / dur);
    if (bars[si]) bars[si].style.transform = 'scaleX(' + p + ')';
    if (p >= 1) { go(1); return; }
    raf = requestAnimationFrame(tick);
  }
  function hold(on) { held = on; if (ov) ov.querySelector('.bs-stage').classList.toggle('paused', on); t0 = performance.now(); }
  function go(d) {
    if (!ov) return;
    var total = stories[cur].slides.length + 2, n = si + d;
    if (n < 0) { if (cur > 0) { open(cur - 1); } else show(0); return; }
    if (n >= total) { if (cur < stories.length - 1) open(cur + 1); else show(total - 1); return; }
    show(n);
  }
  function close(silent) {
    cancelAnimationFrame(raf);
    if (ov) { ov.remove(); ov = null; }
    document.documentElement.style.overflow = '';
    if (!silent) {
      try { if (/^#story-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
  }
  document.addEventListener('keydown', function (e) {
    if (!ov) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); var vv = ov.querySelector('video'); if (vv) { if (vv.paused) vv.play(); else vv.pause(); } else hold(!held); }
    else if (e.key === 'Tab') {
      var f = ov.querySelectorAll('button:not(.bs-hit):not(.bs-vtap),a[href]'); if (!f.length) return;
      var first = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('visibilitychange', function () { if (ov && !ov.querySelector('video')) hold(document.hidden); });

  var VID = {};
  function init() {
    var posts = document.querySelector('.posts');
    if (!posts) return;
    var arts = Array.prototype.slice.call(posts.querySelectorAll(':scope > .post'));
    if (!arts.length) return;
    var sec = posts.parentNode; sec.classList.add('bs-on');
    stories = arts.map(collect);
    stories.forEach(function (st) { var v = VID[st.title]; if (v) { st.video = { src: '/video/' + v.slug + '.mp4', poster: '/video/' + v.slug + '.jpg', secs: v.secs }; st.th = { img: st.video.poster, pos: '50% 22%' }; st.secs = v.secs; } });
    // mezura şeridi + hikâye halkaları
    var tape = el('div', 'bs-tape'); tape.setAttribute('aria-hidden', 'true'); tape.appendChild(el('i')); tape.appendChild(el('b', null, T.tape));
    var lab = el('div', 'bs-label', T.label), rail = el('div', 'bs-rail'); rail.setAttribute('role', 'list');
    stories.forEach(function (s, i) {
      var b = el('button'); b.type = 'button'; b.setAttribute('role', 'listitem'); b.setAttribute('aria-label', T.open + s.title);
      var ring = el('span', 'bs-ring'), inner = el('span'); inner.style.cssText = s.th.img ? bgStyle(s.th) : 'background:linear-gradient(150deg,#0d5c45,#7be0b5)'; ring.appendChild(inner);
      b.appendChild(ring); b.appendChild(el('span', 'bs-cap', s.title));
      b.addEventListener('click', function () { open(i, b); }); rail.appendChild(b);
    });
    posts.parentNode.insertBefore(tape, posts); posts.parentNode.insertBefore(lab, posts); posts.parentNode.insertBefore(rail, posts);
    // kart görselleri
    stories.forEach(function (s, i) {
      var m = el('button', 'bs-media'); m.type = 'button'; m.setAttribute('aria-label', T.open + s.title);
      var bg = el('span', 'bg'); bg.style.cssText = s.th.img ? bgStyle(s.th) : 'background:radial-gradient(90% 80% at 20% 10%,#7be0b5,transparent 60%),linear-gradient(150deg,#0d5c45,#06241b)'; m.appendChild(bg); if (!s.th.img) bg.insertAdjacentHTML('beforeend', GLASS);
      m.appendChild(el('span', 'bs-badge', (i === 0 ? '★ ' : '') + (s.video ? 'VIDEO · ' : '') + s.meta));
      var pl = el('span', 'bs-play'); pl.innerHTML = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0l10 6-10 6z"/></svg>'; pl.appendChild(document.createTextNode((s.video ? T.video : T.watch) + ' · ' + s.secs + T.sec)); m.appendChild(pl);
      m.addEventListener('click', function () { open(i, m); });
      s.art.insertBefore(m, s.art.firstChild);
    });
    if ('IntersectionObserver' in window && !REDUCED) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12 });
      arts.forEach(function (a, i) { a.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(a); });
    } else arts.forEach(function (a) { a.classList.add('in'); });
    var m = /^#story-(\d+)$/.exec(location.hash);
    if (m && stories[+m[1] - 1]) open(+m[1] - 1);
  }
  function boot() {
    fetch(EN ? '/video/liste-en.json' : '/video/liste.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }).then(function (l) {
      if (Array.isArray(l)) l.forEach(function (v) { VID[v.title] = v; });
      init();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
