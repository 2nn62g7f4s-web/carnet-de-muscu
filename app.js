/* Carnet de muscu : données, écrans, séance. */
{
const $ = s => document.querySelector(s), app = $('#app'), J = 864e5;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nf = (n, d = 1) => (+n || 0).toLocaleString('fr-FR', { maximumFractionDigits: d });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };
const hms = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const duree = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const tonnes = k => k >= 10000 ? nf(k / 1000) + ' t' : nf(k, 0) + ' kg';
const minuit = t => new Date(t).setHours(0, 0, 0, 0);
const quand = t => { const d = Math.round((minuit(Date.now()) - minuit(t)) / J), h = new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); return d === 0 ? 'Aujourd’hui, ' + h : d === 1 ? 'Hier, ' + h : new Date(t).toLocaleDateString('fr-FR', { weekday: d < 7 ? 'long' : undefined, day: 'numeric', month: 'long' }); };
const ls = { get(k) { try { return JSON.parse(localStorage.getItem('cm-' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('cm-' + k) : localStorage.setItem('cm-' + k, JSON.stringify(v)); } catch { } } };
const I = Object.fromEntries(Object.entries({
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', halt: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', graph: 'M4 20V11M10 20V4M16 20v-6M21 20H3', moi: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  star: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', ok: 'M5 12.5l4.5 4.5L19 7.5', play: 'M7 4l13 8-13 8z', pause: 'M8 5v14M16 5v14', bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', swap: 'M4 8h14l-3-3M20 16H6l3 3', edit: 'M4 20l1-5L16 4l4 4L9 19z', poig: 'M5 9h14M5 15h14', flamme: 'M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 01-11 0c0-2 .9-3.3 2-4.5.4 1.3 1 2 1.9 2.3C10 8.500 10.3 5.5 12 3z', plume: 'M20 4c-6 0-12 3-12 10v2h2c7 0 10-6 10-12zM4 20l9-9', non: 'M12 21a9 9 0 100-18 9 9 0 000 18zM5.700 5.700l12.6 12.6', bulle: 'M4 5h16v11H11l-5 4v-4H4z', liste: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7', cam: 'M3 8h4l2-3h6l2 3h4v11H3zM12 16a3 3 0 100-6 3 3 0 000 6z', med: 'M8 3l4 6 4-6M12 21a6 6 0 100-12 6 6 0 000 12z', coeur: 'M12 20S3 14.5 3 8.8A4.7 4.7 0 0112 7a4.7 4.7 0 019 1.8C21 14.5 12 20 12 20z'
}).map(([k, d]) => [k, `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`]));

/* ================= Données ================= */
const D = { me: null, ath: {}, sea: {}, priv: {}, bravos: {}, com: {}, post: {}, duo: {}, recus: {}, pret: false, local: false, erreur: '' };
let db = null, assets = null; const abo = {}, files = {}, photosLoc = {};
const profil = () => D.priv.profil || {};
/* Séance à deux : le téléphone de A ne peut écrire que chez A. Les résultats de B sont donc déposés dans « duos/A », visibles
   aussitôt au nom de B, puis repris par l'app de B dans son propre carnet. « recus/B » liste ce qui est repris, pour que A efface son dépôt. */
const enAttente = u => Object.entries(D.duo).flatMap(([a, l]) => a === u ? [] : l.filter(d => d.pour === u && d.s && !D.recus[u]?.ids?.[d.id] && !(D.sea[u] || []).some(x => x.id === d.id)).map(d => ({ ...propreDuo(d.s), u, avec: a, id: d.id })));
const propreDuo = s => ({ ts: +s.ts || Date.now(), nom: String(s.nom || 'Séance à deux').slice(0, 60), src: String(s.src || ''), dur: Math.max(0, +s.dur || 0), ...(s.ech ? { ech: { nom: String(s.ech.nom), s: +s.ech.s || 0 } } : {}), ...(+s.f ? { f: +s.f } : {}), ...(s.hiit ? { hiit: Object.fromEntries(['w', 'r', 't', 'p'].map(k => [k, +s.hiit[k] || 0])) } : {}), exos: (s.exos || []).filter(x => EX[x.id]).map(x => ({ id: x.id, sets: (x.sets || []).map(q => ({ k: +q.k || 0, r: +q.r || 0, ...(+q.s ? { s: +q.s } : {}), ...(q.c === 'G' || q.c === 'D' ? { c: q.c } : {}) })) })), mot: '', photo: '' });
const seances = (u = D.me) => { const l = D.sea[u] || [], a = enAttente(u); return a.length ? tri([...l, ...a]) : l; };
const wks = () => Object.entries(D.priv).filter(([k]) => k.startsWith('wk_')).map(([id, w]) => ({ ...w, id })).sort((a, b) => (b.maj || 0) - (a.maj || 0));
const favs = () => (D.priv.favoris || {}).ids || [];
/* Une séance prête modifiée en s'entraînant garde sa version personnelle dans « mod_<id> ». */
const presets = () => PRESETS.map(p => { const m = D.priv['mod_' + p.id]; return m?.exos?.length ? { ...p, exos: m.exos.filter(x => EX[x.id]), modif: 1 } : p; });
const trouver = id => presets().find(p => p.id === id) || wks().find(w => w.id === id);
const tri = l => l.sort((a, b) => b.ts - a.ts);
const nom = u => (D.ath[u] || {}).pseudo || 'Athlète';
const chemin = { prof: () => 'athletes/' + D.me, sea: id => `seances/${D.me}/liste/${id}`, priv: id => `data/users/${D.me}/${id}`, bra: () => 'bravos/' + D.me, com: id => `commentaires/${D.me}/liste/${id}`, post: id => `posts/${D.me}/liste/${id}`, duo: id => `duos/${D.me}/liste/${id}`, recus: () => 'recus/' + D.me };
const posts = u => D.post[u] || [], element = (u, id) => seances(u).find(x => x.id === id) || posts(u).find(x => x.id === id); // séance ou message du fil
const coms = sid => Object.entries(D.com).flatMap(([u, l]) => l.filter(c => c.s === sid).map(c => ({ ...c, u }))).sort((a, b) => a.ts - b.ts);

function appliquer(p, v) { // mise à jour immédiate de l'écran
  const s = p.split('/');
  const pose = (o, k) => v ? o[k] = v : delete o[k];
  if (s[0] === 'athletes') pose(D.ath, s[1]); else if (s[0] === 'bravos') pose(D.bravos, s[1]); else if (s[0] === 'recus') pose(D.recus, s[1]); else if (s[0] === 'data') pose(D.priv, s[3]); else if (/^(commentaires|posts|duos)$/.test(s[0])) { const o = { posts: D.post, commentaires: D.com, duos: D.duo }[s[0]], l = (o[s[1]] || []).filter(x => x.id !== s[3]); if (v) l.push({ ...v, id: s[3] }); o[s[1]] = l; }
  else { const l = (D.sea[s[1]] || []).filter(x => x.id !== s[3]); if (v) l.push({ ...v, id: s[3] }); D.sea[s[1]] = tri(l); }
}
function ecrire(p, v) { // v null = suppression ; une écriture à la fois par document
  appliquer(p, v);
  if (D.local) { const m = ls.get('local') || {}; v ? m[p] = v : delete m[p]; ls.set('local', m); return Promise.resolve(true); }
  if (!db) return Promise.resolve(false);
  const f = async () => {
    for (let n = 0; n < 2; n++) try { v ? await db.doc(p).set(v) : await db.doc(p).delete(); D.erreur = ''; bandeau(); return true; }
    catch (e) {
      if (e?.code === 'unavailable' && !n) { await new Promise(r => setTimeout(r, 800 + Math.random() * 800)); continue; }
      D.erreur = e?.code === 'invalid_argument' ? 'Cet enregistrement a été refusé.' : e?.code === 'quota_exceeded' ? 'L’espace de stockage est plein : supprime d’anciennes séances ou photos.' : 'Enregistrement impossible pour l’instant. Vérifie ta connexion.';
      bandeau(); return false;
    }
  };
  return files[p] = (files[p] || Promise.resolve()).then(f);
}
/* Les séances finies attendent sur le téléphone tant que l'envoi n'est pas confirmé. */
async function envoyer() {
  if (!db && !D.local) return;
  for (const s of ls.get('attente') || []) { const { id, ...v } = s; if (v.u !== D.me) continue; if (await ecrire(v.pour ? chemin.duo(id) : chemin.sea(id), v)) ls.set('attente', (ls.get('attente') || []).filter(x => x.id !== id)); }
}
addEventListener('online', envoyer);
addEventListener('nuage', e => { const { ligne, sale } = e.detail, m = ligne ? '' : sale ? 'Hors connexion. Tes ajouts sont gardés ici et partiront au retour du réseau.' : 'Hors connexion.'; if (m !== (D.reseau || '')) { D.reseau = m; bandeau(); } });
const bandeau = () => { const m = D.erreur || D.reseau || (D.local ? 'Mode essai : rien n’est partagé, tout reste sur cet appareil.' : ''); $('#info').hidden = !m; $('#info').innerHTML = m ? `<p>${esc(m)}</p>` : ''; };

function suivre(u) {
  if (abo[u]) return;
  abo[u] = db.collection(`seances/${u}/liste`).orderBy('ts', 'desc').limit(1000).onSnapshot(q => {
    const l = q.docs.map(d => ({ ...d.data(), id: d.id }));
    if (u === D.me) for (const a of ls.get('attente') || []) if (a.u === u && !a.pour && !l.some(x => x.id === a.id)) l.push(a);
    D.sea[u] = tri(l); if (u === D.me) reprendreDuos(); rafraichir();
  }, () => { });
}
const aboPost = {};
function suivrePost(u) { if (!aboPost[u]) aboPost[u] = db.collection(`posts/${u}/liste`).orderBy('ts', 'desc').limit(300).onSnapshot(q => { D.post[u] = q.docs.map(d => ({ ...d.data(), id: d.id })); rafraichir(); }, () => { }); }
const aboCom = {};
function suivreCom(u) { if (!aboCom[u]) aboCom[u] = db.collection(`commentaires/${u}/liste`).orderBy('ts', 'desc').limit(1000).onSnapshot(q => { D.com[u] = q.docs.map(d => ({ ...d.data(), id: d.id })); rafraichir(); }, () => { }); }
const aboDuo = {};
function suivreDuo(u) { if (!aboDuo[u]) aboDuo[u] = db.collection(`duos/${u}/liste`).onSnapshot(q => { const l = q.docs.map(d => ({ ...d.data(), id: d.id })); if (u === D.me) for (const a of ls.get('attente') || []) if (a.u === u && a.pour && !l.some(x => x.id === a.id)) l.push(a); D.duo[u] = l; reprendreDuos(); rafraichir(); }, () => { }); }
/* Range dans mon carnet les séances que d'autres ont enregistrées pour moi, et efface mes dépôts déjà repris. */
function reprendreDuos() { clearTimeout(reprendreDuos.t); reprendreDuos.t = setTimeout(async () => {
  if (!db) return; if (!D.pret || reprendreDuos.on) return reprendreDuos(); reprendreDuos.on = 1;
  try {
    for (const { id, ...s } of enAttente(D.me)) {
      if (!await ecrire(chemin.sea(id), s)) break; // d'abord la séance, ensuite l'accusé
      const la = new Set(Object.values(D.duo).flat().map(d => d.id)), ids = Object.fromEntries(Object.keys(D.recus[D.me]?.ids || {}).filter(x => la.has(x)).map(x => [x, 1]));
      await ecrire(chemin.recus(), { ids: { ...ids, [id]: 1 } }); toast(`Séance à deux avec ${nom(s.avec)} ajoutée à ton carnet`); rafraichir();
    }
    for (const d of [...(D.duo[D.me] || [])]) if (D.recus[d.pour]?.ids?.[d.id]) await ecrire(chemin.duo(d.id), null);
  } finally { reprendreDuos.on = 0; }
}, 1500); }
async function demarrer() {
  const c = window.nuage; let user = null;
  if (c?.use) [db, user, assets] = await Promise.all(['db', 'user', 'assets'].map(n => c.use(n).catch(() => null)));
  if (db && user) D.me = await user.id().catch(() => null);
  if (!db || !D.me) {
    db = null; D.local = true; D.me = 'moi'; const m = ls.get('local') || {};
    for (const p in m) appliquer(p, m[p]);
    D.pret = true; bandeau(); return rendre();
  }
  let vu = 0; const t = setTimeout(() => { D.erreur = 'Le carnet met du temps à répondre. Vérifie ta connexion.'; bandeau(); }, 10000);
  const recu = q => { if (q.metadata.fromCache) return; if (++vu >= 2 && !D.pret) { clearTimeout(t); D.erreur = ''; bandeau(); D.pret = true; envoyer(); rendre(); } };
  const rate = () => { clearTimeout(t); D.erreur = 'Le carnet est inaccessible. Recharge la page pour réessayer.'; bandeau(); };
  suivre(D.me);
  let a1, p1;
  db.collection('athletes').onSnapshot(q => { D.ath = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); Object.keys(D.ath).forEach(u => { suivre(u); suivreCom(u); suivrePost(u); suivreDuo(u); }); if (!a1 && !q.metadata.fromCache) { a1 = 1; recu(q); } rafraichir(); }, rate);
  db.collection('data/users/' + D.me).onSnapshot(q => { D.priv = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); if (!p1 && !q.metadata.fromCache) { p1 = 1; recu(q); } rafraichir(); }, rate);
  db.collection('recus').onSnapshot(q => { D.recus = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); reprendreDuos(); rafraichir(); }, () => { });
  db.collection('bravos').onSnapshot(q => { D.bravos = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); rafraichir(); }, () => { });
}
async function photo(file) { // réduit puis envoie l'image
  const im = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
  if (assets) return (await assets.upload(b)).id;
  if (D.local) { const id = 'loc' + uid(); photosLoc[id] = URL.createObjectURL(b); return id; }
  throw 0;
}
const src = id => photosLoc[id] || (/^loc/.test(id) ? '' : nuage.image(id));

