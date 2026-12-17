// Service worker for the internal trial (scope: nisayon/). DESIGN-final.md §10: lessons 0–2, audio and due reviews offline.
// App files: network first (updates arrive at once when online), cache as fallback. Audio: cache first; only clips that exist are cached.
// Reminder (§9, opt-in): shown here on Periodic Background Sync where the browser offers it; there is no server push.
'use strict';
const VERSION = 'p3-12';
const APP = 'nisayon-app-' + VERSION, AUDIO = 'nisayon-audio', META = 'nisayon-meta';
const FILES = ['./', 'index.html', 'data.js', 'check.js', 'engine.js', 'manifest.json', 'fonts/noto-sans-hebrew.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => Promise.all(FILES.map(f => fetch(f, {cache: 'reload'}).then(r => { if (r.ok) return c.put(f, clean(r)); }).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('nisayon-app-') && k !== APP).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// a redirected response cannot answer a navigation: store a plain copy
function clean(r) {
  if (!r.redirected) return r;
  return r.blob().then(b => new Response(b, {status: r.status, statusText: r.statusText, headers: r.headers}));
}
async function putClean(cache, key, r) { cache.put(key, await clean(r)); }

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (/\/audio\/[^/]+\.mp3$/.test(url.pathname)) return e.respondWith(audio(req));
  e.respondWith(appFile(req));
});
async function appFile(req) {
  const cache = await caches.open(APP);
  try {
    const r = await fetch(req);
    if (r.ok) putClean(cache, req.mode === 'navigate' ? './' : req, r.clone()).catch(() => {});
    return r;
  } catch (err) {
    const hit = await cache.match(req, {ignoreSearch: true}) || (req.mode === 'navigate' ? await cache.match('./') || await cache.match('index.html') : null);
    if (hit) return hit;
    throw err;
  }
}
async function audio(req) {
  // network first: a re-recorded clip keeps its file name, so the newest take must win; the cache is the offline copy
  const cache = await caches.open(AUDIO);
  try {
    const r = await fetch(req, {cache: 'no-cache'});
    if (r.ok && r.status === 200) { cache.put(req.url, r.clone()).catch(() => {}); return r; }
    if (r.status === 404) { cache.delete(req.url).catch(() => {}); return r; }
    const hit = await cache.match(req.url); return hit || r;
  } catch (err) {
    const hit = await cache.match(req.url); if (hit) return hit;
    throw err;
  }
}

// the page sends every clip id it may play; clips that exist are cached (missing ones are re-checked at most twice a day)
async function cacheAudio(ids) {
  const meta = await caches.open(META), last = await meta.match('audio-check');
  const t = last ? +(await last.text()) : 0;
  const cache = await caches.open(AUDIO), have = new Set((await cache.keys()).map(r => r.url));
  const todo = ids.map(id => new URL('audio/' + encodeURIComponent(id) + '.mp3', self.registration.scope).href).filter(u => !have.has(u));
  if (!todo.length || Date.now() - t < 12 * 3600e3) return;
  await meta.put('audio-check', new Response(String(Date.now())));
  for (let i = 0; i < todo.length; i += 8) {
    await Promise.all(todo.slice(i, i + 8).map(u => fetch(u).then(r => { if (r.ok && r.status === 200) return cache.put(u, r); }).catch(() => {})));
  }
}

// ---------- reminder ----------
const localDay = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
async function getRemind() { const r = await (await caches.open(META)).match('remind'); return r ? r.json() : null; }
async function setRemind(x) { await (await caches.open(META)).put('remind', new Response(JSON.stringify(x))); }
async function maybeRemind() {
  const r = await getRemind(); if (!r || !r.on) return;
  const now = new Date(), day = localDay(now), [h, m] = String(r.time || '18:00').split(':').map(Number);
  if (r.visit === day || r.shown === day || (r.ign || 0) >= 7) return;
  if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;
  r.ign = (r.shown && r.shown !== r.visit ? (r.ign || 0) + 1 : (r.ign || 0)); r.shown = day; await setRemind(r);
  if (r.ign >= 7) return; // stops after 7 ignored reminders
  await self.registration.showNotification('500 Words', {body: 'Time for 1 step and today\u2019s reviews.', tag: 'remind', icon: '../android-chrome-192x192.png'});
}

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'audio' && Array.isArray(d.ids)) e.waitUntil(cacheAudio(d.ids.map(String)));
  if (d.type === 'remind') e.waitUntil(getRemind().then(old => setRemind({on: !!d.on, time: d.time, visit: d.visit, shown: old && old.shown, ign: 0})));
});
self.addEventListener('periodicsync', e => { if (e.tag === 'remind') e.waitUntil(maybeRemind()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window'}).then(cs => { for (const c of cs) if ('focus' in c) return c.focus(); return self.clients.openWindow('./?app=1'); }));
});
