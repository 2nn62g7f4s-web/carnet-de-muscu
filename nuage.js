/* Comptes, chiffrement, synchronisation. L'app (app.js) ne parle qu'à window.nuage.
   Tout est chiffré sur le téléphone (AES-GCM 256) avant l'envoi :
   - clé personnelle : poids, réglages, photos de suivi. Elle ne sort jamais en clair du téléphone.
   - clé du groupe : séances (y compris celles déposées pour un partenaire), messages, commentaires, photos du fil. Transmise par le lien d'invitation.
   Le mot de passe n'est jamais envoyé : le serveur ne reçoit qu'une valeur dérivée, inutilisable pour déchiffrer. */
{
const S = crypto.subtle, te = new TextEncoder(), td = new TextDecoder(), ITER = 600000;
const alea = n => crypto.getRandomValues(new Uint8Array(n));
const b64 = u => { let s = ''; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const d64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const aes = (raw, usages = ['encrypt', 'decrypt']) => S.importKey('raw', raw, 'AES-GCM', false, usages);
async function hkdf(raw, info, n = 32) { const k = await S.importKey('raw', raw, 'HKDF', false, ['deriveBits']); return new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: te.encode('carnet-de-muscu/' + info) }, k, n * 8)); }
async function sceller(cle, octets, lien) { const iv = alea(12), c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(lien) }, cle, octets)), r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r; }
const ouvrir = async (cle, o, lien) => new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: o.subarray(0, 12), additionalData: te.encode(lien) }, cle, o.subarray(12)));
const propreMail = e => e.trim().toLowerCase();
async function deriver(email, mdp) { // mot de passe -> { auth : envoyé au serveur, kek : reste ici }
  const k = await S.importKey('raw', te.encode(mdp.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const m = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: ITER, salt: te.encode('carnet-de-muscu|' + propreMail(email)) }, k, 256);
  return { auth: b64(await hkdf(m, 'connexion')), kek: await aes(await hkdf(m, 'coffre')) };
}
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const nouveauCode = () => [...alea(32)].map(o => ALPHA[o & 31]).join('').replace(/(.{4})(?=.)/g, '$1-');
const lireCode = c => c.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
async function deriverCode(code) { const r = te.encode(lireCode(code)); return { preuve: b64(await hkdf(r, 'preuve')), kek: await aes(await hkdf(r, 'coffre-secours')) }; }
const hexa = async t => [...new Uint8Array(await S.digest('SHA-256', te.encode(t)))].map(o => o.toString(16).padStart(2, '0')).join('');