/* ================= Calculs ================= */
const vol = s => s.exos.reduce((t, x) => t + x.sets.reduce((a, r) => a + (EX[x.id]?.mode === 'temps' || EX[x.id]?.aide ? 0 : r.k * r.r * (EX[x.id]?.vf || 1)), 0), 0);
const demi = l => l.reduce((a, s) => a + (s.s ? Math.min(1, s.s / 40) : s.c ? .5 : 1), 0); // HIIT : 40 s d'effort = une série ; gauche + droite = une série
const nbs = s => Math.ceil(s.exos.reduce((t, x) => t + demi(x.sets), 0));
const nS = x => Math.ceil(demi(x.sets));
const rm1 = (k, r) => k > 0 && r > 0 && r <= 12 ? (r === 1 ? k : k * (1 + r / 30)) : 0;
function parMuscle(exos) { const m = {}; for (const x of exos) { const e = EX[x.id], n = Array.isArray(x.sets) ? demi(x.sets) : x.n; if (!e) continue; e.prim.forEach(k => m[k] = (m[k] || 0) + n); e.sec.forEach(k => m[k] = (m[k] || 0) + n * .5); } return m; }
const parGroupe = exos => { const t = ROUE.map(() => 0); for (const x of exos) { const e = EX[x.id]; if (e) ROUE.forEach(([, l], i) => t[i] += demi(x.sets) * (commun(e.prim, l) ? 1 : commun(e.sec, l) ? .5 : 0)); } return t; }; // un exercice compte une seule fois par branche
const norme = m => { const x = Math.max(1, ...Object.values(m)); return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v / x])); };
function fatigue() { const f = {}, now = Date.now(); for (const s of seances()) { const h = (now - s.ts) / 36e5; if (h > 72) break; const m = parMuscle(s.exos); for (const k in m) f[k] = (f[k] || 0) + m[k] * (1 - h / 72) / 6; } for (const k in f) f[k] = Math.min(1, f[k]); return f; }
function histo(id, u, avant = Infinity) { return seances(u).filter(s => s.ts < avant && !s.hiit).flatMap(s => s.exos.filter(x => x.id === id && x.sets.length).map(x => ({ ts: s.ts, sid: s.id, f: s.f || 1, sets: x.sets }))); }
function meilleur(h) { let k = 0, r = 0, m = 0; for (const x of h) for (const s of x.sets) { k = Math.max(k, s.k); r = Math.max(r, s.r); m = Math.max(m, rm1(s.k, s.r)); } return { k, r, m }; }
const txt = (id, s) => { const m = EX[id].mode; return s.s ? s.s + ' s' : m === 'temps' ? s.r + ' s' : EX[id].aide ? `aide ${nf(s.k, 2)} kg × ${s.r}` : m === 'corps' ? (s.k ? `+${nf(s.k, 2)} kg × ${s.r}` : s.r + ' reps') : `${nf(s.k, 2)} kg × ${s.r}`; };
const series = (id, l) => l.some(s => s.c) ? [['G', 'Gauche'], ['D', 'Droite']].map(([c, n]) => [n, l.filter(s => s.c === c)]).filter(x => x[1].length).map(([n, q]) => `${n} : ${q.map(s => txt(id, s)).join(', ')}`).join('<br>') : l.map(s => txt(id, s)).join(', ');
function ecart(id, l) { // déséquilibre entre les côtés, à nombre de séries égal
  const [g, d] = ['G', 'D'].map(c => l.filter(s => s.c === c)); if (!g.length || g.length !== d.length) return '';
  const lest = l.every(s => s.k > 0), t = q => q.reduce((a, s) => a + (lest ? s.k : 1) * s.r, 0), a = t(g), b = t(d), e = Math.round(Math.abs(a - b) / Math.max(1, Math.min(a, b)) * 100);
  return e >= 10 ? `${e} % de travail en plus à ${a > b ? 'gauche' : 'droite'}` : '';
}
const top1 = (id, sets) => [...sets].sort((a, b) => b.k - a.k || b.r - a.r)[0];
function records(s) { // [{ id, v, t }] : v = nouvelle marque, t = l'ancienne ; rien pour un premier essai
  return s.hiit ? [] : s.exos.filter(x => x.sets.length && EX[x.id]).flatMap(x => {
    const h = histo(x.id, s.u, s.ts); if (!h.length) return [];
    if (EX[x.id].aide) { const mn = l => Math.min(...l.flatMap(y => y.sets).map(y => y.k)), a = mn(h), b = mn([x]); return b < a ? [{ id: x.id, v: `aide ${nf(b, 2)} kg`, t: `aide ${nf(a, 2)} kg` }] : []; } const a = meilleur(h), b = meilleur([x]), m = EX[x.id].mode, u = m === 'temps' ? 's' : 'reps', reps = (l, k) => Math.max(0, ...l.flatMap(y => y.sets).filter(y => y.k === k).map(y => y.r));
    if (b.k > a.k) return [{ id: x.id, v: `${nf(b.k, 2)} kg`, t: a.k ? `${nf(a.k, 2)} kg` : 'sans charge' }];
    if (b.k && b.k === a.k) { const n = reps([x], b.k), v = reps(h, b.k); return n > v ? [{ id: x.id, v: `${nf(b.k, 2)} kg × ${n}`, t: `${v} reps` }] : []; }
    return !b.k && m !== 'kg' && b.r > reps(h, 0) && b.r >= a.r ? [{ id: x.id, v: `${b.r} ${u}`, t: `${a.r} ${u}` }] : [];
  }).map(x => ({ ...x, t: `${x.v}, contre ${x.t}`, avant: x.t }));
}
const effort = s => s.exos.reduce((a, x) => a + x.sets.reduce((b, q) => b + (q.s || 0), 0), 0), toursFaits = s => Math.max(0, ...s.exos.map(x => x.sets.length));
const resume = s => s.hiit ? `${duree(s.dur)}, HIIT ${s.hiit.w}/${s.hiit.r}, ${pl(toursFaits(s), 'tour')}` : `${duree(s.dur)}, ${pl(nbs(s), 'série')}`;
function lundi(t) { const d = new Date(minuit(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
function suite(u) { const w = new Set(seances(u).map(s => lundi(s.ts))); let t = lundi(Date.now()), n = 0; if (!w.has(t)) t = lundi(t - 3 * J); while (w.has(t)) { n++; t = lundi(t - 3 * J); } return n; }
/* Matériel : profil.outils = ids cochés (null = tout), profil.perso = outils créés { id, nom, eq, on } */
const ANCIEN = { barre: ['barre'], halteres: ['halteres'], banc: ['banc'], fixe: ['fixe'], poulie: ['poulie', 'tirage', 'rowing'], machine: ['paralleles', 'lombaire', 'pec', 'presse', 'legext', 'legcurl'], kettlebell: ['kettlebell'] };
const CARDIO = ['tapis', 'velo', 'rameur', 'elliptique', 'corde'];
const outils = () => { const p = profil(); return p.outils !== undefined ? p.outils : p.matos ? [...p.matos.flatMap(m => ANCIEN[m] || []), ...CARDIO] : null; };
const perso = () => profil().perso || [];
const ai = o => { const l = outils(); return !l || l.includes(o) || perso().some(p => p.on && p.eq === o); };
const dispo = e => e.mat.every(m => m.split('|').some(ai));
const sansRien = () => { const l = outils(); return !!l && l.every(o => CARDIO.includes(o)) && !perso().some(p => p.on && p.eq); };
/* Avis de l'athlète sur un exercice : d (-1 trop dur, 1 trop facile) donné à la séance ts, off (répétitions ajoutées aux prochaines séances), fav, non */
const avis = id => (D.priv.avis || {})[id] || {};
const majAvis = (id, o) => ecrire(chemin.priv('avis'), { ...(D.priv.avis || {}), [id]: { ...avis(id), ...o } });
const exclu = id => !!avis(id).non;
const pasK = (k, d) => Math.max(0, Math.round((d > 0 ? k + (k < 10 ? 1 : 2) : k > 10 ? Math.max(10, k - 2) : k - 1) * 100) / 100); // 1 kg jusqu'à 10 kg, 2 kg au-delà
const pasReps = e => e.mode === 'temps' ? 10 : e.reps <= 6 ? 1 : 2;
const decal = id => avis(id).off || 0;
const arrondi = k => { const p = k < 10 ? 1 : 2; return Math.max(0, Math.round(k / p) * p); };
const DIF = { facile: { t: 'Facile', n: -1, k: .9, r: .8, d: 'Une série de moins par exercice, charges allégées d’environ 10 %.' }, normal: { t: 'Normale', n: 0, k: 1, r: 1, d: 'Séries prévues, avec les charges de ta dernière fois.' }, difficile: { t: 'Difficile', n: 1, k: 1.05, r: 1.2, d: 'Une série de plus par exercice, charges augmentées d’environ 5 %.' } };
// nf, rf, kf, pf : séries, répétitions, charge, repos fixés à la main ; ils l'emportent sur la difficulté et le repos global
const repsRegle = (x, k, dc = decal(x.id)) => { if (x.rf) return { reps: x.reps, rs: undefined }; const f = v => Math.max(1, Math.round((v + dc) * k)); return { reps: f(x.rs ? x.rs[0] : x.reps), rs: x.rs && x.rs.map(f) }; };
const repsA = (x, i) => x.rs ? x.rs[Math.min(i, x.rs.length - 1)] : x.reps; // répétitions prévues à la série i
const repsTxt = x => { const l = Array.from({ length: x.n }, (_, i) => repsA(x, i)); return l.every(v => v === l[0]) ? l[0] : l.join('/'); };
const regler = (w, rep, dif) => w.exos.map(x => { const d = DIF[dif], m = EX[x.id].mode; return { ...x, n: x.nf ? x.n : d.n < 0 ? Math.max(Math.min(2, x.n), x.n - 1) : Math.min(12, x.n + d.n), o: x.rf ? 0 : decal(x.id), ...repsRegle(x, m === 'kg' ? 1 : d.r), duo: repsRegle(x, m === 'kg' ? 1 : d.r, 0), repos: x.pf ? x.repos : +rep || x.repos, f: x.kf ? 1 : d.k }; });
function nettoyer(w) { // remplace les exercices que l'athlète ne veut plus voir
  const l = [], ch = []; for (const x of w.exos) { if (!exclu(x.id)) { l.push(x); continue; } const y = remplacants(x.id, [...l, ...w.exos].map(z => z.id)).find(dispo); if (y) l.push(ligne(y.id, x.n)); ch.push([x.id, y?.id]); }
  return { ...w, exos: l, ch };
}
const commun = (a, b) => a.filter(m => b.includes(m)).length;
const proche = (a, b) => 3 * commun(a.prim, b.prim) + 2 * (a.prim[0] === b.prim[0]) + commun(a.sec, b.sec) * .5 + (a.poly === b.poly) * 1.5 + (a.mode === b.mode) * .5 + (!!a.uni === !!b.uni) * .3;
function remplacants(id, pris = []) { const e = EX[id]; return BASES.filter(x => x.id !== id && x.id !== EX[id].base && !exclu(x.id) && !pris.includes(x.id) && commun(x.prim, e.prim)).sort((a, b) => dispo(b) - dispo(a) || proche(b, e) + 1.5 * !!avis(b.id).fav - proche(a, e) - 1.5 * !!avis(a.id).fav); }
const ligne = (id, n = 3) => ({ id, n, reps: EX[id].reps, kg: null, repos: profil().repos || EX[id].repos });
function adapter(w) { const l = []; for (const x of w.exos) { if (dispo(EX[x.id])) { l.push({ ...x }); continue; } const r = remplacants(x.id, [...l, ...w.exos].map(y => y.id)).find(dispo); if (r) l.push({ ...ligne(r.id, x.n) }); } return { ...w, exos: l }; }
const ZONES = { auto: Object.keys(MUSCLES), haut: ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'traps'], bas: ['quads', 'fessiers', 'ischios', 'mollets', 'lombaires'], full: Object.keys(MUSCLES) };
function generer(zone, nb) {
  const f = fatigue(), pris = [], vus = {}, z = zone === 'sel' ? U.mus : ZONES[zone];
  while (pris.length < nb) {
    const c = BASES.filter(e => dispo(e) && !exclu(e.id) && !pris.includes(e) && z.includes(e.prim[0])).map(e => [e, -4 * Math.max(...e.prim.map(m => zone === 'sel' ? 0 : zone === 'full' ? (f[m] || 0) / 2 : f[m] || 0)) - 1.6 * e.prim.reduce((a, m) => a + (vus[m] || 0), 0) + (pris.length < nb / 2 ? e.poly * 1.5 : 0) - (['mollets', 'avant', 'lombaires'].includes(e.prim[0]) && pris.length < 3 ? 2 : 0) - (e.mat.length || sansRien() ? 0 : 1) + (avis(e.id).fav ? 1.2 : 0) + Math.random() * .9]).sort((a, b) => b[1] - a[1])[0];
    if (!c) break; pris.push(c[0]); c[0].prim.forEach(m => vus[m] = (vus[m] || 0) + 1);
  }
  pris.sort((a, b) => b.poly - a.poly);
  return { nom: { auto: 'Séance du jour', haut: 'Haut du corps', bas: 'Bas du corps', full: 'Corps entier', sel: U.mus.slice(0, 2).map(m => MUSCLES[m]).join(' et ') + (U.mus.length > 2 ? '…' : '') }[zone], exos: pris.map(e => ligne(e.id, e.poly && pris.length < 7 ? 4 : 3)) };
}
const tSerie = x => (EX[x.id].uni ? 90 : 45) + x.repos * .85, tTotal = l => l.reduce((t, x) => t + x.n * tSerie(x), 0);
const estime = w => Math.round(tTotal(w.exos) / 300) * 5 || 5;
/* Même durée avec un autre repos : on ajuste d'abord les séries, puis le nombre d'exercices. Les réglages faits à la main ne bougent pas. */
function tenir(base, repos, cible) {
  const l = base.map(x => ({ ...x, repos: x.pf ? x.repos : repos })), n0 = new Map(l.map(x => [x, x.n]));
  if (tTotal(l) < cible) {
    const series = de => { for (;;) { const c = l.filter(x => !x.nf && x.n < Math.min(6, (n0.get(x) ?? x.n) + de)).sort((a, b) => a.n - n0.get(a) - b.n + n0.get(b) || a.n - b.n)[0]; if (!c || cible - tTotal(l) < tSerie(c) / 2) break; c.n++; } };
    series(1);
    const m = {}; base.forEach(x => EX[x.id].prim.forEach(k => m[k] = (m[k] || 0) + x.n));
    while (l.length < base.length + 2) { // encore du temps : un exercice de plus pour les mêmes muscles
      const e = BASES.filter(e => dispo(e) && !exclu(e.id) && m[e.prim[0]] && !l.some(x => x.id === e.id)).sort((a, b) => m[b.prim[0]] - m[a.prim[0]] || a.poly - b.poly || !!b.mat.length - !!a.mat.length)[0];
      if (!e) break; const x = { ...ligne(e.id), repos, plus: 1 }, k = Math.round((cible - tTotal(l)) / tSerie(x)); if (k < 2) break; x.n = Math.min(4, k); l.push(x); e.prim.forEach(p => m[p] = (m[p] || 1) / 3);
    }
    series(2);
  } else {
    for (;;) { const c = l.filter(x => !x.nf && x.n > 2).sort((a, b) => b.n - a.n || l.indexOf(b) - l.indexOf(a))[0]; if (!c || tTotal(l) - cible < tSerie(c) / 2) break; c.n--; }
    while (l.length > 2) { const c = [...l].reverse().find(x => !x.nf && !x.rf && !x.kf && !x.pf); if (!c || tTotal(l) - cible < c.n * tSerie(c) / 2) break; l.splice(l.indexOf(c), 1); }
  }
  return l;
}
function changerRepos(v) { // v en secondes, 0 = comme prévu
  const { w } = feuille; if (!w.base || JSON.stringify(w.exos) !== w.sig) { w.base = copie(w.exos); w.cible = tTotal(w.exos); }
  feuille.rep = v; w.exos = v ? tenir(w.base, v, w.cible) : copie(w.base); w.sig = JSON.stringify(w.exos);
}
function bilanRepos(w) { // ce que le changement de repos a modifié
  if (!w.base || JSON.stringify(w.exos) !== w.sig) return ''; const ids = l => l.map(x => x.id), a = ids(w.base), b = ids(w.exos), plus = b.filter(x => !a.includes(x)), moins = a.filter(x => !b.includes(x)), d = w.exos.filter(x => a.includes(x.id)).reduce((t, x) => t + x.n - w.base.find(y => y.id === x.id).n, 0), n = l => l.map(x => EX[x].nom.toLowerCase()).join(', ');
  return `Durée gardée${d ? ` : ${pl(Math.abs(d), 'série')} ${d > 0 ? 'de plus' : 'de moins'}` : ''}${plus.length ? `${d ? ', et en plus ' : ' : en plus '}${n(plus)}` : ''}${moins.length ? `${d ? ', et sans ' : ' : sans '}${n(moins)}` : ''}.`;
}

/* ================= État de l'écran ================= */
const TABS = [['accueil', 'Accueil', 'home'], ['entrainement', 'Entraînement', 'halt'], ['suivi', 'Suivi', 'graph'], ['profil', 'Profil', 'moi']];
const U = { tab: 'accueil', liste: 'mus', zone: 'auto', nb: 6, per: 30, qui: '', recherche: '', filtre: '', tousExos: false, mat: false, det: '', compo: false, mus: [], toutes: false, mois: 0, pdc: false, favs: false, limite: 15 };
let feuille = null, sess = ls.get('seance'), recap = null, plein = false, dern = '';
const av = (u, g) => { const a = D.ath[u] || {}; return a.photo && src(a.photo) ? `<img class="av ${g || ''}" src="${esc(src(a.photo))}" alt="">` : `<span class="av ${g || ''}" aria-hidden="true">${esc(nom(u)[0].toUpperCase())}</span>`; };
const btn = (a, t, c = '', v = '', x = '') => `<button class="${c}" data-a="${a}" data-v="${esc(v)}" ${x}>${t}</button>`;
const segm = (a, cur, l) => `<div class="seg">${l.map(([v, t]) => btn(a, t, '', v, `aria-pressed="${v == cur}"`)).join('')}</div>`;
const stat = l => `<div class="st">${l.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</div>`;
const pl = (n, s, p) => `${n} ${n > 1 ? p || s + 's' : s}`;

/* ================= Thème et disposition ================= */
const mesThemes = () => Object.entries(D.priv).filter(([k]) => k.startsWith('th_')).map(([id, t]) => ({ id, t })).sort((a, b) => a.t.maj - b.t.maj);
const cleTheme = () => profil().theme || '';
const themeBrut = k => k.startsWith('pre:') ? PRE[k.slice(4)] : D.priv[k];
let Th = { plan: sain() }, signe = '';
function theme() { // n'agit que si le thème a changé
  const k = cleTheme(), b = k && themeBrut(k), sg = b ? k + (b.maj || '') : ''; if (sg === signe) return; signe = sg;
  Th = b ? propre(b) : { plan: sain() }; const st = $('#theme');
  st.textContent = b ? cssTheme(Th, { R: ':root', bouton: '.b.r', titres: 'h1,h2,h3,b.n,.chrono,.st b', ecran: 'body::before' }) + '.b:not(.r),.seg{color:var(--secc)}.seg [aria-pressed=true]{color:var(--ink)}.band .seg{color:var(--ink)}.band .b:not(.r){background:var(--sec);color:var(--ink)}.band .seg [aria-pressed=true],.band .lie{background:var(--ink);color:var(--band)}' + (Th.animations === 'aucune' ? '*,*::before,*::after{animation:none!important;transition:none!important}.bravo{display:none}' : Th.animations === 'dynamiques' ? '.v{animation-duration:.5s;animation-timing-function:cubic-bezier(.2,1.5,.4,1)}.v article,.v .li>li{animation:monte .45s cubic-bezier(.2,1.4,.4,1) both}.b:active{transform:scale(.92)}' : '') : '';
  document.body.classList.toggle('art', !!Th.art?.ecran); document.body.classList.toggle('haut', Th.onglets === 'en haut'); if (b) { police(Th.titres); police(Th.texte); }
}
const LIGNE = ['auteur', 'resume', 'muscles', 'mot']; // éléments répétés pour chaque séance du fil
const unBloc = (e, b, h) => b.v && h ? `<div style="${placeBloc(b)}"><div style="${styleBloc(e, b)}">${h}</div></div>` : '';
function disposer(e, H, cls = '', st = '') { // H : contenu de chaque bloc
  const l = Th.plan[e], k = l.findIndex(b => b.id === 'limite'); let fil = 0;
  const f = b => { if (e === 'accueil' && LIGNE.includes(b.id)) { if (fil || !H.articles) return ''; fil = 1; return `<div style="grid-column:span 12">${H.articles}</div>`; } return unBloc(e, b, H[b.id]); };
  return `<div class="band gd ${cls}">${H.barre ? `<div style="grid-column:span 12">${H.barre}</div>` : ''}${l.slice(0, k).map(f).join('')}</div><div class="s gd" style="${st}">${l.slice(k + 1).map(f).join('')}${H.apres ? `<div style="grid-column:span 12">${H.apres}</div>` : ''}</div>`;
}

const entre = (a, b) => seances().filter(s => s.ts >= a && s.ts < b);
const court = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const duJour = t => { const d = new Date(t); return entre(t, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()).reverse(); };
/* Période affichée, p = nombre de périodes en arrière : 7 jours glissants, un mois ou une année civile.
   c = fin de la partie déjà écoulée, pour comparer la période en cours à la précédente au même stade. */
function periode(p) {
  const n = new Date(), jour = k => new Date(n.getFullYear(), n.getMonth(), n.getDate() + k).getTime(), [a, b] = U.per === 7 ? [jour(7 * p - 6), jour(7 * p + 1)] : U.per === 30 ? [0, 1].map(k => new Date(n.getFullYear(), n.getMonth() + p + k, 1).getTime()) : [0, 1].map(k => new Date(n.getFullYear() + p + k, 0, 1).getTime());
  return { a, b, c: Math.min(b, jour(1)) };
}
function calPage(p) { // une page du calendrier ; les trois vues ont la même hauteur
  const { a, b } = periode(p), d = new Date(a);
  if (U.per === 365) return { titre: String(d.getFullYear()), corps: annee(Array.from({ length: 12 }, (_, i) => { const m = k => new Date(d.getFullYear(), k, 1).getTime(); return { t: m(i), n: entre(m(i), m(i + 1)).length }; })) };
  const l = []; for (let t = a; t < b;) { const x = new Date(t), f = new Date(x.getFullYear(), x.getMonth(), x.getDate() + 1).getTime(), q = entre(t, f); l.push({ t, n: q.length, d: q.reduce((y, s) => y + s.dur, 0) }); t = f; }
  const j = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return U.per === 7 ? { titre: `${j(a)} – ${j(l.at(-1).t)}`, corps: semaine(l, court) } : { titre: maj1(d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })), corps: calendrier(l) };
}
function calVu() { // la page affichée entre ses deux voisines, pour les faire glisser au doigt
  const p = U.mois, c = calPage(p), cote = k => `<div aria-hidden="true" inert>${k > 0 ? '' : calPage(k).corps}</div>`;
  return `<div class="row sp calt">${btn('mois', I.left, 'ib', -1, 'aria-label="Période précédente"')}<h3 style="white-space:nowrap" aria-live="polite">${c.titre}</h3>${btn('mois', I.right, 'ib', 1, `aria-label="Période suivante" ${p ? '' : 'disabled style="opacity:.25"'}`)}</div><div class="fen"><div class="piste">${cote(p - 1)}<div>${c.corps}</div>${cote(p + 1)}</div></div>`;
}
let gc = null, glisse = 0; // glissement du calendrier
function tourner(sens) { // -1 : période précédente, 1 : suivante, 0 : retour en place
  const e = $('.piste'); if (sens > 0 && !U.mois) sens = 0; if (!e) return;
  e.style.transition = 'transform .24s cubic-bezier(.2,.8,.3,1)'; e.style.transform = `translateX(${-(1 + sens) * 100 / 3}%)`; glisse = 1;
  setTimeout(() => { glisse = 0; if (sens) { U.mois += sens; rendre(); } else e.style.transition = ''; }, calme.matches ? 0 : 240);
}
document.addEventListener('pointerdown', e => { const f = e.target.closest('.fen'); if (f && !glisse && e.isPrimary) gc = { f, e: f.firstElementChild, x: e.clientX, y: e.clientY, t: Date.now(), d: 0, on: 0 }; });
document.addEventListener('pointermove', e => {
  if (!gc) return; const d = e.clientX - gc.x;
  if (!gc.on) { if (Math.abs(e.clientY - gc.y) > 12 && Math.abs(d) < 12) { gc = null; return; } if (Math.abs(d) < 8) return; gc.on = 1; gc.x += Math.sign(d) * 8; try { gc.f.setPointerCapture(e.pointerId); } catch { } }
  gc.d = (e.clientX - gc.x) / (parseFloat(getComputedStyle(gc.f).getPropertyValue('--z')) || 1); if (gc.d < 0 && !U.mois) gc.d *= .25; gc.e.style.transition = 'none'; gc.e.style.transform = `translateX(calc(-33.3333% + ${gc.d}px))`;
});
let clicMort = 0;
const lacher = e => { if (!gc) return; const g = gc; gc = null; if (!g.on) return; clicMort = Date.now() + 80; const vite = Math.abs(g.d) > 24 && Date.now() - g.t < 300; tourner(e.type !== 'pointercancel' && (vite || Math.abs(g.d) > g.f.clientWidth * .28) ? (g.d > 0 ? -1 : 1) : 0); };
document.addEventListener('pointerup', lacher); document.addEventListener('pointercancel', lacher);
document.addEventListener('click', e => { if (Date.now() < clicMort) { e.stopPropagation(); e.preventDefault(); } }, true);
/* ================= Écrans ================= */
const V = {
  accueil() {
    const mien = seances(), cette = mien.filter(s => s.ts > Date.now() - 7 * J), f = norme(parMuscle(cette.flatMap(s => s.exos)));
    const autres = Object.keys(D.ath), tout = tri(autres.filter(u => !U.qui || U.qui === u).flatMap(u => [...seances(u).filter(s => !s.imp).map(s => ({ ...s, u })), ...posts(u).map(p => ({ ...p, u, msg: 1 }))]));
    return disposer('accueil', {
      titre: `<h1>Salut ${esc(nom(D.me))}</h1>`, avatar: btn('tab', av(D.me), '', 'profil', 'aria-label="Mon profil"'), carte: carte(f),
      compteur: `<p class="n" style="white-space:nowrap"><b class="n" style="font-size:40px">${cette.length}</b> <span style="font-size:18px">${cette.length > 1 ? 'séances' : 'séance'}</span></p><p class="mut">/7 jours</p>`,
      demarrer: btn(sess ? 'reprendre' : 'tab', sess ? 'Reprendre la séance' : I.play + 'Démarrer une séance', 'b r l', 'entrainement'),
      fil: `<div class="row sp"><h2>Fil</h2>${btn('ecrire', I.edit + 'Publier', 'b')}</div>${autres.length > 1 ? `<div class="chips" style="margin-top:12px">${btn('qui', 'Tous', 'c', '', `aria-pressed="${!U.qui}"`)}${autres.map(u => btn('qui', esc(nom(u)), 'c', u, `aria-pressed="${U.qui === u}"`)).join('')}</div>` : ''}`,
      articles: tout.slice(0, U.limite).map(x => x.msg ? cartePost(x) : carteSeance(x)).join('') || '<p class="mut" style="padding:14px 0">Le fil est vide. Vos séances terminées et vos messages s’afficheront ici.</p>',
      apres: tout.length > U.limite ? btn('plus', 'Voir la suite', 'b l', '', 'style="margin-top:16px"') : ''
    });
  },
  entrainement() {
    const l = outils(), n = Object.keys(MATOS).length, on = (l ? l.length : n) + perso().filter(p => p.on).length, tot = n + perso().length, chev = o => `<span class="chev${o ? ' ouv' : ''}">${I.down}</span>`;
    const ani = k => U.ani === k ? ' neuf' : '', panneau = () => `<div class="pan${ani('mat')}"><div class="row">${btn('mattout', 'Tout cocher', 'c', 1)}${btn('mattout', 'Tout décocher', 'c', '')}</div>${OUTILS.map(([g, q], i) => { const k = q.filter(([x]) => !l || l.includes(x)).length, o = U.det === String(i); return `<div class="grp"><div class="row">${btn('matgr', I.ok, 'coche' + (k === q.length ? ' oui' : k ? ' demi' : ''), i, `aria-label="${g} : tout cocher ou décocher" aria-pressed="${k === q.length ? 'true' : k ? 'mixed' : 'false'}"`)}${btn('matdet', `<b class="g1">${g}</b><span class="mut pt">${k} sur ${q.length}</span>${chev(o)}`, 'row g1', i, `aria-expanded="${o}"`)}</div>${o ? `<div class="chips">${q.map(([x, t]) => btn('mat', t, 'c', x, `aria-pressed="${!l || l.includes(x)}"`)).join('')}</div>` : ''}</div>`; }).join('')}
      <div class="grp"><div class="row">${btn('matdet', `<b class="g1">Mes outils</b><span class="mut pt">${perso().length || 'aucun'}</span>${chev(U.det === 'perso')}`, 'row g1', 'perso', `aria-expanded="${U.det === 'perso'}"`)}</div>${U.det === 'perso' ? `${perso().map(p => `<div class="row" style="padding:4px 0">${btn('outon', I.ok, 'coche' + (p.on ? ' oui' : ''), p.id, `aria-label="${esc(p.nom)}" aria-pressed="${!!p.on}"`)}<span class="g1">${esc(p.nom)}${MATOS[p.eq] ? `<br><span class="mut pt">comme : ${MATOS[p.eq].toLowerCase()}</span>` : ''}</span>${btn('outsup', I.bin, 'ib', p.id, `aria-label="Supprimer ${esc(p.nom)}"`)}</div>`).join('')}<div class="chips">${btn('outil', I.plus + 'Créer un outil', 'c row')}</div>` : ''}</div></div>`;
    const ex = ECHAUFFEMENTS.find(x => x.id === monEch().id);
    // séances qui travaillent la sélection : d'abord celles qui couvrent le plus de muscles choisis, puis les plus ciblées
    const note = w => { const m = parMuscle(w.exos), t = Object.values(m).reduce((a, b) => a + b, 0), pr = new Set(w.exos.flatMap(x => EX[x.id].prim)); return [U.mus.filter(k => pr.has(k)).length, U.mus.reduce((a, k) => a + (m[k] || 0), 0) / t]; };
    const tout = [...wks(), ...presets()], choix = U.liste === 'hiit' ? [] : U.liste === 'moi' ? wks() : U.liste === 'fav' ? favs().map(trouver).filter(Boolean) : U.mus.length ? tout.map(w => [w, note(w)]).filter(x => x[1][0]).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]).slice(0, U.toutes ? 99 : 4).map(x => x[0]) : U.toutes ? tout : [];
    const ligneW = w => `<li class="row">${btn('voir', `${carte(norme(parMuscle(w.exos)), 'p')}<span class="g1"><h3>${esc(w.nom)}</h3><span class="mut pt">${pl(w.exos.length, 'exercice')}, ${estime(w)} min</span></span>`, 'it g1', w.id)}${btn('fav', I.star, 'ib ' + (favs().includes(w.id) ? 'on' : ''), w.id, `aria-label="Favori" aria-pressed="${favs().includes(w.id)}"`)}</li>`;
    return `<div class="band col"><h1>Entraînement</h1>
      <div>${btn('matouv', `${I.halt}<span class="g1">Matériel</span><span class="mut pt">${on === tot ? 'tout' : on ? `${on} sur ${tot}` : 'aucun'}</span>${chev(U.mat)}`, 'b l dep', '', `aria-expanded="${U.mat}"`)}${U.mat ? panneau() : ''}</div>
      ${btn('ech', `${carte(ex?.muscles || {}, 'p')}<span class="g1"><h2>Échauffement</h2><span class="mut">${libEch()}</span></span>${I.edit}`, 'row ech')}</div>
      <div class="s"><div class="row sp"><h2>Séance</h2>${btn('neuf', I.plus + 'Créer', 'b')}</div>
      <div style="margin-top:14px">${segm('liste', U.liste, [['mus', 'Par muscle'], ['moi', 'Les miennes'], ['fav', 'Favoris'], ['hiit', 'HIIT']])}</div>${U.liste === 'hiit' ? listeHiit() : ''}
      ${U.liste === 'mus' ? `<p class="mut" style="text-align:center;margin-top:14px" aria-live="polite">${U.mus.length ? U.mus.map(m => MUSCLES[m]).join(', ') : 'Touche les muscles que tu veux travailler'}</p>${carteChoix(U.mus)}${U.mus.length ? `<div class="row" style="justify-content:center;margin-top:6px">${btn('musz', 'Effacer la sélection', 'c')}</div>` : ''}` : ''}
      ${choix.length ? `<ul class="li">${choix.map(ligneW).join('')}</ul>` : U.liste !== 'mus' && U.liste !== 'hiit' ? `<p class="mut" style="padding:18px 0">${U.liste === 'moi' ? 'Tes séances gardées apparaîtront ici.' : 'Touche l’étoile d’une séance pour la garder ici.'}</p>` : ''}
      ${U.liste === 'mus' && U.mus.length ? btn('gen', 'Proposer une séance pour ces muscles', 'b r l', '', 'style="margin-top:16px"') : ''}
      ${U.liste === 'mus' ? btn('toutes', U.toutes ? 'Réduire la liste' : `Voir toutes les séances${U.mus.length ? ' pour ces muscles' : ''}`, 'lien') : ''}${btn('apres', 'Saisir une séance déjà faite', 'lien')}${btn('biblio', `Parcourir les ${EXOS.length} exercices`, 'lien')}</div>`;
  },
  suivi() {
    const P = periode(U.mois), Q = periode(U.mois - 1), l = entre(P.a, P.b), m = parMuscle(l.flatMap(s => s.exos)), mx = Math.max(1, ...Object.values(m)), prec = entre(Q.a, Math.min(Q.b, Q.a + P.c - P.a));
    const ids = [...new Set(seances().filter(s => !s.hiit).flatMap(s => s.exos.filter(x => x.sets.length).map(x => x.id)))].filter(i => EX[i]), nbF = Object.fromEntries(ids.map(i => [i, histo(i).length])), trex = ls.get('trex') || 'nb';
    if (trex === 'nb') ids.sort((a, b) => nbF[b] - nbF[a]); // à égalité, le plus récent d'abord (ordre d'origine)
    const plein = seances().length;
    return disposer('suivi', {
      titre: '<h1>Suivi</h1>', periode: segm('per', U.per, [[7, '7 jours'], [30, 'Mois'], [365, 'Année']]), chiffres: `<div class="tri3 lie" style="--p:${{ 7: 16.7, 30: 50, 365: 83.3 }[U.per]}%">${(() => {
        const t = q => q.reduce((a, s) => a + s.dur, 0), k = q => q.reduce((a, s) => a + vol(s), 0), e = (a, b, f, seuil) => !prec.length ? '&nbsp;' : Math.abs(a - b) < seuil ? '=' : (a > b ? '+' : '−') + f(Math.abs(a - b)); // écart avec la période précédente de même durée
        return [[l.length, l.length > 1 ? 'séances' : 'séance', e(l.length, prec.length, String, 1)], [l.length ? duree(t(l)) : '0 min', 'd’entraînement', e(t(l), t(prec), duree, 60)], [tonnes(k(l)), 'soulevés', e(k(l), k(prec), tonnes, 1)]];
      })().map(([a, b, c]) => `<div><b class="n">${a}</b><span class="mut pt">${b}</span><small${prec.length ? ` aria-label="${c === '=' ? 'identique à' : c + ' par rapport à'} la période précédente"` : ''}>${c}</small></div>`).join('')}</div>`,
      photos: `<h2>Photos de suivi</h2><p class="mut pt">${maj1(nomMois(moisIci()))}, visibles par toi seul.</p><div class="poses">${POSES.map(([k, n]) => { const m = moisIci(), ok = corpsIdx()[m]?.[k], u = ok ? vuePhoto(m, k) : ''; return btn('pose', `<span class="mini3">${u ? `<img src="${u}" alt="">` : ok ? '' : I.cam}</span><span>${n}</span>`, '', k, `aria-label="${n}, ${ok ? 'photo du mois faite' : 'photo du mois à faire'}"`); }).join('')}</div>`,
      calendrier: calVu(),
      barres: plein ? `<h2>Séries par groupe musculaire</h2>${roue(parGroupe(l.flatMap(s => s.exos)), parGroupe(prec.flatMap(s => s.exos)))}<p class="mut pt">${prec.length ? `En pointillés, ${{ 7: 'les 7 jours', 30: 'le mois', 365: 'l’année' }[U.per]} d’avant${U.mois || U.per === 7 ? '' : ', au même stade'}. ` : ''}Un muscle secondaire compte pour une demi-série.</p><details><summary style="min-height:44px;display:flex;align-items:center;font-weight:600;cursor:pointer">Détail muscle par muscle</summary>${Object.keys(MUSCLES).sort((a, b) => (m[b] || 0) - (m[a] || 0)).map(k => `<div class="bar"><span>${MUSCLES[k]}</span><i style="width:${(m[k] || 0) / mx * 100}%"></i><em>${nf(m[k] || 0)}</em></div>`).join('')}</details>` : '',
      exercices: plein ? `<h2>Exercices</h2><div style="margin:10px 0 4px">${segm('trex', trex, [['nb', 'Les plus faits'], ['rec', 'Récents']])}</div><ul class="li">${ids.map(i => { const h = histo(i), b = meilleur(h); return `<li>${btn('perf', `${schema(i)}<span class="g1"><h3>${EX[i].nom}</h3><span class="mut pt">Fait ${h.length} fois<br>Dernière : ${txt(i, top1(i, h[0].sets))}</span></span><span style="text-align:right"><b class="n" style="font-size:24px">${b.k ? nf(b.k, 2) + ' kg' : b.r + (EX[i].mode === 'temps' ? ' s' : ' reps')}</b><br><span class="mut pt">record</span></span>`, 'it', i)}</li>`; }).join('')}</ul>` : '',
      apres: plein ? `<div class="row sp" style="margin-top:26px"><h2>Historique</h2>${btn('apres', I.plus + 'Ajouter', 'b')}</div><ul class="li">${seances().slice(0, 60).map(s => `<li>${btn('detail', `<span class="g1"><h3>${esc(s.nom)}</h3><span class="mut pt">${quand(s.ts)}</span></span><span class="mut pt" style="text-align:right">${duree(s.dur)}<br>${s.hiit ? 'HIIT' : tonnes(vol(s))}</span>${I.right}`, 'it', D.me + '/' + s.id)}</li>`).join('')}</ul>` : `<h2>Rien à suivre pour l’instant</h2><p class="mut" style="margin:8px 0 16px">Termine une séance : records, charges et répartition par muscle se rempliront tout seuls.</p>${btn('tab', 'Choisir une séance', 'b r', 'entrainement')}`
    });
  },
  profil() {
    const p = profil(), a = D.ath[D.me] || {}, pes = p.pesees || [];
    return `<div class="band">${enTete(D.me)}<div class="row" style="margin-top:16px">${btn('fiche', I.edit + 'Modifier ma fiche', 'b')}${btn('compte', 'Mon compte', 'b')}</div>${nuage.aSauver() ? '<p class="pt" style="margin-top:10px">Ta dernière sauvegarde a plus d’un mois. Tu peux en refaire une dans Mon compte.</p>' : ''}</div>
      <div class="s"><h2>Poids de corps</h2>${pes.length > 1 ? courbe(pes.map(x => [x.d, x.k]), 'kg') : ''}<form class="row" data-f="pesee" style="margin-top:12px"><input id="pesee" name="k" inputmode="decimal" placeholder="Poids du jour, en kg" aria-label="Poids du jour en kilos">${btn('', 'Ajouter', 'b', '', 'type="submit"')}</form>${pes.length ? `<p class="mut pt" style="margin-top:8px">Dernière pesée : ${nf(pes.at(-1).k)} kg, ${quand(pes.at(-1).d).split(',')[0].toLowerCase()}. ${btn('depese', 'Annuler cette pesée', 'pt', '', 'style="text-decoration:underline;min-height:32px"')}</p>` : ''}<p class="mut pt" style="margin-top:8px">${p.visible ? 'Taille et dernier poids visibles par les autres athlètes.' : 'Taille et poids visibles par toi seul.'}</p></div>
      <div class="s"><div class="row sp"><h2>Mensurations</h2>${btn('mens', I.plus + (mens().length ? 'Mesurer' : 'Ajouter'), 'b')}</div>${mensTxt()}</div>
      <div class="s"><h2>Mon thème</h2><p class="mut pt">Il ne change que ton affichage, pas celui des autres.</p><div class="chips" style="margin-top:12px">${[['', PRE[0]], ...PRE.slice(1).map((t, i) => ['pre:' + (i + 1), t]), ...mesThemes().map(x => [x.id, x.t])].map(([k, t]) => btn('theme', `<i class="pas3" style="--x:${hx(t.clair?.bandeau) ? t.clair.bandeau : '#ccc'};--y:${hx(t.clair?.accent) ? t.clair.accent : '#888'}"></i>${esc(t.nom)}`, 'c row', k, `aria-pressed="${k === cleTheme()}"`)).join('')}</div>
      <div class="row" style="margin-top:12px;flex-wrap:wrap">${btn('atelier', I.edit + (cleTheme().startsWith('th_') ? 'Modifier ce thème' : 'Créer mon thème'), 'b')}${btn('colleth', 'Coller un modèle', 'b')}${cleTheme().startsWith('th_') ? btn('supth', I.bin, 'b', cleTheme(), 'aria-label="Supprimer ce thème"') : ''}</div></div>
      <div class="s"><h2>Réglages de séance</h2><div class="col" style="margin-top:12px">${btn('matprof', I.halt + 'Mon matériel', 'b')}<label>Repos entre les séries<select id="repos-def" data-c="repos">${[['', 'Selon l’exercice'], [45, '45 s'], [60, '1 min'], [90, '1 min 30'], [120, '2 min'], [180, '3 min']].map(([v, t]) => `<option value="${v}" ${v == (p.repos || '') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="ck"><input type="checkbox" id="son" data-c="son" ${p.muet ? '' : 'checked'}>Bip à la fin du repos</label></div></div>
      ${EXOS.some(e => exclu(e.id)) ? `<div class="s"><h2>Exercices exclus</h2><ul class="li">${EXOS.filter(e => exclu(e.id)).map(e => `<li class="row sp" style="padding:8px 0"><span>${e.nom}</span>${btn('nonex', 'Remettre', 'b', e.id)}</li>`).join('')}</ul></div>` : ''}
      ${Object.keys(D.ath).length > 1 ? `<div class="s"><h2>Les autres athlètes</h2><ul class="li">${Object.keys(D.ath).filter(u => u !== D.me).map(u => `<li>${btn('athlete', `${av(u)}<span class="g1"><h3>${esc(nom(u))}</h3><span class="mut pt">${pl(seances(u).length, 'séance')}</span></span>${I.right}`, 'it', u)}</li>`).join('')}</ul></div>` : ''}`;
  }
};
function enTete(u) {
  const a = D.ath[u] || {}, p = u === D.me ? profil() : a, l = seances(u), n = l.length, kg = u === D.me ? (p.pesees || []).at(-1)?.k : a.poids;
  return `<div class="row">${av(u, 'g')}<div><h1>${esc(nom(u))}</h1>${a.objectif ? `<p class="mut">${esc(a.objectif)}</p>` : ''}</div></div>${a.bio ? `<p style="margin-top:12px">${esc(a.bio)}</p>` : ''}<div style="margin-top:18px">${stat([[n, n > 1 ? 'séances' : 'séance'], [suite(u), 'sem. d’affilée'], ...(p.taille ? [[nf(p.taille, 0) + ' cm', 'taille']] : []), ...(kg ? [[nf(kg) + ' kg', 'poids']] : [])])}</div>`;
}
function piedFil(s) {
  const b = Object.keys(D.bravos).filter(u => D.bravos[u][s.id]), moi = b.includes(D.me);
  return `<div class="row" style="margin-top:6px">${btn('bravo', `${I.coeur}`, 'ib ' + (moi ? 'on' : ''), s.id, `aria-label="Bravo" aria-pressed="${moi}" style="margin-left:-10px"`)}<span class="mut pt">${b.length ? 'Bravo de ' + b.map(u => esc(u === D.me ? 'toi' : nom(u))).join(', ') : 'Envoyer un bravo'}</span>${s.msg && s.u === D.me ? `<span class="g1"></span>${btn('ecrire', I.edit, 'ib', s.id, 'aria-label="Modifier mon message"')}${btn('suppost', I.bin, 'ib', s.id, 'aria-label="Supprimer mon message"')}` : ''}</div>${filCom(s)}`;
}
function cartePost(p) {
  return `<article><div class="row">${btn('athlete', av(p.u), '', p.u, `aria-label="Fiche de ${esc(nom(p.u))}"`)}<div><b>${esc(nom(p.u))}</b><p class="mut pt">${quand(p.ts)}</p></div></div>${p.t ? `<p style="margin-top:12px;white-space:pre-wrap;overflow-wrap:anywhere">${esc(p.t)}</p>` : ''}${p.photo && src(p.photo) ? `<img class="ph" style="margin-top:12px" src="${esc(src(p.photo))}" alt="Photo publiée par ${esc(nom(p.u))}" loading="lazy">` : ''}
    ${piedFil(p)}</article>`;
}
const avecTxt = s => s.avec ? `, avec ${esc(s.avec === D.me ? 'toi' : nom(s.avec))}` : '';
function carteSeance(s) {
  const r = records(s);
  const A = {
    auteur: `<div class="row">${btn('athlete', av(s.u), '', s.u, `aria-label="Fiche de ${esc(nom(s.u))}"`)}<div style="text-align:left"><b>${esc(nom(s.u))}</b><p class="mut pt">${quand(s.ts)}${avecTxt(s)}</p></div></div>`,
    resume: btn('detail', `<h2>${esc(s.nom)}</h2><span class="mut">${resume(s)}${vol(s) ? ', ' + tonnes(vol(s)) : ''}</span>`, 'pleine', s.u + '/' + s.id),
    muscles: btn('detail', carte(norme(parMuscle(s.exos))), 'pleine', s.u + '/' + s.id, 'aria-label="Détail de la séance"'), mot: s.mot ? `<p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(s.mot)}</p>` : ''
  };
  return `<article><div class="gd">${Th.plan.accueil.filter(x => LIGNE.includes(x.id)).map(x => unBloc('accueil', x, A[x.id])).join('')}</div>${r.length ? `<div class="recs"><b>${I.med}${r.length > 1 ? 'Nouveaux records' : 'Nouveau record'}</b>${r.map(x => `<div class="row sp"><span>${EX[x.id].nom}</span><span class="dr"><b class="n">${x.v}</b><small>avant : ${x.avant}</small></span></div>`).join('')}</div>` : ''}${s.photo && src(s.photo) ? `<img class="ph" style="margin-top:12px" src="${esc(src(s.photo))}" alt="Photo de la séance de ${esc(nom(s.u))}" loading="lazy">` : ''}
    ${piedFil(s)}</article>`;
}
const unCom = (c, eff) => `<div class="com">${btn('athlete', av(c.u), '', c.u, `aria-label="Fiche de ${esc(nom(c.u))}"`)}<div class="g1"><p><b>${esc(nom(c.u))}</b> <span class="mut pt">${quand(c.ts)}</span></p><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(c.t)}</p></div>${eff && c.u === D.me ? btn('comsup', I.bin, 'ib', c.id, 'aria-label="Supprimer mon commentaire"') : ''}</div>`;
function filCom(s) { const l = coms(s.id), k = s.u + '/' + s.id; return `${l.slice(-2).map(c => unCom(c)).join('')}${btn('coms', I.bulle + (l.length > 2 ? `Voir les ${l.length} commentaires` : l.length ? 'Répondre' : 'Commenter'), 'row pt', k, 'style="min-height:44px;color:var(--mut)"')}`; }
function courbe(pts, unite) { // pts : [temps, valeur]
  const l = [...pts].sort((a, b) => a[0] - b[0]), v = l.map(p => p[1]); let mn = Math.min(...v), mx = Math.max(...v); const m = (mx - mn) * .15 || mx * .05 || 1; const lo = mn - m, hi = mx + m, t0 = l[0][0], dt = l.at(-1)[0] - t0 || 1;
  const x = t => 46 + (t - t0) / dt * 278, y = k => 118 - (k - lo) / (hi - lo) * 104, P = l.map(([t, k]) => [R(l.length > 1 ? x(t) : 185), R(y(k))]), d = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return `<svg viewBox="0 0 340 146" style="width:100%;display:block;margin-top:10px" role="img" aria-label="Évolution de ${nf(v[0])} à ${nf(v.at(-1))} ${unite}"><g stroke="var(--line)">${[...new Set([mn, mx])].map(k => `<path d="M46 ${R(y(k))}H332"/>`).join('')}</g><g fill="var(--mut)" font-size="13" font-family="Barlow,sans-serif">${[...new Set([mn, mx])].map(k => `<text x="40" y="${R(y(k) + 4)}" text-anchor="end">${nf(k)}</text>`).join('')}<text x="46" y="142">${d(t0)}</text>${l.length > 1 ? `<text x="332" y="142" text-anchor="end">${d(l.at(-1)[0])}</text>` : ''}</g><polyline points="${P.join(' ')}" fill="none" stroke="var(--red)" stroke-width="2.5" stroke-linejoin="round"/>${P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${P.length > 30 ? 2 : 4}" fill="var(--red)"/>`).join('')}</svg>`;
}
const DISQ = [[25, 'light-dark(#c8281e,#d9453b)', 50], [20, 'light-dark(#1f56ad,#4a83dc)', 50], [15, 'light-dark(#e3b21a,#e3b21a)', 44], [10, 'light-dark(#2d8a4b,#46a868)', 38], [5, 'light-dark(#fff,#e8e8e8)', 30], [2.5, 'light-dark(#33333a,#707078)', 24], [1.25, 'light-dark(#9a9a9e,#a5a5ab)', 18]];
function disques(kg) { // disques à charger par côté, barre de 20 kg
  let r = (kg - 20) / 2; if (kg < 20) return ''; const l = []; for (const d of DISQ) while (r >= d[0] - 1e-6 && l.length < 12) { l.push(d); r -= d[0]; }
  if (!l.length) return '<p class="mut pt">Barre de 20 kg à vide.</p>'; let x = 34;
  return `<div class="row"><svg class="disq" viewBox="0 0 ${60 + l.length * 13} 56" style="flex:0 0 auto;width:${60 + l.length * 13}px" aria-hidden="true"><path d="M0 28H${56 + l.length * 13}" stroke="var(--fig)" stroke-width="5"/><path d="M29 20v16" stroke="var(--fig)" stroke-width="7"/>${l.map(d => { const s = `<rect x="${x}" y="${28 - d[2] / 2}" width="11" height="${d[2]}" rx="2" style="fill:${d[1]};stroke:var(--fig)"/>`; x += 13; return s; }).join('')}</svg><p class="pt mut">Par côté : ${l.map(d => nf(d[0], 2)).join(' + ')}${r > .01 ? `<br>Il manque ${nf(r, 2)} kg` : ''}<br>Barre de 20 kg</p></div>`;
}

