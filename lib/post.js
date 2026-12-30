// Tek tek yazı sayfaları: /yazi/<slug> (TR, veritabanından) ve /article/<slug> (EN, en-blog sayfasından).
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { q } from './db.js';
import { esc, slugify } from './util.js';

let VIDS = null;
export async function videoList() {
  if (VIDS) return VIDS;
  try { VIDS = JSON.parse(await readFile(path.join(process.cwd(), 'content', 'videos.json'), 'utf8')); } catch { VIDS = { tr: [], en: [] }; }
  return VIDS;
}
const strip = (x) => String(x).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

export const postPath = (lang, slug) => (lang === 'en' ? '/article/' : '/yazi/') + slug;

/** Yazıları döndürür. EN için en-blog sayfasının HTML'i (enHtml) gerekir. */
export async function allPosts(lang, enHtml) {
  const V = await videoList();
  const vids = V[lang] || [];
  let list = [];
  if (lang === 'en') {
    const arts = String(enHtml || '').match(/<article class="post"[\s\S]*?<\/article>/g) || [];
    for (const a of arts) {
      const h = a.match(/<h3>([\s\S]*?)<\/h3>/);
      if (!h) continue;
      const title = strip(h[1]);
      const mins = (a.match(/(\d+)\s*min/) || [, '3'])[1];
      const sum = (a.match(/<\/h3>\s*<p>([\s\S]*?)<\/p>/) || [, ''])[1];
      const body = (a.match(/<\/summary>([\s\S]*?)<\/details>/) || [, ''])[1];
      const v = vids.find((x) => x.title === title);
      list.push({ slug: v ? v.slug : slugify(title), title, summary: strip(sum), minutes: Number(mins), body });
    }
  } else {
    const rows = await q(`SELECT slug, title, summary, body_html, reading_minutes FROM posts WHERE is_published = 1 ORDER BY position, id DESC`);
    list = rows.map((r) => ({ slug: r.slug, title: r.title, summary: r.summary, minutes: Number(r.reading_minutes) || 3, body: r.body_html }));
  }
  for (const p of list) {
    const i = vids.findIndex((x) => x.title === p.title);
    p.video = i >= 0 ? vids[i] : null;
    p.pair = i >= 0 && V[lang === 'en' ? 'tr' : 'en'][i] ? V[lang === 'en' ? 'tr' : 'en'][i].slug : null;
  }
  return list;
}

export { esc };