/* ---------- Mémoire du téléphone (contenu chiffré, clés non exportables) ---------- */
const bd = new Promise((ok, ko) => { const r = indexedDB.open('carnet-muscu', 1); r.onupgradeneeded = () => ['kv', 'docs', 'img'].forEach(n => r.result.createObjectStore(n)); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const req = async (n, mode, f) => { const t = (await bd).transaction(n, mode), r = f(t.objectStore(n)); return new Promise((ok, ko) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ko(t.error); }); };
const lit = (n, k) => req(n, 'readonly', s => s.get(k)), met = (n, k, v) => req(n, 'readwrite', s => s.put(v, k)), ote = (n, k) => req(n, 'readwrite', s => s.delete(k)), tout = n => req(n, 'readonly', s => s.getAll()), vide = n => req(n, 'readwrite', s => s.clear());

const supa = supabase.createClient(CONFIG.url, CONFIG.cle, { auth: { storageKey: 'cm-session', detectSessionInUrl: false } });
let moi = null, K = null; // { uid, email, fondateur }, { prive, groupe, nomPrive, nomGroupe }
async function cles(brutPrive, brutGroupe) {
  const mac = async r => S.importKey('raw', await hkdf(r, 'noms'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return { prive: await aes(await hkdf(brutPrive, 'contenu')), maitre: await aes(brutPrive), nomPrive: await mac(brutPrive), groupe: await aes(await hkdf(brutGroupe, 'contenu')), nomGroupe: await mac(brutGroupe) };
}
const masque = async (cle, p) => b64(await S.sign('HMAC', cle, te.encode(p)));

/* ---------- Documents ---------- */
const M = new Map(), abos = new Set(), etat = { sale: 0, ligne: true, premier: false };
const estPrive = p => p.startsWith('data/users/');
const auteurDe = p => p.split('/')[estPrive(p) ? 2 : 1];
const rowId = r => r.auteur + '|' + r.chemin;
async function versLigne(p, v) {
  const pr = estPrive(p), chemin = (pr ? 'p/' : 'g/') + await masque(pr ? K.nomPrive : K.nomGroupe, p);
  const contenu = v == null ? null : b64(await sceller(pr ? K.prive : K.groupe, te.encode(JSON.stringify({ n: p, v })), moi.uid + '|' + chemin));
  return { auteur: moi.uid, chemin, contenu };
}
async function deLigne(r) { // null si illisible ou si l'auteur écrit chez quelqu'un d'autre
  try { const o = JSON.parse(td.decode(await ouvrir(r.chemin[0] === 'p' ? K.prive : K.groupe, d64(r.contenu), r.auteur + '|' + r.chemin))); return auteurDe(o.n) === r.auteur && estPrive(o.n) === (r.chemin[0] === 'p') ? o : null; } catch { return null; }
}
const noms = new Map(); // ligne -> chemin en clair, pour savoir quoi retirer
async function integrer(lignes) { // applique des lignes chiffrées à la mémoire
  const l = await Promise.all(lignes.map(async r => [r, r.contenu ? await deLigne(r) : null])), touche = new Set();
  for (const [r, o] of l) { const id = rowId(r), p = o?.n || noms.get(id); if (!p) continue; if (o) { M.set(p, o.v); noms.set(id, p); } else if (!r.contenu) M.delete(p); touche.add(p.slice(0, p.lastIndexOf('/'))); }
  return touche;
}
const prevenir = c => abos.forEach(a => { if (!c || c.has(a.c)) a.f(); });
function collection(c, tri, lim) {
  const vue = () => { let l = [...M].filter(([p]) => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/')).map(([p, v]) => ({ id: p.slice(c.length + 1), data: () => structuredClone(v), v })); if (tri) l.sort((a, b) => (b.v[tri] || 0) - (a.v[tri] || 0)); if (lim) l = l.slice(0, lim); return { docs: l, metadata: { fromCache: false } }; };
  return {
    orderBy: t => collection(c, t, lim), limit: n => collection(c, tri, n),
    onSnapshot(ok) { let prevu = 0; const a = { c, f() { if (!etat.premier || prevu) return; prevu = 1; setTimeout(() => { prevu = 0; if (abos.has(a)) ok(vue()); }); } }; abos.add(a); a.f(); return () => abos.delete(a); }
  };
}
const estPhoto = p => /^data\/users\/[^/]+\/corps\/photos\//.test(p);
function doc(p) {
  if (estPhoto(p)) return photoPrivee(p);
  return {
    async get() { return { exists: M.has(p), data: () => structuredClone(M.get(p)) }; },
    async set(v) { v = JSON.parse(JSON.stringify(v)); const r = await versLigne(p, v); if (r.contenu.length > 400000) throw { code: 'quota_exceeded' }; await poser(r); M.set(p, v); noms.set(rowId(r), p); prevenir(new Set([p.slice(0, p.lastIndexOf('/'))])); },
    async delete() { const r = await versLigne(p, null); await poser(r); M.delete(p); noms.set(rowId(r), p); prevenir(new Set([p.slice(0, p.lastIndexOf('/'))])); }
  };
}
/* Toute écriture est d'abord gardée sur le téléphone, puis envoyée : rien ne se perd sans réseau. */
async function poser(r) { const v = Date.now() + Math.random(); await met('docs', rowId(r), { ...r, sale: v }); etat.sale++; signaler(); envoyer(); }
let envoi = null, encore = false;
function envoyer() {
  if (envoi) { encore = true; return envoi; }
  return envoi = (async () => {
    try {
      do {
        encore = false; const l = (await tout('docs')).filter(r => r.sale);
        for (let i = 0; i < l.length; i += 25) {
          const lot = l.slice(i, i + 25), { error } = await supa.from('docs').upsert(lot.map(({ auteur, chemin, contenu }) => ({ auteur, chemin, contenu })), { onConflict: 'auteur,chemin' });
          if (error) throw error;
          for (const r of lot) await req('docs', 'readwrite', s => { const g = s.get(rowId(r)); g.onsuccess = () => { if (g.result?.sale === r.sale) s.put({ ...g.result, sale: 0 }, rowId(r)); }; });
        }
      } while (encore);
      etat.ligne = true;
    } catch { etat.ligne = false; }
    etat.sale = (await tout('docs')).filter(r => r.sale).length; envoi = null; signaler();
  })();
}
let recu = null, relance = false;
function recevoir() {
  if (recu) { relance = true; return recu; }
  return recu = (async () => {
    try {
      do {
        relance = false; let depuis = await lit('kv', 'depuis') || '1970-01-01T00:00:00Z', de = 0, max = depuis; const seuil = new Date(Math.max(0, Date.parse(depuis) - 15000)).toISOString(), changes = new Set();
        for (;;) {
          const { data, error } = await supa.from('docs').select('auteur,chemin,contenu,maj').gte('maj', seuil).order('maj').order('chemin').range(de, de + 499); if (error) throw error;
          const neufs = []; for (const r of data) { if (r.maj > max) max = r.maj; let pris = false; await req('docs', 'readwrite', s => { const g = s.get(rowId(r)); g.onsuccess = () => { if (!g.result?.sale && g.result?.maj !== r.maj) { s.put(r, rowId(r)); pris = true; } }; }); if (pris) neufs.push(r); }
          (await integrer(neufs)).forEach(c => changes.add(c));
          if (data.length < 500) break; de += 500;
        }
        await met('kv', 'depuis', max); etat.ligne = true;
        if (!etat.premier) { etat.premier = true; await met('kv', 'premier', true); prevenir(); } else if (changes.size) prevenir(changes);
      } while (relance);
    } catch { etat.ligne = false; }
    recu = null; signaler();
  })();
}
const synchro = () => { if (!K) return; if (etat.sale || !etat.ligne) envoyer(); recevoir(); };
const signaler = () => dispatchEvent(new CustomEvent('nuage', { detail: { ligne: etat.ligne && navigator.onLine, sale: etat.sale } }));
function brancher() {
  let t; supa.channel('carnet').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, () => { clearTimeout(t); t = setTimeout(recevoir, 250); }).subscribe();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) synchro(); }); addEventListener('online', synchro); addEventListener('offline', signaler);
  setInterval(() => { if (!document.hidden) synchro(); }, 60000);
}

/* ---------- Images ---------- */
const introuvable = e => /not.?found|404/i.test((e?.message || '') + (e?.statusCode || e?.status || e?.originalError?.status || ''));
async function deposer(seau, nom, octets) { const { error } = await supa.storage.from(seau).upload(nom, new Blob([octets]), { upsert: seau === 'corps', contentType: 'application/octet-stream', cacheControl: seau === 'corps' ? '0' : '31536000' }); if (error) throw { code: 'unavailable', message: 'Envoi impossible, vérifie ta connexion' }; await met('img', nom, octets).catch(() => { }); }
async function reprendre(seau, nom) { const { data, error } = await supa.storage.from(seau).download(nom); if (error) throw error; const o = new Uint8Array(await data.arrayBuffer()); await met('img', nom, o).catch(() => { }); return o; }
function photoPrivee(p) {
  const nom = (async () => moi.uid + '/' + await masque(K.nomPrive, p))();
  return {
    async get() { const n = await nom; let o; try { o = await reprendre('corps', n); } catch (e) { if (introuvable(e) && navigator.onLine) return { exists: false, data: () => undefined }; o = await lit('img', n); if (!o) throw e; } const v = JSON.parse(td.decode(await ouvrir(K.prive, o, n))); return { exists: true, data: () => v }; },
    async set(v) { const n = await nom; await deposer('corps', n, await sceller(K.prive, te.encode(JSON.stringify(v)), n)); },
    async delete() { const n = await nom, { error } = await supa.storage.from('corps').remove([n]); if (error) throw error; await ote('img', n); }
  };
}
const assets = {
  async upload(b) { const id = crypto.randomUUID(), nom = moi.uid + '/' + id, ref = moi.uid + '.' + id; await deposer('images', nom, await sceller(K.groupe, new Uint8Array(await b.arrayBuffer()), ref)); urls[ref] = URL.createObjectURL(b); return { id: ref }; },
  async delete(ref) { const [u, id] = ref.split('.'); if (u !== moi.uid) return; await supa.storage.from('images').remove([u + '/' + id]); await ote('img', u + '/' + id); }
};
const urls = {}, encours = {}, VIDE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#';
async function octetsImage(ref) { const nom = ref.replace('.', '/'), o = await lit('img', nom) || await reprendre('images', nom); return ouvrir(K.groupe, o, ref); }
function image(ref) { // adresse affichable ; en attendant le déchiffrement, une image vide remplacée dès que possible
  if (!/^[0-9a-f-]{36}\.[0-9a-f-]{36}$/.test(ref)) return ''; if (urls[ref]) return urls[ref];
  encours[ref] ||= octetsImage(ref).then(o => { const u = urls[ref] = URL.createObjectURL(new Blob([o], { type: 'image/jpeg' })), v = VIDE + ref; for (const d of [document, document.querySelector('#atelier iframe')?.contentDocument]) { if (!d) continue; d.querySelectorAll('img').forEach(i => { if (i.getAttribute('src') === v) i.src = u; }); d.querySelectorAll('style').forEach(s => { if (s.textContent.includes(v)) s.textContent = s.textContent.replaceAll(v, u); }); } }).catch(() => { setTimeout(() => delete encours[ref], 5000); });
  return VIDE + ref;
}

/* ---------- Comptes ---------- */
const appel = async (f, a) => { const { data, error } = await supa.rpc(f, a); if (error) throw error; return data; };
async function installer(uid, email, brutPrive, brutGroupe, fondateur) {
  const m = await lit('kv', 'moi'); if (m && m.uid !== uid) for (const n of ['kv', 'docs', 'img']) await vide(n);
  moi = { uid, email, fondateur }; K = await cles(brutPrive, brutGroupe); await met('kv', 'moi', moi); await met('kv', 'cles', K); navigator.storage?.persist?.();
}
async function connecter(email, mdp, d) {
  email = propreMail(email); d ||= await deriver(email, mdp);
  const { data, error } = await supa.auth.signInWithPassword({ email, password: d.auth }); if (error) throw error; const uid = data.user.id;
  const { data: c, error: e2 } = await supa.from('cles').select('par_mdp,groupe').maybeSingle(); if (e2) throw e2; if (!c) return { uid, d, email }; // compte créé, mais pas encore membre
  const pk = await ouvrir(d.kek, d64(c.par_mdp), 'coffre'), gk = await ouvrir(await aes(pk), d64(c.groupe), 'groupe'), { data: mb } = await supa.from('membres').select('fondateur').eq('uid', uid).maybeSingle();
  await installer(uid, email, pk, gk, !!mb?.fondateur);
}
async function inscrire(email, mdp, secret) {
  email = propreMail(email); const jeton = b64(await hkdf(secret, 'jeton')), inv = await appel('lire_invitation', { p_jeton: jeton }); if (!inv) throw { message: 'invitation_invalide' };
  const d = await deriver(email, mdp); let uid;
  const r = await supa.auth.signUp({ email, password: d.auth, options: { data: { jeton } } });
  if (r.error) { if (!/already|exists/i.test(r.error.message)) throw r.error; const c = await connecter(email, mdp, d); if (!c) return null; uid = c.uid; } // inscription interrompue : on la termine
  else { if (!r.data.session) throw { message: 'confirmation_active' }; uid = r.data.user.id; }
  const pk = alea(32), gk = inv.cle ? await ouvrir(await aes(await hkdf(secret, 'cle')), d64(inv.cle), 'invitation') : alea(32), code = nouveauCode(), s = await deriverCode(code);
  await appel('rejoindre', { p_jeton: jeton, p_par_mdp: b64(await sceller(d.kek, pk, 'coffre')), p_par_secours: b64(await sceller(s.kek, pk, 'coffre')), p_preuve: s.preuve, p_groupe: b64(await sceller(await aes(pk), gk, 'groupe')) });
  await installer(uid, email, pk, gk, inv.fondateur); return code;
}
async function secourir(email, code, mdp) {
  email = propreMail(email); const s = await deriverCode(code), c = await appel('secours_lire', { p_email: email, p_preuve: s.preuve }); if (!c) throw { message: 'code_invalide' };
  const pk = await ouvrir(s.kek, d64(c), 'coffre'), d = await deriver(email, mdp);
  await appel('secours_changer', { p_email: email, p_preuve: s.preuve, p_mdp: d.auth, p_par_mdp: b64(await sceller(d.kek, pk, 'coffre')) }); return connecter(email, mdp, d);
}
async function coffre(mdp) { const { data: c, error } = await supa.from('cles').select('par_mdp').single(); if (error) throw error; try { return await ouvrir((await deriver(moi.email, mdp)).kek, d64(c.par_mdp), 'coffre'); } catch { throw { message: 'Invalid login credentials' }; } }
async function changerMdp(ancien, neuf) { const pk = await coffre(ancien), d = await deriver(moi.email, neuf); await appel('changer_mdp', { p_mdp: d.auth, p_par_mdp: b64(await sceller(d.kek, pk, 'coffre')) }); }
async function changerCode(mdp) { const pk = await coffre(mdp), code = nouveauCode(), s = await deriverCode(code); await appel('changer_secours', { p_par_secours: b64(await sceller(s.kek, pk, 'coffre')), p_preuve: s.preuve }); return code; }
async function inviter() {
  const { data: c, error } = await supa.from('cles').select('groupe').single(); if (error) throw error;
  const gk = await ouvrir(K.maitre, d64(c.groupe), 'groupe'), secret = alea(32), jeton = b64(await hkdf(secret, 'jeton'));
  await appel('inviter', { p_empreinte: await hexa(jeton), p_cle: b64(await sceller(await aes(await hkdf(secret, 'cle')), gk, 'invitation')) }); return location.origin + location.pathname + '#invitation=' + b64(secret);
}
async function quitter() { await supa.auth.signOut({ scope: 'local' }).catch(() => { }); for (const n of ['kv', 'docs', 'img']) await vide(n); Object.keys(localStorage).filter(k => k.startsWith('cm-')).forEach(k => localStorage.removeItem(k)); location.hash = ''; location.reload(); }

/* ---------- Sauvegarde ---------- */
const enTexte = o => 'data:image/jpeg;base64,' + btoa(Array.from(o, c => String.fromCharCode(c)).join(''));
const refs = t => [...new Set(t.match(/[0-9a-f-]{36}\.[0-9a-f-]{36}/g) || [])];
async function exporter() {
  const docs = {}, images = {}, corps = {}; for (const [p, v] of M) if (auteurDe(p) === moi.uid) docs[p] = v; let rate = 0;
  for (const r of refs(JSON.stringify(docs))) if (r.startsWith(moi.uid)) try { images[r] = enTexte(await octetsImage(r)); } catch { rate++; }
  for (const [m, l] of Object.entries(M.get(`data/users/${moi.uid}/corps`)?.mois || {})) for (const k in l) try { const s = await doc(`data/users/${moi.uid}/corps/photos/${m}_${k}`).get(); if (s.exists) corps[`${m}_${k}`] = s.data(); } catch { rate++; }
  return { fichier: new File([JSON.stringify({ v: 1, uid: moi.uid, le: new Date().toISOString(), docs, images, corps })], `carnet-muscu-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' }), rate };
}
async function importer(f, dire) {
  const s = JSON.parse(await f.text()); if (s.v !== 1 || !s.docs || !s.uid) throw { message: 'fichier' };
  const eq = {}; let n = 0; const im = Object.entries(s.images || {}), ph = Object.entries(s.corps || {}), total = im.length + ph.length;
  for (const [id, d] of im) { dire(++n, total); if (!/^data:image\//.test(d)) continue; const o = Uint8Array.from(atob(d.split(',')[1]), c => c.charCodeAt(0)); eq[id] = (await assets.upload(new Blob([o], { type: 'image/jpeg' }))).id; }
  for (const [k, v] of ph) { dire(++n, total); if (/^\d{4}-\d\d_[a-z]+$/.test(k) && typeof v?.i === 'string') await doc(`data/users/${moi.uid}/corps/photos/${k}`).set({ i: v.i, ts: v.ts }); }
  const ch = v => typeof v === 'string' ? eq[v] || (v === s.uid ? moi.uid : v) : Array.isArray(v) ? v.map(ch) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ch(x)])) : v;
  for (const [p, v] of Object.entries(s.docs)) { const q = p.split('/').map(x => x === s.uid ? moi.uid : x).join('/'); if (/^(athletes|bravos)\/[^/]+$|^(seances|posts|commentaires)\/[^/]+\/liste\/[^/]+$|^data\/users\/[^/]+\/[^/]+$/.test(q) && auteurDe(q) === moi.uid) await doc(q).set(ch(v)); }
}

/* ---------- Écrans de connexion et de compte ---------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const porte = document.createElement('div'); porte.id = 'porte'; porte.hidden = true; document.body.append(porte);
let quoi = {}, promettre, lance = false; const entree = new Promise(r => promettre = r);
const champ = (n, t, x) => `<label>${t}<input name="${n}" ${x} required></label>`, MAIL = 'type="email" autocomplete="username" inputmode="email" autocapitalize="off"', NEUF = 'type="password" autocomplete="new-password" minlength="10"', CONNU = 'type="password" autocomplete="current-password"';
const bt = (a, t, c = 'b') => `<button type="button" class="${c}" data-p="${a}">${t}</button>`, env = (t, id) => `<button type="submit" class="b r l">${t}</button>`;
const ferme = () => bt('fermer', 'Retour');
const FICHES = {
  connexion: () => `<h1>MUSCUL</h1><form data-n="connexion">${champ('email', 'E-mail', MAIL)}${champ('mdp', 'Mot de passe', CONNU)}${env('Me connecter')}</form>${bt('oubli', 'Mot de passe oublié')}<p class="mut pt">Pour créer un compte, ouvre le lien d’invitation que tu as reçu.</p>`,
  inscription: () => `<h1>Bienvenue</h1><p>Crée ton compte pour rejoindre le carnet.</p><form data-n="inscription">${champ('email', 'E-mail', MAIL)}${champ('mdp', 'Mot de passe, 10 caractères minimum', NEUF)}${champ('mdp2', 'Encore une fois', NEUF)}${env('Créer mon compte')}</form>${bt('connexion', 'J’ai déjà un compte')}<p class="mut pt">Ton mot de passe déchiffre tes données. Personne d’autre ne le connaît, et personne ne peut le retrouver à ta place.</p>`,
  oubli: () => `<h1>Mot de passe oublié</h1><form data-n="oubli">${champ('email', 'E-mail', MAIL)}${champ('code', 'Code de secours', 'autocomplete="off" autocapitalize="characters" spellcheck="false"')}${champ('mdp', 'Nouveau mot de passe, 10 caractères minimum', NEUF)}${env('Changer mon mot de passe')}</form>${bt('connexion', 'Retour')}<p class="mut pt">Sans ce code, tes données personnelles ne peuvent pas être récupérées.</p>`,
  code: () => `<h1>Ton code de secours</h1><p>Il est la <b>seule façon</b> de retrouver tes données si tu oublies ton mot de passe. Garde-le ailleurs que sur ce téléphone.</p><p class="code">${esc(quoi.code)}</p><div class="row">${bt('copier', 'Copier')}</div><label class="ck"><input type="checkbox" id="note">Je l’ai mis en lieu sûr</label><button type="button" class="b r l" data-p="coderange" disabled>Continuer</button>`,
  compte: () => `<h1>Mon compte</h1><p class="mut">${esc(moi.email)}</p>${moi.fondateur ? bt('inviter', 'Inviter un athlète') : ''}${bt('exporter', 'Sauvegarder mes données')}${bt('hevy', 'Importer depuis Hevy')}<label class="b fichier">Importer une sauvegarde<input type="file" accept=".json,application/json" id="importe"></label>${bt('mdp', 'Changer de mot de passe')}${bt('nouvcode', 'Nouveau code de secours')}${bt('quitter', 'Me déconnecter')}${ferme()}`,
  invitation: () => `<h1>Inviter un athlète</h1><p>Envoie ce lien à une seule personne, par message privé. Il sert une fois et expire dans 7 jours.</p><p class="code petit">${esc(quoi.lien)}</p>${bt('partager', 'Envoyer le lien', 'b r l')}${ferme()}`,
  mdp: () => `<h1>Changer de mot de passe</h1><form data-n="mdp"><input type="email" autocomplete="username" value="${esc(moi.email)}" hidden>${champ('mdp', 'Mot de passe actuel', CONNU)}${champ('neuf', 'Nouveau mot de passe, 10 caractères minimum', NEUF)}${env('Changer')}</form>${ferme()}`,
  nouvcode: () => `<h1>Nouveau code de secours</h1><p>L’ancien code ne marchera plus.</p><form data-n="nouvcode">${champ('mdp', 'Mot de passe', CONNU)}${env('Créer un nouveau code')}</form>${ferme()}`,
  quitter: () => `<h1>Te déconnecter ?</h1><p>${etat.sale ? '<b>Des ajouts ne sont pas encore envoyés : ils seraient perdus.</b> ' : ''}Il faudra ton mot de passe pour revenir.</p>${bt('quitteroui', 'Me déconnecter', 'b r l')}${ferme()}`,
  sauve: () => `<h1>Sauvegarde prête</h1><p>Ce fichier contient tes séances, tes messages et tes photos <b>sans chiffrement</b>. Garde-le dans un endroit privé.</p>${quoi.rate ? `<p>${quoi.rate} image(s) n’ont pas pu être ajoutées. Recommence avec une meilleure connexion.</p>` : ''}${bt('enregistrer', 'Enregistrer le fichier', 'b r l')}${ferme()}`
};
let fiche = '';
function montrer(n, o) { fiche = n; if (o) quoi = o; porte.hidden = !n; document.documentElement.classList.toggle('ferme', !!n); porte.innerHTML = n ? `<div>${FICHES[n]()}<p class="err" role="alert"></p></div>` : ''; porte.scrollTop = 0; }
const dire = t => { const e = porte.querySelector('.err'); if (e) e.textContent = t || ''; };
const ERR = e => { const m = String(e?.message || e || ''); return /Invalid login/i.test(m) ? 'E-mail ou mot de passe incorrect.' : /invitation_invalide|Database error saving/i.test(m) ? 'Cette invitation a expiré ou a déjà servi. Demande un nouveau lien.' : /code_invalide/.test(m) ? 'Cet e-mail et ce code ne vont pas ensemble.' : /confirmation_active/.test(m) ? 'La confirmation par e-mail est encore active dans Supabase.' : /rate|too many/i.test(m) ? 'Trop d’essais. Attends quelques minutes.' : /valid.*email|email.*invalid/i.test(m) ? 'Cet e-mail n’est pas accepté.' : /fichier|JSON/.test(m) ? 'Ce fichier n’est pas une sauvegarde du carnet.' : /fetch|network|load failed/i.test(m) ? 'Pas de connexion.' : 'Ça n’a pas marché. Réessaie.'; };
async function occupe(b, f) { const t = b?.textContent; dire(''); if (b) { b.disabled = true; b.textContent = 'Un instant…'; } try { await f(); } catch (e) { console.warn('carnet', e?.message || e); dire(ERR(e)); } finally { if (b?.isConnected) { b.disabled = false; b.textContent = t; } } }
const entrer = () => { if (/^#invitation=/.test(location.hash)) history.replaceState(null, '', location.pathname); if (lance) return location.reload(); montrer(''); promettre(); };
const FORMS = {
  async connexion(f) { const r = await connecter(f.email, f.mdp); if (r) { await supa.auth.signOut({ scope: 'local' }); throw { message: 'invitation_invalide' }; } entrer(); },
  async inscription(f) { if (f.mdp !== f.mdp2) return dire('Les deux mots de passe sont différents.'); const code = await inscrire(f.email, f.mdp, secretInv()); code ? montrer('code', { code, suite: entrer }) : entrer(); },
  async oubli(f) { await secourir(f.email, f.code, f.mdp); entrer(); },
  async mdp(f) { await changerMdp(f.mdp, f.neuf); montrer('compte'); dire('Mot de passe changé.'); },
  async nouvcode(f) { montrer('code', { code: await changerCode(f.mdp), suite: () => montrer('compte') }); }
};
const secretInv = () => { try { return d64(location.hash.match(/^#invitation=([\w-]{43})$/)[1]); } catch { return null; } };
const CLICS = {
  connexion: () => montrer('connexion'), oubli: () => montrer('oubli'), fermer: () => montrer(''), mdp: () => montrer('mdp'), nouvcode: () => montrer('nouvcode'), quitter: () => montrer('quitter'), quitteroui: quitter,
  async copier() { await navigator.clipboard.writeText(quoi.code); dire('Code copié.'); }, coderange: () => quoi.suite(),
  async inviter() { montrer('invitation', { lien: await inviter() }); },
  async partager() { if (navigator.share) return navigator.share({ title: 'MUSCUL', text: 'Rejoins-moi sur MUSCUL', url: quoi.lien }).catch(() => { }); await navigator.clipboard.writeText(quoi.lien); dire('Lien copié.'); },
  hevy() { montrer(''); window.ouvrirHevy?.(); },
  async exporter() { montrer('sauve', await exporter()); },
  async enregistrer() { const f = quoi.fichier; if (navigator.canShare?.({ files: [f] }) && /iPhone|iPad|Android/.test(navigator.userAgent)) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; throw e; } } else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); } await met('kv', 'sauve', Date.now()); derniere = Date.now(); montrer('compte'); dire('Sauvegarde enregistrée.'); prevenir(); }
};
porte.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-p]'); if (b) occupe(b, async () => CLICS[b.dataset.p]()); });
porte.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const f = Object.fromEntries(new FormData(e.target)); occupe(e.target.querySelector('[type=submit]'), () => FORMS[e.target.dataset.n](f)); });
porte.addEventListener('change', e => { e.stopPropagation(); if (e.target.id === 'note') porte.querySelector('[data-p=coderange]').disabled = !e.target.checked; if (e.target.id === 'importe' && e.target.files[0]) occupe(null, async () => { dire('Import en cours…'); await importer(e.target.files[0], (n, t) => dire(`Images : ${n} sur ${t}…`)); await envoyer(); location.reload(); }); });

let derniere = 0;
async function demarrer() {
  if (!crypto.subtle) return;
  moi = await lit('kv', 'moi').catch(() => null); K = await lit('kv', 'cles').catch(() => null); derniere = await lit('kv', 'sauve').catch(() => 0) || 0;
  const s = localStorage.getItem('cm-session');
  if (moi && K && s) promettre(); else montrer(secretInv() ? 'inscription' : 'connexion');
  await entree; lance = true; etat.premier = !!await lit('kv', 'premier');
  const l = await tout('docs'); await integrer(l); etat.sale = l.filter(r => r.sale).length; prevenir(); brancher(); synchro();
  supa.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && fiche !== 'quitter') montrer('connexion'); });
}
window.nuage = {
  async use(n) { await entree; return { db: { collection, doc }, user: { id: async () => moi.uid }, assets }[n]; },
  image, compte: () => montrer('compte'), synchro, aSauver: () => M.size > 5 && Date.now() - derniere > 30 * 864e5
};
demarrer();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
}