/* ---------- Photos de suivi : un document privé par photo, jamais dans les images partagées ---------- */
const POSES = [['face', 'Face'], ['profil', 'Profil'], ['dos', 'Dos'], ['sexy', 'Sexy']];
const corpsIdx = () => (D.priv.corps || {}).mois || {}, notesPh = () => (D.priv.corps || {}).notes || {}, majCorps = o => ecrire(chemin.priv('corps'), { mois: corpsIdx(), notes: notesPh(), ...o }); // { '2026-12': { face: horodatage } }
const moisIci = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const nomMois = (m, c) => new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString('fr-FR', { month: c ? 'short' : 'long', year: 'numeric' }), maj1 = t => t.replace(/^./, c => c.toUpperCase());
const moisDe = k => Object.keys(corpsIdx()).filter(m => corpsIdx()[m][k]).sort();
const cheminPhoto = (m, k) => `data/users/${D.me}/corps/photos/${m}_${k}`, vuesCorps = {};
const enLecture = {};
function photoArrivee() { // redessine l'écran qui attend l'image, quel que soit celui qui a lancé le chargement
  if (gl || gc || glisse || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return setTimeout(photoArrivee, 200);
  if (feuille ? feuille.k === 'corps' : U.tab === 'suivi' && !plein && !recap) rendre();
}
function vuePhoto(m, k) { // l'image si elle est là ; sinon '' et le chargement part
  const id = m + k + corpsIdx()[m]?.[k]; if (vuesCorps[id] === undefined && !enLecture[id]) enLecture[id] = lirePhoto(m, k).then(() => { delete enLecture[id]; photoArrivee(); }); return vuesCorps[id] || '';
}
async function lirePhoto(m, k) { // garde en mémoire, le temps de la visite ; réessaie si le réseau flanche
  const id = m + k + corpsIdx()[m]?.[k]; if (vuesCorps[id] !== undefined) return vuesCorps[id]; if (!db) return vuesCorps[id] = '';
  for (let n = 0; n < 4; n++) try { const s = await db.doc(cheminPhoto(m, k)).get(), i = s.exists ? s.data().i : ''; return vuesCorps[id] = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(i) ? i : ''; } catch { await new Promise(r => setTimeout(r, 700 * (n + 1))); }
  return vuesCorps[id] = '';
}
async function garderPhoto(k, i, note) {
  const m = moisIci(), ts = Date.now();
  if (db) try { await db.doc(cheminPhoto(m, k)).set({ i, ts }); } catch (e) { toast(e?.code === 'quota_exceeded' ? 'L’espace de stockage est plein' : 'La photo n’a pas pu être enregistrée'); return false; }
  vuesCorps[m + k + ts] = i; const x = corpsIdx(); await majCorps({ mois: { ...x, [m]: { ...x[m], [k]: ts } }, ...(note == null ? {} : { notes: { ...notesPh(), [k]: note } }) }); return true;
}
const AL = { im: null, x: 0, y: 0, s: 1, r: 0, ref: '', op: 45, note: '' }; // photo en cours d'alignement
function placer() {
  const c = $('#cadre'), v = c?.querySelector('canvas'); if (!v) return; const W = c.clientWidth, H = c.clientHeight, k = Math.max(W / v.width, H / v.height);
  Object.assign(v.style, { width: v.width * k + 'px', height: v.height * k + 'px', left: (W - v.width * k) / 2 + 'px', top: (H - v.height * k) / 2 + 'px', transform: `translate(${AL.x * W}px,${AL.y * W}px) rotate(${AL.r}deg) scale(${AL.s})` });
  const f = c.querySelector('img'); if (f) f.style.opacity = AL.op / 100;
}
function rendrePhoto() { // image finale, assez légère pour tenir dans un document
  const W = 720, H = 960, c = document.createElement('canvas'), g = c.getContext('2d'), v = AL.im, k = Math.max(W / v.width, H / v.height); c.width = W; c.height = H; g.fillRect(0, 0, W, H);
  g.translate(W / 2 + AL.x * W, H / 2 + AL.y * W); g.rotate(AL.r * Math.PI / 180); g.scale(AL.s * k, AL.s * k); g.drawImage(v, -v.width / 2, -v.height / 2);
  let q = .85, i; do { i = c.toDataURL('image/jpeg', q); q -= .1; } while (i.length > 240000 && q > .2); return i;
}
async function ouvrirPhoto(file, k) {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), z = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * z; c.height = b.height * z; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  const d = moisDe(k).at(-1); Object.assign(AL, { im: c, x: 0, y: 0, s: 1, r: 0, ref: d ? await lirePhoto(d, k) : '', op: 45, mois: d, note: notesPh()[k] || '' }); ouvrir('aligne', { p: k, retour: feuille });
}
const doigts = new Map(); let pince = null;
document.addEventListener('pointerdown', e => { if (!e.target.closest('#cadre')) return; e.preventDefault(); doigts.set(e.pointerId, [e.clientX, e.clientY]); try { $('#cadre').setPointerCapture(e.pointerId); } catch { } pince = null; });
document.addEventListener('pointermove', e => {
  if (!doigts.has(e.pointerId)) return; const W = $('#cadre')?.clientWidth || 1, av0 = doigts.get(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]);
  if (doigts.size === 1) { AL.x += (e.clientX - av0[0]) / W; AL.y += (e.clientY - av0[1]) / W; }
  else { const [a, b] = [...doigts.values()], n = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), r: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; if (pince) { AL.s = Math.min(4, Math.max(.4, AL.s * n.d / pince.d)); let t = n.r - pince.r; if (t > 180) t -= 360; if (t < -180) t += 360; AL.r = Math.min(30, Math.max(-30, AL.r + t)); AL.x += (n.x - pince.x) / W; AL.y += (n.y - pince.y) / W; } pince = n; const z = $('#alz'), o = $('#alr'); if (z) z.value = AL.s * 100; if (o) o.value = AL.r; }
  placer();
});
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, e => { doigts.delete(e.pointerId); pince = null; }));
/* ---------- Échauffement : réglage du profil, commun à toutes les séances ---------- */
const monEch = () => profil().ech || { id: 'tapis', nom: ECHAUFFEMENTS[0].nom, min: ECHAUFFEMENTS[0].min };
const libEch = () => { const c = monEch(); return c.id === 'aucun' ? 'Aucun' : `${esc(c.nom)}, ${c.min} min`; };
const nvEch = () => { const c = monEch(); return c.id === 'aucun' ? null : { nom: c.nom, min: c.min, etapes: ECHAUFFEMENTS.find(x => x.id === c.id)?.etapes || [], acc: 0, t0: Date.now(), fini: 0 }; };
const enEch = () => sess?.ech && !sess.ech.fini;
const echS = () => sess.ech.acc + (sess.ech.t0 ? (Date.now() - sess.ech.t0) / 1000 : 0);
const temps = () => { if (!enEch() && sess.hiit) return hms(Math.ceil(posH().reste)); if (!enEch()) return hms(ecoule()); const r = sess.ech.min * 60 - echS(); return r > 0 ? hms(Math.ceil(r)) : '+' + hms(-r); };
function vEch() {
  const h = sess.ech;
  return `<div class="band ${h.t0 ? '' : 'pause'}"><div class="row sp">${btn('reduire', I.down, 'ib', '', 'aria-label="Réduire la séance"')}<h3 class="g1" style="text-align:center">${esc(sess.nom)}</h3>${btn('abandon', I.bin, 'ib', '', 'aria-label="Abandonner la séance"')}</div>
    <div style="text-align:center;padding:26px 0 10px"><h1>Échauffement</h1><p class="mut">${esc(h.nom)}, ${h.min} min</p><div class="chrono" id="chrono" role="timer" style="font-size:104px;margin:22px 0 18px">${temps()}</div><div class="jauge"><i id="jauge" style="transform:scaleX(${Math.min(1, echS() / h.min / 60)})"></i></div></div>
    <div class="row" style="margin-top:14px">${btn('echpause', h.t0 ? I.pause + 'Pause' : I.play + 'Reprendre', 'b g1')}${btn('echplus', '+1 min', 'b g1')}${btn('ech', 'Changer', 'b g1')}</div></div>
    <div class="s col">${h.etapes.length ? `<ul style="margin:0;padding-left:20px">${h.etapes.map(x => `<li style="padding:3px 0">${x}</li>`).join('')}</ul>` : ''}<p class="mut pt">Le chrono de la séance partira après l’échauffement. Premier exercice : ${EX[sess.exos[0].id].nom.toLowerCase()}.</p>${btn('echfin', 'C’est bon, je commence', 'b r l')}${btn('echfin', 'Passer l’échauffement', 'b l', 'passe')}</div>`;
}
const paire = (x, i) => x.sets[0]?.c ? x.sets.slice(2 * i, 2 * i + 2) : x.sets.slice(i, i + 1); // la série i, gauche et droite ensemble
const repsFaites = x => { const rs = Array.from({ length: nS(x) }, (_, i) => Math.max(1, Math.max(...paire(x, i).map(s => s.r)) - (x.o || 0))); return { reps: rs[0], ...(rs.every(v => v === rs[0]) ? {} : { rs }) }; };
/* Fin de séance : reporte sur la séance d'origine les séries, répétitions et repos changés en route.
   On reporte des écarts, pour que la difficulté ou le repos choisis pour un seul jour ne s'y inscrivent pas. */
function majPlan() {
  const w = trouver(sess.src); if (!w) return null; const dit = [], l = w.exos.map(x => {
    const y = sess.exos.find(e => e.id === x.id && e.p); if (!y) return x; const q = y.q || {};
    const n = Math.min(12, Math.max(1, (q.n ?? x.n) + nS(y) - y.p.n)), rs = Array.from({ length: n }, (_, i) => { const b = q.reps ?? repsA(x, i), f = paire(y, i).filter(s => s.ok); return f.length ? Math.max(1, b + Math.max(...f.map(s => s.r)) - y.p.rs[Math.min(i, y.p.rs.length - 1)]) : b; }), repos = y.repos !== y.p.repos ? y.repos : q.repos ?? x.repos;
    const chR = rs.some((v, i) => v !== repsA(x, i)), d = [n !== x.n && pl(n, 'série'), chR && `${repsTxt({ n, rs })} ${EX[x.id].mode === 'temps' ? 's' : 'reps'}`, repos !== x.repos && `repos ${hms(repos)}`].filter(Boolean);
    if (!d.length) return x; dit.push(`${EX[x.id].nom} : ${d.join(', ')}`); const { rs: _, ...z } = x; return { ...z, n, repos, reps: rs[0], ...(rs.every(v => v === rs[0]) ? {} : { rs }) };
  });
  if (!dit.length) return null; const cle = w.id.startsWith('wk_') ? w.id : 'mod_' + w.id, avant = D.priv[cle] ? copie(D.priv[cle]) : null;
  ecrire(chemin.priv(cle), cle === w.id ? { ...avant, exos: l, maj: Date.now() } : { exos: l, maj: Date.now() });
  return { nom: w.nom, dit, cle, avant };
}
/* ---------- Séance à deux ----------
   sess.duo = athlète partenaire ; x.b = ses séries ; sess.qui = 1 quand c'est à lui. Son repos est dans fin2, tot2, rx2.
   sess.stop = durée de sa séance s'il s'arrête avant la fin. */
const autres = () => Object.keys(D.ath).filter(u => u !== D.me && D.ath[u].pseudo);
const q1 = () => sess.duo && !sess.stop && sess.qui ? 1 : 0, lui = () => q1() ? sess.duo : D.me;
const ses = (x, q = q1()) => q ? x.b : x.sets, tousS = x => [...x.sets, ...(x.b || [])], finie = x => tousS(x).every(s => s.ok);
const kr = (k, q = q1()) => q ? k + '2' : k, resteA = (x, q) => ses(x, q)?.some(s => !s.ok);
const compteS = (x, q) => { const l = ses(x, q); return `${Math.floor(demi(l.filter(s => s.ok)))} sur ${nS({ sets: l })}`; };
const resteTxt = q => { const f = sess[kr('fin', q)]; return f ? `, repos ${hms(Math.ceil((f - Date.now()) / 1000))}` : ''; };
const tours = x => !sess.duo || sess.stop ? '' : `<div class="seg duo" role="group" aria-label="À qui le tour">${[0, 1].map(q => btn('tour', `${av(q ? sess.duo : D.me)}<span><b>${q ? esc(nom(sess.duo)) : 'Toi'}</b><small id="duo${q}">${compteS(x, q)}${resteTxt(q)}</small></span>`, '', q, `aria-pressed="${q === q1()}"`)).join('')}</div>`;
/* ---------- HIIT ----------
   w.hiit = { w effort, r repos, t tours, p pause entre les tours }, en secondes. Tout se déduit du temps écoulé :
   verrouiller le téléphone ou recharger ne décale rien. sess.saut = secondes sautées, sess.coupe[i] = effort réel d'une phase passée. */
