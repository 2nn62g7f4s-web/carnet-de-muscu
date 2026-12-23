/* Garde l'app utilisable sans réseau. Ne touche jamais aux données (autre domaine). */
const V = 'carnet-11', F = ['./', 'app.js', 'exos.js', 'theme.js', 'nuage.js', 'intro.js', 'config.js', 'supabase.js', 'atelier.html', 'polices/polices.css', ...['barlow-latin-400', 'barlow-latin-500', 'barlow-latin-600', 'barlow-condensed-latin-500', 'barlow-condensed-latin-600', 'barlow-condensed-latin-700'].map(x => `polices/${x}-normal.woff2`), 'art-panthere-pelage.svg', 'art-robot-tole.svg', 'frise-panthere.svg', 'frise-robot.svg'];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== V).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => { // réseau d'abord (3 s), copie locale sinon
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(V), garde = () => c.match(e.request, { ignoreSearch: true }); try { const r = await Promise.race([fetch(e.request, { cache: 'no-cache' }), new Promise((_, ko) => setTimeout(ko, 3000))]); if (r.ok) c.put(e.request, r.clone()); return r; } catch { return await garde() || fetch(e.request); } })());
});
