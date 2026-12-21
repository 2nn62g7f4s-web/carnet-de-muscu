/* Thèmes : partagé par l'app et par l'atelier. Un thème = couleurs, polices, formes, disposition, illustrations. */
const COUL = [['fond', 'Fond'], ['bandeau', 'Bandeau'], ['texte', 'Texte'], ['accent', 'Accent et boutons'], ['silhouette', 'Silhouette'], ['muscles', 'Muscles actifs']];
const mkTheme = (nom, cl, so, o) => ({ nom, clair: Object.fromEntries(COUL.map((c, i) => [c[0], cl[i]])), sombre: Object.fromEntries(COUL.map((c, i) => [c[0], so[i]])), titres: 'Barlow Condensed', texte: 'Barlow', graisse: '600', casse: 'normale', arrondi: 10, boutons: 'plein', bandeau: 'uni', onglets: 'en bas', frise: 'aucune', animations: 'sobres', notes: '', art: {}, ...o });
const PRE = [
  mkTheme('Actuel', ['#ffffff', '#ecebe7', '#17171a', '#cf2318', '#c4c2bb', '#cf2318'], ['#141416', '#1e1e21', '#f3f2ef', '#ff5b4b', '#4a4a51', '#ff5b4b']),
  mkTheme('Piscine', ['#ffffff', '#cfeaf2', '#0b2b3a', '#00708f', '#a9c9d3', '#e4572e'], ['#07202b', '#0d3342', '#e6f6fa', '#5cc8e2', '#31596a', '#ff8560'], { titres: 'Outfit', texte: 'Outfit', arrondi: 22 }),
  mkTheme('Vestiaire', ['#f4f7f1', '#1f5a3c', '#10271b', '#d9480f', '#a9bcae', '#d9480f'], ['#0e1a13', '#1f5a3c', '#eef5ef', '#ff8a4c', '#456352', '#ff8a4c'], { titres: 'Graduate', texte: 'Work Sans', graisse: '400', arrondi: 4 }),
  mkTheme('Affiche', ['#fff6d6', '#ffd23f', '#1d1a12', '#1d1a12', '#d8c68a', '#d62839'], ['#1c1910', '#ffd23f', '#fff3c9', '#ffd23f', '#5c5333', '#ff6472'], { titres: 'Anton', texte: 'DM Sans', graisse: '400', casse: 'capitales', arrondi: 0 }),
  mkTheme('Pastel', ['#fffafc', '#f6dbe6', '#3a2431', '#a83a68', '#dcc3ce', '#7a4fc0'], ['#23161e', '#38222f', '#fbeaf1', '#f59bbd', '#614655', '#b899f0'], { titres: 'Fredoka', texte: 'Nunito', arrondi: 24 }),
  mkTheme('Panthère', ['#f4f1f8', '#43316f', '#1a1428', '#8038e6', '#8f86a6', '#e0a100'], ['#0e0b16', '#2c2050', '#f2eefa', '#f0d21f', '#584f6e', '#f0d21f'], { titres: 'Philosopher', texte: 'Mulish', graisse: '700', arrondi: 18, frise: 'panthère', art: { ecran: { img: 'integre:art-panthere-pelage', voile: 90, x: 50, y: 0, motif: 1, px: 210, som: '#17112a', cla: '#4b3a74' }, bandeau: { img: 'integre:art-panthere-pelage', voile: 72, x: 50, y: 0, motif: 1, px: 210, som: '#17112a', cla: '#4b3a74' } } }),
  mkTheme('Robot', ['#f3f4ef', '#17696b', '#182526', '#cf3a25', '#93aaa8', '#f07c12'], ['#0d1718', '#124648', '#eaf3f1', '#ff7257', '#4d6e6e', '#ffab3d'], { titres: 'Chakra Petch', texte: 'Barlow', graisse: '700', casse: 'capitales', arrondi: 4, frise: 'robot', art: { ecran: { img: 'integre:art-robot-tole', voile: 88, x: 50, y: 0, motif: 1, px: 200, som: '#2c5c5c', cla: '#7fa9a7' }, bandeau: { img: 'integre:art-robot-tole', voile: 84, x: 50, y: 0, motif: 1, px: 200, som: '#2c5c5c', cla: '#7fa9a7' } } })];
