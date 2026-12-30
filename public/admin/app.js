'use strict';
// Yönetim paneli. Tüm içerik createElement/textContent ile kurulur (randevu verisi güvenle gösterilir).
const app = document.getElementById('app');
const STATUS = { yeni: 'Yeni', arandi: 'Arandı', planlandi: 'Planlandı', tamamlandi: 'Tamamlandı', iptal: 'İptal' };

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}

async function api(action, { method = 'GET', query = {}, body } = {}) {
  const qs = new URLSearchParams(query).toString();
  const r = await fetch('/api/admin/' + action + (qs ? '?' + qs : ''), {
    method, credentials: 'same-origin',
    headers: { 'X-Admin': '1', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await r.json(); } catch { /* boş yanıt */ }
  if (r.status === 401 && action !== 'login') { showLogin(); throw new Error('Oturum süresi doldu'); }
  if (!r.ok) throw new Error(data.error || 'Hata (' + r.status + ')');
  return data;
}

let toastTimer;
function toast(msg, bad) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = h('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status' }, msg);
  document.body.append(t);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 3500);
}
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message, true); } };
const askDelete = (btn, what, fn) => {
  let armed = false;
  btn.addEventListener('click', guard(async () => {
    if (!armed) { armed = true; btn.textContent = 'Emin misin? Tekrar bas'; setTimeout(() => { armed = false; btn.textContent = 'Sil'; }, 4000); return; }
    await fn();
  }));
};
const fmt = (iso) => { try { return new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso; } };

/* ---------- Giriş ---------- */
function showLogin(msg) {
  const user = h('input', { id: 'u', autocomplete: 'username', value: 'admin' });
  const pass = h('input', { id: 'p', type: 'password', autocomplete: 'current-password' });
  const err = h('p', { class: 'err', role: 'alert' }, msg || '');
  const form = h('form', { class: 'card login', onsubmit: guardLogin },
    h('h2', {}, 'Yönetim girişi'),
    h('label', { for: 'u' }, 'Kullanıcı adı'), user,
    h('label', { for: 'p' }, 'Parola'), pass,
    err, h('button', { class: 'b', type: 'submit' }, 'Giriş yap'));
  async function guardLogin(ev) {
    ev.preventDefault(); err.textContent = '';
    try { await api('login', { method: 'POST', body: { user: user.value, password: pass.value } }); start(); }
    catch (e) { err.textContent = e.message; }
  }
  app.replaceChildren(form);
  pass.focus();
}

/* ---------- İskelet ---------- */
const TABS = [['randevu', 'Randevular', tabAppointments], ['paket', 'Paketler', tabPackages], ['blog', 'Blog', tabPosts], ['sayfa', 'Sayfalar', tabPages], ['gorsel', 'Görseller', tabMedia], ['video', 'Videolar', tabVideos], ['takvim', 'Takvim', tabCalendar], ['liste', 'E-posta listesi', tabSubscribers]];
let current = 'randevu';

async function start() {
  const me = await fetch('/api/admin/me', { credentials: 'same-origin' }).then((r) => r.json()).catch(() => ({}));
  if (!me.admin) return showLogin(me.configured === false ? 'Giriş henüz ayarlanmamış: Vercel ortam değişkenlerine ADMIN_PASSWORD ve SESSION_SECRET ekle.' : '');
  const body = h('main', { id: 'view' });
  const st = await api('stats').catch(() => ({ appointments: {} }));
  const yeni = (st.appointments && st.appointments.yeni) || 0;
  const nav = h('nav', { role: 'tablist' }, TABS.map(([id, label]) =>
    h('button', { role: 'tab', 'aria-selected': id === current ? 'true' : 'false', onclick: () => { current = id; start(); } }, label, id === 'randevu' && yeni ? ' (' + yeni + ' yeni)' : '')));
  const out = h('button', { class: 'b alt', onclick: guard(async () => { await api('logout', { method: 'POST', body: {} }); showLogin(); }) }, 'Çıkış');
  app.replaceChildren(h('header', {}, h('h1', {}, 'Kilo Vermek Basit · Yönetim'), h('a', { href: '/', target: '_blank', rel: 'noopener' }, 'Siteyi aç ↗'), out), nav, body);
  const tab = TABS.find((t) => t[0] === current);
  try { await tab[2](body); } catch (e) { body.replaceChildren(h('p', { class: 'err' }, e.message)); }
}