const mesHiit = () => Object.entries(D.priv).filter(([k]) => k.startsWith('hi_')).map(([id, w]) => ({ nom: w.nom, hiit: w.hiit, exos: (w.exos || []).filter(i => EX[i]).map(i => ligne(i, 1)), id, maj: w.maj })).sort((a, b) => b.maj - a.maj);
const hiits = () => [...mesHiit(), ...HIITS.map(w => ({ ...w, exos: w.exos.map(i => ligne(i, 1)) }))];
function phases(h, n) { // 10 s pour se placer, puis effort et repos ; rien après le dernier effort
  const l = [{ k: 'prep', d: 10, e: 0, t: 0 }];
  for (let t = 0; t < h.t; t++) for (let e = 0; e < n; e++) { l.push({ k: 'w', d: h.w, e, t }); const fin = e === n - 1; if (fin && t === h.t - 1) break; const d = fin ? h.p || h.r : h.r; if (d) l.push({ k: fin && h.p ? 'p' : 'r', d, e: fin ? 0 : e + 1, t: fin ? t + 1 : t }); }
  let x = 0; for (const p of l) { p.deb = x; x += p.d; } l.total = x; return l;
}
const dureeH = w => w.exos.length ? phases(w.hiit, w.exos.length).total - 10 : 0;
const posH = () => { const l = phases(sess.hiit, sess.exos.length), x = Math.min(ecoule(), l.total - .001); let i = l.length - 1; while (l[i].deb > x) i--; return { l, i, p: l[i], reste: l[i].deb + l[i].d - x, x }; };
function listeHiit() {
  return `<ul class="li">${hiits().map(w => `<li>${btn('hvoir', `${carte(norme(parMuscle(w.exos)), 'p')}<span class="g1"><h3>${esc(w.nom)}</h3><span class="mut pt">${w.desc ? w.desc + '<br>' : ''}${w.hiit.w}/${w.hiit.r} s, ${pl(w.exos.length, 'exercice')}, ${pl(w.hiit.t, 'tour')}, ${duree(dureeH(w))}</span></span>${I.right}`, 'it', w.id)}</li>`).join('')}</ul>${btn('hgen', 'Proposer un HIIT', 'b r l', '', 'style="margin-top:16px"')}${btn('hneuf', I.plus + 'Créer mon HIIT', 'b l', '', 'style="margin-top:10px"')}`;
}
function genererHiit() { // alterne jambes, haut du corps, abdos et cardio pour que chaque zone souffle
  const pris = [], ok = i => dispo(EX[i]) && !exclu(i) && !pris.includes(i); for (const z of [3, 0, 1, 2, 3, 0]) { const c = HIIT_ZONES[z].filter(ok); if (c.length) pris.push(c[Math.floor(Math.random() * c.length)]); }
  return { nom: 'HIIT du jour', gen: 1, mod: 1, hiit: { w: 40, r: 20, t: 3, p: 60 }, exos: pris.map(i => ligne(i, 1)) };
}
function vHiit() {
  const { l, i, p, reste } = posH(), x = sess.exos[p.e], e = EX[x.id], w = p.k === 'w', suiv = l.slice(i + 1).find(q => q.k === 'w'), n = l.filter(q => q.k === 'w').length, f = l.slice(0, i).filter(q => q.k === 'w').length;
  return `<div class="band hiit ${w ? 'on' : ''} ${sess.t0 ? '' : 'pause'}"><div class="row sp">${btn('reduire', I.down, 'ib', '', 'aria-label="Réduire la séance"')}<h3 class="g1" style="text-align:center">${esc(sess.nom)}${sess.duo ? ` <span class="pt">avec ${esc(nom(sess.duo))}</span>` : ''}</h3>${btn('abandon', I.bin, 'ib', '', 'aria-label="Abandonner la séance"')}</div>
    <div style="text-align:center;padding:12px 0"><h2>${!sess.t0 ? 'En pause' : { prep: 'Mets-toi en place', w: 'Effort', r: 'Repos', p: 'Pause entre les tours' }[p.k]}</h2><div class="chrono" id="chrono" role="timer">${hms(Math.ceil(reste))}</div><p>Tour ${p.t + 1} sur ${sess.hiit.t}, exercice ${p.e + 1} sur ${sess.exos.length}</p></div>
    <div class="jauge" role="img" aria-label="${f} efforts sur ${n}"><i id="hj" style="transform:scaleX(${posH().x / l.total})"></i></div>
    <div class="row" style="margin-top:14px">${btn('hsaut', I.left, 'b', -1, 'aria-label="Revenir en arrière"')}${btn('pause', sess.t0 ? I.pause + 'Pause' : I.play + 'Reprendre', 'b g1')}${btn('hsaut', I.right, 'b', 1, 'aria-label="Passer à la suite"')}</div></div>
    <div class="s">${w ? '' : '<p class="mut">Ensuite</p>'}<h1>${e.nom}</h1>${e.uni ? '<p class="mut">Change de côté à mi-temps, au bip.</p>' : ''}<div style="max-width:300px;margin:8px auto">${schema(x.id, 1)}</div>${w ? `<p class="mut" style="text-align:center">${suiv ? `Ensuite : ${EX[sess.exos[suiv.e].id].nom.toLowerCase()}` : 'Dernier effort, donne tout'}</p>` : ''}
    <details class="pt"><summary style="min-height:44px;display:flex;align-items:center;font-weight:600;cursor:pointer">Consignes</summary>${e.cues.map(c => `<p>${c}</p>`).join('')}</details>${btn('hfin', 'Terminer la séance', 'b l', '', 'style="margin-top:8px"')}</div>`;
}
let hk = { i: -1, s: 0, m: 0 }; // dernière phase, dernière seconde et mi-temps annoncées
function ticHiit() {
  if (!D.pret || !sess.t0) return; const { l, i, p, reste, x } = posH();
  if (ecoule() >= l.total) return finirHiit();
  if (i !== hk.i) { const avant = hk.i; hk = { i, s: 0, m: 0 }; if (avant >= 0) { ton(p.k === 'w' ? 1175 : 587, .45); try { navigator.vibrate?.(p.k === 'w' ? [250] : [100, 60, 100]); } catch { } } if (plein) rendre(); return; }
  const s = Math.ceil(reste); if (s <= 3 && s !== hk.s) { hk.s = s; ton(880, .12); }
  if (p.k === 'w' && EX[sess.exos[p.e].id].uni && !hk.m && reste <= p.d / 2) { hk.m = 1; ton(1175, .15); setTimeout(() => ton(1175, .15), 220); if (plein) toast('Change de côté'); }
  const j = $('#hj'); if (j) j.style.transform = `scaleX(${x / l.total})`;
}
function exosHiit() { // secondes d'effort réellement faites, par exercice
  const { l } = posH(), x = ecoule(), o = sess.exos.map(y => ({ id: y.id, sets: [] }));
  l.forEach((p, i) => { if (p.k !== 'w') return; const s = Math.round(sess.coupe?.[i] ?? Math.min(p.d, x - p.deb)); if (s >= 3) o[p.e].sets.push({ k: 0, r: 0, s }); });
  return o.filter(y => y.sets.length);
}
function finirHiit() {
  const exos = exosHiit(), fermer = () => { sess = null; garder(); plein = false; feuille = null; hk.i = -1; verrou?.release?.().catch(() => { }); };
  if (!exos.length) { fermer(); rendre(); return toast('Aucun effort à enregistrer'); }
  const { l } = posH(), id = uid(), base = { ts: sess.ts, nom: sess.nom, src: sess.src, dur: Math.max(1, Math.round(Math.min(ecoule(), l.total) - (sess.saut || 0))), ...(sess.ech?.s >= 30 ? { ech: { nom: sess.ech.nom, s: sess.ech.s } } : {}), hiit: sess.hiit, exos, mot: '', photo: '' };
  const duo = sess.duo ? deposerDuo(copie(base)) : null; deposer({ ...base, u: D.me, ...(duo ? { avec: sess.duo } : {}) }, id);
  recap = { id, duo, hiit: 1, src: sess.src }; ton(1175, .7); fermer(); rendre(); scrollTo(0, 0); celebrer();
}
/* ---------- Séance en cours ---------- */
const ecoule = () => sess.acc + (sess.t0 ? (Date.now() - sess.t0) / 1000 : 0);
const garder = () => ls.set('seance', sess);
function commencer(w) {
  sess = { u: D.me, ...(w.duo ? { duo: w.duo, qui: 0 } : {}), nom: w.nom, src: w.id || '', ts: Date.now(), acc: 0, t0: Date.now(), i: 0, fin: 0, tot: 0, exos: w.exos.map(x => ({ ...poste(x), ...(w.duo ? { b: posteB(x, w.duo) } : {}), p: { n: x.n, rs: Array.from({ length: x.n }, (_, i) => repsA(x, i)), repos: x.repos }, q: { ...(x.nf ? { n: x.n } : {}), ...(x.rf ? { reps: Math.max(1, x.reps - decal(x.id)) } : {}), ...(x.pf ? { repos: x.repos } : {}) } })), ech: nvEch(), f: w.f || 1, rep: w.rep || 0 }; if (sess.ech) sess.t0 = 0; garder(); feuille = null; plein = true; audio(); veille(); rendre(); scrollTo(0, 0);
}
const posteB = (x, u) => poste({ ...x, ...(x.duo || {}), kg: null, f: x.kf ? 1 : x.f }, u).sets; // charges reprises de l'historique du partenaire
function poste(x, u0 = D.me) {
  const h = histo(x.id, u0)[0], u = EX[x.id].uni;
  return { id: x.id, repos: x.repos, o: x.o || 0, sets: Array.from({ length: x.n * (u ? 2 : 1) }, (_, i) => {
    const c = u ? 'GD'[i % 2] : '', l = h ? (c && h.sets.some(s => s.c) ? h.sets.filter(s => s.c === c) : h.sets) : [], p = l[c ? i >> 1 : i] || l.at(-1);
    const net = v => { if (h.f === 1) return v; const w = v / h.f, l = histo(x.id, u0).flatMap(y => y.sets.map(s => s.k)).filter(q => arrondi(q * h.f) === v); return l.length ? l.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a) : arrondi(w); }; let k = x.kg ?? (p ? net(p.k) : 0);
    if (x.f && x.f !== 1) k = arrondi(k * x.f);
    return { k, r: repsA(x, c ? i >> 1 : i), ok: 0, ...(c ? { c } : {}) };
  }) };
}
const posteS = (id, n) => { const x = ligne(id, n); const y = { ...x, repos: sess.rep || x.repos, f: sess.f }; return { ...poste({ ...y, o: decal(id), reps: Math.max(1, x.reps + decal(id)) }), ...(sess.duo ? { b: sess.stop ? [] : posteB(y, sess.duo) } : {}) }; }; // ajouté en cours de séance
/* Minuteur des exercices tenus dans la durée : sess.mt = { id, i, t } ; t = début réel, après 5 s de préparation */
const mtSec = () => (Date.now() - sess.mt.t) / 1000;
const mtTxt = () => { const s = mtSec(); return s < 0 ? String(Math.ceil(-s)) : hms(Math.ceil(Math.max(0, ses(sess.exos[sess.i], sess.mt.q)[sess.mt.i].r - s))); };
function minuteur(x) {
  const l = ses(x), i = l.findIndex(s => !s.ok), m = sess.mt && (sess.mt.q || 0) === q1() ? sess.mt : 0; if (i < 0 && !m) return '';
  return m ? `<div class="minut on"><div><p class="pt" id="mtl">${mtSec() < 0 ? 'Mets-toi en place' : `Série ${m.i + 1}, tiens bon`}</p><b class="n" id="mt" role="timer">${mtTxt()}</b></div>${btn('mtstop', mtSec() < 0 ? 'Annuler' : 'Arrêter', 'b')}</div>` : `<div class="minut"><div><p class="pt mut">Série ${i + 1}</p><b class="n">${hms(l[i].r)}</b></div>${btn('mtgo', I.play + 'Lancer', 'b r', i)}</div>`;
}
function tic() { // appelé quatre fois par seconde
  const m = sess.mt, x = sess.exos[sess.i], s = x && ses(x, m.q)?.[m.i]; if (!s || x.id !== m.id || s.ok) { sess.mt = 0; garder(); return; }
  const e = mtSec(); if ($('#mt')) $('#mt').textContent = mtTxt();
  if (e >= 0 && !m.parti) { m.parti = 1; garder(); bip(1); if (plein) rendre(); }
  if (e >= s.r) { bip(); try { navigator.vibrate?.([150, 80, 150]); } catch { } if (sess.duo) sess.qui = m.q; A.valide(m.i); toast(`${s.r} s tenues, série validée`); }
}
function vSeance() {
  const x = sess.exos[sess.i], e = EX[x.id], q = q1(), l = ses(x), h = histo(x.id, lui()), b = meilleur(h), fini = sess.exos.filter(finie).length, a = avis(x.id), dn = a.ts === sess.ts ? a.d : null;
  const step = (i, c, v, p, l) => `<div class="step">${btn('pas', '−', '', `${i} ${c} -${p}`, `aria-label="Moins de ${l}"`)}<input id="s${i}${c}" data-s="${i} ${c}" inputmode="decimal" value="${nf(v, 2).replace(/\s/g, '')}" aria-label="${l}, série ${i + 1}">${btn('pas', '+', '', `${i} ${c} ${p}`, `aria-label="Plus de ${l}"`)}</div>`;
  const poids = e.mode !== 'temps', dernier = l.find(s => !s.ok) || l.at(-1);
  const nomVu = Th.plan.seance.find(b => b.id === 'nom').v;
  return disposer('seance', {
    barre: `<div class="row sp" style="margin:-8px 0 ${nomVu ? -34 : 0}px;position:relative;z-index:1;pointer-events:none">${btn('reduire', I.down, 'ib', '', 'aria-label="Réduire la séance" style="pointer-events:auto"')}${btn('abandon', I.bin, 'ib', '', 'aria-label="Abandonner la séance" style="pointer-events:auto"')}</div>`,
    nom: `<h3 style="padding:0 46px">${esc(sess.nom)}${sess.duo ? ` <span class="mut pt">avec ${esc(nom(sess.duo))}</span>` : ''}</h3>`,
    chrono: `<div class="chrono" id="chrono" role="timer">${hms(ecoule())}</div><p class="mut pt">${sess.t0 ? `${fini} sur ${sess.exos.length} exercices terminés` : 'En pause'}</p>`,
    pause: btn('pause', sess.t0 ? I.pause + 'Pause' : I.play + 'Reprendre', 'b l', '', 'style="padding:0 6px"'),
    avancee: `<div class="dots">${sess.exos.map((y, i) => btn('aller', '<i></i>', finie(y) ? 'fini' : '', i, `aria-label="Exercice ${i + 1} : ${EX[y.id].nom}" ${i === sess.i ? 'aria-current="step"' : ''}`)).join('')}</div>`,
    exercice: `<div class="row sp"><h1 class="g1" style="font-size:30px">${e.nom}</h1></div><div class="chips" style="margin-top:10px">${btn('swap', I.swap + 'Remplacer', 'c row', 'sess ' + sess.i)}${btn('ordre', I.liste + 'Programme', 'c row')}${a.note || q ? '' : btn('notex', I.edit + 'Note', 'c row', x.id)}</div>${chipsPrise(x.id, 'prise', sess.i)}${q ? '' : noteEx(x.id)}`,
    schema: schema(x.id, 1),
    derniere: `<div class="pt">${h.length ? `<p class="mut">Dernière fois${q ? ` de ${esc(nom(sess.duo))}` : ''}</p>${h[0].sets.some(s => s.c) ? `<p>${series(x.id, h[0].sets.slice(0, 6))}</p>` : h[0].sets.slice(0, 5).map(s => `<p>${txt(x.id, s)}</p>`).join('')}<p style="margin-top:6px"><span class="mut">Record</span> ${e.aide ? 'aide ' + nf(Math.min(...h.flatMap(y => y.sets).map(y => y.k)), 2) + ' kg' : b.k ? nf(b.k, 2) + ' kg' : b.r + (e.mode === 'temps' ? ' s' : ' reps')}</p>` : `<p class="mut">Première fois sur cet exercice. ${e.mode === 'temps' ? 'Choisis une durée tenable.' : e.mode === 'corps' ? 'Soigne le geste avant tout.' : 'Choisis une charge confortable.'}</p>`}</div>`,
    series: `${tours(x)}<details class="pt" style="margin-bottom:8px"><summary style="min-height:40px;display:flex;align-items:center;font-weight:600;cursor:pointer">Consignes</summary>${e.cues.map(c => `<p>${c}</p>`).join('')}</details>
    ${e.uni ? '<p class="pt mut" style="margin-bottom:6px">G puis D : le repos démarre quand les deux côtés sont faits.</p>' : ''}${e.mode === 'temps' ? minuteur(x) : ''}<div class="set mut pt ${poids ? '' : 'un'}" style="padding:0"><span></span>${poids ? `<span style="text-align:center">${e.aide ? 'Aide, kg' : e.mode === 'corps' ? 'Lest, kg' : e.vf > 1 ? 'Kg par haltère' : 'Kg'}</span>` : ''}<span style="text-align:center">${e.mode === 'temps' ? 'Secondes' : 'Répétitions'}</span><span></span></div>
    ${l.map((s, i) => `<div class="set ${s.ok ? 'fait' : ''} ${poids ? '' : 'un'}"><span class="num">${s.c ? `${(i >> 1) + 1}<small>${s.c}</small>` : i + 1}</span>${poids ? step(i, 'k', s.k, 1, 'kilos') : ''}${step(i, 'r', s.r, e.mode === 'temps' ? 5 : 1, e.mode === 'temps' ? 'secondes' : 'répétitions')}${btn('valide', I.ok, 'ok', i, `aria-label="Valider la série ${s.c ? `${(i >> 1) + 1} ${s.c === 'G' ? 'gauche' : 'droite'}` : i + 1}" aria-pressed="${!!s.ok}"`)}</div>`).join('')}
    <div class="row" style="margin:8px 0 14px">${btn('serie+', I.plus + 'Série', 'b')}${nS({ sets: l }) > 1 ? btn('serie-', 'Retirer la dernière', 'b') : ''}</div><div id="disq">${dernier && aOutil(e, 'barre') ? disques(dernier.k) : ''}</div>
    ${q ? '' : `<div class="avis row"><span class="mut pt g1">Ressenti</span>${[[-1, 'flamme', 'Trop dur'], [0, 'ok', 'Bien dosé'], [1, 'plume', 'Trop facile']].map(([v, ic, t]) => btn('avis', I[ic], 'ib', v, `aria-label="${t}" title="${t}" aria-pressed="${v === dn}"`)).join('')}<i></i>${btn('favex', I.star, 'ib ' + (a.fav ? 'on' : ''), x.id, `aria-label="Exercice favori" title="Favori" aria-pressed="${!!a.fav}"`)}${btn('nonex', I.non, 'ib', x.id, `aria-label="Ne plus me le proposer" title="Ne plus me le proposer" aria-pressed="${!!a.non}"`)}</div>`}`,
    suivant: `<div class="row">${btn('aller', I.left, 'b', sess.i - 1, `aria-label="Exercice précédent" ${sess.i ? '' : 'disabled'}`)}${sess.i < sess.exos.length - 1 ? btn('aller', 'Suivant : ' + EX[sess.exos[sess.i + 1].id].nom, 'b g1', sess.i + 1) : btn('ajout', I.plus + 'Ajouter un exercice', 'b g1')}</div>`,
    terminer: btn('fin', 'Terminer la séance', 'b l ' + (fini === sess.exos.length ? 'r' : ''))
  }, sess.t0 ? '' : 'pause', sess[kr('fin')] ? 'padding-bottom:90px' : '') + (sess[kr('fin')] ? `<div id="repos"><i></i><div class="row sp"><span><b class="n" style="font-size:34px" id="rt">${hms(Math.ceil((sess[kr('fin')] - Date.now()) / 1000))}</b><br><span class="pt">${sess.duo && !sess.stop ? q ? 'Repos de ' + esc(nom(sess.duo)) : 'Ton repos' : 'Repos'}</span></span><span class="row">${btn('r+', '−15 s', 'b', -15)}${btn('r+', '+15 s', 'b', 15)}${btn('rstop', 'Passer', 'b')}</span></div></div>` : '');
}
let ctx = null, verrou = null;
function audio() { try { ctx ??= new AudioContext(); ctx.resume(); } catch { } }
function bip(n = 2) { if (profil().muet || !ctx) return; try { [0, .22].slice(0, n).forEach(d => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.18, ctx.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + d + .18); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + .2); }); } catch { } }
function ton(f, d) { if (profil().muet || !ctx) return; try { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.22, t); g.gain.setValueAtTime(.22, t + d * .6); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + .02); } catch { } }
async function veille() { try { verrou = await navigator.wakeLock.request('screen'); } catch { } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && sess?.t0 && plein) veille(); });
setInterval(() => {
  if (!sess) return;
  const c = $('#chrono') || $('#mini time'); if (c) c.textContent = temps();
  if (enEch()) { const p = echS() / sess.ech.min / 60, j = $('#jauge'); if (j) j.style.transform = `scaleX(${Math.min(1, p)})`; if (p >= 1 && !sess.ech.bip) { sess.ech.bip = 1; garder(); bip(); try { navigator.vibrate?.([150, 80, 150]); } catch { } toast('Échauffement terminé'); } return; }
  if (sess.hiit) return ticHiit();
  if (sess.mt) tic();
  if (sess.duo && !sess.stop) { // repos de celui qui n'a pas la main : il s'éteint sans bruit
    const o = 1 - q1(), k = kr('fin', o); if (sess[k] && sess[k] <= Date.now()) { sess[k] = 0; garder(); }
    [0, 1].forEach(q => { const e = $('#duo' + q); if (e) { const n = compteS(sess.exos[sess.i], q) + resteTxt(q); if (e.textContent !== n) e.textContent = n; } });
  }
  const kf = kr('fin');
  if (sess[kf]) { const r = (sess[kf] - Date.now()) / 1000; if (r <= 0) { sess[kf] = 0; garder(); bip(); try { navigator.vibrate?.([150, 80, 150]); } catch { } if (plein) { const b = $('#repos'); if (b) b.remove(); toast(q1() ? `Repos terminé, à ${nom(sess.duo)}` : 'Repos terminé, série suivante'); } } else if ($('#rt')) { $('#rt').textContent = hms(Math.ceil(r)); $('#repos i').style.transform = `scaleX(${Math.min(1, r / sess[kr('tot')])})`; } }
}, 250);
/* Séance saisie après coup : le brouillon reste sur le téléphone jusqu'à l'enregistrement */
const isoJour = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const posteA = x => { const p = poste(x); return { id: p.id, repos: p.repos, sets: p.sets.map(({ ok, ...s }) => s) }; };
const dureeA = f => f.w.exos.length ? Math.max(5, Math.round(tTotal(f.w.exos.map(x => ({ id: x.id, n: nS(x), repos: x.repos }))) / 300) * 5) : 45;
const gardeA = f => ls.set('apres', { w: f.w, jour: f.jour, heure: f.heure, dur: f.dur });
function nouvelleA(w) { const f = { w: { nom: w?.nom || 'Ma séance', src: w?.id || '', mod: 1, exos: (w?.exos || []).map(posteA) }, dur: '' }, d = new Date(Date.now() - dureeA(f) * 6e4); d.setMinutes(Math.floor(d.getMinutes() / 5) * 5); return { ...f, jour: isoJour(d), heure: d.toTimeString().slice(0, 5) }; }
function deposer(s, id) { ls.set('attente', [...(ls.get('attente') || []), { ...s, id }]); appliquer(chemin.sea(id), s); envoyer(); }
/* ---------- Import depuis Hevy (export CSV) : séances rangées dans l'historique, jamais dans le fil ---------- */
const HEVY = {
  'Curl Biceps (Haltère)': 'curl_halteres', 'Élévation Latérale (Haltère)': 'elev_laterales', 'Élévation Frontale (Haltère)': 'elev_frontale',
  'Presse à Cuisses Horizontal': 'presse_horiz', 'Presse à Cuisses Horizontale': 'presse_horiz', 'Presse à Cuisses': 'presse',
  'Extension Triceps Corde': 'ext_poulie', 'Extension Triceps Poulie Haute': 'ext_poulie',
  'Développé Couché Incliné (Haltère)': 'di_halteres', 'Développé Couché (Haltère)': 'dc_halteres', 'Développé Couché Décliné (Machine)': 'dd_machine',
  'Rowing Poulie Assis': 'tirage_horizontal', 'Rowing Poulie Assis - Prise Large': 'tirage_horizontal_large', 'Rowing Assis (Machine)': 'rowing_machine',
  'Tirage Poitrine (Poulie)': 'tirage_vertical', 'Tirage Poitrine - Prise Serrée (Poulie)': 'tirage_vertical_serree', 'Tirage Poitrine (Machine)': 'tirage_machine', 'Tirage Machine Convergente': 'tirage_machine', 'Tirage Poitrine Bras Tendus (Poulie)': 'pullover_poulie',
  'Tractions': 'tractions', 'Traction (Assistée)': 'tractions_ass', 'Muscle Up': 'muscle_up',
  'Presse Mollets (Machine)': 'presse_mollets', 'Extension Mollets Debout (Machine)': 'mollets_machine', 'Extension Mollets Debout (Haltère)': ['mollets', .5], 'Extension Mollet Debout Une Jambe': 'mollets_pdc', 'Extension Mollets Assis': 'mollets_assis',
  'Pompes Inclinées': 'pompes_inclinees', 'Pompes': 'pompes', 'Extension Dos (Hyperextension Lestée)': 'ext_lombaires', 'Extension Dos (Hyperextension)': 'ext_lombaires',
  'Adduction Hanche': 'adduction', 'Adduction Hanche (Machine)': 'adduction', 'Abduction Hanche': 'abduction', 'Abduction Hanche (Machine)': 'abduction',
  'Butterfly (Pec Deck)': 'butterfly', 'Écartés Poulie': 'ecarte_poulie', 'Chest Press (Machine)': 'presse_pecs', 'Chest Press Convergent (Machine)': 'presse_conv',
  'Relevé de Genoux Suspendu': 'releve_genoux', 'Relevé de Jambes Suspendu': 'releve_jambes', 'Fentes Sautées': 'fentes_sautees', 'Fentes (Haltère)': 'fentes', 'Fentes': 'fentes_pdc',
  'Presse Épaules Assis (Machine)': 'dev_epaules_machine', 'Développé Épaules Assis (Machine)': 'dev_epaules_machine', 'Shoulder Press (Machine Plates)': 'dev_epaules_machine', 'Presse Épaules (Haltère)': 'dev_epaules', 'Développé Militaire (Haltère)': 'dev_militaire_hal',
  'Squat sumo': 'squat_sumo', 'Squat Sumo (Barre)': 'squat_sumo', 'Crunch (Machine)': 'crunch_machine', 'Squat (Machine)': 'squat_machine', 'Jump Squat': 'squat_saute', 'Split Squat Bulgare': 'fente_bulgare',
  'Squat (Haltère)': 'goblet', 'Squat (Barre)': 'squat', 'Squat (Poids du Corps)': 'squat_pdc', 'Squat Une Jambe': 'pistol',
  'Rowing Bilatéral Incliné sur Poitrine (Haltère)': 'rowing_incline', 'Rowing Penché (Haltère)': 'rowing_haltere', 'Rowing Bas (Suspension)': 'rowing_inverse',
  'Curl Poignets Paumes vers le Haut Assis': 'curl_poignets', 'Curl Pupitre (Barre)': 'curl_pupitre', 'Oiseau (Machine)': 'oiseau_machine', 'Oiseau (Haltère)': 'oiseau_halteres', 'Shrug (Haltère)': 'shrug',
  'L-Sit Hold': 'l_sit', 'Jumping Jack': 'jumping_jack', 'Leg Curl Assis': 'leg_curl_assis', 'Soulevé de Terre (Haltère)': 'sdt_halteres', 'Relevé de Bassin (Barre)': 'hip_thrust',
  'Dips Anneaux': 'dips', 'Dips Torse': 'dips', 'Dips Banc': 'dips_chaise', 'Dips sur Banc': 'dips_chaise',
  'Course à pied': 'ECH', 'Course à pieds': 'ECH'
};
function lireCsv(t) { // gère guillemets, virgules et retours à la ligne dans les champs
  const l = [], c = []; let f = '', q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i];
    if (q) { if (x === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += x; }
    else if (x === '"') q = true; else if (x === ',') { c.push(f); f = ''; } else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; c.push(f); f = ''; if (c.some(v => v !== '')) l.push(c.splice(0)); else c.length = 0; } else f += x; }
  if (f || c.length) { c.push(f); l.push(c); }
  const [h, ...r] = l; return r.map(v => Object.fromEntries(h.map((k, i) => [k.trim(), (v[i] ?? '').trim()])));
}
const MOIS = { janv: 0, jan: 0, 'févr': 1, fev: 1, feb: 1, mars: 2, mar: 2, avr: 3, apr: 3, mai: 4, may: 4, juin: 5, jun: 5, juil: 6, jul: 6, 'août': 7, aout: 7, aug: 7, sept: 8, sep: 8, oct: 9, nov: 10, 'déc': 11, dec: 11 };
function dateHevy(s) { const m = s.match(/^(\d{1,2}) ([^\s.\d]+)\.? (\d{4}),? (\d{1,2}):(\d{2})/); if (!m || MOIS[m[2].toLowerCase()] == null) { const t = Date.parse(s); return isFinite(t) ? t : NaN; } return new Date(+m[3], MOIS[m[2].toLowerCase()], +m[1], +m[4], +m[5]).getTime(); }
function lireHevy(t) {
  const lignes = lireCsv(t.replace(/^\uFEFF/, '')); if (!lignes.length || !('exercise_title' in lignes[0]) || !('start_time' in lignes[0])) throw new Error('fichier');
  const par = new Map(), inconnus = {}; let series = 0;
  for (const r of lignes) { if (!par.has(r.start_time)) par.set(r.start_time, []); par.get(r.start_time).push(r); }
  const res = [];
  for (const [deb, l] of par) {
    const ts = dateHevy(deb), fin = dateHevy(l[0].end_time); if (!isFinite(ts)) continue;
    const exos = [], notes = []; let ech = 0;
    for (const r of l) {
      const m = HEVY[r.exercise_title], n = v => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
      if (m === 'ECH') { ech += n(r.duration_seconds) || 300; continue; }
      if (!m) { inconnus[r.exercise_title] = (inconnus[r.exercise_title] || 0) + 1; continue; }
      const [id, f] = Array.isArray(m) ? m : [m, 1], e = EX[id], rr = e.mode === 'temps' ? n(r.duration_seconds) || n(r.reps) : n(r.reps); if (rr <= 0) continue;
      let x = exos.at(-1); if (!x || x.id !== id || x.t !== r.exercise_title) { x = { id, t: r.exercise_title, sets: [] }; exos.push(x); if (r.exercise_notes) notes.push(`${e.nom} : ${r.exercise_notes}`); }
      x.sets.push({ k: Math.round(n(r.weight_kg) * f * 100) / 100, r: Math.round(rr) }); series++;
    }
    if (!exos.length) continue;
    const m = parMuscle(exos.map(x => ({ id: x.id, sets: x.sets }))), top = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => MUSCLES[k]);
    res.push({ id: 'hv' + ts.toString(36), v: { u: D.me, ts, nom: top.map((x, i) => i ? x.toLowerCase() : x).join(' et '), src: '', dur: Math.max(60, Math.round(((isFinite(fin) ? fin : ts) - ts) / 1000)), ...(ech >= 30 ? { ech: { nom: 'Course à pied', s: ech } } : {}), exos: exos.map(({ id, sets }) => ({ id, sets })), mot: notes.join('\n'), photo: '', imp: 1 } });
  }
  return { res: res.sort((a, b) => a.v.ts - b.v.ts), inconnus, series, deja: res.filter(x => seances().some(s => s.id === x.id)).length };
}
window.ouvrirHevy = () => ouvrir('hevy', {});
const exosFaits = q => sess.exos.map(x => ({ id: x.id, ...(x.o && !q ? { o: x.o } : {}), sets: (ses(x, q) || []).filter(s => s.ok).map(s => ({ k: s.k, r: s.r, ...(s.c ? { c: s.c } : {}) })) })).filter(x => x.sets.length);
function deposerDuo(s) { // les résultats du partenaire, en attente dans mes dépôts jusqu'à ce que son app les reprenne
  const id = uid(), v = { u: D.me, pour: sess.duo, ts: Date.now(), s }; ls.set('attente', [...(ls.get('attente') || []), { ...v, id }]); appliquer(chemin.duo(id), v); envoyer(); return { u: sess.duo, id };
}
function terminer() {
  const exos = exosFaits(0), exosB = sess.duo ? exosFaits(1) : [];
  if (!exos.length && !exosB.length) return toast('Valide au moins une série avant de terminer');
  const base = { ts: sess.ts, nom: sess.nom, src: sess.src, dur: Math.round(ecoule()), ...(sess.ech?.s >= 30 ? { ech: { nom: sess.ech.nom, s: sess.ech.s } } : {}), ...(sess.f && sess.f !== 1 ? { f: sess.f } : {}), mot: '', photo: '' }, id = uid();
  const s = { ...base, u: D.me, ...(exosB.length ? { avec: sess.duo } : {}), exos }, duo = exosB.length ? deposerDuo({ ...base, dur: sess.stop || base.dur, exos: exosB }) : null;
  if (!exos.length) { const n = nom(sess.duo); sess = null; garder(); plein = false; feuille = null; verrou?.release?.().catch(() => { }); rendre(); return toast(`Séance enregistrée pour ${n} seulement`); }
  deposer(s, id);
  recap = { id, duo, w: { nom: sess.nom, exos: sess.exos.filter(x => x.sets.length).map(x => ({ id: x.id, n: nS(x), ...repsFaites(x), kg: null, repos: x.repos })) }, src: sess.src };
  recap.maj = majPlan();
  sess = null; garder(); plein = false; feuille = null; verrou?.release?.().catch(() => { }); rendre(); scrollTo(0, 0); celebrer();
}
function vRecap() {
  const d = recap.vu && recap.duo, u = d ? d.u : D.me, lu = seances(u), s = lu.find(x => x.id === (d ? d.id : recap.id)); if (!s) { if (d) { recap.vu = 0; return vRecap(); } recap = null; return V.accueil(); }
  const r = records({ ...s, u }), prec = lu.find(x => x.ts < s.ts && (s.src ? x.src === s.src : x.nom === s.nom)), v = vol(s), m = parMuscle(s.exos), mx = Math.max(...Object.values(m)), reps = s.exos.reduce((a, x) => a + (EX[x.id].mode === 'temps' ? 0 : x.sets.reduce((b, y) => b + y.r, 0)), 0), n = lu.length, sem = lu.filter(x => x.ts >= lundi(Date.now())).length;
  const dv = prec && vol(prec) ? Math.round((v / vol(prec) - 1) * 100) : null;
  const H = {
    titre: `<h1>${s.apres ? 'Séance enregistrée' : 'Séance terminée'}</h1><p class="mut">${esc(s.nom)}. ${s.apres ? quand(s.ts) + '.' : n === 1 ? `${d ? 'Sa' : 'Ta'} toute première séance ici.` : `${d ? 'Sa' : 'Ta'} ${n}e séance, la ${sem === 1 ? 'première' : sem + 'e'} de la semaine.`}${s.ech ? `<br>Échauffement : ${esc(s.ech.nom.toLowerCase())}, ${duree(s.ech.s)}.` : ''}</p>${recap.duo ? `<div style="margin-top:12px">${segm('recapq', d ? 1 : 0, [[0, 'Toi'], [1, esc(nom(recap.duo.u))]])}</div>` : ''}`, carte: carte(norme(m)),
    chiffres: (s.hiit ? [[duree(s.dur), 'de séance'], [hms(effort(s)), 'd’effort'], [toursFaits(s), toursFaits(s) > 1 ? 'tours' : 'tour']] : [[duree(s.dur), 'de séance'], ...(v ? [[tonnes(v), 'soulevés']] : []), [nbs(s) + (reps ? ` × ${nf(reps / Math.max(1, s.exos.filter(x => EX[x.id].mode !== 'temps').reduce((a, x) => a + x.sets.length, 0)), 0)}` : ''), reps ? 'séries × reps en moyenne' : 'séries']]).map(([a, b]) => `<b class="n" style="font-size:34px;display:block">${a}</b><p class="mut pt" style="margin-bottom:8px">${b}</p>`).join(''),
    record: (r.length ? `<h2>${r.length > 1 ? 'Nouveaux records' : 'Nouveau record'}</h2><ul class="li">${r.map(x => `<li class="row" style="padding:12px 0;color:var(--red)">${I.med}<span style="color:var(--ink);text-align:left"><b>${EX[x.id].nom}</b><br>${x.t}</span></li>`).join('')}</ul>` : '') + (prec ? `<h2 style="margin-top:${r.length ? 22 : 0}px">Par rapport à la dernière fois</h2><p style="margin-top:8px">${dv === null ? '' : dv === 0 ? 'Même volume total. ' : `<b>${nf(Math.abs(dv), 0)} % de volume ${dv > 0 ? 'en plus' : 'en moins'}</b>. `}${Math.abs(s.dur - prec.dur) < 60 ? 'Durée identique.' : `${duree(Math.abs(s.dur - prec.dur))} de ${s.dur > prec.dur ? 'plus' : 'moins'}.`}</p>` : ''),
    repartition: `<h2>Muscles travaillés</h2><div style="margin-top:8px">${Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, x]) => `<div class="bar"><span>${MUSCLES[k]}</span><i style="width:${x / mx * 100}%"></i><em>${nf(x)} sér.</em></div>`).join('')}</div><h2 style="margin-top:22px">Détail</h2>${lignes(s)}`,
    mot: d ? `<p class="mut">Ces résultats sont enregistrés pour ${esc(nom(u))}. Ils rejoindront son carnet à la prochaine ouverture de l’app sur son téléphone.</p>` : `<div class="col"><h2>Un mot pour le fil ?</h2><textarea id="mot" maxlength="500" placeholder="Comment c’était ?" aria-label="Mot de fin de séance">${esc(recap.mot || '')}</textarea>${recap.photo ? `<img class="ph" src="${esc(src(recap.photo))}" alt="Ta photo">` : ''}
    ${assets || D.local ? `<label class="b" style="cursor:pointer">${I.cam}<span>${recap.photo ? 'Changer la photo' : 'Ajouter une photo'}</span><input type="file" accept="image/*" data-p="recap" style="position:absolute;opacity:0;width:1px;min-height:1px;height:1px;padding:0"></label>` : ''}</div>`,
    publier: `<div class="col">${recap.maj ? `<div class="retenu"><div class="row sp"><b>« ${esc(recap.maj.nom)} » mise à jour pour la prochaine fois</b>${btn('defmaj', 'Annuler', 'c')}</div>${recap.maj.dit.map(t => `<p class="mut pt">${t}</p>`).join('')}</div>` : ''}${recap.hiit || trouver(recap.src) ? '' : btn('gardewk', recap.garde ? 'Enregistrée dans tes séances' : I.star + 'Garder cette séance pour la refaire', 'b', '', recap.garde ? 'disabled' : '')}${btn('publier', 'Publier dans le fil', 'b r l')}</div>`
  };
  return disposer('recap', H);
}
const lignes = s => `<ul class="li">${s.exos.map(x => `<li style="padding:11px 0"><b>${EX[x.id]?.nom || 'Exercice'}</b><p class="mut">${series(x.id, x.sets)}</p>${ecart(x.id, x.sets) ? `<p class="pt">${ecart(x.id, x.sets)}</p>` : ''}</li>`).join('')}</ul>`;

