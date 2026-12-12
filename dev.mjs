// Yerel deneme sunucusu: node scripts/dev.mjs  →  http://localhost:3000
import http from 'node:http';
import { route } from '../lib/app.js';

process.env.KVB_SQLITE ||= '.dev.sqlite';
process.env.ADMIN_PASSWORD ||= 'yerel-deneme-parolasi';
process.env.SESSION_SECRET ||= 'yerel-deneme-icin-uzun-gizli-anahtar-0123456789';
const port = Number(process.env.PORT || 3000);
http.createServer((req, res) => route(req, res).catch((e) => { console.error(e); res.statusCode = 500; res.end('hata'); }))
  .listen(port, () => console.log(`http://localhost:${port}  (yönetim: /admin, kullanıcı: admin, parola: ${process.env.ADMIN_PASSWORD})`));