/* İletişim düğmeleri: müşteri sadece telefon ya da e-posta bırakır, yazan/arayan biziz */
function contactButtons(a) {
  const c = String(a.contact || '').trim();
  const link = (label, href, ext) => h('a', { class: 'b alt', style: 'text-decoration:none;display:inline-block', href, target: ext ? '_blank' : null, rel: ext ? 'noopener' : null }, label);
  const copy = h('button', { class: 'b alt', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(c); toast('Kopyalandı'); } catch { toast(c); } } }, 'Kopyala');
  const en = a.lang === 'en';
  if (c.includes('@')) {
    const body = en
      ? 'Hello ' + a.name + ',\n\nI received the appointment request you left on Kilo Vermek Basit. I am writing to find a time that suits you.'
      : 'Merhaba ' + a.name + ',\n\nKilo Vermek Basit üzerinden bıraktığın randevu talebini aldım. Sana uygun bir saat için yazıyorum.';
    const subj = en ? 'Your Kilo Vermek Basit appointment request' : 'Kilo Vermek Basit randevu talebin';
    return [link(en ? 'E-posta yaz (İngilizce)' : 'E-posta yaz', 'mailto:' + c + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body)), copy];
  }
  let d = c.replace(/\D/g, '');
  if (c.startsWith('+')) { /* uluslararası numara: olduğu gibi */ }
  else if (d.startsWith('00')) d = d.slice(2);
  else if (d.length === 10) d = '90' + d; else if (d.length === 11 && d.startsWith('0')) d = '9' + d;
  const text = en
    ? 'Hello ' + a.name + ', I received the appointment request you left on Kilo Vermek Basit. I am writing to find a time that suits you.'
    : 'Merhaba ' + a.name + ', Kilo Vermek Basit üzerinden bıraktığın randevu talebini aldım. Sana uygun bir saat için yazıyorum.';
  return [link('Ara', 'tel:+' + d), link(en ? 'WhatsApp\'tan yaz (İngilizce)' : 'WhatsApp\'tan yaz', 'https://api.whatsapp.com/send?phone=' + d + '&text=' + encodeURIComponent(text), true), copy];
}

/* ---------- Randevular ---------- */
async function tabAppointments(root) {
  let filter = '';
  async function draw() {
    const data = await api('appointments', { query: filter ? { status: filter } : {} });
    const sel = h('select', { onchange: (e) => { filter = e.target.value; guard(draw)(); } }, h('option', { value: '' }, 'Tümü'), Object.entries(STATUS).map(([k, v]) => h('option', { value: k, selected: k === filter }, v)));
    const list = data.items.length ? data.items.map(card) : [h('p', { class: 'mut' }, 'Henüz randevu talebi yok.')];
    root.replaceChildren(h('h2', {}, 'Randevu talepleri'), h('div', { class: 'row card' }, h('label', { for: 'f', style: 'margin:0' }, 'Duruma göre:'), Object.assign(sel, { id: 'f', style: 'width:auto' })), ...list);
  }
  function card(a) {
    const st = h('select', {}, Object.entries(STATUS).map(([k, v]) => h('option', { value: k, selected: k === a.status }, v)));
    const note = h('textarea', { 'aria-label': 'Not', placeholder: 'Kendine not (sadece sen görürsün)' }); note.value = a.admin_note || '';
    const del = h('button', { class: 'b danger', type: 'button' }, 'Sil');
    askDelete(del, 'randevu', async () => { await api('appointment', { method: 'DELETE', query: { id: a.id } }); toast('Silindi'); await draw(); });
    return h('div', { class: 'card' },
      h('div', { class: 'row' }, h('strong', {}, a.name), h('span', { class: 'tag ' + a.status }, STATUS[a.status] || a.status), h('span', { class: 'tag', style: 'background:#e6f0ec;color:#0d5c43' }, a.lang === 'en' ? 'İngilizce sayfadan' : 'Türkçe sayfadan'), h('span', { class: 'mut' }, fmt(a.created_at))),
      h('p', {}, 'İletişim: ', h('strong', {}, a.contact)),
      h('div', { class: 'row', style: 'margin:0 0 10px' }, ...contactButtons(a)),
      h('p', { class: 'mut' }, [a.preferred_date && 'Tarih: ' + a.preferred_date, a.preferred_slot && 'Saat: ' + a.preferred_slot, a.package && 'Program: ' + a.package].filter(Boolean).join(' · ') || 'Tercih belirtilmemiş'),
      a.goal && h('p', {}, a.goal),
      h('div', { class: 'two' }, h('div', {}, h('label', {}, 'Durum'), st), h('div', {}, h('label', {}, 'Not'), note)),
      h('div', { class: 'row', style: 'margin-top:10px' },
        h('button', { class: 'b', type: 'button', onclick: guard(async () => { await api('appointment', { method: 'PATCH', query: { id: a.id }, body: { status: st.value, admin_note: note.value } }); toast('Kaydedildi'); await draw(); }) }, 'Kaydet'),
        del));
  }
  await draw();
}