const cp = o => JSON.parse(JSON.stringify(o)), hx = v => /^#[0-9a-f]{6}$/i.test(v);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = h => rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const ct = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, p) => '#' + rgb(a).map((v, i) => Math.round(v * p + rgb(b)[i] * (1 - p)).toString(16).padStart(2, '0')).join('');
const lis = b => ct('#ffffff', b) >= ct('#111111', b) ? '#ffffff' : '#111111';
const fondu = c => { const a = rgb(c.accent), b = rgb(c.bandeau); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 70; }; // accent invisible sur le bandeau : on prend la couleur du texte
const surBandeau = c => ct(c.texte, c.bandeau) >= 3 ? c.texte : lis(c.bandeau);

const LIB = { titres: 'police des titres', texte: 'police du texte', graisse: 'graisse des titres', casse: 'casse des titres', arrondi: 'arrondi', boutons: 'bouton principal', bandeau: 'style du bandeau', onglets: 'barre d’onglets', frise: 'frise du bandeau', animations: 'animations' };
const OPT = { graisse: ['400', '600', '700'], casse: ['normale', 'capitales'], boutons: ['plein', 'contour'], bandeau: ['uni', 'dégradé'], onglets: ['en bas', 'en haut'], frise: ['aucune', 'panthère', 'robot'], animations: ['sobres', 'dynamiques', 'aucune'] };
const POLICE = /^[A-Za-z0-9 ]{2,40}$/;