/* Réglages d'un exercice avant la séance ; on montre et on modifie les valeurs qui seront vraiment appliquées */
const effectif = i => { const { w, rep = 0, dif = 'normal' } = feuille.retour, x = regler(w, rep, dif)[i]; return { x, kg: poste(x).sets[0].k }; };
function reglages(i) {
  const { x, kg } = effectif(i), e = EX[x.id], t = e.mode === 'temps', c = (k, n, v, p, l = '') => `<div><span class="pt">${n}</span><div class="step">${btn('regl', '−', '', k + ' -' + p, `aria-label="${n}, moins"`)}<input id="x-${k}" data-x="${k}" inputmode="decimal" value="${v}" aria-label="${n}">${btn('regl', '+', '', k + ' ' + p, `aria-label="${n}, plus"`)}</div>${l}</div>`;
  return `<div class="regl">${c('n', e.uni ? 'Séries par côté' : 'Séries', x.n, 1)}${c('reps', t ? 'Secondes' : 'Répétitions', x.reps, t ? 5 : 1)}${t ? '' : c('kg', e.aide ? 'Aide, en kg' : e.mode === 'corps' ? 'Lest, en kg' : e.vf > 1 ? 'Kg par haltère' : 'Charge, en kg', nf(kg, 2).replace(/\s/g, ''), 1)}${c('repos', 'Repos, en secondes', x.repos, 15)}</div>${!t && x.kg == null ? `<p class="mut pt" style="margin-top:6px">${histo(x.id).length ? 'Charge reprise de ta dernière séance.' : 'Première fois : choisis ta charge, ou règle-la pendant la séance.'}</p>` : ''}
    ${chipsPrise(x.id, 'prisew', i)}<div class="chips" style="margin:12px 0 16px">${btn('swapx', I.swap + 'Remplacer', 'c row', i)}${btn('otex', I.bin + 'Retirer', 'c row', i)}</div>`;
}
const fixer = (i, k, v) => { const { w } = feuille.retour, x = w.exos[i]; if (k === 'reps') delete x.rs; x[k] = k === 'kg' ? Math.max(0, v) : k === 'n' ? Math.min(12, Math.max(1, Math.round(v))) : k === 'repos' ? Math.min(600, Math.max(0, Math.round(v))) : Math.max(1, Math.round(v)); x[{ n: 'nf', reps: 'rf', kg: 'kf', repos: 'pf' }[k]] = 1; w.mod = 1; };
/* ---------- Feuilles ---------- */
const chipsPrise = (id, a, v) => EX[id].prises ? `<div class="chips row" style="margin-top:8px"><span class="mut pt">Prise</span>${EX[id].prises.map(p => btn(a, prise(p), 'c', v + ' ' + p, `aria-pressed="${p === id}"`)).join('')}</div>` : '';
const noteEx = id => { const n = avis(id).note; return n ? `<div class="retenu row noteex"><p class="g1">${esc(n)}</p>${btn('notex', I.edit, 'ib', id, 'aria-label="Modifier la note"')}</div>` : ''; };
const puces = id => `<div class="chips">${btn('favex', I.star + 'Favori', 'c row', id, `aria-pressed="${!!avis(id).fav}"`)}${btn('nonex', I.x + 'Ne plus me le proposer', 'c row', id, `aria-pressed="${exclu(id)}"`)}</div>`;
const poignee = (x, i) => `<button class="ib poig" aria-label="Déplacer ${EX[x.id].nom}, position ${i + 1}. Flèches haut et bas au clavier">${I.poig}</button>`;
const tete = (t, x = '') => `<div class="sht"><h2>${t}</h2><span class="row">${x}${btn('ferme', I.x, 'ib', '', 'aria-label="Fermer"')}</span></div>`;
const F = {
  apres(f) { // séance déjà faite, saisie à la main
    const st = (i, j, c, v, l, p = 1) => `<div class="step">${btn('apas', '−', '', `${i} ${j} ${c} -${p}`, `aria-label="Moins de ${l}"`)}<input data-w="${i} ${j} ${c}" inputmode="decimal" value="${nf(v, 2).replace(/\s/g, '')}" aria-label="${l}, série ${j + 1}">${btn('apas', '+', '', `${i} ${j} ${c} ${p}`, `aria-label="Plus de ${l}"`)}</div>`;
    return tete('Séance déjà faite') + `<div class="col"><label>Nom<input data-n="nom" maxlength="60" value="${esc(f.w.nom)}"></label><div class="regl" style="margin:0"><label>Jour<input type="date" data-n="jour" max="${isoJour(Date.now())}" value="${f.jour}"></label><label>Début<input type="time" data-n="heure" value="${f.heure}"></label></div><label>Durée, en minutes<input data-n="dur" inputmode="numeric" value="${f.dur || ''}" placeholder="${dureeA(f)} (estimée)"></label></div>
      ${f.w.exos.map((x, i) => { const e = EX[x.id], t = e.mode === 'temps', u = x.sets[0].c; return `<section class="aex"><div class="row">${schema(x.id)}<h3 class="g1">${e.nom}</h3>${btn('aote', I.bin, 'ib', i, `aria-label="Retirer ${e.nom}"`)}</div>${chipsPrise(x.id, 'aprise', i)}${noteEx(x.id)}
        <div class="set mut pt ${t ? 'un' : ''}" style="padding:6px 0 0"><span></span>${t ? '' : `<span style="text-align:center">${e.aide ? 'Aide, kg' : e.mode === 'corps' ? 'Lest, kg' : e.vf > 1 ? 'Kg par haltère' : 'Kg'}</span>`}<span style="text-align:center">${t ? 'Secondes' : 'Répétitions'}</span><span></span></div>
        ${x.sets.map((q, j) => `<div class="set ${t ? 'un' : ''}"><span class="num">${u ? `${(j >> 1) + 1}<small>${q.c}</small>` : j + 1}</span>${t ? '' : st(i, j, 'k', q.k, 'kilos')}${st(i, j, 'r', q.r, t ? 'secondes' : 'répétitions', t ? 5 : 1)}${nS(x) > 1 && q.c !== 'D' ? btn('aserie-', I.x, 'ib', i + ' ' + j, `aria-label="Retirer la série ${u ? (j >> 1) + 1 : j + 1}"`) : '<span></span>'}</div>`).join('')}
        <div class="row" style="margin-top:6px">${btn('aserie+', I.plus + 'Série', 'b', i)}${avis(x.id).note ? '' : btn('notex', I.edit + 'Note', 'b', x.id)}</div></section>`; }).join('')}
      <div class="col" style="margin-top:18px">${btn('biblio', I.plus + (f.w.exos.length ? 'Ajouter un exercice' : 'Choisir les exercices'), 'b l' + (f.w.exos.length ? '' : ' r'), 'apres')}${f.w.exos.length ? btn('apresok', 'Enregistrer la séance', 'b r l') + btn('apresvide', 'Tout effacer', 'lien') : ''}</div>`;
  },
  voir({ w: base, rep = 0, dif = 'normal', duo = '' }) {
    if (!base.exos.length) return tete(esc(base.nom), btn('renomme', I.edit, 'ib', '', 'aria-label="Renommer"')) + `<p class="mut" style="margin:4px 0 16px">Ta séance est vide. Cherche tes exercices un par un pour la remplir.</p>${btn('biblio', I.plus + 'Ajouter des exercices', 'b r l', 'voir')}`;
    const w = { ...base, exos: regler(base, rep, dif) }, moy = rep || Math.min(240, Math.max(15, Math.round(base.exos.reduce((a, x) => a + x.repos, 0) / base.exos.length / 15) * 15));
    const manque = w.exos.filter(x => !dispo(EX[x.id])).length, m = norme(parMuscle(w.exos));
    return tete(esc(w.nom), (w.neuf || String(w.id).startsWith('wk_') ? btn('renomme', I.edit, 'ib', '', 'aria-label="Renommer"') : '') + (w.id ? btn('fav', I.star, 'ib ' + (favs().includes(w.id) ? 'on' : ''), w.id, 'aria-label="Favori"') : '')) + `<p class="mut">${pl(w.exos.reduce((a, x) => a + x.n, 0), 'série')}, environ ${estime(w)} min</p>${w.gen ? `<div style="margin-top:10px">${segm('genb', U.nb, [[4, '30 min'], [6, '45 min'], [8, '1 h']])}</div>` : ''}${carte(m)}
      <div class="row" style="border-top:1px solid var(--line);margin-top:12px;padding-top:6px">${carte(ECHAUFFEMENTS.find(x => x.id === monEch().id)?.muscles || {}, 'p mini2')}<span class="g1"><b>Échauffement</b><br><span class="mut pt">${libEch()}</span></span>${btn('ech', 'Changer', 'b')}</div>
      <div class="col" style="border-top:1px solid var(--line);margin-top:6px;padding:12px 0"><div><b>Difficulté</b><div style="margin:6px 0">${segm('dif', dif, Object.entries(DIF).map(([k, d]) => [k, d.t]))}</div><p class="mut pt">${DIF[dif].d}</p></div>
      <div><div class="row sp"><label for="rep" style="font-size:16px;font-weight:600">Repos entre les séries</label><output id="repv" for="rep">${rep ? hms(rep) : 'comme prévu'}</output></div><input type="range" id="rep" data-c="rep" min="15" max="240" step="15" value="${moy}" aria-valuetext="${rep ? hms(rep) : 'comme prévu'}">${rep ? `<div class="row sp"><p class="mut pt g1">${bilanRepos(base)}</p>${btn('repdef', 'Comme prévu', 'c')}</div>` : '<p class="mut pt">Si tu le changes, la séance garde la même durée.</p>'}</div></div>
      ${autres().length ? `<div style="border-top:1px solid var(--line);padding:12px 0"><b>Avec qui ?</b><div class="chips" style="margin-top:8px">${btn('duo', 'Solo', 'c', '', `aria-pressed="${!duo}"`)}${autres().map(u => btn('duo', esc(nom(u)), 'c', u, `aria-pressed="${duo === u}"`)).join('')}</div>${duo ? `<p class="mut pt" style="margin-top:8px">Vous alternez sur ce téléphone. Chacun a ses charges, son repos, et la séance dans son carnet.</p>` : ''}</div>` : ''}
      ${(w.ch || []).map(([a, b]) => `<p class="pt" style="padding:4px 0">${EX[a].nom} est exclu${b ? `, remplacé par ${EX[b].nom.toLowerCase()}` : ', retiré de cette séance'}.</p>`).join('')}
      <ul class="li tri" data-tri="voir">${w.exos.map((x, i) => `<li class="row" data-i="${i}">${poignee(x, i)}${btn('exow', `${schema(x.id)}<span class="g1"><b>${EX[x.id].nom}</b>${avis(x.id).fav ? ' <span class="etoile">' + I.star + '</span>' : ''}<br><span class="mut pt">${x.n} × ${repsTxt(x)}${EX[x.id].mode === 'temps' ? ' s' : ''}${EX[x.id].uni ? ' par côté' : ''}${x.kg != null ? `, ${nf(x.kg, 2)} kg` : ''}, repos ${hms(x.repos)}${dispo(EX[x.id]) ? '' : '<br><span style="color:var(--red)">Matériel manquant</span>'}</span></span>`, 'it g1', i)}${btn('swap', I.swap, 'ib', 'voir ' + i, `aria-label="Remplacer ${EX[x.id].nom}"`)}</li>`).join('')}<li data-fixe>${btn('biblio', `<span class="plus1">${I.plus}</span><span class="g1"><b>Ajouter un exercice</b></span>`, 'it', 'voir')}</li></ul>
      <div class="col" style="margin-top:16px">${btn('go', I.play + (duo ? `Commencer avec ${esc(nom(duo))}` : 'Commencer'), 'b r l', '', w.exos.length ? '' : 'disabled')}${btn('apresw', 'Je l’ai déjà faite', 'b l')}${manque ? btn('adapte', 'Adapter à mon matériel', 'b l') : ''}${w.exos.length && (w.mod || w.gen) ? btn('garderw', String(w.id).startsWith('wk_') ? 'Enregistrer les modifications' : 'Garder cette séance', 'b l') : ''}${w.gen ? btn('gen', I.swap + 'Autre idée', 'b l') : ''}${w.modif ? btn('origine', 'Revenir à la version d’origine', 'b l', w.id) : ''}${String(w.id).startsWith('wk_') ? btn('supwk', I.bin + 'Supprimer cette séance', 'b l', w.id) : ''}</div>`;
  },
  hiit({ w, duo = '' }) {
    const h = w.hiit, c = (k, n, v) => `<div><span class="pt">${n}</span><div class="step">${btn('hregl', '−', '', k + ' -1', `aria-label="${n}, moins"`)}<output class="n" style="text-align:center;font-size:22px">${v}</output>${btn('hregl', '+', '', k + ' 1', `aria-label="${n}, plus"`)}</div></div>`, mien = String(w.id).startsWith('hi_');
    return tete(esc(w.nom), w.neuf || w.gen || mien ? btn('renomme', I.edit, 'ib', '', 'aria-label="Renommer"') : '') + `<p class="mut">${w.exos.length ? `${duree(dureeH(w))}, dont ${hms(h.w * h.t * w.exos.length)} d’effort` : 'Ajoute au moins un exercice.'}</p>${w.exos.length ? carte(norme(parMuscle(w.exos))) : ''}
      <div class="regl">${c('w', 'Effort', h.w + ' s')}${c('r', 'Repos', h.r + ' s')}${c('t', 'Tours', h.t)}${c('p', 'Pause entre les tours', h.p ? hms(h.p) : 'aucune')}</div>
      <div class="row" style="border-top:1px solid var(--line);margin-top:14px;padding-top:6px">${carte(ECHAUFFEMENTS.find(x => x.id === monEch().id)?.muscles || {}, 'p mini2')}<span class="g1"><b>Échauffement</b><br><span class="mut pt">${libEch()}</span></span>${btn('ech', 'Changer', 'b')}</div>
      ${autres().length ? `<div style="border-top:1px solid var(--line);margin-top:6px;padding:12px 0"><b>Avec qui ?</b><div class="chips" style="margin-top:8px">${btn('duo', 'Solo', 'c', '', `aria-pressed="${!duo}"`)}${autres().map(u => btn('duo', esc(nom(u)), 'c', u, `aria-pressed="${duo === u}"`)).join('')}</div>${duo ? '<p class="mut pt" style="margin-top:8px">Vous faites les mêmes exercices en même temps. La séance va dans vos deux carnets.</p>' : ''}</div>` : ''}
      ${(w.ch || []).map(([a, b]) => `<p class="pt" style="padding:4px 0">${EX[a].nom} est exclu${b ? `, remplacé par ${EX[b].nom.toLowerCase()}` : ', retiré de cette séance'}.</p>`).join('')}
      <ul class="li tri" data-tri="hiit">${w.exos.map((x, i) => `<li class="row" data-i="${i}">${poignee(x, i)}${btn('exo', `${schema(x.id)}<span class="g1"><b>${EX[x.id].nom}</b>${EX[x.id].uni ? '<br><span class="mut pt">Change de côté à mi-temps</span>' : ''}${dispo(EX[x.id]) ? '' : '<br><span class="pt" style="color:var(--red)">Matériel manquant</span>'}</span>`, 'it g1', x.id)}${btn('hote', I.x, 'ib', i, `aria-label="Retirer ${EX[x.id].nom}"`)}${btn('swap', I.swap, 'ib', 'voir ' + i, `aria-label="Remplacer ${EX[x.id].nom}"`)}</li>`).join('')}<li data-fixe>${btn('biblio', `<span class="plus1">${I.plus}</span><span class="g1"><b>Ajouter un exercice</b></span>`, 'it', 'voir')}</li></ul>
      <div class="col" style="margin-top:16px">${btn('hgo', I.play + (duo ? `Commencer avec ${esc(nom(duo))}` : 'Commencer'), 'b r l', '', w.exos.length ? '' : 'disabled')}${w.exos.length && w.mod ? btn('hgarde', mien ? 'Enregistrer les modifications' : 'Garder ce HIIT', 'b l') : ''}${w.gen ? btn('hgen', I.swap + 'Autre idée', 'b l') : ''}${mien ? btn('hsup', I.bin + 'Supprimer ce HIIT', 'b l', w.id) : ''}</div>`;
  },
  nomw({ w, garde }) { return tete(garde ? 'Garder cette séance' : 'Nom de la séance') + `<label>Nom<input id="nomw" maxlength="60" value="${esc(w.nom)}" placeholder="Ma séance du mardi"></label><div style="margin-top:14px">${btn('nomok', garde ? 'Enregistrer' : 'Valider', 'b r l')}</div>`; },
  biblio({ mode }) {
    const multi = /voir|apres/.test(mode), pris = id => multi && feuille.retour.w.exos.some(x => x.id === id), nb = multi ? feuille.retour.w.exos.length : 0;
    const q = U.recherche.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return tete({ voir: 'Ajouter un exercice', apres: 'Exercices faits', seance: 'Ajouter à la séance' }[mode] || 'Exercices') + `<input id="rech" type="search" data-r value="${esc(U.recherche)}" placeholder="Rechercher" aria-label="Rechercher un exercice"><div class="chips" style="margin-top:10px">${btn('filtre', 'Tous', 'c', '', `aria-pressed="${!U.filtre}"`)}${Object.entries(MUSCLES).map(([k, v]) => btn('filtre', v, 'c', k, `aria-pressed="${U.filtre === k}"`)).join('')}</div>
      <label class="ck"><input type="checkbox" id="pdc" data-c="pdc" ${U.pdc ? 'checked' : ''}>Sans matériel seulement</label>${EXOS.some(e => avis(e.id).fav) ? `<label class="ck"><input type="checkbox" id="favs" data-c="favs" ${U.favs ? 'checked' : ''}>Mes favoris seulement</label>` : ''}${outils() ? `<label class="ck"><input type="checkbox" id="tousexos" data-c="tous" ${U.tousExos ? 'checked' : ''}>Montrer aussi ce qui demande un autre matériel</label>` : ''}
      <ul class="li">${BASES.filter(e => (!U.filtre || e.prim.includes(U.filtre)) && (U.tousExos || dispo(e)) && (!U.pdc || !e.mat.length) && !exclu(e.id) && (!U.favs || avis(e.id).fav) && e.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(q)).map(e => `<li class="row">${btn(mode ? 'prendre' : 'exo', `${schema(e.id)}<span class="g1"><b>${e.nom}</b><br><span class="mut pt">${e.prim.map(m => MUSCLES[m]).join(', ')}</span></span>${mode ? pris(e.id) ? `<span class="coche oui">${I.ok}</span>` : I.plus : I.right}`, 'it g1', e.id, multi ? `aria-pressed="${pris(e.id)}"` : '')}</li>`).join('') || '<li class="mut" style="padding:16px 0">Aucun exercice ne correspond.</li>'}</ul>${multi ? `<div class="pied">${btn('ferme', nb ? `Voir ma séance, ${pl(nb, 'exercice')}` : 'Revenir', 'b r l')}</div>` : ''}`;
  },
  exo({ id, i }) {
    const e = EX[id];
    return tete(e.nom) + schema(id, 1) + noteEx(id) + (i == null ? '' : reglages(i)) + `<p style="margin-top:6px"><b>Principaux :</b> ${e.prim.map(m => MUSCLES[m].toLowerCase()).join(', ')}</p>${e.sec.length ? `<p><b>Secondaires :</b> ${e.sec.map(m => MUSCLES[m].toLowerCase()).join(', ')}</p>` : ''}<p><b>Matériel :</b> ${nomMat(e).join(', ') || 'aucun'}</p><ul style="padding-left:20px">${e.cues.map(c => `<li>${c}</li>`).join('')}</ul>${carte({ ...Object.fromEntries(e.sec.map(m => [m, .3])), ...Object.fromEntries(e.prim.map(m => [m, 1])) })}${avis(id).note ? '' : `<div style="margin-top:14px">${btn('notex', I.edit + 'Ajouter une note', 'b l', id)}</div>`}<div style="margin-top:14px">${puces(id)}</div><div style="margin-top:14px">${btn('perf', 'Voir mes performances', 'b l', id)}</div>`;
  },
  perf({ id }) {
    const h = histo(id), b = meilleur(h), e = EX[id], poids = b.k > 0 && e.mode !== 'temps' && !e.aide, u = e.mode === 'temps' ? 's' : 'reps';
    if (!h.length) return tete(e.nom) + '<p class="mut" style="padding:10px 0 20px">Pas encore de série enregistrée sur cet exercice.</p>';
    return tete(e.nom) + noteEx(id) + `<div class="w2" style="margin:8px 0 18px">${stat([...(poids ? [[nf(b.k, 2) + ' kg', 'charge max']] : [[b.r + ' ' + u, 'record']]), ...(b.m && e.mode === 'kg' ? [[nf(b.m, 0) + ' kg', 'max estimé sur 1 rep']] : []), [txt(id, top1(id, h[0].sets)), 'dernière fois'], [h.length, 'fois réalisé']])}</div><h3>${poids ? 'Charge la plus lourde par séance, en kg' : 'Meilleure série par séance, en ' + u}</h3>${courbe(h.map(x => [x.ts, poids ? Math.max(...x.sets.map(s => s.k)) : Math.max(...x.sets.map(s => s.r))]), poids ? 'kg' : u)}
      <ul class="li">${h.slice(0, 40).map(x => `<li style="padding:11px 0"><b>${quand(x.ts)}</b><p class="mut">${series(id, x.sets)}</p>${ecart(id, x.sets) ? `<p class="pt">${ecart(id, x.sets)}</p>` : ''}</li>`).join('')}</ul>${b.m && e.mode === 'kg' ? '<p class="mut pt" style="margin-top:10px">Le max sur une répétition est estimé avec la formule d’Epley, sur les séries de 12 reps ou moins.</p>' : ''}`;
  },
  detail({ u, id }) {
    const s = seances(u).find(x => x.id === id); if (!s) return tete('Séance supprimée');
    const r = records({ ...s, u });
    return tete(esc(s.nom)) + `<p class="mut">${esc(nom(u))}, ${quand(s.ts)}${avecTxt(s)}${s.ech ? `<br>Échauffement : ${esc(s.ech.nom.toLowerCase())}, ${duree(s.ech.s)}` : ''}</p><div style="margin:14px 0">${stat(s.hiit ? [[duree(s.dur), 'durée'], [hms(effort(s)), 'd’effort'], [toursFaits(s), toursFaits(s) > 1 ? 'tours' : 'tour']] : [[duree(s.dur), 'durée'], [nbs(s), 'séries'], [tonnes(vol(s)), 'soulevés']])}</div>${carte(norme(parMuscle(s.exos)))}${r.map(x => `<p class="rec" style="display:flex;margin-top:8px">${I.med}${EX[x.id].nom} : ${x.t}</p>`).join('')}${lignes(s)}<div class="col" style="margin-top:16px">${btn('coms', I.bulle + (coms(id).length ? `Commentaires (${coms(id).length})` : 'Commenter'), 'b l', u + '/' + id)}${btn('refaire', I.play + 'Refaire cette séance', 'b l r', u + '/' + id)}${u === D.me ? `<label>Mot<textarea id="motmaj" maxlength="500">${esc(s.mot)}</textarea></label><div class="row">${btn('motsave', 'Enregistrer le mot', 'b g1', id)}${btn('supsea', I.bin + 'Supprimer', 'b', id)}</div>` : ''}</div>`;
  },
  athlete({ u }) {
    const l = seances(u), ids = [...new Set(l.flatMap(s => s.exos.map(x => x.id)))].filter(i => EX[i] && !EX[i].aide).map(i => [i, meilleur(histo(i, u))]).filter(x => x[1].k).sort((a, b) => b[1].k - a[1].k).slice(0, 8), m = parMuscle(l.filter(s => s.ts > Date.now() - 30 * J).flatMap(s => s.exos));
    return tete('') + enTete(u) + `<h3 style="margin-top:22px">Muscles travaillés sur 30 jours</h3>${carte(norme(m))}${ids.length ? `<h3 style="margin-top:18px">Meilleures charges</h3><ul class="li">${ids.map(([i, b]) => `<li class="row sp" style="padding:11px 0"><span>${EX[i].nom}</span><b class="n" style="font-size:22px">${nf(b.k, 2)} kg</b></li>`).join('')}</ul>` : ''}`;
  },
  fiche() {
    const a = D.ath[D.me] || {}, p = profil(), f = feuille;
    return (a.pseudo ? tete('Ma fiche') : '<h2 style="padding:12px 0 6px">Crée ta fiche d’athlète</h2><p class="mut" style="margin-bottom:14px">Ton prénom et ta photo apparaîtront dans le fil.</p>') + `<form data-f="fiche" class="col"><div class="row">${f.photo && src(f.photo) ? `<img class="av g" src="${esc(src(f.photo))}" alt="">` : `<span class="av g">${I.cam}</span>`}${assets || D.local ? `<label class="b" style="cursor:pointer"><span>${f.photo ? 'Changer la photo' : 'Ajouter une photo'}</span><input type="file" accept="image/*" data-p="fiche" style="position:absolute;opacity:0;width:1px;min-height:1px;height:1px;padding:0"></label>` : ''}</div>
      <label>Prénom ou pseudo<input id="f-pseudo" name="pseudo" required maxlength="30" value="${esc(a.pseudo)}"></label><label>Objectif<input id="f-obj" name="objectif" maxlength="60" value="${esc(a.objectif)}" placeholder="Prendre en force, bouger 3 fois par semaine"></label><label>À propos<textarea id="f-bio" name="bio" maxlength="300">${esc(a.bio)}</textarea></label>
      <div class="row"><label class="g1">Taille, en cm<input id="f-taille" name="taille" inputmode="decimal" value="${esc(p.taille || '')}"></label><label class="g1">Poids, en kg<input id="f-poids" name="poids" inputmode="decimal" value="${esc((p.pesees || []).at(-1)?.k ?? '')}"></label></div><label class="ck"><input type="checkbox" id="f-vis" name="visible" ${p.visible ? 'checked' : ''}>Montrer ma taille et mon poids aux autres</label>${btn('', a.pseudo ? 'Enregistrer' : 'Créer ma fiche', 'b r l', '', 'type="submit"')}</form>`;
  },
  outil() { const f = feuille; return tete('Créer un outil') + `<label>Nom<input id="outnom" maxlength="40" value="${esc(f.nom || '')}" placeholder="Sac à dos lesté"></label><label style="margin-top:14px">Il s’utilise comme<select id="outeq"><option value="">Rien de la liste, je le note seulement</option>${OUTILS.map(([g, l]) => `<optgroup label="${g}">${l.map(([id, n]) => `<option value="${id}">${n}</option>`).join('')}</optgroup>`).join('')}</select></label><p class="mut pt" style="margin:8px 0 16px">L’app te proposera les exercices qui se font avec cet équivalent.</p>${btn('outok', 'Ajouter', 'b r l')}`; },
  swap() {
    const l = cible(), x = l[feuille.i], e = EX[x.id], f = feuille.f || '', faites = feuille.ou === 'sess' ? tousS(x).filter(s => s.ok).length : 0;
    const r = remplacants(x.id, l.map(y => y.id)).filter(y => dispo(y) && (f !== 'rien' || !y.mat.length) && (f !== 'autre' || !commun(y.outs, e.outs))).slice(0, 12);
    return tete('Remplacer') + `<p><b>${e.nom}</b> <span class="mut">par un exercice qui travaille ${e.prim.map(m => MUSCLES[m].toLowerCase()).join(', ')}.</span></p>${faites ? '<p class="mut pt">Tes séries déjà validées sont gardées, le remplaçant prend la suite.</p>' : ''}
      <div class="chips" style="margin-top:12px">${[['', 'Les plus proches'], ...(e.mat.length ? [['autre', 'Autre matériel']] : []), ['rien', 'Sans matériel']].map(([k, t]) => btn('swapf', t, 'c', k, `aria-pressed="${k === f}"`)).join('')}</div>
      <ul class="li">${r.map(y => `<li>${btn('swapok', `${schema(y.id)}<span class="g1"><b>${y.nom}</b><br><span class="mut pt">${nomMat(y).join(', ').replace(/^./, c => c.toUpperCase()) || 'Sans matériel'}<br>${y.prim.map(m => MUSCLES[m]).join(', ')}</span></span>`, 'it', y.id)}</li>`).join('') || '<li style="padding:14px 0">Aucun équivalent ici. Essaie un autre filtre.</li>'}</ul>`;
  },
  ordre() {
    return tete('Programme') + `<p class="mut">Glisse la poignée pour changer l’ordre, touche un exercice pour y aller.</p><ul class="li tri" data-tri="sess">${sess.exos.map((x, i) => `<li class="row" data-i="${i}">${poignee(x, i)}${btn('allerf', `<span class="g1"><b>${EX[x.id].nom}</b><br><span class="mut pt">${finie(x) ? 'Terminé' : sess.duo && !sess.stop ? `Toi ${compteS(x, 0)}, ${esc(nom(sess.duo))} ${compteS(x, 1)}` : `${Math.floor(demi(x.sets.filter(y => y.ok)))} sur ${nS(x)} séries`}${i === sess.i ? ', en cours' : ''}</span></span>`, 'it g1', i)}${btn('swap', I.swap, 'ib', 'sess ' + i, `aria-label="Remplacer ${EX[x.id].nom}"`)}</li>`).join('')}</ul><div style="margin-top:14px">${btn('ajout', I.plus + 'Ajouter un exercice', 'b l')}${sess.duo && !sess.stop ? btn('duostop', `${esc(nom(sess.duo))} s’arrête là`, 'lien') : ''}</div>`;
  },
  ech() {
    const c = feuille.c, lib = c.id === 'libre';
    return tete('Échauffement') + `<p class="mut">Il s’ajoute avant chaque séance, quelle qu’elle soit.</p><div class="chips" style="margin:14px 0">${[...ECHAUFFEMENTS.filter(x => !x.outil || ai(x.outil) || x.id === c.id).map(x => [x.id, x.nom]), ['libre', 'Autre'], ['aucun', 'Aucun']].map(([k, n]) => btn('echid', n, 'c', k, `aria-pressed="${k === c.id}"`)).join('')}</div>
      ${lib ? `<label>Ton échauffement<input id="echnom" maxlength="50" value="${esc(c.nom)}" placeholder="Natation, étirements actifs, boxe"></label>` : ''}${c.id === 'aucun' ? '' : `<div class="row sp" style="margin:14px 0"><b>Durée</b><div class="step" style="width:190px">${btn('echmin', '−', '', -1, 'aria-label="Une minute de moins"')}<output class="n" style="text-align:center;font-size:22px">${c.min} min</output>${btn('echmin', '+', '', 1, 'aria-label="Une minute de plus"')}</div></div>`}
      ${btn('echok', 'Enregistrer', 'b r l')}`;
  },
  ecrire({ id, t, photo: ph }) {
    return tete(id ? 'Modifier mon message' : 'Publier un message') + `<textarea id="posttxt" maxlength="1000" style="min-height:120px" placeholder="Quoi de neuf ?" aria-label="Ton message">${esc(t || '')}</textarea>${ph && src(ph) ? `<img class="ph" style="margin-top:12px;max-height:260px" src="${esc(src(ph))}" alt="Ta photo">` : ''}
      <div class="row" style="margin-top:12px">${assets || D.local ? `<label class="b g1" style="cursor:pointer;font-size:16px">${I.cam}<span>${ph ? 'Changer' : 'Ajouter une photo'}</span><input type="file" accept="image/*" data-p="post" style="position:absolute;opacity:0;width:1px;min-height:1px;height:1px;padding:0"></label>` : ''}${ph ? btn('postsans', 'Retirer la photo', 'b g1') : ''}</div>
      <div style="margin-top:12px">${btn('postok', id ? 'Enregistrer' : 'Publier', 'b r l')}</div><p class="mut pt" style="margin-top:10px">Visible par tous les athlètes.</p>`;
  },
  coms({ u, id, t }) {
    const s = element(u, id), l = coms(id); if (!s) return tete('Publication supprimée');
    return tete('Commentaires') + `<p class="mut">${s.nom ? `${esc(s.nom)}, ${u === D.me ? 'ta séance' : 'séance de ' + esc(nom(u))}` : u === D.me ? 'Ton message' : 'Message de ' + esc(nom(u))}</p>${l.map(c => unCom(c, 1)).join('') || '<p class="mut" style="padding:16px 0">Aucun commentaire. Lance la conversation.</p>'}<form data-f="com" class="row" style="margin-top:14px;align-items:end"><textarea id="comtexte" name="t" maxlength="500" style="min-height:48px" rows="1" placeholder="Écris un commentaire" aria-label="Ton commentaire">${esc(t || '')}</textarea>${btn('', 'Envoyer', 'b r', '', 'type="submit"')}</form>`;
  },
  corps({ p, a, b, coupe = 50 }) { // comparaison avant / après d'une pose
    const l = moisDe(p), ici = l.includes(moisIci()), A0 = l.includes(a) ? a : l[0], B0 = l.includes(b) ? b : l.at(-1), im = (m, c) => { const u = vuePhoto(m, p); return u ? `<img src="${u}" alt="${maj1(nomMois(m))}" ${c || ''}>` : ''; }, choix = (q, v) => `<label class="g1">${q === 'a' ? 'Avant' : 'Après'}<select id="mo${q}" data-c="mo${q}">${l.map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${maj1(nomMois(m, 1))}</option>`).join('')}</select></label>`;
    const poses = `<div style="margin:12px 0 4px">${segm('posev', p, POSES)}</div>`; // sous la photo, toujours à la même hauteur
    return tete('Photos de suivi') + (l.length ? `<div class="cadre">${im(B0) || '<p class="attend">Chargement de la photo…</p>'}${l.length > 1 ? im(A0, `class="dessus" style="clip-path:inset(0 ${100 - coupe}% 0 0)"`) + `<i class="trait" style="left:${coupe}%"></i>` : ''}</div>${poses}${l.length > 1 ? `<input type="range" class="cur" id="coupe" min="0" max="100" value="${coupe}" aria-label="Comparer avant et après"><div class="row">${choix('a', A0)}${choix('b', B0)}</div>` : `<p class="mut pt" style="text-align:center;margin-top:8px">${maj1(nomMois(l[0]))}</p>`}` : `<div class="cadre vide"><p>Pas encore de photo dans cette pose.<br><br>Pour bien comparer ensuite, garde le même endroit, la même lumière et la même distance.</p></div>${poses}`)
      + `<div class="col" style="margin-top:14px">${notesPh()[p] ? `<div class="retenu"><div class="row sp"><b>Comment la prendre</b>${btn('noteph', I.edit, 'ib', p, 'aria-label="Modifier la note"')}</div><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(notesPh()[p])}</p></div>` : btn('noteph', I.edit + 'Noter comment prendre cette photo', 'b l', p)}${navigator.mediaDevices?.getUserMedia ? btn('viseur', I.cam + `<span>${ici ? 'Reprendre la photo de ce mois' : 'Prendre la photo de ' + nomMois(moisIci()).split(' ')[0]}</span>`, 'b r l', p) : ''}<label class="b" style="cursor:pointer;font-size:16px">${I.cam}<span>Choisir une photo existante</span><input type="file" accept="image/*" data-p="corps" style="position:absolute;opacity:0;width:1px;min-height:1px;height:1px;padding:0"></label>${l.length ? btn('supphoto', I.bin + `Supprimer ${nomMois(B0)}`, 'b l', B0) : ''}</div><p class="mut pt" style="margin-top:12px">Ces photos restent dans ton espace privé : elles ne vont ni dans le fil, ni sur ta fiche.</p>`;
  },
  hevy(f) {
    if (f.fait) return tete('Import terminé') + `<p>${pl(f.fait, 'séance importée', 'séances importées')}. Elles sont dans ton historique, tes statistiques et tes records, pas dans le fil.</p><div style="margin-top:16px">${btn('ferme', 'Fermer', 'b r l')}</div>`;
    if (f.n != null) return tete('Import en cours') + `<p role="status">${f.n} sur ${f.r.res.length} séances…</p><p class="mut pt" style="margin-top:8px">Garde l’app ouverte.</p>`;
    if (!f.r) return tete('Importer depuis Hevy') + `<p>Dans Hevy : Profil, Réglages, Exporter les données, puis choisis le fichier CSV ici.</p><p class="mut pt" style="margin:8px 0 16px">Les séances iront dans ton historique et tes records, sans apparaître dans le fil.</p><label class="b r l fichier" style="font-size:16px">Choisir le fichier<input type="file" accept=".csv,text/csv" data-p="hevy"></label>`;
    const { res, inconnus, series, deja } = f.r, ic = Object.entries(inconnus), d = res.length ? [res[0].v.ts, res.at(-1).v.ts].map(t => new Date(t).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })) : [];
    return tete('Importer depuis Hevy') + `<div class="w2" style="margin:8px 0 14px">${stat([[res.length, 'séances'], [series, 'séries']])}</div>${res.length ? `<p>De ${d[0]} à ${d[1]}.</p>` : ''}${deja ? `<p class="pt" style="margin-top:8px">${pl(deja, 'séance est déjà importée', 'séances sont déjà importées')} : elle${deja > 1 ? 's seront remplacées' : ' sera remplacée'}, sans doublon.</p>` : ''}${ic.length ? `<p class="pt" style="margin-top:8px"><b>Non reconnus, ignorés :</b> ${ic.map(([t, n]) => `${esc(t)} (${n})`).join(', ')}.</p>` : ''}<div class="col" style="margin-top:16px">${res.length ? btn('hevyok', `Importer ${pl(res.length, 'séance')}`, 'b r l') : ''}${btn('ferme', 'Annuler', 'b l')}</div>`;
  },
  mens() { const d = mens().at(-1)?.v || {}; return tete('Mensurations') + `<p class="mut pt" style="margin-bottom:12px">En centimètres. Remplis seulement ce que tu mesures, les valeurs proposées sont les dernières.</p><div class="regl">${MENS.map(([k, n]) => `<label>${n}<input id="m-${k}" inputmode="decimal" placeholder="${d[k] ? nf(d[k]) : '—'}"></label>`).join('')}</div><div style="margin-top:16px">${btn('mensok', 'Enregistrer', 'b r l')}</div>`; },
  mensv({ m: k }) { const h = mensDe(k), n = MENS.find(x => x[0] === k)[1]; return tete(n) + (h.length > 1 ? courbe(h, 'cm') : '') + `<ul class="li">${h.slice().reverse().slice(0, 40).map(([d, v]) => `<li class="row sp" style="padding:10px 0"><span>${quand(d).split(',')[0]}</span><b>${nf(v)} cm</b></li>`).join('')}</ul>`; },
  notex({ id }) { return tete('Note') + `<label>${EX[id].nom}<textarea id="notetxt" maxlength="500" style="min-height:120px" placeholder="Réglage du siège, prise, point à surveiller">${esc(avis(id).note || '')}</textarea></label><p class="mut pt" style="margin:8px 0 14px">Elle s’affiche à chaque fois que tu fais cet exercice. Toi seul la vois.</p>${btn('notexok', 'Enregistrer', 'b r l', id)}`; },
  noteph({ p }) { return tete('Comment la prendre') + `<label>${POSES.find(x => x[0] === p)[1]}<textarea id="notetxt" maxlength="300" placeholder="Endroit, lumière, distance, hauteur du téléphone, heure">${esc(notesPh()[p] || '')}</textarea></label><p class="mut pt" style="margin:8px 0 14px">Cette note s’affichera chaque mois avant la photo.</p>${btn('noteok', 'Enregistrer', 'b r l', p)}`; },
  aligne({ p }) {
    const cur = (id, n, mi, ma, v, pas = 1) => `<label class="reg"><span>${n}</span><input type="range" class="cur" id="${id}" min="${mi}" max="${ma}" step="${pas}" value="${v}"></label>`;
    return tete(AL.ref ? 'Aligne ta photo' : 'Cadre ta photo') + `<p class="mut pt" style="margin-bottom:10px">${AL.ref ? `En transparence, ta photo de ${nomMois(AL.mois)}. ` : ''}Un doigt pour déplacer, deux pour zoomer et tourner.</p><div class="cadre" id="cadre">${AL.ref ? `<img src="${AL.ref}" alt="" class="fili">` : ''}</div>${AL.ref ? cur('alo', 'Filigrane', 0, 90, AL.op) : ''}${cur('alz', 'Zoom', 40, 400, AL.s * 100)}${cur('alr', 'Rotation', -30, 30, AL.r, .5)}<label style="margin-top:8px">Comment tu l’as prise<textarea id="alnote" maxlength="300" rows="2" style="min-height:64px" placeholder="Salle de bain, lumière allumée, téléphone sur l’étagère, à 2 m">${esc(AL.note)}</textarea></label><div style="margin-top:12px">${btn('alok', 'Enregistrer', 'b r l')}</div>`;
  },
  bilan({ t }) { // un mois en une roue
    const d = new Date(t), m = k => new Date(d.getFullYear(), d.getMonth() + k, 1).getTime(), l = entre(t, m(1)), av0 = entre(m(-1), t), nomM = k => new Date(m(k)).toLocaleDateString('fr-FR', { month: 'long' });
    return tete(d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())) + `<div style="margin:6px 0 14px">${stat([[l.length, l.length > 1 ? 'séances' : 'séance'], [duree(l.reduce((a, s) => a + s.dur, 0)), 'd’entraînement'], [tonnes(l.reduce((a, s) => a + vol(s), 0)), 'soulevés']])}</div><h3>Séries par groupe musculaire</h3>${roue(parGroupe(l.flatMap(s => s.exos)), parGroupe(av0.flatMap(s => s.exos)))}${av0.length ? `<p class="mut pt">En pointillés, ${nomM(-1)}.</p>` : ''}`;
  },
  jour({ titre, l }) { return tete(titre) + `<ul class="li">${l.map(s => `<li>${btn('detail', `<span class="g1"><h3>${esc(s.nom)}</h3><span class="mut pt">${quand(s.ts)}, ${resume(s)}</span></span>${I.right}`, 'it', D.me + '/' + s.id)}</li>`).join('')}</ul>`; },
  colleth() { return tete('Coller un modèle') + `<p class="mut" style="margin-bottom:10px">Colle le texte copié depuis l’atelier. Il sera ajouté à tes thèmes et appliqué.</p><textarea id="thtexte" style="min-height:200px" aria-label="Modèle de thème"></textarea><div style="margin-top:12px">${btn('collok', 'Ajouter et appliquer', 'b r l')}</div>`; },
  confirme({ t, d, a, v, ok }) { return tete(t) + `<p style="margin-bottom:18px">${d}</p><div class="row">${btn('ferme', 'Annuler', 'b g1')}${btn(a, ok, 'b r g1', v)}</div>`; }
};

/* ================= Rendu ================= */
function rendre(sens) {
  theme();
  const y = $('#sh>div')?.scrollTop, k = feuille?.k;
  const nv = !D.pret ? null : recap ? 'recap' : plein && sess ? 'seance' : U.tab;
  if (nv) {
    const h = nv === 'recap' ? vRecap() : nv === 'seance' ? enEch() ? vEch() : sess.hiit ? vHiit() : vSeance() : V[nv](), ch = nv + (nv === 'seance' ? enEch() ? 'e' : sess.hiit ? 'h' + posH().i : sess.exos[sess.i].id : '') !== dern;
    app.innerHTML = `<div class="${ch || sens ? 'v' : ''} ${sens < 0 ? 'g' : ''}">${h}</div>`; dern = nv + (nv === 'seance' ? enEch() ? 'e' : sess.hiit ? 'h' + posH().i : sess.exos[sess.i].id : '');
    const nav = nv !== 'recap' && nv !== 'seance'; $('#nav').hidden = !nav;
    if (nav) { const i = TABS.findIndex(t => t[0] === U.tab); if (!$('#nav hr')) $('#nav').innerHTML = `<div>${TABS.map(([id, t, ic]) => `<a href="#${id}">${I[ic]}${t}</a>`).join('')}<hr></div>`; document.querySelectorAll('#nav a').forEach((a, n) => n === i ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $('#nav hr').style.transform = `translateX(${i * 100}%)`; }
    $('#mini').hidden = !(nav && sess); $('#mini').innerHTML = nav && sess ? btn('reprendre', `<span>${esc(sess.nom)}</span><span><time>${temps()}</time>  Reprendre</span>`) : '';
    if (!D.ath[D.me]?.pseudo && !feuille) feuille = { k: 'fiche' };
  }
  const c = $('#couche');
  if (!feuille) c.innerHTML = ''; else { const h = F[feuille.k](feuille), s = $('#sh>div'); if (s && s.dataset.k === feuille.k) { s.innerHTML = h; s.scrollTop = y; } else c.innerHTML = `<div id="sh"><div role="dialog" aria-modal="true" data-k="${feuille.k}">${h}</div></div>`; if (feuille.k === 'aligne' && AL.im) { $('#cadre').prepend(AL.im); placer(); } }
}
let attente = 0;
function rafraichir() { // données reçues : ne jamais effacer une saisie en cours
  if (!D.pret) return; clearTimeout(attente);
  attente = setTimeout(() => { const a = document.activeElement; if (gl || gc || glisse || a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) || feuille && /fiche|nomw|outil|aligne|corps|note|ecrire|detail|colleth|ech|apres|mens|hevy/.test(feuille.k)) return rafraichir(); if (recap && $('#mot')) recap.mot = $('#mot').value; rendre(); }, 250);
}
function toast(t) { const p = $('#pose'); p.innerHTML = `<div id="toast" role="status">${esc(t)}</div>`; clearTimeout(toast.t); toast.t = setTimeout(() => p.innerHTML = '', 2600); }
function celebrer() { const d = document.createElement('div'); d.className = 'bravo'; d.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" stroke="none"/><path d="M29 52l15 15 28-31"/></svg>'; document.body.append(d); setTimeout(() => d.remove(), 1150); }
function onglet(t) { const a = TABS.findIndex(x => x[0] === U.tab), b = TABS.findIndex(x => x[0] === t); if (b < 0) return; U.tab = t; plein = false; feuille = null; if (D.pret) rendre(b < a ? -1 : 1); scrollTo(0, 0); }
addEventListener('hashchange', () => { if (!recap) onglet(location.hash.slice(1) || 'accueil'); });
const ouvrir = (k, o) => { feuille = { k, ...o }; rendre(); };
const poserOutils = l => { majPriv({ outils: Object.keys(MATOS).every(x => l.includes(x)) ? null : l }); rendre(); };
/* Mensurations : profil.mens = [{ d, v: { bras: 36, ... } }], visibles par l'athlète seul */
const MENS = [['cou', 'Cou'], ['epaules', 'Épaules'], ['poitrine', 'Poitrine'], ['bras', 'Bras contracté'], ['avbras', 'Avant-bras'], ['taille', 'Tour de taille'], ['hanches', 'Hanches'], ['cuisse', 'Cuisse'], ['mollet', 'Mollet']];
const mens = () => profil().mens || [];
const mensDe = k => mens().filter(m => m.v[k]).map(m => [m.d, m.v[k]]);
function mensTxt() {
  const l = MENS.filter(([k]) => mensDe(k).length); if (!l.length) return '<p class="mut pt" style="margin-top:8px">Bras, taille, cuisses… En centimètres, visibles par toi seul.</p>';
  return `<ul class="li">${l.map(([k, n]) => { const h = mensDe(k), v = h.at(-1)[1], e = h.length > 1 ? Math.round((v - h.at(-2)[1]) * 10) / 10 : 0; return `<li>${btn('mensv', `<span class="g1">${n}</span>${e ? `<span class="mut pt">${e > 0 ? '+' : '−'}${nf(Math.abs(e))}</span>` : ''}<b class="n" style="font-size:22px;min-width:70px;text-align:right">${nf(v)} cm</b>${I.right}`, 'it', k, 'style="min-height:48px;padding:6px 0"')}</li>`; }).join('')}</ul><p class="mut pt" style="margin-top:8px">Dernières mesures ${quand(mens().at(-1).d).split(',')[0].toLowerCase()}. L’écart est donné par rapport à la mesure d’avant. ${btn('mensann', 'Annuler cette saisie', 'pt', '', 'style="text-decoration:underline;min-height:32px"')}</p>`;
}
const majPriv = o => ecrire(chemin.priv('profil'), { ...profil(), ...o });
const copie = w => JSON.parse(JSON.stringify(w));
const enregistrerWk = w => { const id = w.id?.startsWith('wk_') ? w.id : 'wk_' + uid(); ecrire(chemin.priv(id), { nom: w.nom || 'Ma séance', exos: w.exos.map(({ id, n, reps, kg, repos, rf, rs }) => ({ id, n, reps: rf ? Math.max(1, reps - decal(id)) : reps, kg: kg ?? null, repos, ...(rs && !rf ? { rs } : {}) })), maj: Date.now() }); return id; };

/* ================= Actions ================= */
const A = {
  tab: v => { location.hash === '#' + v ? onglet(v) : location.hash = v; }, qui: v => { U.qui = v; rendre(); }, plus() { U.limite += 15; rendre(); }, zone: v => { U.zone = v; rendre(); }, nb: v => { U.nb = +v; rendre(); }, liste: v => { U.liste = v; rendre(); }, per: v => { U.per = +v; U.mois = 0; rendre(); },
  ferme() { if (feuille?.retour) { feuille = feuille.retour; return rendre(); } feuille = null; rendre(); },
  gen() { const w = generer('sel', U.nb); w.gen = 1; w.exos.length ? ouvrir('voir', { w, duo: feuille?.duo }) : toast('Aucun exercice possible pour ces muscles avec ton matériel'); }, genb(v) { U.nb = +v; A.gen(); },
  voir: v => ouvrir('voir', { w: nettoyer(copie(trouver(v))) }), adapte() { feuille.w = { ...adapter(feuille.w), mod: 1 }; rendre(); toast('Séance adaptée à ton matériel'); }, duo(v) { feuille.duo = v; rendre(); }, go() { const { w, rep = 0, dif = 'normal', duo } = feuille; lancer({ ...w, duo: duo || '', exos: regler(w, rep, dif), f: DIF[dif].k, rep: +rep }); }, dif(v) { feuille.dif = v; rendre(); }, repdef() { changerRepos(0); rendre(); },
  fav(v) { const l = favs(); ecrire(chemin.priv('favoris'), { ids: l.includes(v) ? l.filter(x => x !== v) : [...l, v] }); rendre(); },
  neuf() { feuille = { k: 'voir', w: { nom: 'Ma séance', exos: [], neuf: 1, mod: 1 } }; A.biblio('voir'); },
  apres() { const b = ls.get('apres'); ouvrir('apres', b?.w?.exos?.length && b.w.exos.every(x => EX[x.id]) ? b : nouvelleA()); },
  apresw() { const { w, rep = 0, dif = 'normal' } = feuille, f = nouvelleA({ ...w, exos: regler(w, rep, dif) }); if (ls.get('apres')?.w?.exos?.length) return ouvrir('confirme', { t: 'Remplacer ta saisie en cours ?', d: 'Tu avais commencé à saisir une autre séance déjà faite.', a: 'apresw2', v: '', ok: 'Remplacer', f, retour: feuille }); gardeA(f); ouvrir('apres', f); },
  apresw2() { const { f } = feuille; gardeA(f); ouvrir('apres', f); },
  apas(v) { const [i, j, c, p] = v.split(' '), q = feuille.w.exos[i].sets[j]; saisirA(+i, +j, c, c === 'k' ? pasK(q.k, +p) : Math.max(0, q.r + +p)); rendre(); },
  aote(v) { feuille.w.exos.splice(+v, 1); gardeA(feuille); rendre(); }, 'aserie+'(v) { const l = feuille.w.exos[v].sets; l.push(...l.slice(l.at(-1).c ? -2 : -1).map(q => ({ ...q }))); gardeA(feuille); rendre(); }, 'aserie-'(v) { const [i, j] = v.split(' '), l = feuille.w.exos[i].sets; l.splice(+j, l[j].c ? 2 : 1); gardeA(feuille); rendre(); },
  apresvide() { ls.set('apres', null); ouvrir('apres', nouvelleA()); },
  apresok() {
    const f = feuille, ts = new Date(`${f.jour}T${f.heure}`).getTime(), min = Math.round(num(f.dur)) || dureeA(f); if (!isFinite(ts)) return toast('Il manque le jour ou l’heure'); if (ts > Date.now()) return toast('Cette date est dans le futur'); if (min > 600) return toast('Vérifie la durée, elle est en minutes');
    const l = f.w.exos.map(x => ({ ...x, sets: x.sets.filter(q => q.r > 0) })).filter(x => x.sets.length); if (!l.length) return toast('Entre au moins une série');
    const id = uid(), nom = f.w.nom.trim() || 'Ma séance'; deposer({ u: D.me, ts, nom, src: f.w.src, dur: min * 60, exos: l.map(({ id, sets }) => ({ id, sets })), mot: '', photo: '', apres: 1 }, id);
    recap = { id, w: { nom, exos: l.map(x => ({ id: x.id, n: nS(x), ...repsFaites(x), kg: null, repos: x.repos })) }, src: f.w.src }; ls.set('apres', null); feuille = null; plein = false; rendre(); scrollTo(0, 0);
  },
  exow(v) { ouvrir('exo', { id: feuille.w.exos[v].id, i: +v, retour: feuille }); },
  regl(v) { const [k, p] = v.split(' '), { x, kg } = effectif(feuille.i); fixer(feuille.i, k, k === 'kg' ? pasK(kg, +p) : x[k] + +p); rendre(); },
  swapx(v) { ouvrir('swap', { ou: 'voir', i: +v, retour: feuille.retour }); }, otex(v) { const f = feuille.retour; f.w.exos.splice(+v, 1); f.w.mod = 1; feuille = f; rendre(); toast('Exercice retiré'); },
  renomme() { ouvrir('nomw', { w: feuille.w, retour: feuille }); },
  garderw() { const { w } = feuille; if (String(w.id).startsWith('wk_')) { enregistrerWk(w); w.mod = 0; rendre(); toast('Modifications enregistrées'); } else if (w.neuf && w.nom !== 'Ma séance') A.garde2(w.nom); else ouvrir('nomw', { w: { ...w, nom: w.neuf ? '' : w.nom }, garde: 1, retour: feuille }); },
  garde2(n) { const { w } = feuille; w.nom = n; w.id = enregistrerWk({ ...w, id: '' }); w.mod = w.gen = w.neuf = 0; w.desc = ''; U.liste = 'moi'; rendre(); toast('Séance gardée dans « Les miennes »'); },
  nomok() { const n = $('#nomw').value.trim(), g = feuille.garde; if (!n) return toast('Donne-lui un nom'); document.activeElement?.blur(); feuille = feuille.retour; if (g) return g === 2 ? A.hgarde2(n) : A.garde2(n); feuille.w.nom = n; feuille.w.mod = 1; rendre(); },
  supwk: v => ouvrir('confirme', { t: 'Supprimer cette séance ?', d: 'Le modèle disparaît. Ton historique ne change pas.', a: 'supwk2', v, ok: 'Supprimer' }), supwk2(v) { ecrire(chemin.priv(v), null); if (favs().includes(v)) A.fav(v); feuille = null; rendre(); },
  biblio(v) { U.recherche = ''; U.filtre = ''; ouvrir('biblio', { mode: v, retour: /voir|apres/.test(v) ? feuille : null }); }, filtre(v) { U.filtre = v; rendre(); },
  prendre(v) { if (feuille.mode === 'apres') { const { w } = feuille.retour, i = w.exos.findIndex(x => x.id === v); i < 0 ? w.exos.push(posteA(ligne(v))) : w.exos.splice(i, 1); gardeA(feuille.retour); return rendre(); } if (feuille.mode === 'voir') { const { w } = feuille.retour, i = w.exos.findIndex(x => x.id === v); i < 0 ? w.exos.push(ligne(v)) : w.exos.splice(i, 1); w.mod = 1; return rendre(); } else { sess.exos.push(posteS(v)); sess.i = sess.exos.length - 1; garder(); feuille = null; } rendre(); toast(EX[v].nom + ' ajouté'); },
  exo: v => ouvrir('exo', { id: v, retour: feuille }), perf: v => ouvrir('perf', { id: v, retour: feuille }), detail(v) { const [u, id] = v.split('/'); ouvrir('detail', { u, id }); }, athlete: u => ouvrir('athlete', { u }),
  refaire(v) { const [u, id] = v.split('/'), s = seances(u).find(x => x.id === id); if (s.hiit) return ouvrir('hiit', { w: nettoyer({ id: s.src, nom: s.nom, hiit: { ...s.hiit }, exos: s.exos.filter(x => EX[x.id]).map(x => ligne(x.id, 1)) }) }); ouvrir('voir', { w: nettoyer({ id: s.src, nom: s.nom, exos: s.exos.filter(x => EX[x.id]).map(x => ({ ...ligne(x.id, nS(x)), ...repsFaites(x) })) }) }); },
  motsave(v) { const { id, ...s } = seances().find(x => x.id === v); ecrire(chemin.sea(v), { ...s, mot: $('#motmaj').value.trim() }); feuille = null; rendre(); toast('Mot enregistré'); },
  supsea: v => ouvrir('confirme', { t: 'Supprimer cette séance ?', d: 'Elle quittera le fil et tes statistiques. C’est définitif.', a: 'supsea2', v, ok: 'Supprimer' }),
  supsea2(v) { const s = seances().find(x => x.id === v); ls.set('attente', (ls.get('attente') || []).filter(x => x.id !== v)); ecrire(chemin.sea(v), null); if (s?.photo && assets) assets.delete(s.photo).catch(() => { }); feuille = null; rendre(); toast('Séance supprimée'); },
  ecrire(v) { const p = v ? posts(D.me).find(x => x.id === v) : null; ouvrir('ecrire', p ? { id: p.id, t: p.t, photo: p.photo, ts: p.ts, avant: p.photo } : {}); }, postsans() { feuille.photo = ''; rendre(); },
  async postok() {
    const f = feuille, t = (f.t || '').trim(); if (!t && !f.photo) return toast('Écris un message ou ajoute une photo'); document.activeElement?.blur();
    const id = f.id || uid(), w = ecrire(chemin.post(id), { t, photo: f.photo || '', ts: f.ts || Date.now() }); feuille = null; U.qui = ''; rendre();
    if (await w) { toast(f.id ? 'Message modifié' : 'Message publié'); if (f.avant && f.avant !== f.photo && assets) assets.delete(f.avant).catch(() => { }); } else if (!f.id) { appliquer(chemin.post(id), null); if (!feuille) ouvrir('ecrire', f); toast('Message non envoyé, réessaie'); }
  },
  suppost: v => ouvrir('confirme', { t: 'Supprimer ce message ?', d: 'Il disparaîtra du fil pour tout le monde.', a: 'suppost2', v, ok: 'Supprimer' }),
  suppost2(v) { const p = posts(D.me).find(x => x.id === v); ecrire(chemin.post(v), null); if (p?.photo && assets) assets.delete(p.photo).catch(() => { }); feuille = null; rendre(); toast('Message supprimé'); },
  coms(v) { const [u, id] = v.split('/'); ouvrir('coms', { u, id, retour: feuille }); },
  comsup(v) { ecrire(chemin.com(v), null); rendre(); toast('Commentaire supprimé'); },
  pose(v) { ouvrir('corps', { p: v }); }, posev(v) { ouvrir('corps', { p: v }); },
  async viseur(p) { // appareil photo en direct, avec la dernière photo en transparence
    const d = moisDe(p).at(-1), ref = d ? await lirePhoto(d, p) : ''; let flux, sens = p === 'dos' ? 'environment' : 'user', op = 40, temps = 10, tic = 0;
    const v = document.createElement('div'); v.id = 'viseur'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', 'Prendre la photo');
    v.innerHTML = `<div class="cadre"><video autoplay playsinline muted></video>${ref ? `<img src="${ref}" alt="">` : ''}<b class="compte" aria-live="assertive"></b></div><p role="alert"></p>${ref ? `<label>Filigrane<input type="range" class="cur" min="0" max="90" value="${op}"></label>` : ''}<div class="row"><button class="b" data-z="x">Annuler</button><button class="b" data-z="t">10 s</button><button class="b" data-z="s">Retourner</button></div><button class="b r l" data-z="p">${I.cam}Prendre</button>`;
    document.body.append(v); const q = s => v.querySelector(s), vid = q('video'), img = q('img'), miroir = () => sens === 'user' ? 'scaleX(-1)' : '';
    const coupe = () => flux?.getTracks().forEach(t => t.stop()), fin = () => { clearInterval(tic); coupe(); v.remove(); document.removeEventListener('visibilitychange', cache); }, cache = () => { if (document.hidden) fin(); };
    document.addEventListener('visibilitychange', cache); if (img) img.style.opacity = op / 100;
    const lance = async () => { coupe(); try { const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: sens, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false }); if (!v.isConnected) return f.getTracks().forEach(t => t.stop()); flux = f; vid.srcObject = f; vid.style.transform = miroir(); if (img) img.style.transform = miroir(); q('p').textContent = ''; } catch { q('p').textContent = 'L’appareil photo n’est pas autorisé. Vérifie les réglages du navigateur, ou choisis une photo existante.'; } };
    const prend = () => { if (!vid.videoWidth) return; const c = document.createElement('canvas'), W = vid.videoWidth, H = vid.videoHeight, w = Math.min(W, H * .75), h = w / .75; c.width = Math.min(1080, w); c.height = c.width / .75; c.getContext('2d').drawImage(vid, (W - w) / 2, (H - h) / 2, w, h, 0, 0, c.width, c.height); navigator.vibrate?.(80); fin(); Object.assign(AL, { im: c, x: 0, y: 0, s: 1, r: 0, ref, op: 45, mois: d, note: notesPh()[p] || '' }); ouvrir('aligne', { p, retour: feuille }); };
    v.addEventListener('input', e => { if (img) img.style.opacity = e.target.value / 100; });
    v.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-z]'); if (!b) return; const z = b.dataset.z;
      if (z === 'x') return fin(); if (z === 's') { sens = sens === 'user' ? 'environment' : 'user'; return lance(); } if (z === 't') { temps = { 0: 3, 3: 10, 10: 0 }[temps]; b.textContent = temps ? temps + ' s' : 'Sans délai'; return; }
      if (tic) { clearInterval(tic); tic = 0; q('.compte').textContent = ''; b.lastChild.textContent = 'Prendre'; return; } if (!temps) return prend();
      let n = temps; q('.compte').textContent = n; b.lastChild.textContent = 'Arrêter'; tic = setInterval(() => { if (--n) q('.compte').textContent = n; else { clearInterval(tic); prend(); } }, 1000); });
    lance();
  },
  async alok(v) { const k = feuille.p, b = $('#sh [data-a=alok]'); if (b) b.disabled = true; if (await garderPhoto(k, rendrePhoto(), AL.note.trim())) { AL.im = null; ouvrir('corps', { p: k }); toast('Photo enregistrée'); } else if (b) b.disabled = false; },
  notex: v => ouvrir('notex', { id: v, retour: feuille }), notexok(v) { const n = $('#notetxt').value.trim(); document.activeElement?.blur(); majAvis(v, { note: n }); feuille = feuille.retour; rendre(); toast(n ? 'Note enregistrée' : 'Note effacée'); },
  noteph: v => ouvrir('noteph', { p: v, retour: feuille }), noteok(v) { const n = $('#notetxt').value.trim(); document.activeElement?.blur(); majCorps({ notes: { ...notesPh(), [v]: n } }); feuille = feuille.retour; rendre(); toast(n ? 'Note enregistrée' : 'Note effacée'); },
  supphoto: v => ouvrir('confirme', { t: 'Supprimer cette photo ?', d: `Celle de ${nomMois(v)}. C’est définitif.`, a: 'supphoto2', v: v + ' ' + feuille.p, ok: 'Supprimer', retour: feuille }),
  async supphoto2(v) { const [m, k] = v.split(' '), x = copie(corpsIdx()); if (db) try { await db.doc(cheminPhoto(m, k)).delete(); } catch { return toast('Suppression impossible pour l’instant'); } delete vuesCorps[m + k + x[m]?.[k]]; delete x[m][k]; if (!Object.keys(x[m]).length) delete x[m]; await majCorps({ mois: x }); ouvrir('corps', { p: k }); toast('Photo supprimée'); },
  bravo(v) { const { ...m } = D.bravos[D.me] || {}; m[v] ? delete m[v] : m[v] = 1; ecrire(chemin.bra(), m); rendre(); },
  theme(v) { majPriv({ theme: v }); rendre(); }, colleth: () => ouvrir('colleth'),
  collok() { const t = litTheme($('#thtexte').value, propre(themeBrut(cleTheme()))); if (!t) return toast('Je ne reconnais pas ce modèle'); garderTheme('th_' + uid(), t); feuille = null; rendre(); toast('Thème appliqué'); },
  compte: () => nuage.compte(),
  atelier() { fermerAtelier(); const d = document.createElement('div'); d.id = 'atelier'; d.innerHTML = '<iframe src="atelier.html#integre" title="Atelier de thèmes"></iframe>'; document.body.append(d); document.body.style.overflow = 'hidden'; },
  supth: v => ouvrir('confirme', { t: 'Supprimer ce thème ?', d: 'Ses images seront effacées aussi. L’app reprendra son thème d’origine.', a: 'supth2', v, ok: 'Supprimer' }),
  supth2(v) { const im = t => Object.values(t?.art || {}).map(a => a.img).filter(i => !/^(data|integre):/.test(i)), reste = mesThemes().filter(x => x.id !== v).flatMap(x => im(x.t)), a = im(D.priv[v]).filter(i => !reste.includes(i)); majPriv({ theme: '' }); ecrire(chemin.priv(v), null); if (assets) a.forEach(i => assets.delete(i).catch(() => { })); feuille = null; rendre(); toast('Thème supprimé'); },
  fiche() { ouvrir('fiche', { photo: D.ath[D.me]?.photo }); }, mat(v) { const l = outils() || Object.keys(MATOS); poserOutils(l.includes(v) ? l.filter(x => x !== v) : [...l, v]); }, matgr(v) { const ids = OUTILS[v][1].map(x => x[0]), l = outils() || Object.keys(MATOS), plein = ids.every(x => l.includes(x)); poserOutils(plein ? l.filter(x => !ids.includes(x)) : [...new Set([...l, ...ids])]); },
  mattout(v) { poserOutils(v ? Object.keys(MATOS) : []); }, matouv() { U.mat = !U.mat; U.ani = 'mat'; rendre(); U.ani = ''; }, matdet(v) { U.det = U.det === v ? '' : v; rendre(); }, matprof() { U.mat = true; A.tab('entrainement'); },
  outil: () => ouvrir('outil'), outok() { const n = $('#outnom').value.trim(), eq = $('#outeq').value; if (!n) return toast('Donne un nom à ton outil'); document.activeElement?.blur(); majPriv({ perso: [...perso(), { id: uid(), nom: n, eq, on: 1 }] }); feuille = null; U.det = 'perso'; rendre(); toast('Outil ajouté'); },
  outon(v) { majPriv({ perso: perso().map(p => p.id === v ? { ...p, on: p.on ? 0 : 1 } : p) }); rendre(); }, outsup(v) { majPriv({ perso: perso().filter(p => p.id !== v) }); rendre(); toast('Outil supprimé'); },
  mus(v) { U.mus = U.mus.includes(v) ? U.mus.filter(x => x !== v) : [...U.mus, v]; U.toutes = false; rendre(); document.querySelector(`.choix [data-v="${v}"]`)?.focus({ preventScroll: true }); }, musz() { U.mus = []; rendre(); }, toutes() { U.toutes = !U.toutes; rendre(); },

  async hevyok() { const f = feuille, l = f.r.res; f.n = 0; rendre(); for (const { id, v } of l) { await ecrire(chemin.sea(id), v); f.n++; if (feuille === f && (f.n % 5 === 0 || f.n === l.length)) rendre(); } f.fait = l.length; if (feuille === f) rendre(); },
  trex(v) { ls.set('trex', v); rendre(); },
  mens: () => ouvrir('mens'), mensv: v => ouvrir('mensv', { m: v }),
  mensok() { const v = {}; for (const [k] of MENS) { const x = num($('#m-' + k).value); if (x >= 5 && x <= 250) v[k] = Math.round(x * 10) / 10; } if (!Object.keys(v).length) return toast('Entre au moins une mesure, en cm'); document.activeElement?.blur(); majPriv({ mens: [...mens(), { d: Date.now(), v }].slice(-300) }); feuille = null; rendre(); toast('Mesures enregistrées'); },
  mensann() { majPriv({ mens: mens().slice(0, -1) }); rendre(); toast('Dernière saisie annulée'); },
  depese() { majPriv({ pesees: profil().pesees.slice(0, -1) }).then(partagePoids); rendre(); },
  reprendre() { plein = true; audio(); veille(); rendre(); scrollTo(0, 0); }, reduire() { plein = false; rendre(-1); },
  pause() { if (sess.t0) { sess.acc = ecoule(); sess.t0 = 0; sess.fin = sess.fin2 = 0; sess.mt = 0; } else sess.t0 = Date.now(); garder(); rendre(); },
  hvoir: v => ouvrir('hiit', { w: nettoyer(copie(hiits().find(w => w.id === v))) }),
  hgen() { const w = genererHiit(); w.exos.length ? ouvrir('hiit', { w, duo: feuille?.duo }) : toast('Aucun exercice possible : regarde ton matériel et tes exercices exclus'); },
  hneuf() { feuille = { k: 'hiit', w: { nom: 'Mon HIIT', hiit: { w: 40, r: 20, t: 3, p: 60 }, exos: [], neuf: 1, mod: 1 } }; A.biblio('voir'); },
  hregl(v) { const [k, s] = v.split(' '), h = feuille.w.hiit, [pas, mi, ma] = { w: [5, 10, 180], r: [5, 0, 180], t: [1, 1, 20], p: [15, 0, 300] }[k]; h[k] = Math.min(ma, Math.max(mi, h[k] + s * pas)); feuille.w.mod = 1; rendre(); },
  hote(v) { feuille.w.exos.splice(+v, 1); feuille.w.mod = 1; rendre(); },
  hgo() { const { w, duo } = feuille; if (sess) return lancer(w); sess = { u: D.me, ...(duo ? { duo } : {}), nom: w.nom, src: w.id || '', ts: Date.now(), acc: 0, t0: Date.now(), i: 0, fin: 0, hiit: { ...w.hiit }, exos: w.exos.map(x => ({ id: x.id, sets: [] })), ech: nvEch() }; if (sess.ech) sess.t0 = 0; hk.i = -1; garder(); feuille = null; plein = true; audio(); veille(); rendre(); scrollTo(0, 0); },
  hgarde() { const { w } = feuille; if (String(w.id).startsWith('hi_')) { A.hecrit(w); w.mod = 0; rendre(); toast('Modifications enregistrées'); } else ouvrir('nomw', { w: { nom: w.neuf || w.gen ? '' : w.nom }, garde: 2, retour: feuille }); },
  hgarde2(n) { const { w } = feuille; w.nom = n; w.id = 'hi_' + uid(); w.mod = w.gen = w.neuf = 0; A.hecrit(w); U.liste = 'hiit'; rendre(); toast('HIIT gardé'); },
  hecrit: w => ecrire(chemin.priv(w.id), { nom: w.nom, hiit: w.hiit, exos: w.exos.map(x => x.id), maj: Date.now() }),
  hsup: v => ouvrir('confirme', { t: 'Supprimer ce HIIT ?', d: 'Le modèle disparaît. Ton historique ne change pas.', a: 'hsup2', v, ok: 'Supprimer' }), hsup2(v) { ecrire(chemin.priv(v), null); feuille = null; rendre(); },
  hsaut(v) { // +1 : phase suivante ; -1 : début de l'effort en cours, ou effort d'avant si on vient de commencer
    const { l, i, p, x } = posH(); let but; sess.coupe ||= {}; audio();
    if (+v > 0) { if (p.k === 'w') sess.coupe[i] = x - p.deb; but = p.deb + p.d; } else { let j = i; if (p.k !== 'w' || x - p.deb < 3) { j = i - 1; while (j > 0 && l[j].k !== 'w') j--; } j = Math.max(0, j); but = l[j].deb; for (const k in sess.coupe) if (+k >= j) delete sess.coupe[k]; }
    const d = but + .01 - x; sess.acc += d; sess.saut = (sess.saut || 0) + d; if (ecoule() >= l.total) return finirHiit(); hk = { i: posH().i, s: 0, m: 0 }; garder(); rendre();
  },
  hfin() { exosHiit().length ? ouvrir('confirme', { t: 'Terminer maintenant ?', d: 'Seuls les efforts déjà faits comptent.', a: 'hfin2', v: '', ok: 'Terminer' }) : toast('Fais au moins un effort avant de terminer'); }, hfin2: () => finirHiit(),
  aller(v) { const s = +v < sess.i ? -1 : 1; if (+v === sess.i) return; sess.i = +v; sess.mt = 0; garder(); rendre(s); scrollTo(0, 0); },
  tour(v) { if (+v === q1()) return; document.activeElement?.blur?.(); sess.qui = +v; garder(); rendre(); },
  duostop: () => ouvrir('confirme', { t: `${esc(nom(sess.duo))} s’arrête là ?`, d: 'Ses séries validées seront enregistrées à la fin. Tu continues seul le reste.', a: 'duostop2', v: '', ok: 'Oui', retour: feuille }),
  duostop2() { const n = nom(sess.duo); sess.stop = Math.max(1, Math.round(ecoule())); sess.qui = 0; sess.fin2 = 0; if (sess.mt?.q) sess.mt = 0; sess.exos.forEach(x => x.b = x.b.filter(s => s.ok)); garder(); feuille = null; rendre(); toast(`${n} a fini, à toi la suite`); },
  recapq(v) { recap.mot = $('#mot')?.value ?? recap.mot; recap.vu = +v; rendre(); },
  pas(v) { const [i, c, p] = v.split(' '), l = ses(sess.exos[sess.i]), s = l[i]; saisir(+i, c, c === 'k' ? pasK(s.k, +p) : Math.max(0, s[c] + +p)); rendre(); },
  valide(v) {
    $('#pose').innerHTML = '';
    const x = sess.exos[sess.i], q = q1(), l = ses(x), s = l[v], duo = sess.duo && !sess.stop, autre = 1 - q; audio(); s.ok = s.ok ? 0 : 1; sess[kr('fin')] = 0; sess.mt = 0; if (!sess.t0) sess.t0 = Date.now();
    if (s.ok) { const reste = sess.exos.some(y => resteA(y, q)); const paire = s.c && l[v ^ 1]; if (paire && !paire.ok) toast(paire.c === 'D' ? 'Au tour du côté droit' : 'Au tour du côté gauche'); else {
        if (reste) { sess[kr('rx')] = x.id; sess[kr('tot')] = x.repos; sess[kr('fin')] = Date.now() + x.repos * 1000; }
        if (duo && resteA(x, autre)) { sess.qui = autre; toast(autre ? `Au tour de ${nom(sess.duo)}` : 'À ton tour'); }
      }
      if (finie(x)) { celebrer(); const n = sess.exos.findIndex((y, i) => i > sess.i && !finie(y)); if (n > 0) setTimeout(() => { if (sess && plein && !feuille && sess.exos[sess.i] === x && finie(x)) { sess.i = n; if (duo && !sess.stop && resteA(sess.exos[n], autre)) sess.qui = autre; garder(); rendre(1); scrollTo(0, 0); } }, 1100); } }
    garder(); rendre();
  },
  'serie+'() { const x = sess.exos[sess.i], l = ses(x); if (!l.length) { const m = ses(x, 1 - q1()) || []; l.push(...m.slice(m.at(-1)?.c ? -2 : -1).map(s => ({ ...s, ok: 0 }))); garder(); return rendre(); } const n = l.at(-1).c ? 2 : 1; l.push(...l.slice(-n).map(s => ({ ...s, ok: 0 }))); garder(); rendre(); }, 'serie-'() { const l = ses(sess.exos[sess.i]); l.splice(l.at(-1).c ? -2 : -1); garder(); rendre(); },
  'r+'(v) { // le nouveau repos vaut pour toutes les séries suivantes de l'exercice
    const x = sess.exos.find(y => y.id === (sess[kr('rx')] || sess.exos[sess.i].id)); if (x) { x.repos = Math.max(15, x.repos + +v); toast(`Repos de ${hms(x.repos)} pour cet exercice`); }
    sess[kr('fin')] += v * 1000; sess[kr('tot')] = Math.max(sess[kr('tot')], (sess[kr('fin')] - Date.now()) / 1000); garder(); rendre(); }, rstop() { sess[kr('fin')] = 0; garder(); rendre(); },
  prise(v) { const [i, p] = v.split(' '); sess.exos[i].id = p; sess.mt = 0; garder(); rendre(); },
  prisew(v) { const [i, p] = v.split(' '), w = feuille.retour.w; w.exos[i].id = p; w.mod = 1; feuille.id = p; rendre(); },
  aprise(v) { const [i, p] = v.split(' '); feuille.w.exos[i].id = p; gardeA(feuille); rendre(); },
  swap(v) { const [ou, i] = v.split(' '); ouvrir('swap', { ou, i: +i, retour: feuille }); }, swapf(v) { feuille.f = v; rendre(); },
  swapok(v) {
    const { ou, i, retour } = feuille, l = cible(), x = l[i];
    if (ou === 'sess') {
      const faites = tousS(x).some(s => s.ok), nb = l => Math.ceil(demi(l.filter(s => !faites || !s.ok))), na = nb(x.sets), nB = nb(x.b || []), n = posteS(v, Math.max(1, na, nB)), garde = (l, k) => l.slice(0, k * (l[0]?.c ? 2 : 1));
      if (sess.duo && !sess.stop && na !== nB && (na || nB)) { n.sets = garde(n.sets, na); n.b = garde(n.b, nB); } // chacun garde son nombre de séries restantes
      if (faites) { x.sets = x.sets.filter(s => s.ok); if (x.b) x.b = x.b.filter(s => s.ok); x.p = null; l.splice(i + 1, 0, n); if (sess.i >= i) sess.i++; } else l[i] = n; garder();
    } else { l[i] = ligne(v, x.n); retour.w.mod = 1; }
    feuille = retour; rendre(); toast(EX[v].nom + ' à la place');
  },
  mtgo(v) { audio(); veille(); if (!sess.t0) sess.t0 = Date.now(); sess[kr('fin')] = 0; sess.mt = { id: sess.exos[sess.i].id, i: +v, q: q1(), t: Date.now() + 5000 }; garder(); rendre(); },
  mtstop() { const s = Math.floor(mtSec()), i = sess.mt.i; if (sess.duo) sess.qui = sess.mt.q; if (s < 1) { sess.mt = 0; garder(); return rendre(); } ses(sess.exos[sess.i])[i].r = s; A.valide(i); toast(`${s} s tenues, série validée`); }, // arrêt anticipé : on garde la durée réelle
  avis(v) { // ne touche jamais à la séance en cours
    const d = +v, id = sess.exos[sess.i].id, e = EX[id], a = avis(id), off0 = a.ts === sess.ts ? a.off0 || 0 : a.off || 0, p = pasReps(e);
    majAvis(id, { d, ts: sess.ts, off0, off: off0 + d * p }); rendre();
    toast(d ? `${d > 0 ? 'Trop facile : +' : 'Trop dur : −'}${p} ${e.mode === 'temps' ? 's' : p > 1 ? 'reps' : 'rep'} la prochaine fois` : 'Bien dosé : pareil la prochaine fois');
  },
  favex(v) { const f = !avis(v).fav; majAvis(v, { fav: f ? 1 : 0, ...(f ? { non: 0 } : {}) }); rendre(); toast(f ? 'Ajouté à tes exercices favoris' : 'Retiré des favoris'); },
  nonex(v) { const n = !exclu(v); majAvis(v, { non: n ? 1 : 0, ...(n ? { fav: 0 } : {}) }); rendre(); toast(n ? 'Il ne sera plus dans tes prochaines séances' : 'Il peut de nouveau être proposé'); },
  mois(v) { if (!glisse) tourner(+v); }, jour(v) { const l = duJour(+v); l.length === 1 ? A.detail(D.me + '/' + l[0].id) : ouvrir('jour', { l, titre: new Date(+v).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase()) }); },
  listemois(v) { ouvrir('bilan', { t: +v }); },
  ordre: () => ouvrir('ordre'), allerf(v) { feuille = null; sess.i = +v; garder(); rendre(); scrollTo(0, 0); },
  ech() { const c = monEch(); ouvrir('ech', { c: { ...c }, retour: feuille }); }, echid(v) { const c = feuille.c, x = ECHAUFFEMENTS.find(y => y.id === v); c.nom = x ? x.nom : v === c.id ? c.nom : ''; c.id = v; c.min = x ? x.min : c.min || 5; rendre(); }, echmin(v) { const c = feuille.c; c.min = Math.min(60, Math.max(1, c.min + +v)); rendre(); },
  echok() { const c = feuille.c; if (c.id === 'libre' && !c.nom.trim()) return toast('Donne un nom à ton échauffement'); majPriv({ ech: { id: c.id, nom: c.nom.trim(), min: c.min } }); if (sess?.ech && !sess.ech.fini) { c.id === 'aucun' ? A.echfin() : sess.ech = nvEch(); garder(); } feuille = feuille.retour; rendre(); toast('Échauffement enregistré'); },
  echpause() { const h = sess.ech; if (h.t0) { h.acc = echS(); h.t0 = 0; } else h.t0 = Date.now(); garder(); rendre(); }, echplus() { sess.ech.min++; sess.ech.bip = 0; garder(); rendre(); },
  echfin(v) { const h = sess.ech; h.s = v === 'passe' ? 0 : Math.round(echS()); h.t0 = 0; h.fini = 1; sess.ts = sess.t0 = Date.now(); sess.acc = 0; hk.i = -1; garder(); rendre(1); scrollTo(0, 0); }, ajout() { feuille = null; A.biblio('seance'); },
  abandon: () => ouvrir('confirme', { t: 'Abandonner la séance ?', d: sess.duo ? `Rien ne sera enregistré, ni pour toi ni pour ${esc(nom(sess.duo))}.` : 'Rien ne sera enregistré.', a: 'abandon2', v: '', ok: 'Abandonner' }), abandon2() { sess = null; garder(); plein = false; feuille = null; rendre(-1); },
  fin() { const n = Math.ceil(sess.exos.reduce((a, x) => a + demi(tousS(x).filter(s => !s.ok)), 0)), f = sess.exos.some(x => tousS(x).some(s => s.ok)); !f ? toast('Valide au moins une série avant de terminer') : n ? ouvrir('confirme', { t: 'Terminer maintenant ?', d: `Il reste ${pl(n, 'série non validée', 'séries non validées')}. Seules les séries validées comptent.`, a: 'fin2', v: '', ok: 'Terminer' }) : terminer(); }, fin2: () => terminer(),
  defmaj() { ecrire(chemin.priv(recap.maj.cle), recap.maj.avant); recap.maj = null; recap.mot = $('#mot')?.value || ''; rendre(); toast('La séance garde sa version d’avant'); },
  origine(v) { ecrire(chemin.priv('mod_' + v), null); ouvrir('voir', { w: nettoyer(copie(trouver(v))) }); toast('Version d’origine rétablie'); },
  gardewk() { recap.mot = ($('#mot')?.value || ''); enregistrerWk({ ...recap.w }); recap.garde = 1; rendre(); toast('Séance enregistrée'); },
  publier() { const { id, ...s } = seances().find(x => x.id === recap.id), v = { ...s, u: D.me, mot: ($('#mot')?.value || '').trim(), photo: recap.photo || '' }; ls.set('attente', [...(ls.get('attente') || []).filter(x => x.id !== id), { ...v, id }]); appliquer(chemin.sea(id), v); envoyer(); recap = null; if (location.hash !== '#accueil') history.replaceState(null, '', '#accueil'); onglet('accueil'); toast('Séance publiée'); }
};
const garderTheme = (id, t) => { const a = ecrire(chemin.priv(id), { ...t, maj: Date.now() }), b = majPriv({ theme: id }); return Promise.all([a, b]).then(x => x.every(Boolean)); };
function fermerAtelier() { $('#atelier')?.remove(); document.body.style.overflow = ''; }
addEventListener('message', async e => { // messages de l'atelier intégré
  const f = $('#atelier iframe'); if (!f || e.source !== f.contentWindow || !e.data?.atelier) return; const m = e.data, k = cleTheme();
  if (m.atelier === 'ferme') return fermerAtelier();
  if (m.atelier === 'pret') { const t = cp(propre(k ? themeBrut(k) : PRE[0])); if (!k.startsWith('th_')) t.nom = 'Thème de ' + nom(D.me); return f.contentWindow.postMessage({ theme: t }, '*'); }
  if (m.atelier === 'applique') {
    const t = propre(m.T);
    try { for (const a of Object.values(t.art)) if (/^data:/.test(a.img) && !D.local) { if (!assets) throw { message: 'Tu n’as pas le droit d’ajouter des images ici' }; const o = await fetchBlob(a.img); a.img = (await assets.upload(o)).id; } }
    catch (x) { return f.contentWindow.postMessage({ echec: x?.message || 'Une image n’a pas pu être envoyée' }, '*'); }
    const ok = await garderTheme(k.startsWith('th_') ? k : 'th_' + uid(), t); if (!ok) return f.contentWindow?.postMessage({ echec: 'Enregistrement impossible, réessaie' }, '*');
    fermerAtelier(); rendre(); scrollTo(0, 0); toast('Thème appliqué');
  }
});
const fetchBlob = async d => new Blob([Uint8Array.from(atob(d.split(',')[1]), c => c.charCodeAt(0))], { type: 'image/jpeg' });
/* ---------- Listes réordonnables ---------- */
const cible = (ou = feuille.ou) => ou === 'sess' ? sess.exos : (/^(voir|hiit)$/.test(feuille.k) ? feuille : feuille.retour).w.exos;
function deplacer(ou, a, b) { const l = cible(ou), n = sess?.exos[sess.i]; l.splice(b, 0, l.splice(a, 1)[0]); if (ou === 'sess') { sess.i = l.indexOf(n); garder(); } else feuille.w.mod = 1; }
let gl = null;
document.addEventListener('pointerdown', e => {
  const p = e.target.closest('.poig'); if (!p) return; e.preventDefault(); const li = p.closest('li'), ul = li.parentNode;
  gl = { li, ul, y: e.clientY, a: +li.dataset.i, p }; p.setPointerCapture(e.pointerId); li.classList.add('leve');
});
document.addEventListener('pointermove', e => {
  if (!gl) return; const { li, ul } = gl, sc = $('#sh>div'), r = sc.getBoundingClientRect();
  if (e.clientY > r.bottom - 60) { const t = sc.scrollTop; sc.scrollTop += 10; gl.y -= sc.scrollTop - t; } else if (e.clientY < r.top + 90) { const t = sc.scrollTop; sc.scrollTop -= 10; gl.y -= sc.scrollTop - t; }
  li.style.transform = `translateY(${e.clientY - gl.y}px)`;
  for (const [v, avant] of [[li.previousElementSibling, 1], [li.nextElementSibling, 0]]) {
    if (!v || 'fixe' in v.dataset) continue; const q = v.getBoundingClientRect(), m = q.top + q.height / 2;
    if (avant ? e.clientY < m : e.clientY > m) { const t0 = li.offsetTop; ul.insertBefore(li, avant ? v : v.nextSibling); gl.y += li.offsetTop - t0; li.style.transform = `translateY(${e.clientY - gl.y}px)`; try { gl.p.setPointerCapture(e.pointerId); } catch { } break; }
  }
});
const poser = () => { if (!gl) return; const { ul, li, a } = gl, b = [...ul.children].indexOf(li); gl = null; li.classList.remove('leve'); li.style.transform = ''; if (a !== b) deplacer(ul.dataset.tri, a, b); rendre(); };
document.addEventListener('pointerup', poser); document.addEventListener('pointercancel', poser);
document.addEventListener('keydown', e => { const p = e.target.closest?.('.poig'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!p || !d) return; e.preventDefault(); const li = p.closest('li'), ou = li.parentNode.dataset.tri, a = +li.dataset.i, b = a + d; if (b < 0 || b >= cible(ou).length) return; deplacer(ou, a, b); rendre(); document.querySelectorAll('.poig')[b]?.focus(); });
function lancer(w) { if (sess) return ouvrir('confirme', { t: 'Une séance est déjà en cours', d: 'Termine ou abandonne « ' + esc(sess.nom) + ' » d’abord.', a: 'reprendre2', v: '', ok: 'La reprendre' }); commencer(copie(w)); }
A.reprendre2 = () => { feuille = null; A.reprendre(); };
function saisirA(i, j, c, v) { const l = feuille.w.exos[i].sets, av = l[j][c]; l[j][c] = v; for (let n = j + 1; n < l.length; n++) if (l[n][c] === av) l[n][c] = v; gardeA(feuille); }
function saisir(i, c, v) { const l = ses(sess.exos[sess.i]), av = l[i][c]; l[i][c] = v; for (let j = i + 1; j < l.length; j++) if (!l[j].ok && l[j][c] === av) l[j][c] = v; garder(); } // la charge suit sur les séries restantes
function partagePoids() { const p = profil(), a = D.ath[D.me]; if (!a) return; const { taille, poids, ...r } = a; ecrire(chemin.prof(), p.visible ? { ...r, taille: p.taille || null, poids: (p.pesees || []).at(-1)?.k || null } : r); }

document.addEventListener('click', e => { if (e.target.id === 'sh' && !/fiche|aligne|ecrire|notex|^mens$|hevy/.test(feuille?.k) && !feuille?.w?.mod && !feuille?.retour?.w?.mod) return A.ferme(); const b = e.target.closest('[data-a]'); if (b && b.dataset.a && !b.disabled) A[b.dataset.a](b.dataset.v); });
document.addEventListener('keydown', e => { const m = e.target.closest?.('.choix [data-a=mus]'); if (m && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); A.mus(m.dataset.v); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && feuille && D.ath[D.me]?.pseudo) A.ferme(); });
document.addEventListener('focusin', e => { if (e.target.dataset.s || e.target.dataset.x) e.target.select(); });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'coupe') { feuille.coupe = +t.value; $('.dessus').style.clipPath = `inset(0 ${100 - t.value}% 0 0)`; $('.trait').style.left = t.value + '%'; return; }
  if (/^al[ozr]$/.test(t.id)) { AL[{ alo: 'op', alz: 's', alr: 'r' }[t.id]] = t.id === 'alz' ? t.value / 100 : +t.value; return placer(); }
  if (t.id === 'rep') { $('#repv').textContent = hms(+t.value); return; }
  if ('r' in d) { U.recherche = t.value; rendre(); const n = $('#rech'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
  else if (t.id === 'echnom') feuille.c.nom = t.value; else if (t.id === 'alnote') AL.note = t.value; else if (t.id === 'posttxt') feuille.t = t.value; else if (t.id === 'comtexte') feuille.t = t.value;
  else if (t.id === 'mot' && recap) recap.mot = t.value;
});
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (d.w && feuille?.k === 'apres') { const [i, j, c] = d.w.split(' '); saisirA(+i, +j, c, c === 'r' ? Math.round(num(t.value)) : num(t.value)); feuille.w.exos[i].sets.forEach((q, n) => ['k', 'r'].forEach(z => { const e = $(`[data-w="${i} ${n} ${z}"]`); if (e) e.value = nf(q[z], 2).replace(/\s/g, ''); })); }
  else if (d.n && feuille?.k === 'apres') { d.n === 'nom' ? feuille.w.nom = t.value : feuille[d.n] = t.value; gardeA(feuille); }
  else if (d.s) { const [i, c] = d.s.split(' '); saisir(+i, c, c === 'r' ? Math.round(num(t.value)) : num(t.value)); const x = sess.exos[sess.i], l = ses(x); l.forEach((y, j) => ['k', 'r'].forEach(q => { const n = $(`#s${j}${q}`); if (n) n.value = nf(y[q], 2).replace(/\s/g, ''); })); if (aOutil(EX[x.id], 'barre')) $('#disq').innerHTML = disques((l.find(y => !y.ok) || l.at(-1)).k); }
  else if (d.x) { if (t.value.trim()) fixer(feuille.i, d.x, num(t.value)); setTimeout(() => { if (feuille?.k !== 'exo' || document.activeElement?.dataset.x) return; rendre(); }, 60); }
  else if (d.c === 'repos') { majPriv({ repos: +t.value || null }); toast('Réglage enregistré'); } else if (d.c === 'son') majPriv({ muet: !t.checked }); else if (d.c === 'pdc') { U.pdc = t.checked; rendre(); } else if (d.c === 'rep') { changerRepos(+t.value); t.blur(); rendre(); } else if (d.c === 'favs') { U.favs = t.checked; rendre(); } else if (d.c === 'tous') { U.tousExos = t.checked; rendre(); }
  else if (d.c === 'moa' || d.c === 'mob') { feuille[d.c.slice(-1)] = t.value; t.blur(); rendre(); }
  else if (d.p === 'hevy' && t.files[0]) { try { feuille.r = lireHevy(await t.files[0].text()); } catch { toast('Ce fichier n’est pas un export Hevy'); } rendre(); }
  else if (d.p === 'corps' && t.files[0]) { try { await ouvrirPhoto(t.files[0], feuille.p); } catch { toast('Cette photo n’a pas pu être lue'); } }
  else if (d.p && t.files[0]) {
    toast('Envoi de la photo…'); if (recap) recap.mot = $('#mot')?.value || '';
    try { const id = await photo(t.files[0]); if (d.p === 'recap' && recap) { recap.photo = id; rendre(); } else if (d.p === 'post') { if (feuille?.k === 'ecrire') { feuille.photo = id; rendre(); } } else if (feuille?.k === 'fiche') { feuille.photo = id; t.closest('.row').firstElementChild.outerHTML = `<img class="av g" src="${esc(src(id))}" alt="">`; } toast('Photo ajoutée'); }
    catch (x) { toast(x?.message || 'Cette photo n’a pas pu être ajoutée'); }
  }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = new FormData(e.target), p = profil();
  if (e.target.dataset.f === 'com') {
    const t = f.get('t').trim(); if (!t) return; feuille.t = ''; document.activeElement?.blur(); const { id } = feuille, k = uid(), w = ecrire(chemin.com(k), { s: id, t, ts: Date.now() }); rendre(); const d = $('#sh>div'); if (d) d.scrollTop = d.scrollHeight;
    if (!await w) { appliquer(chemin.com(k), null); if (feuille?.k === 'coms' && feuille.id === id && !feuille.t) feuille.t = t; rendre(); toast('Commentaire non envoyé, réessaie'); } return;
  }
  if (e.target.dataset.f === 'pesee') { const k = num(f.get('k')); if (k < 20 || k > 400) return toast('Entre un poids en kilos'); document.activeElement.blur(); await majPriv({ pesees: [...(p.pesees || []), { d: Date.now(), k }].slice(-500) }); if (profil().visible) partagePoids(); rendre(); return; }
  const pseudo = f.get('pseudo').trim(); if (!pseudo) return toast('Il manque ton prénom');
  const k = num(f.get('poids')), pes = p.pesees || [], vis = !!f.get('visible'), ph = feuille.photo || '';
  const pr = { ...p, taille: num(f.get('taille')) || null, visible: vis, pesees: k && k !== pes.at(-1)?.k ? [...pes, { d: Date.now(), k }] : pes }, ath = { pseudo, photo: ph, objectif: f.get('objectif').trim(), bio: f.get('bio').trim(), depuis: D.ath[D.me]?.depuis || Date.now(), ...(vis ? { taille: pr.taille, poids: pr.pesees.at(-1)?.k || null } : {}) };
  document.activeElement?.blur(); const a = ecrire(chemin.prof(), ath), b = ecrire(chemin.priv('profil'), pr); feuille = null; if (db) suivre(D.me); rendre();
  if (await a && await b) toast('Fiche enregistrée');
});

const ouvre = d => { if (d?.sess) sess = d.sess; if (sess && !sess.exos?.every(x => EX[x.id])) sess = null; if (d) { plein = !!d.plein; recap = d.recap || null; feuille = d.f || null; } const t = location.hash.slice(1); if (TABS.some(x => x[0] === t)) U.tab = t; demarrer(); };
ouvre();
}