/* ---------- Paketler ---------- */
async function tabPackages(root) {
  async function draw(editing) {
    const { items } = await api('packages');
    const form = editing !== undefined ? pkgForm(editing) : null;
    root.replaceChildren(h('h2', {}, 'Paketler ve fiyatlar'),
      h('p', { class: 'mut' }, 'Burada yaptığın değişiklik “Paketler” sayfasında bir dakika içinde görünür.'),
      h('div', { class: 'row', style: 'margin-bottom:12px' }, h('button', { class: 'b', onclick: () => draw({}) }, '+ Yeni paket')),
      form, ...items.map((p) => h('div', { class: 'card' },
        h('div', { class: 'row' }, h('strong', {}, p.name), h('span', { class: 'tag' }, p.is_free ? 'Ücretsiz' : p.price_note), !p.is_published && h('span', { class: 'tag iptal' }, 'Gizli')),
        h('p', { class: 'mut' }, p.summary), h('button', { class: 'b alt', onclick: () => draw(p) }, 'Düzenle'))));
    if (form) form.scrollIntoView({ block: 'nearest' });
  }
  function pkgForm(p) {
    const f = {
      name: h('input', { value: p.name || '' }), weeks: h('input', { type: 'number', min: 1, max: 104, value: p.duration_weeks ?? '' }),
      price: h('input', { value: p.price_note || '', placeholder: 'ör. 2.000 TL' }), free: h('input', { type: 'checkbox', checked: !!p.is_free }),
      pub: h('input', { type: 'checkbox', checked: p.id ? !!p.is_published : true }), pos: h('input', { type: 'number', value: p.position ?? 0 }),
      sum: h('textarea', {}), feat: h('textarea', {}),
    };
    f.sum.value = p.summary || ''; f.feat.value = p.features || '';
    const del = h('button', { class: 'b danger', type: 'button' }, 'Sil');
    if (p.id) askDelete(del, 'paket', async () => { await api('package', { method: 'DELETE', query: { id: p.id } }); toast('Silindi'); await draw(); });
    return h('div', { class: 'card' }, h('h2', {}, p.id ? 'Paketi düzenle' : 'Yeni paket'),
      h('label', {}, 'Paket adı'), f.name,
      h('div', { class: 'two' }, h('div', {}, h('label', {}, 'Süre (hafta, boş olabilir)'), f.weeks), h('div', {}, h('label', {}, 'Fiyat (yazıyla)'), f.price)),
      h('div', { class: 'row' }, h('label', { style: 'margin:0' }, f.free, ' Ücretsiz paket'), h('label', { style: 'margin:0' }, f.pub, ' Sitede göster')),
      h('label', {}, 'Kısa açıklama'), f.sum,
      h('label', {}, 'Neler var? (her satır bir madde)'), f.feat,
      h('label', {}, 'Sıra (küçük olan önce)'), f.pos,
      h('div', { class: 'row', style: 'margin-top:12px' },
        h('button', { class: 'b', onclick: guard(async () => {
          await api('package', { method: 'PUT', body: { id: p.id, name: f.name.value, duration_weeks: f.weeks.value, price_note: f.price.value, is_free: f.free.checked, is_published: f.pub.checked, summary: f.sum.value, features: f.feat.value, position: f.pos.value } });
          toast('Kaydedildi'); await draw();
        }) }, 'Kaydet'), h('button', { class: 'b alt', onclick: () => draw() }, 'Vazgeç'), p.id && del));
  }
  await draw();
}