/* Disposition : id, largeur sur 12, alignement, espace au-dessus, taille en % ; « limite » ferme le bandeau. */
const bloc = l => l.split(' ').map(x => { const [id, w, a, m, t = 100] = x.split('/'); return id === 'limite' ? { id } : { id, t: +t, w: +w, a: { g: 'gauche', c: 'centre', d: 'droite' }[a], m: +m, v: 1 }; });
const PLAN = {
  accueil: bloc('titre/9/g/0 avatar/3/d/0 carte/7/c/12 compteur/5/g/12 demarrer/12/c/14 limite fil/12/g/0 auteur/12/g/14 resume/8/g/8 muscles/4/d/8 mot/12/g/8'),
  seance: bloc('nom/12/c/0 chrono/8/g/8 pause/4/c/8 avancee/12/g/12 limite exercice/12/g/0 schema/7/c/0 derniere/5/g/0 series/12/g/6 suivant/12/c/10 terminer/12/c/10'),
  recap: bloc('titre/12/g/0 carte/7/c/12 chiffres/5/g/12 limite record/12/g/0 repartition/12/g/18 mot/12/g/18 publier/12/c/14'),
  suivi: bloc('titre/12/g/0 calendrier/12/c/4/60 periode/12/c/8/80 chiffres/12/c/12 limite barres/12/g/0 photos/12/g/22 exercices/12/g/22')
};
/* Dispositions d'origine précédentes : un thème enregistré sans les avoir modifiées suit la nouvelle. */
const ANCIENS = { suivi: ['titre/12/g/0 calendrier/12/c/4/60 periode/12/c/8/80 chiffres/12/c/16 limite barres/12/g/0 photos/12/g/22 exercices/12/g/22', 'titre/12/g/0 calendrier/12/c/4/60 periode/12/c/8/80 carte/7/c/14 chiffres/5/g/14 limite barres/12/g/0 exercices/12/g/20', 'titre/5/g/0 periode/7/c/0 calendrier/12/c/12 carte/7/c/16 chiffres/5/g/16 limite barres/12/g/0 exercices/12/g/20', 'titre/12/g/0 periode/12/c/12/80 calendrier/12/c/0/60 carte/7/c/12 chiffres/5/g/12 limite barres/12/g/22 exercices/12/g/20', 'titre/12/g/0 periode/12/c/12 carte/7/c/12 chiffres/5/g/12 limite barres/12/g/0 exercices/12/g/20', 'titre/12/g/0 periode/12/c/12 carte/7/c/12 chiffres/5/g/12 limite calendrier/12/c/0 barres/12/g/22 exercices/12/g/20'].map(l => JSON.stringify(bloc(l).filter(b => PLAN.suivi.some(x => x.id === b.id)))) };
const IMAGES = { accueil: ['carte', 'muscles'], seance: ['schema'], recap: ['carte'], suivi: [] };
const FIXES = { accueil: ['demarrer'], seance: ['series', 'suivant', 'terminer'], recap: ['publier'], suivi: ['periode'] }; // jamais masqués : sans eux, l'écran ne sert plus
const NOMS = { accueil: 'accueil', seance: 'séance', recap: 'récap', suivi: 'suivi' };
const ZONES_ART = { ecran: ['Fond d’écran', 'fond'], bandeau: ['Bandeau du haut', 'bandeau'], bouton: ['Bouton principal', 'accent'], titres: ['Titres et chiffres', 'texte'] };
const borne = (v, a, z, d) => isFinite(+v) ? Math.min(z, Math.max(a, +v)) : d;
function sain(p) {
  const o = {};
  for (const e in PLAN) {
    const l = (Array.isArray(p?.[e]) ? p[e] : []).filter((b, i, t) => PLAN[e].some(x => x.id === b?.id) && t.findIndex(x => x?.id === b.id) === i)
      .map(b => { const d = PLAN[e].find(x => x.id === b.id); return b.id === 'limite' ? { id: 'limite' } : { id: b.id, t: borne(b.t, 30, IMAGES[e].includes(b.id) ? 100 : 180, 100), w: Math.round(borne(b.w, 2, 12, d.w)), a: ['gauche', 'centre', 'droite'].includes(b.a) ? b.a : d.a, m: borne(b.m, 0, 60, d.m), v: b.v || FIXES[e].includes(b.id) ? 1 : 0 }; });
    if (ANCIENS[e]?.includes(JSON.stringify(l))) { o[e] = cp(PLAN[e]); continue; }
    if (l.length) PLAN[e].forEach((b, i) => { if (l.some(x => x.id === b.id)) return; const p = i ? l.findIndex(x => x.id === PLAN[e][i - 1].id) : -1; l.splice(p + 1, 0, cp(b)); }); // un élément nouveau prend sa place d'origine
    o[e] = l.length ? l : cp(PLAN[e]);
  }
  return o;
}
const urlArt = i => /^integre:[a-z-]+$/.test(i) ? i.slice(8) + '.svg' : /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(i) ? i : /^[\w.:~@+-]{4,200}$/.test(i) ? ((window.nuage || parent.nuage)?.image(i) || '') : '';
function propre(t) { // toute valeur d'un thème reçu passe par ici avant de devenir du CSS
  const o = cp(PRE[0]); if (!t) return { ...o, plan: sain() };
  for (const m of ['clair', 'sombre']) for (const [k] of COUL) if (hx(t[m]?.[k])) o[m][k] = t[m][k];
  for (const k in OPT) if (OPT[k].includes(String(t[k]))) o[k] = String(t[k]);
  for (const k of ['titres', 'texte']) if (typeof t[k] === 'string' && POLICE.test(t[k])) o[k] = t[k];
  o.arrondi = borne(t.arrondi, 0, 24, 10); o.nom = String(t.nom || 'Mon thème').slice(0, 40); o.notes = String(t.notes || '').slice(0, 800);
  for (const z in ZONES_ART) { const a = t.art?.[z]; if (a && urlArt(a.img)) o.art[z] = { img: a.img, voile: borne(a.voile, 0, 95, 50), x: borne(a.x, 0, 100, 50), y: borne(a.y, 0, 100, 50), motif: a.motif ? 1 : 0, px: borne(a.px, 20, 400, 120), som: hx(a.som) ? a.som : '#202020', cla: hx(a.cla) ? a.cla : '#e0e0e0' }; }
  o.plan = sain(t.plan); return o;
}
const ligneArt = a => `voile ${a.voile}, position ${a.x} ${a.y}, ${a.motif ? 'motif ' + a.px : 'remplir'}, image ${/^data:/.test(a.img) ? 'à rajouter' : a.img}`;
const ecritTheme = T => `THÈME CARNET DE MUSCU\nnom : ${T.nom}\n` + ['clair', 'sombre'].map(m => `\n[mode ${m}]\n` + COUL.map(([k]) => `${k} : ${T[m][k]}`).join('\n')).join('\n') + '\n\n[style]\n' + Object.entries(LIB).map(([k, l]) => `${l} : ${T[k]}`).join('\n')
  + (Object.keys(T.art).length ? '\n\n[illustrations]\n' + Object.entries(T.art).map(([z, a]) => `${z} : ${ligneArt(a)}`).join('\n') : '')
  + Object.keys(PLAN).map(e => `\n\n[écran ${NOMS[e]}]\n` + T.plan[e].map(b => b.id === 'limite' ? '--- fin du bandeau ---' : `${b.id} : taille ${b.t}, largeur ${b.w}/12, ${b.a}, espace ${b.m}, ${b.v ? 'visible' : 'masqué'}`).join('\n')).join('') + '\n\n[ambiance]\n' + T.notes;
