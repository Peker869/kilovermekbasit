// Yönetici girişi: parola ortam değişkeninde (ADMIN_PASSWORD), oturum imzalı HttpOnly çerezde.
import crypto from 'node:crypto';
import { parseCookies } from './util.js';

const COOKIE = 'kvb_admin';
const DAYS = 7;

export function configured() {
  return !!(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 10 && process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32);
}

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const eq = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));

export function checkLogin(user, pass) {
  const okUser = eq(user ?? '', process.env.ADMIN_USER || 'admin');
  const okPass = eq(pass ?? '', process.env.ADMIN_PASSWORD || '');
  return okUser && okPass;
}

const sign = (payload) => crypto.createHmac('sha256', process.env.SESSION_SECRET).update(payload).digest('base64url');

export function makeCookie(req) {
  const exp = Date.now() + DAYS * 86400000;
  const payload = Buffer.from(JSON.stringify({ exp, n: crypto.randomBytes(8).toString('hex') })).toString('base64url');
  const secure = (req.headers['x-forwarded-proto'] || '').includes('https') ? '; Secure' : '';
  return `${COOKIE}=${payload}.${sign(payload)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${DAYS * 86400}${secure}`;
}

export const clearCookie = () => `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;

export function isAdmin(req) {
  if (!configured()) return false;
  const c = parseCookies(req)[COOKIE];
  if (!c) return false;
  const [payload, sig] = c.split('.');
  if (!payload || !sig) return false;
  const good = sign(payload);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}