/* ---------- Blog ---------- */
async function tabPosts(root) {
  async function draw(editing) {
    const { items } = await api('posts');
    root.replaceChildren(h('h2', {}, 'Blog yazıları'),
      h('div', { class: 'row', style: 'margin-bottom:12px' }, h('button', { class: 'b', onclick: () => draw({}) }, '+ Yeni yazı')),
      editing !== undefined ? postForm(editing) : null,
      ...items.map((p) => h('div', { class: 'card' }, h('div', { class: 'row' }, h('strong', {}, p.title), !p.is_published && h('span', { class: 'tag iptal' }, 'Gizli')),
        h('p', { class: 'mut' }, p.summary), h('button', { class: 'b alt', onclick: () => draw(p) }, 'Düzenle'))));
  }
  function postForm(p) {
    const f = { title: h('input', { value: p.title || '' }), min: h('input', { type: 'number', min: 1, max: 120, value: p.reading_minutes ?? 3 }),
      pos: h('input', { type: 'number', value: p.position ?? 0 }), pub: h('input', { type: 'checkbox', checked: p.id ? !!p.is_published : true }),
      sum: h('textarea', {}), body: h('textarea', { class: 'code' }) };
    f.sum.value = p.summary || ''; f.body.value = p.body_html || '<p>Yazını buraya yaz.</p>';
    const del = h('button', { class: 'b danger', type: 'button' }, 'Sil');
    if (p.id) askDelete(del, 'yazı', async () => { await api('post', { method: 'DELETE', query: { id: p.id } }); toast('Silindi'); await draw(); });
    return h('div', { class: 'card' }, h('h2', {}, p.id ? 'Yazıyı düzenle' : 'Yeni yazı'),
      h('label', {}, 'Başlık'), f.title, h('label', {}, 'Kısa özet (listede görünür)'), f.sum,
      h('label', {}, 'İçerik (HTML: <p>, <h3>, <ul><li> kullanabilirsin)'), f.body,
      h('div', { class: 'two' }, h('div', {}, h('label', {}, 'Okuma süresi (dk)'), f.min), h('div', {}, h('label', {}, 'Sıra (küçük olan önce)'), f.pos)),
      h('label', {}, f.pub, ' Sitede göster'),
      h('div', { class: 'row', style: 'margin-top:12px' },
        h('button', { class: 'b', onclick: guard(async () => { await api('post', { method: 'PUT', body: { id: p.id, title: f.title.value, summary: f.sum.value, body_html: f.body.value, reading_minutes: f.min.value, position: f.pos.value, is_published: f.pub.checked } }); toast('Kaydedildi'); await draw(); }) }, 'Kaydet'),
        h('button', { class: 'b alt', onclick: () => draw() }, 'Vazgeç'), p.id && del));
  }
  await draw();
}

/* ---------- Sayfalar ---------- */
async function tabPages(root) {
  async function list() {
    const { items } = await api('pages');
    root.replaceChildren(h('h2', {}, 'Sayfa yazıları'),
      h('p', { class: 'note' }, 'Bir sayfayı seç; ana bölümünün yazısını ve görsellerini değiştir. Menü, alt bilgi ve tasarım sabit kalır. Bozarsan “Varsayılana dön” ile ilk haline getirebilirsin.'),
      ...items.map((p) => h('div', { class: 'card row' }, h('strong', { style: 'flex:1' }, p.title || p.slug), h('span', { class: 'mut' }, '/' + (p.slug === 'index' ? '' : p.slug)),
        p.edited && h('span', { class: 'tag' }, 'Düzenlendi'), h('button', { class: 'b alt', onclick: guard(() => edit(p.slug)) }, 'Düzenle'))));
  }
  async function edit(slug) {
    const d = await api('page', { query: { slug } });
    const ta = h('textarea', { class: 'code', spellcheck: 'false' }); ta.value = d.html;
    const reset = h('button', { class: 'b danger', type: 'button' }, 'Varsayılana dön');
    reset.addEventListener('click', guard(async () => { await api('page', { method: 'DELETE', query: { slug } }); toast('İlk haline döndü'); await edit(slug); }));
    root.replaceChildren(h('h2', {}, '/' + (slug === 'index' ? '' : slug)),
      h('p', { class: 'mut' }, 'Bu, sayfanın ana bölümünün HTML içeriğidir. Görsel eklemek için “Görseller” sekmesinden yükle ve yazıya ', h('code', {}, '<img src="/img/…" alt="…">'), ' olarak koy.'),
      ta, h('div', { class: 'row', style: 'margin-top:12px' },
        h('button', { class: 'b', onclick: guard(async () => { await api('page', { method: 'PUT', body: { slug, html: ta.value } }); toast('Kaydedildi'); }) }, 'Kaydet'),
        h('a', { class: 'b alt', style: 'text-decoration:none;display:inline-block', href: '/' + (slug === 'index' ? '' : slug), target: '_blank', rel: 'noopener' }, 'Sayfayı aç ↗'),
        h('button', { class: 'b alt', onclick: guard(list) }, 'Listeye dön'), d.edited && reset));
  }
  await list();
}