function litTheme(s, T) { // null si aucune couleur reconnue
  const n = cp(T), plan = {}, no = []; let sec = '', ok = 0;
  const q = (t, re, v) => { const y = t.match(re); return y ? +y[1] : v; };
  for (const l of s.split('\n')) {
    const h = l.match(/^\s*\[(?:mode |écran )?([^\]]+)\]/i);
    if (h) { sec = h[1].toLowerCase(); const x = Object.keys(NOMS).find(e => NOMS[e] === sec); if (x) { sec = 'e:' + x; plan[x] = []; } continue; }
    if (sec === 'ambiance') { no.push(l); continue; }
    if (sec.startsWith('e:') && /^\s*-{2,}/.test(l)) { plan[sec.slice(2)].push({ id: 'limite' }); continue; }
    const m = l.match(/^\s*([^:]+?)\s*:\s*(.*?)\s*$/); if (!m) continue; const k = m[1].toLowerCase().replace('é', sec === 'illustrations' ? 'e' : 'é'), v = m[2];
    if (sec.startsWith('e:')) plan[sec.slice(2)].push({ id: k, t: q(v, /taille\s*(\d+)/, 100), w: q(v, /largeur\s*(\d+)/), a: (v.match(/gauche|centre|droite/) || [])[0], m: q(v, /espace\s*(\d+)/), v: /masqu/.test(v) ? 0 : 1 });
    else if (sec === 'illustrations') { const a = n.art[k] || {}, p = v.match(/position\s*(\d+)\s+(\d+)/), i = v.match(/image\s+([\w.:~@+-]{8,})\s*$/); if (ZONES_ART[k]) n.art[k] = { ...a, voile: q(v, /voile\s*(\d+)/, a.voile), x: p ? +p[1] : a.x, y: p ? +p[2] : a.y, motif: /motif/.test(v) ? 1 : 0, px: q(v, /motif\s*(\d+)/, a.px), img: i ? i[1] : a.img }; }
    else if (sec === 'clair' || sec === 'sombre') { if (k in n[sec] && hx(v)) { n[sec][k] = v.toLowerCase(); ok++; } }
    else if (k === 'nom') n.nom = v; else { const c = Object.keys(LIB).find(x => LIB[x] === k); if (c && (!OPT[c] || OPT[c].includes(v)) && (!['titres', 'texte'].includes(c) || POLICE.test(v))) n[c] = v; }
  }
  if (sec === 'ambiance') n.notes = no.join('\n').trim(); n.plan = { ...T.plan, ...plan };
  return ok ? propre(n) : null;
}
const policesVues = new Set(['Barlow', 'Barlow Condensed']);
function police(n) { if (policesVues.has(n) || !POLICE.test(n)) return; policesVues.add(n); for (const w of [':wght@400;600;700', '']) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${n.replace(/ /g, '+')}${w}&display=swap`; document.head.append(l); } }

/* o : { R racine, bouton, titres, ecran } — sélecteurs de la page qui affiche le thème */
function cssTheme(T, o) {
  const ld = f => `light-dark(${f(T.clair)},${f(T.sombre)})`, v = l => Object.entries(l).map(([k, x]) => `--${k}:${x}`).join(';'), R = o.R;
  const image = (z, teinte) => { const a = T.art[z]; return a ? `linear-gradient(color-mix(in srgb,${teinte} ${a.voile}%,transparent) 0 0),url("${urlArt(a.img)}") ${a.x}% ${a.y}% / ${a.motif ? a.px + 'px auto repeat' : 'cover no-repeat'}` : ''; };
  const acc = ld(c => c.accent), sec = p => p.split(',').map(x => `${R} ${x}`).join(',');
  let s = `${R}{${v({ bg: ld(c => c.fond), band: ld(c => c.bandeau), ink: ld(c => c.texte), mut: ld(c => mix(c.texte, c.fond, .68)), line: ld(c => mix(c.texte, c.fond, .17)), red: acc, sur: ld(c => lis(c.accent)), corps: ld(c => c.silhouette), fig: ld(c => mix(c.texte, c.fond, .55)), mus: ld(c => c.muscles), sec: ld(c => c.bandeau), secc: ld(surBandeau), avc: ld(c => c.fond), ra: T.arrondi + 'px', gr: T.graisse, ca: T.casse === 'capitales' ? 'uppercase' : 'none', t: `"${T.titres}","Barlow Condensed",sans-serif`, c: `"${T.texte}",Barlow,sans-serif` })}}`;
  const b = (p, q) => ld(c => mix(surBandeau(c), c.bandeau, p));
  s += `${R} .band{${v({ ink: ld(surBandeau), mut: b(.8), line: b(.2), sec: b(.14), secc: ld(surBandeau), avc: ld(c => c.bandeau), fig: b(.6), red: ld(c => fondu(c) ? surBandeau(c) : c.accent), sur: ld(c => fondu(c) ? c.bandeau : lis(c.accent)) })};color:var(--ink);background:${T.art.bandeau ? image('bandeau', 'var(--band)') + ' var(--band)' : T.bandeau === 'uni' ? 'var(--band)' : `linear-gradient(160deg,var(--band),${ld(c => mix(c.accent, c.bandeau, .4))})`}}`;
  if (T.frise !== 'aucune') { const [f, sol] = { panthère: ['frise-panthere', '#0b0812'], robot: ['frise-robot', '#20292a'] }[T.frise]; s += `${R} .band:not(:has(.chrono,.c0))::after{content:"";display:block;grid-column:1/-1;height:92px;margin:14px -16px var(--fb,-18px);background:url("${f}.svg") 50% 100%/auto 100% no-repeat,linear-gradient(${sol} 0 0) 50% 100%/100% 5px no-repeat}`; }
  if (T.art.bouton) s += `${sec(o.bouton)}{background:${image('bouton', acc)} ${acc};color:var(--sur)}`;
  else if (T.boutons === 'contour') s += `${sec(o.bouton)}{background:transparent;color:var(--red);box-shadow:inset 0 0 0 2px var(--red)}`;
  if (T.art.titres) s += `${sec(o.titres)}{background:${image('titres', 'var(--ink)')};-webkit-background-clip:text;background-clip:text;color:transparent}`;
  if (T.art.ecran) s += `${o.ecran}{background:${image('ecran', 'var(--bg)')} var(--bg)}`;
  return s;
}
const styleBloc = (e, b) => IMAGES[e].includes(b.id) ? `width:${Math.min(100, b.t)}%;margin-left:${b.a === 'gauche' ? 0 : 'auto'};margin-right:${b.a === 'droite' ? 0 : 'auto'}` : b.t === 100 ? '' : `zoom:${b.t / 100};--z:${b.t / 100}`;
const placeBloc = b => `grid-column:span ${b.w};margin-top:${b.m}px;text-align:${{ gauche: 'left', centre: 'center', droite: 'right' }[b.a]}`;
/* Réduit une image et donne sa couleur moyenne. */
async function preparerImage(f) {
  const im = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = Math.max(1, im.width * k); c.height = Math.max(1, im.height * k); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
  const p = document.createElement('canvas'), q = p.getContext('2d', { willReadFrequently: true }); p.width = p.height = 32; q.drawImage(c, 0, 0, 32, 32);
  const d = q.getImageData(0, 0, 32, 32).data, px = []; for (let i = 0; i < d.length; i += 4) px.push('#' + [d[i], d[i + 1], d[i + 2]].map(x => x.toString(16).padStart(2, '0')).join('')); px.sort((a, b) => lum(a) - lum(b));
  return { img: c.toDataURL('image/jpeg', .8), som: px[40], cla: px[983] }; // teintes sombre et claire, hors extrêmes isolés
}
/* Lisibilité d'une zone illustrée, au pire endroit de l'image ; et voile minimal pour rester lisible dans les deux modes. */
function lisible(T, z, m, v = T.art[z].voile) {
  const c = T[m], a = T.art[z], vu = [a.som, a.cla].map(p => mix(c[ZONES_ART[z][1]], p, v / 100)), min = (l, k) => Math.min(...l.map(x => ct(x, k)));
  if (z === 'ecran') return min(vu, c.texte) >= 4.5 && min(vu, mix(c.texte, c.fond, .68)) >= 3;
  if (z === 'bandeau') { const t = surBandeau(c); return min(vu, t) >= Math.min(4.5, ct(t, c.bandeau) * .85) && min(vu, mix(t, c.bandeau, .8)) >= Math.min(3, ct(t, c.bandeau) * .6); }
  if (z === 'bouton') return min(vu, lis(c.accent)) >= Math.min(4, ct(lis(c.accent), c.accent) * .85);
  return min(vu, c.fond) >= 3 && min(vu, c.bandeau) >= Math.min(3, ct(c.texte, c.bandeau) * .8);
}
const voileMin = (T, z) => { let v = 10; while (v < 90 && !(lisible(T, z, 'clair', v) && lisible(T, z, 'sombre', v))) v += 5; return v; };
