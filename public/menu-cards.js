/* Menü kartları: her öğüne görsel + "tarif ve gramajlar". Gerçek fotoğraf varsa (/yemek/<id>.jpg) o kullanılır. */
(function () {
  'use strict';
  var D = window.KVB_MENU; if (!D) return;
  var EN = (document.documentElement.lang || 'tr').toLowerCase().indexOf('en') === 0;
  var T = EN ? { rec: 'Recipe and amounts', min: ' min', por: '1 adult portion', ing: 'Ingredients', steps: 'Steps', note: 'Amounts are approximate values for one adult portion. If you have high blood pressure, kidney problems or follow a diet from your doctor, follow your doctor’s advice on salt and portions.' }
    : { rec: 'Tarif ve gramajlar', min: ' dk', por: '1 yetişkin porsiyonu', ing: 'Malzemeler', steps: 'Yapılışı', note: 'Miktarlar 1 yetişkin porsiyonu için yaklaşık değerlerdir. Tansiyon, böbrek sorunun varsa ya da doktorun verdiği bir diyet uyguluyorsan tuz ve porsiyon konusunda doktorunun önerisine uy.' };
  var UNITS = [[/yağsız tost makinesi ya da/g, 'no oil in a toaster press, or'], [/çay kaşığı/g, 'tsp'], [/yemek kaşığı/g, 'tbsp'], [/adet/g, 'pcs'], [/diş/g, 'clove'], [/dilim/g, 'slice'], [/bir çimdik/g, 'a pinch'], [/çimdik/g, 'pinch'], [/bir avuç/g, 'a handful'], [/birer pinch/g, 'a pinch each'], [/toplam/g, 'total'], [/ıslatılmamış/g, 'dry, unsoaked'], [/kaplayacak kadar/g, 'enough to cover'], [/küçük kase/g, 'small bowl'], [/yaprak/g, 'leaves'], [/ince/g, 'thin'], [/yarım/g, 'half'], [/sıcak/g, 'hot'], [/soğuk/g, 'cold'], [/süzülmüş/g, 'drained'], [/şekersiz/g, 'unsweetened'], [/tepsiye/g, 'for the tray'], [/servis için/g, 'for serving'], [/ya da/g, 'or'], [/fırçalamak için/g, 'for brushing'], [/yağ/g, 'oil'], [/istersen/g, 'optional']];
  function amt(a) { if (!EN) return a; UNITS.forEach(function (u) { a = a.replace(u[0], u[1]); }); return a.replace(/(\d),(\d)/g, '$1.$2'); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var L = EN ? 1 : 0;

  var C = {
    plate: '<ellipse cx="60" cy="108" rx="40" ry="5" fill="rgba(0,0,0,.12)"/><circle cx="60" cy="64" r="46" fill="#fff"/><circle cx="60" cy="64" r="46" fill="none" stroke="#e3ebe6" stroke-width="2"/><circle cx="60" cy="64" r="36" fill="#f6faf7" stroke="#e8efe9"/>',
    bowl: function (col) { return '<ellipse cx="60" cy="108" rx="40" ry="5" fill="rgba(0,0,0,.12)"/><path d="M14 56h92a46 40 0 0 1-92 0z" fill="#fff" stroke="#dbe5df" stroke-width="2"/><ellipse cx="60" cy="56" rx="46" ry="12" fill="#f1f5f2" stroke="#dbe5df" stroke-width="2"/><ellipse cx="60" cy="56" rx="39" ry="9" fill="' + col + '"/><ellipse cx="52" cy="54" rx="12" ry="2.5" fill="rgba(255,255,255,.35)"/><path d="M48 38c-4-6 4-8 0-14M62 38c-4-6 4-8 0-14M76 38c-4-6 4-8 0-14" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2.4" stroke-linecap="round"/><circle cx="68" cy="57" r="1.6" fill="#2f8a4d"/><circle cx="46" cy="58" r="1.4" fill="#2f8a4d"/>'; },
    chicken: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><rect x="-22" y="-13" width="44" height="26" rx="12" fill="#c98534" transform="rotate(-12)"/><rect x="-22" y="-13" width="44" height="26" rx="12" fill="url(#gl)" transform="rotate(-12)"/><path d="M-12-9l7 22M-3-11l7 24M6-12l7 24" stroke="#7b4313" stroke-width="2.4" stroke-linecap="round" transform="rotate(-12)" opacity=".75"/><circle cx="20" cy="12" r="6" fill="#ffe27a"/><circle cx="20" cy="12" r="3.4" fill="#fff4b8"/></g>'; },
    sote: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><circle r="25" fill="#e8a13d" opacity=".25"/><rect x="-18" y="-10" width="12" height="9" rx="3" fill="#c98534"/><rect x="-2" y="-16" width="12" height="9" rx="3" fill="#c98534"/><rect x="6" y="2" width="12" height="9" rx="3" fill="#c98534"/><rect x="-14" y="6" width="12" height="9" rx="3" fill="#c98534"/><rect x="-8" y="-4" width="9" height="7" rx="3" fill="#d6442a"/><rect x="10" y="-10" width="9" height="7" rx="3" fill="#4ea04a"/><rect x="-20" y="-1" width="8" height="6" rx="3" fill="#4ea04a"/><rect x="2" y="10" width="9" height="7" rx="3" fill="#d6442a"/></g>'; },
    rice: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-22 10c0-26 12-30 22-30s22 4 22 30c0 6-44 6-44 0z" fill="#f4efdf"/><path d="M-22 10c0 6 44 6 44 0" fill="none" stroke="#e3dcc4" stroke-width="2"/><g fill="#e6dec3"><ellipse cx="-8" cy="-6" rx="3.4" ry="1.5" transform="rotate(30 -8 -6)"/><ellipse cx="4" cy="-10" rx="3.4" ry="1.5" transform="rotate(-20 4 -10)"/><ellipse cx="9" cy="0" rx="3.4" ry="1.5" transform="rotate(50 9 0)"/><ellipse cx="-12" cy="4" rx="3.4" ry="1.5"/><ellipse cx="0" cy="2" rx="3.4" ry="1.5" transform="rotate(-40)"/></g></g>'; },
    bulgur: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-22 10c0-26 12-30 22-30s22 4 22 30c0 6-44 6-44 0z" fill="#d49a4c"/><g fill="#b9812f"><circle cx="-8" cy="-4" r="2"/><circle cx="4" cy="-9" r="2"/><circle cx="10" cy="1" r="2"/><circle cx="-12" cy="5" r="2"/><circle cx="1" cy="3" r="2"/></g><circle cx="-4" cy="-8" r="3.2" fill="#c4b17a"/><circle cx="8" cy="-4" r="2.6" fill="#e0b84d"/></g>'; },
    salad: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><circle r="25" fill="#5fb55a"/><circle cx="-9" cy="-8" r="13" fill="#79c868"/><circle cx="10" cy="-4" r="12" fill="#4a9e4c"/><circle cx="-2" cy="9" r="12" fill="#6cc05f"/><circle cx="-10" cy="4" r="6" fill="#e0412f"/><circle cx="-10" cy="4" r="2.5" fill="#ff7a62"/><circle cx="9" cy="10" r="5.4" fill="#e0412f"/><circle cx="4" cy="-12" r="6" fill="#d9eec1" stroke="#8cc765" stroke-width="2"/><circle cx="14" cy="-6" r="3" fill="#f2d84d"/></g>'; },
    egg: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-22-4c-2-14 12-20 24-17 14 3 22 12 19 22-3 12-14 14-26 12-10-2-15-8-17-17z" fill="#fff" stroke="#ece6d6" stroke-width="2"/><circle cx="-1" cy="-3" r="10" fill="#f6b500"/><circle cx="-4" cy="-6" r="3.4" fill="#ffd95e"/></g>'; },
    omelet: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-26 6c0-22 14-28 26-28s26 6 26 28z" fill="#f7c948"/><path d="M-26 6c0-22 14-28 26-28" fill="none" stroke="#e2ab26" stroke-width="2"/><circle cx="-10" cy="-6" r="3.2" fill="#4ea04a"/><circle cx="6" cy="-12" r="3" fill="#d6442a"/><circle cx="12" cy="-2" r="3.2" fill="#4ea04a"/><circle cx="-2" cy="2" r="2.8" fill="#d6442a"/></g>'; },
    menemen: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-26-2c-2-16 12-22 26-20s28 8 24 22c-3 12-18 16-32 14-10-2-17-6-18-16z" fill="#d9482b"/><circle cx="-8" cy="-8" r="6" fill="#ffd54a"/><circle cx="9" cy="-4" r="5.4" fill="#ffd54a"/><circle cx="-2" cy="7" r="4.6" fill="#fff3b0"/><circle cx="-16" cy="4" r="3.2" fill="#4ea04a"/><circle cx="16" cy="8" r="3.2" fill="#4ea04a"/></g>'; },
    fish: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-26 0c10-16 28-16 38 0-10 16-28 16-38 0z" fill="#d9e1e6"/><path d="M12 0l16-12v24z" fill="#c4ced4"/><path d="M-20 0c8-10 22-10 30 0" fill="none" stroke="#b3bfc6" stroke-width="2"/><circle cx="-17" cy="-2" r="2.4" fill="#27333a"/><g stroke="#8a97a0" stroke-width="1.6" stroke-linecap="round"><path d="M-6-6l4 12M2-7l4 14"/></g><circle cx="20" cy="14" r="7" fill="#ffe27a"/></g>'; },
    kofte: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><ellipse cx="-10" cy="-8" rx="16" ry="8" fill="#8a4b2a" transform="rotate(-15 -10 -8)"/><ellipse cx="8" cy="2" rx="16" ry="8" fill="#9c5a33" transform="rotate(10 8 2)"/><ellipse cx="-8" cy="12" rx="16" ry="8" fill="#82441f" transform="rotate(-6 -8 12)"/><path d="M-20-10l8-3M-3 0l10-2M-14 10l10-2" stroke="#4e260f" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>'; },
    kofte2: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><ellipse cx="-12" cy="-2" rx="9" ry="13" fill="#d77a3a" transform="rotate(-10 -12 -2)"/><ellipse cx="2" cy="0" rx="9" ry="13" fill="#c96a2c" transform="rotate(8 2 0)"/><ellipse cx="16" cy="-4" rx="9" ry="13" fill="#d77a3a" transform="rotate(-6 16 -4)"/><path d="M-22 6c4 10 36 10 44 0" fill="none" stroke="#79c868" stroke-width="5" stroke-linecap="round"/></g>'; },
    beans: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-26 0c-2-16 12-22 26-20s28 6 26 20c-2 14-18 18-30 16-12-2-20-6-22-16z" fill="#c25a2b"/><g fill="#fbf4e4" stroke="#e5d6b8"><ellipse cx="-12" cy="-6" rx="5" ry="3.2" transform="rotate(30 -12 -6)"/><ellipse cx="2" cy="-10" rx="5" ry="3.2" transform="rotate(-20 2 -10)"/><ellipse cx="10" cy="0" rx="5" ry="3.2" transform="rotate(40 10 0)"/><ellipse cx="-6" cy="5" rx="5" ry="3.2"/><ellipse cx="-17" cy="4" rx="5" ry="3.2" transform="rotate(-30 -17 4)"/><ellipse cx="4" cy="9" rx="5" ry="3.2" transform="rotate(20 4 9)"/></g></g>'; },
    beans2: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-26 0c-2-16 12-22 26-20s28 6 26 20c-2 14-18 18-30 16-12-2-20-6-22-16z" fill="#b8472c"/><g fill="#e8a59a" stroke="#b05a4c"><ellipse cx="-12" cy="-6" rx="5" ry="3.4" transform="rotate(30 -12 -6)"/><ellipse cx="2" cy="-10" rx="5" ry="3.4" transform="rotate(-20 2 -10)"/><ellipse cx="10" cy="0" rx="5" ry="3.4" transform="rotate(40 10 0)"/><ellipse cx="-6" cy="5" rx="5" ry="3.4"/><ellipse cx="4" cy="9" rx="5" ry="3.4" transform="rotate(20 4 9)"/></g></g>'; },
    greenbeans: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><g stroke="#3e9a44" stroke-width="5" stroke-linecap="round" fill="none"><path d="M-22-8c10-6 28-6 44 0"/><path d="M-24 2c12-5 30-5 48 0"/><path d="M-22 12c10-5 28-5 44 0"/></g><circle cx="0" cy="2" r="5" fill="#e0412f"/><circle cx="-14" cy="12" r="3.4" fill="#e0412f"/></g>'; },
    greens: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-26 2c-2-16 12-24 28-22s26 10 24 22c-2 14-18 18-30 16S-24 14-26 2z" fill="#2e7a3c"/><path d="M-14-4c10 6 20 6 30 0M-10 6c8 5 16 5 24 0" stroke="#4aa356" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="14" cy="10" r="5" fill="#ffe27a"/></g>'; },
    stew: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-26 0c-2-16 12-22 26-20s28 6 26 20c-2 14-18 18-30 16-12-2-20-6-22-16z" fill="#c2592a"/><rect x="-18" y="-10" width="12" height="10" rx="3" fill="#7a3a1d"/><rect x="2" y="-14" width="12" height="10" rx="3" fill="#7a3a1d"/><rect x="-6" y="4" width="12" height="9" rx="3" fill="#6d3118"/><rect x="10" y="2" width="9" height="8" rx="3" fill="#6b3d96"/><rect x="-22" y="6" width="8" height="7" rx="3" fill="#4ea04a"/><circle cx="14" cy="-2" r="3.6" fill="#f08a2d"/></g>'; },
    veg: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><ellipse cx="-12" cy="-4" rx="9" ry="14" fill="#5c3a8c" transform="rotate(-35 -12 -4)"/><rect x="2" y="-16" width="26" height="9" rx="4.5" fill="#6bb04e" transform="rotate(15 2 -16)"/><rect x="-6" y="6" width="26" height="9" rx="4.5" fill="#5da244" transform="rotate(-8 -6 6)"/><circle cx="-6" cy="12" r="7" fill="#e0412f"/><circle cx="14" cy="-2" r="4" fill="#f4a23a"/></g>'; },
    mucver: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><circle cx="-12" cy="-6" r="14" fill="#d8b24a"/><circle cx="12" cy="-2" r="14" fill="#cfa63e"/><circle cx="-2" cy="12" r="14" fill="#d8b24a"/><g fill="#6fae4a"><circle cx="-16" cy="-8" r="2.2"/><circle cx="-8" cy="-2" r="2"/><circle cx="10" cy="-6" r="2.2"/><circle cx="16" cy="2" r="2"/><circle cx="-6" cy="10" r="2.2"/><circle cx="4" cy="16" r="2"/></g></g>'; },
    cacik: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-15-8h30a15 14 0 0 1-30 0z" fill="#fff" stroke="#dbe5df" stroke-width="2"/><ellipse cx="0" cy="-8" rx="15" ry="4" fill="#eef7e4"/><circle cx="-5" cy="-8" r="1.4" fill="#6fae4a"/><circle cx="4" cy="-9" r="1.4" fill="#6fae4a"/></g>'; },
    yogurt: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-18-8h36a18 16 0 0 1-36 0z" fill="#fff" stroke="#dbe5df" stroke-width="2"/><ellipse cx="0" cy="-8" rx="18" ry="5" fill="#fffdf6"/><path d="M-6-9c0-5 12-5 12 0" fill="#f6efe0"/><circle cx="8" cy="-10" r="3" fill="#c9923e"/><circle cx="-8" cy="-9" r="2.6" fill="#c9923e"/></g>'; },
    ayran: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-9-18h18l-3 34a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3z" fill="rgba(255,255,255,.7)" stroke="#cfdbd4" stroke-width="2"/><path d="M-8-8h16l-2 24h-12z" fill="#fbf7ec"/></g>'; },
    tea: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-8-9h16l-2 17a3 3 0 0 1-3 2h-6a3 3 0 0 1-3-2z" fill="rgba(255,255,255,.6)" stroke="#cfdbd4" stroke-width="2"/><path d="M-6-3h12l-1 10h-10z" fill="#b8481f"/></g>'; },
    oat: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-24-8h48a24 22 0 0 1-48 0z" fill="#fff" stroke="#dbe5df" stroke-width="2"/><ellipse cx="0" cy="-8" rx="24" ry="7" fill="#ead7b3"/><circle cx="-10" cy="-10" r="5.4" fill="#ffe27a" stroke="#e6c24a"/><circle cx="2" cy="-7" r="5.4" fill="#ffe27a" stroke="#e6c24a"/><circle cx="12" cy="-11" r="5.4" fill="#ffe27a" stroke="#e6c24a"/><path d="M-14-6l4 1M0-12l3 1M8-6l3 1" stroke="#8a5a2b" stroke-width="1.6" stroke-linecap="round"/></g>'; },
    cheese: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-26 4l24-16 24 4v18z" fill="#f4e08b" stroke="#e0c35c" stroke-width="2"/><circle cx="-8" cy="2" r="2.6" fill="#e8cf6e"/><circle cx="6" cy="-2" r="2" fill="#e8cf6e"/><circle cx="14" cy="8" r="9" fill="#e0412f"/><circle cx="14" cy="8" r="5" fill="#ff7a62"/><circle cx="-10" cy="16" r="4" fill="#3a3a2a"/><circle cx="2" cy="18" r="4" fill="#4b4a33"/><circle cx="-16" cy="-14" r="6" fill="#d9eec1" stroke="#8cc765" stroke-width="2"/></g>'; },
    toast: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-22 10l22-26 22 26z" fill="#d9a857" stroke="#b9822f" stroke-width="2"/><path d="M-4 10l22-26v26z" fill="#e2b668" stroke="#b9822f" stroke-width="2"/><path d="M-16 6h30" stroke="#f4e08b" stroke-width="4" stroke-linecap="round"/></g>'; },
    bread: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-14 10V-6c-8-4-6-14 4-14h20c10 0 12 10 4 14V10z" fill="#e0b46a" stroke="#c28f43" stroke-width="2"/><path d="M-10-4h20" stroke="#f6dca0" stroke-width="3" stroke-linecap="round"/></g>'; },
    apple: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0-14c-8-6-22-2-22 14 0 14 10 22 22 18 12 4 22-4 22-18 0-16-14-20-22-14z" fill="#d83a2e"/><path d="M-12-2c0 8 4 12 8 14" stroke="#f26a5c" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M0-14c0-6 2-10 6-12" stroke="#6a4020" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M4-20c6-4 12-2 12 2-6 2-10 2-12-2z" fill="#4ea04a"/></g>'; },
    pear: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0-22c8 0 8 12 12 20 8 14 2 26-12 26S-20 12-12-2C-8-10-8-22 0-22z" fill="#c4d04a"/><path d="M-8 8c0 6 4 10 8 10" stroke="#e0e87a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M0-22c0-4 2-6 4-8" stroke="#6a4020" stroke-width="3" stroke-linecap="round"/></g>'; },
    mandarin: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><circle r="19" cy="3" fill="#f28a1d"/><circle cx="-6" cy="-2" r="5" fill="#f8ab4a" opacity=".7"/><path d="M-4-16h8l-4 5z" fill="#4ea04a"/><path d="M4-14c8-2 12 0 14 4-6 2-12 0-14-4z" fill="#4ea04a"/></g>'; },
    banana: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-26-6c6 22 30 28 50 14-2 4-6 8-10 10C-8 34-30 20-30-2z" fill="#f4d03a"/><path d="M-26-6c6 20 28 26 46 14" stroke="#d1a91f" stroke-width="2" fill="none"/><path d="M-30-2l-2-6h6z" fill="#6a4a20"/></g>'; },
    berry: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 18c-14-8-16-24-8-30 6-5 16-5 16 0 8 6 6 22-8 30z" fill="#e23a4a"/><g fill="#ffd2c9"><circle cx="-4" cy="-2" r="1.2"/><circle cx="4" cy="2" r="1.2"/><circle cx="-2" cy="8" r="1.2"/><circle cx="6" cy="-4" r="1.2"/></g><path d="M-8-12l8 4 8-4-4 6h-8z" fill="#4ea04a"/></g>'; },
    nuts: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-22 0c0-10 10-14 16-8 6-6 16-2 16 8s-16 10-16 4c0 6-16 6-16-4z" fill="#c79a5b"/><path d="M-12-4c4 6 6 6 12 0" stroke="#8a6330" stroke-width="2" fill="none"/><ellipse cx="18" cy="8" rx="7" ry="5" fill="#a96f35"/><ellipse cx="16" cy="-6" rx="6" ry="4" fill="#d8b678"/></g>'; },
    carrot: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-20-4l36 8c-4 8-24 8-36-8z" fill="#f08a2d" transform="rotate(-20)"/><path d="M14-14c4-4 10-4 12 0-2 4-8 4-12 0zM18-8c6-1 10 2 10 6" fill="#4ea04a" stroke="#4ea04a" stroke-width="3" stroke-linecap="round"/></g>'; },
    olive: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><ellipse cx="-4" cy="0" rx="8" ry="6" fill="#3a3a2a"/><ellipse cx="8" cy="6" rx="8" ry="6" fill="#4b4a33"/></g>'; },
    tomato: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><circle r="12" fill="#e0412f"/><path d="M-5-10l5 4 5-4-3 6h-4z" fill="#4ea04a"/></g>'; },
    cucumber: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><circle r="10" fill="#d9eec1" stroke="#7ec063" stroke-width="3"/></g>'; },
    chickpea: function (x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><circle cx="-8" cy="0" r="6" fill="#e6c27a"/><circle cx="6" cy="-4" r="6" fill="#dcb766"/><circle cx="2" cy="8" r="6" fill="#e6c27a"/></g>'; }
  };
  C.leaf = C.salad; C.milk = C.ayran; C.pickle = C.cucumber;
  var SIDE = { cacik: 1, ayran: 1, tea: 1, bread: 1, yogurt: 1, milk: 1, olive: 1, tomato: 1, cucumber: 1, leaf: 1, pickle: 1, carrot: 1, nuts: 1, apple: 1, pear: 1, mandarin: 1, banana: 1, berry: 1, chickpea: 1 };
  var FRUIT = { apple: 1, pear: 1, mandarin: 1, banana: 1, berry: 1, nuts: 1, carrot: 1 };
  var BG = { 0: '#fdf1d8', 1: '#e2f3e8', 2: '#e3ecf7', 3: '#fde7dc' };
  var SOUPCOL = { 'soup-lentil': '#e69a3a', 'soup-red': '#d9622b', 'soup-green': '#7fbf5a', 'soup-veg': '#e8a64a' };

  function art(comps) {
    var main = comps.filter(function (c) { return !SIDE[c] && C[c]; }), side = comps.filter(function (c) { return SIDE[c] && C[c]; }), s = '';
    var defs = '<defs><linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity=".06"/></linearGradient></defs>';
    var soup = comps.filter(function (c) { return c.indexOf('soup') === 0; })[0];
    if (!main.length && !soup && side.some(function (c) { return FRUIT[c]; })) {
      var f = side.filter(function (c) { return FRUIT[c]; }).slice(0, 3), pos = f.length === 1 ? [[60, 64]] : f.length === 2 ? [[40, 68], [80, 62]] : [[36, 72], [84, 70], [60, 44]];
      s = '<ellipse cx="60" cy="100" rx="44" ry="7" fill="rgba(0,0,0,.1)"/><ellipse cx="60" cy="88" rx="46" ry="12" fill="#d9a066"/><ellipse cx="60" cy="84" rx="46" ry="12" fill="#e8b97c"/>';
      f.forEach(function (c, i) { s += C[c](pos[i][0], pos[i][1] - (f.length === 1 ? 4 : 0)); });
      return defs + s;
    }
    if (soup) {
      s = C.bowl(SOUPCOL[soup] || '#e69a3a');
    } else {
      s = C.plate;
      var m = main.slice(0, 3), pos2 = m.length === 1 ? [[60, 64]] : m.length === 2 ? [[44, 68], [76, 60]] : [[42, 72], [78, 68], [60, 46]];
      m.forEach(function (c, i) { var sc = m.length === 1 ? 1.15 : m.length === 2 ? .85 : .72; s += '<g transform="translate(' + pos2[i][0] + ' ' + pos2[i][1] + ') scale(' + sc + ')">' + C[c](0, 0) + '</g>'; });
      if (!m.length) s += C.salad(60, 64);
    }
    var sp = [[100, 94], [20, 98], [102, 36]];
    side.slice(0, 3).forEach(function (c, i) { s += '<g transform="translate(' + sp[i][0] + ' ' + sp[i][1] + ') scale(.8)">' + C[c](0, 0) + '</g>'; });
    return defs + s;
  }
  function tile(comps, kindIdx, photo) {
    var d = el('div', 'mc-tile');
    if (photo) { var im = el('img'); im.src = photo; im.alt = ''; im.loading = 'lazy'; d.appendChild(im); return d; }
    d.style.background = BG[kindIdx] || BG[1];
    d.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true">' + art(comps) + '</svg>';
    return d;
  }

  function match(item) {
    var t = item.replace(/\([^)]*\)/g, '').trim(); t = EN ? t.toLowerCase() : t.toLocaleLowerCase('tr-TR');
    for (var i = 0; i < D.rules.length; i++) { var r = D.rules[i]; if ((EN ? r.en : r.tr).test(t)) return r; }
    return null;
  }
  function recipeEl(id) {
    var r = D.recipes[id], c = el('div', 'mc-rec');
    var h = el('div', 'mc-rh'); h.appendChild(el('h5', null, r.name[L]));
    var ch = el('div', 'mc-chips'); ch.appendChild(el('span', null, '⏱ ' + r.min + T.min)); ch.appendChild(el('span', null, T.por)); h.appendChild(ch); c.appendChild(h);
    c.appendChild(el('h6', null, T.ing));
    var ul = el('ul', 'mc-ing');
    r.ing.forEach(function (g) { var li = el('li'); li.appendChild(el('span', null, g[L])); li.appendChild(el('b', null, amt(g[2]))); ul.appendChild(li); });
    c.appendChild(ul);
    c.appendChild(el('h6', null, T.steps));
    var ol = el('ol', 'mc-steps'); r.steps.forEach(function (s) { ol.appendChild(el('li', null, s[L])); }); c.appendChild(ol);
    if (r.note) c.appendChild(el('p', 'mc-note', 'ℹ ' + r.note[L]));
    return c;
  }

  var PHOTOS = {}, MEALPIC = {};
  var mkey = function (t) { return t.toLowerCase().replace(/\s+/g, ' ').trim(); };
  function build() {
    document.querySelectorAll('.day dl').forEach(function (dl) {
      var wrap = el('div', 'mc-meals'), kids = Array.prototype.slice.call(dl.children);
      for (var i = 0; i + 1 < kids.length; i += 2) {
        var label = kids[i].textContent.trim(), text = kids[i + 1].textContent.trim();
        var items = text.split(',').map(function (x) { return x.trim(); }).filter(Boolean), comps = [], recs = [];
        items.forEach(function (it) { var m = match(it); if (m) { if (m.comp && comps.indexOf(m.comp) < 0) comps.push(m.comp); if (m.rid && recs.indexOf(m.rid) < 0) recs.push(m.rid); } });
        var ki = /sabah|breakfast/i.test(label) ? 0 : /öğle|lunch/i.test(label) ? 1 : /akşam|dinner/i.test(label) ? 2 : 3;
        var photo = MEALPIC[mkey(text)] ? '/yemek/' + MEALPIC[mkey(text)] + '.jpg' : recs.length === 1 && comps.length <= 2 && PHOTOS[recs[0]] ? '/yemek/' + recs[0] + '.jpg' : null;
        var meal = el('article', 'mc-meal');
        meal.appendChild(tile(comps, ki, photo));
        var b = el('div', 'mc-body'); b.appendChild(el('div', 'mc-lab', label)); b.appendChild(el('div', 'mc-txt', text));
        meal.appendChild(b);
        if (recs.length) {
          var det = el('details', 'mc-det'); det.appendChild(el('summary', null, T.rec + ' (' + recs.length + ')'));
          var host = el('div', 'mc-recs'); det.appendChild(host);
          det.addEventListener('toggle', (function (d, h, r) { return function () { if (d.open && !h.firstChild) { r.forEach(function (id) { h.appendChild(recipeEl(id)); }); h.appendChild(el('p', 'mc-disc', T.note)); } }; })(det, host, recs));
          meal.appendChild(det);
        }
        wrap.appendChild(meal);
      }
      dl.replaceWith(wrap);
    });
  }
  function start() {
    var get = function (u, fb) { return fetch(u).then(function (r) { return r.ok ? r.json() : fb; }).catch(function () { return fb; }); };
    Promise.all([get('/yemek/liste.json', []), get('/yemek/eslesme.json', {})]).then(function (x) {
      if (Array.isArray(x[0])) x[0].forEach(function (id) { PHOTOS[id] = 1; });
      MEALPIC = (x[1] && x[1][EN ? 'en' : 'tr']) || {};
      build();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