/* ---------- Görseller ---------- */
function resizeToJpeg(file) {
  return new Promise((resolve, reject) => {
    if (file.type === 'image/gif') { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file); return; }
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Bu dosya görsel olarak açılamadı.')); };
    img.src = url;
  });
}
const BUILTIN = [['ayse.jpg', 'Ayşe (Türkçe ana sayfa)'], ['emre.jpg', 'Emre (Türkçe ana sayfa)'], ['kadin.jpg', 'Kadın'], ['erkek.jpg', 'Erkek'], ['kare-tabak.jpg', 'Tabak'], ['kare-icecek.jpg', 'İçecek'], ['kare-yuru.jpg', 'Yürüyüş'], ['kare-uyku.jpg', 'Uyku'], ['en-ayse.jpg', 'Ayşe (İngilizce ana sayfa)'], ['en-emre.jpg', 'Emre (İngilizce ana sayfa)'], ['en-plate.jpg', 'Plate (English)'], ['en-drinks.jpg', 'Drinks (English)'], ['en-walk.jpg', 'Walk (English)'], ['en-sleep.jpg', 'Sleep (English)']];
async function tabMedia(root) {
  async function draw() {
    const { items } = await api('media');
    const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif', 'aria-label': 'Görsel seç' });
    file.addEventListener('change', guard(async () => {
      if (!file.files[0]) return;
      const data = await resizeToJpeg(file.files[0]);
      await api('media', { method: 'POST', body: { name: file.files[0].name, data } });
      toast('Yüklendi'); await draw();
    }));
    root.replaceChildren(h('h2', {}, 'Görseller'),
      h('div', { class: 'card' }, h('p', { class: 'mut' }, 'Görsel seç; otomatik küçültülüp yüklenir. Sonra adresini kopyalayıp sayfa ya da blog yazısına koyabilirsin.'), file),
      items.length ? h('div', { class: 'grid' }, items.map((m) => {
        const url = '/img/' + m.id; const del = h('button', { class: 'b danger', type: 'button' }, 'Sil');
        askDelete(del, 'görsel', async () => { await api('media', { method: 'DELETE', query: { id: m.id } }); toast('Silindi'); await draw(); });
        return h('div', { class: 'card', style: 'margin:0' }, h('img', { src: url, alt: m.name, loading: 'lazy' }), h('div', { class: 'mut', style: 'word-break:break-all;margin:6px 0' }, url),
          h('div', { class: 'row' }, h('button', { class: 'b alt', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(location.origin + url); toast('Adres kopyalandı'); } catch { toast(url); } } }, 'Kopyala'), del));
      })) : h('p', { class: 'mut' }, 'Henüz kendi yüklediğin görsel yok. Yukarıdan seçip yükleyebilirsin.'),
      h('h2', {}, 'Sitede hazır olan görseller'),
      h('p', { class: 'mut' }, 'Bunlar sitede zaten kullanılıyor. Yeni bir yere koymak istersen adresini kopyala.'),
      h('div', { class: 'grid' }, BUILTIN.map(([f, t]) => {
        const url = '/' + f;
        return h('div', { class: 'card', style: 'margin:0' }, h('img', { src: url, alt: t, loading: 'lazy' }), h('div', { style: 'margin:6px 0' }, t), h('div', { class: 'mut', style: 'word-break:break-all;margin-bottom:6px' }, url),
          h('button', { class: 'b alt', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(location.origin + url); toast('Adres kopyalandı'); } catch { toast(url); } } }, 'Kopyala'));
      })));
  }
  await draw();
}

/* ---------- Videolar ---------- */
function readB64(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
async function tabVideos(root) {
  async function draw() {
    const [{ items }, { items: posts }] = await Promise.all([api('videos'), api('posts')]);
    const dl = h('datalist', { id: 'vid-titles' }, posts.map((p) => h('option', { value: p.title })));
    const title = h('input', { type: 'text', list: 'vid-titles', placeholder: 'Yazının başlığı (listeden seç ya da aynen yaz)', 'aria-label': 'Yazı başlığı' });
    const link = h('input', { type: 'url', placeholder: 'https://… (YouTube adresi ya da .mp4 bağlantısı)', 'aria-label': 'Video bağlantısı' });
    const file = h('input', { type: 'file', accept: 'video/mp4,video/webm', 'aria-label': 'Video dosyası seç' });
    const secs = h('input', { type: 'number', min: '0', max: '7200', placeholder: 'Süre (saniye, boş olabilir)', 'aria-label': 'Süre' });
    const needTitle = () => { if (!title.value.trim()) { toast('Önce yazının başlığını yaz', true); return false; } return true; };
    const saveLink = h('button', { class: 'b', type: 'button' }, 'Bağlantıyı kaydet');
    saveLink.addEventListener('click', guard(async () => {
      if (!needTitle()) return;
      await api('video', { method: 'POST', body: { kind: 'url', title: title.value, src: link.value, secs: secs.value } });
      toast('Kaydedildi'); await draw();
    }));
    file.addEventListener('change', guard(async () => {
      const f = file.files[0]; if (!f) return;
      if (!needTitle()) { file.value = ''; return; }
      if (f.size > 3 * 1024 * 1024) { file.value = ''; toast('Dosya 3 MB’tan büyük. Daha küçük bir video seç ya da YouTube bağlantısı kullan.', true); return; }
      await api('video', { method: 'POST', body: { kind: 'file', title: title.value, data: await readB64(f), secs: secs.value } });
      toast('Yüklendi'); await draw();
    }));
    root.replaceChildren(h('h2', {}, 'Videolar'),
      h('div', { class: 'card' },
        h('p', { class: 'mut' }, 'Bir blog yazısına video bağla. Yazının başlığını seç, sonra ya MP4 dosyası yükle (en fazla 3 MB) ya da YouTube / .mp4 bağlantısı yapıştır. Aynı yazıya yeni video eklersen eskisinin yerine geçer.'),
        dl, h('label', {}, 'Hangi yazı?', title), h('label', {}, 'Süre', secs),
        h('label', {}, 'MP4 / WebM dosyası (en fazla 3 MB)', file),
        h('p', { class: 'mut' }, 'ya da'),
        h('label', {}, 'Video bağlantısı', link), saveLink),
      ...(items.length ? items.map((v) => {
        const del = h('button', { class: 'b danger', type: 'button' }, 'Sil');
        askDelete(del, 'video', async () => { await api('video', { method: 'DELETE', query: { id: v.id } }); toast('Silindi'); await draw(); });
        return h('div', { class: 'card' }, h('strong', {}, v.title), h('div', { class: 'mut', style: 'word-break:break-all;margin:4px 0' }, v.kind === 'file' ? 'Yüklenen dosya · ' + (v.size / 1048576).toFixed(1) + ' MB' : v.src), del);
      }) : [h('p', { class: 'mut' }, 'Henüz admin’den eklenmiş video yok. Sitede hazır olan 16 video (Türkçe ve İngilizce) bunlardan ayrıdır; aynı yazıya buradan video eklersen o önceliklidir.')]));
  }
  await draw();
}

/* ---------- Takvim: müsait gün ve saatler ---------- */
async function tabCalendar(root) {
  const a = await api('availability');
  const DN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const days = a.days.slice(), slots = { ...a.slots }, closed = a.closed.slice();
  const chk = (label, on, fn) => { const i = h('input', { type: 'checkbox' }); i.checked = on; i.addEventListener('change', () => fn(i.checked)); return h('label', { class: 'chk', style: 'display:inline-flex;gap:6px;align-items:center;margin:4px 14px 4px 0' }, i, label); };
  const num = (v, min, max) => h('input', { type: 'number', min: String(min), max: String(max), value: String(v) });
  const min = num(a.min, 0, 60), max = num(a.max, 1, 365), per = num(a.perDay, 0, 50);
  const note = h('input', { type: 'text', maxlength: '200', value: a.note || '', placeholder: 'Örn: Cumartesi yalnızca sabah' });
  const cd = h('input', { type: 'date' });
  const list = h('div', {});
  const drawClosed = () => list.replaceChildren(...closed.sort().map((d) => { const b = h('button', { class: 'b', type: 'button', style: 'margin:4px 8px 4px 0' }, d + ' ×'); b.addEventListener('click', () => { closed.splice(closed.indexOf(d), 1); drawClosed(); }); return b; }));
  drawClosed();
  const addC = h('button', { class: 'b', type: 'button' }, 'Kapalı gün ekle');
  addC.addEventListener('click', () => { if (cd.value && !closed.includes(cd.value)) { closed.push(cd.value); cd.value = ''; drawClosed(); } });
  const save = h('button', { class: 'b primary', type: 'button' }, 'Kaydet');
  save.addEventListener('click', guard(async () => {
    await api('availability', { method: 'PUT', body: { days, slots, closed, min: min.value, max: max.value, perDay: per.value, note: note.value } });
    toast('Takvim kaydedildi');
  }));
  root.replaceChildren(h('h2', {}, 'Takvim'),
    h('div', { class: 'card' },
      h('p', { class: 'mut' }, 'Ziyaretçi randevu formunda yalnızca burada açık olan gün ve saatleri seçebilir. Hiçbir şey kapatmazsan her gün açık kalır.'),
      h('strong', {}, 'Müsait günler'), h('div', {}, [1, 2, 3, 4, 5, 6, 0].map((i) => chk(DN[i], days[i], (v) => { days[i] = v; }))),
      h('strong', {}, 'Müsait saat aralıkları'), h('div', {}, chk('Sabah', slots.sabah, (v) => { slots.sabah = v; }), chk('Öğleden sonra', slots.ogleden, (v) => { slots.ogleden = v; }), chk('Akşam', slots.aksam, (v) => { slots.aksam = v; })),
      h('label', {}, 'En az kaç gün sonrası için randevu alınabilsin? (0 = bugün de olur)', min),
      h('label', {}, 'En fazla kaç gün ilerisi için?', max),
      h('label', {}, 'Bir günde en fazla kaç randevu? (0 = sınırsız)', per),
      h('label', {}, 'Formda görünecek kısa not (isteğe bağlı)', note),
      h('strong', {}, 'Kapalı günler (tatil, izin)'), h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0' }, cd, addC), list,
      save));
}

/* ---------- E-posta listesi ---------- */
async function tabSubscribers(root) {
  async function draw() {
    const { items } = await api('subscribers');
    const emails = items.map((x) => x.email);
    const copy = h('button', { class: 'b primary', type: 'button' }, 'Tüm adresleri kopyala');
    copy.addEventListener('click', guard(async () => {
      try { await navigator.clipboard.writeText(emails.join(', ')); toast('Kopyalandı'); }
      catch { ta.select(); toast('Kutudaki metni kopyala (Ctrl+C)', true); }
    }));
    const csv = h('button', { class: 'b', type: 'button' }, 'CSV indir');
    csv.addEventListener('click', () => {
      const body = 'e-posta,dil,tarih\n' + items.map((x) => [x.email, x.lang, x.created_at].map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
      const a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8' })), download: 'e-posta-listesi.csv' });
      document.body.appendChild(a); a.click(); a.remove();
    });
    const ta = h('textarea', { readonly: '', rows: '3', style: 'width:100%' }, emails.join(', '));
    root.replaceChildren(h('h2', {}, 'E-posta listesi (' + items.length + ')'),
      h('p', { class: 'mut' }, 'Blog ve ana sayfadaki formdan katılanlar. Yazı göndermek için adresleri kopyalayıp e-posta uygulamanda “Gizli (BCC)” alanına yapıştır; böylece kimse başkasının adresini görmez. Biri çıkarılmak isterse aşağıdan sil.'),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin:10px 0' }, copy, csv), items.length ? ta : '',
      ...(items.length ? items.map((x) => {
        const del = h('button', { class: 'b danger', type: 'button' }, 'Sil');
        askDelete(del, 'abone', async () => { await api('subscriber', { method: 'DELETE', query: { id: x.id } }); toast('Silindi'); await draw(); });
        return h('div', { class: 'card', style: 'display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap' }, h('div', {}, h('strong', { style: 'word-break:break-all' }, x.email), h('div', { class: 'mut' }, (x.lang === 'en' ? 'İngilizce sayfa · ' : 'Türkçe sayfa · ') + x.created_at.slice(0, 10))), del);
      }) : [h('p', { class: 'mut' }, 'Henüz kimse katılmadı.')]));
  }
  await draw();
}

start();
