/* Écran d'ouverture : une fois par jour, jamais pendant une séance. Un toucher le passe. */
(() => {
  const jour = new Date().toDateString();
  let vu = null; try { vu = localStorage.getItem('cm-intro'); } catch { }
  const enSeance = (() => { try { return !!JSON.parse(localStorage.getItem('cm-seance')); } catch { return false; } })();
  if (vu === jour || enSeance || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { localStorage.setItem('cm-intro', jour); } catch { }
  const css = `#intro{position:fixed;inset:0;z-index:80;background:#0b0b0b;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}
#intro .sc{position:absolute;inset:0;display:grid;place-items:center}#intro svg{width:min(80vw,360px);overflow:visible}
#intro svg *{transform-box:fill-box}#intro .barre{transform:translateY(50px);transform-origin:50% 50%}#intro .bras{transform-origin:50% 100%;transform:scaleY(.111)}#intro .corps,#intro .pench{transform-origin:50% 100%}#intro .yeux,#intro .nomg{transform-origin:50% 50%}#intro .pouf,#intro .ressort{opacity:0}
#intro.go .barre,#intro.go .bras,#intro.go .corps,#intro.go .pench,#intro.go .yeux,#intro.go .pouf,#intro.go .ressort,#intro.go .rideau{animation-duration:3s;animation-fill-mode:forwards}
#intro.go .barre{animation-name:i-barre}#intro.go .bras{animation-name:i-bras}#intro.go .corps{animation-name:i-corps}#intro.go .pench{animation-name:i-pench}#intro.go .yeux{animation-name:i-yeux}#intro.go .pouf{animation-name:i-pouf}#intro.go .ressort{animation-name:i-ressort}#intro.go .rideau{animation-name:i-rideau}
#intro .nomg,#intro .reste{transition:transform .7s cubic-bezier(.3,1.3,.5,1),opacity .5s}#intro.grand .nomg{transform:scale(3)}#intro.grand .reste{opacity:.22}
#intro.fin{transition:opacity .45s .2s;opacity:0;pointer-events:none}#intro.fin .sc{transition:transform .6s cubic-bezier(.5,0,.8,.4);transform:scale(6)}
html.entree #app,html.entree #nav{animation:i-entree .55s .3s cubic-bezier(.2,.9,.3,1) backwards}
@keyframes i-entree{from{opacity:0;transform:scale(.9)}}
@keyframes i-barre{0%{transform:translateY(50px);animation-timing-function:ease-in-out}14%{transform:translateY(0);animation-timing-function:ease-in}27%{transform:translateY(50px);animation-timing-function:ease-out}37%{transform:translateY(30px);animation-timing-function:ease-in}42%{transform:translateY(37px);animation-timing-function:ease-out}48%{transform:translateY(22px);animation-timing-function:linear}53%{transform:translateY(12px);animation-timing-function:linear}58%{transform:translateY(6px);animation-timing-function:ease-out}63%{transform:translateY(0) rotate(0);animation-timing-function:ease}68%{transform:translate(-3px,-2px) rotate(-7deg)}75%{transform:translate(8px,2px) rotate(16deg);animation-timing-function:ease-in}82%{transform:translate(6px,93px) rotate(4deg)}87%{transform:translate(2px,84px) rotate(-3deg)}92%,100%{transform:translate(0,93px) rotate(0)}}
@keyframes i-bras{0%{transform:scaleY(.111);opacity:1;animation-timing-function:ease-in-out}14%{transform:scaleY(1.037);animation-timing-function:ease-in}27%{transform:scaleY(.111);animation-timing-function:ease-out}37%{transform:scaleY(.481);animation-timing-function:ease-in}42%{transform:scaleY(.352);animation-timing-function:ease-out}48%{transform:scaleY(.63);animation-timing-function:linear}53%{transform:scaleY(.815);animation-timing-function:linear}58%{transform:scaleY(.926);animation-timing-function:ease-out}63%,80%{transform:scaleY(1.037);opacity:1}81%,100%{opacity:0;transform:scaleY(1.037)}}
@keyframes i-pench{0%,36%{transform:rotate(0)}40%{transform:rotate(1.2deg)}44%{transform:rotate(-1.2deg)}48%{transform:rotate(1.2deg)}52%{transform:rotate(-1.2deg)}56%{transform:rotate(1.2deg)}60%{transform:rotate(-.8deg)}63%{transform:rotate(0)}68%{transform:rotate(-5deg)}75%{transform:rotate(9deg)}80%{transform:rotate(12deg)}82%,100%{transform:rotate(0)}}
@keyframes i-corps{0%,81%{transform:scaleY(1)}83%{transform:scaleY(.18)}87%{transform:scaleY(.3)}92%,100%{transform:scaleY(.18)}}
@keyframes i-yeux{0%,32%{transform:scaleY(1)}35%,80%{transform:scaleY(.25)}81%,100%{transform:scaleY(1)}}
@keyframes i-rideau{0%,75%{transform:translateY(0);animation-timing-function:ease-in}82%,100%{transform:translateY(100px)}}
@keyframes i-pouf{0%,81%{opacity:0;transform:scale(.4)}85%{opacity:1}100%{opacity:0;transform:scale(1.7)}}
@keyframes i-ressort{0%,82%{opacity:0;transform:translate(0,0) rotate(0)}84%{opacity:1}94%{transform:translate(36px,-40px) rotate(200deg)}100%{opacity:1;transform:translate(44px,0) rotate(280deg)}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  const d = document.createElement('div'); d.id = 'intro'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `<div class="sc"><svg viewBox="0 25 200 190">
<g class="nomg"><text x="100" y="116" text-anchor="middle" textLength="40" lengthAdjust="spacingAndGlyphs" style="font:700 11.6px 'Barlow Condensed','Arial Narrow',sans-serif;fill:#f3f2ef">MUSCUL</text></g>
<rect class="rideau" x="10" y="96.4" width="180" height="27.6" fill="#0b0b0b"/>
<g class="reste"><line x1="30" y1="170" x2="170" y2="170" stroke="#3a3a3a" stroke-width="2"/>
<g class="pench"><g class="corps"><rect x="86" y="150" width="9" height="20" rx="2" fill="#878787"/><rect x="105" y="150" width="9" height="20" rx="2" fill="#878787"/><rect x="78" y="112" width="44" height="40" rx="6" fill="#B3B3B3"/><rect x="92" y="124" width="16" height="10" rx="2" fill="#5E5E5E"/><circle cx="96" cy="129" r="2" fill="#E24B4A"/><rect x="85" y="86" width="30" height="24" rx="6" fill="#D1D1D1"/><line x1="100" y1="86" x2="100" y2="78" stroke="#878787" stroke-width="2"/><circle cx="100" cy="76" r="3" fill="#E24B4A"/><g class="yeux"><rect x="91" y="94" width="6" height="7" rx="2" fill="#5DCAA5"/><rect x="103" y="94" width="6" height="7" rx="2" fill="#5DCAA5"/></g><rect x="84" y="110" width="32" height="3" fill="#878787"/></g>
<rect class="bras" x="71" y="64" width="7" height="54" rx="3" fill="#878787"/><rect class="bras" x="122" y="64" width="7" height="54" rx="3" fill="#878787"/></g>
<g class="barre"><rect x="50" y="60" width="100" height="5" rx="2" fill="#D1D1D1"/><rect x="44" y="47" width="10" height="31" rx="2" fill="#E24B4A"/><rect x="36" y="51" width="8" height="23" rx="2" fill="#A32D2D"/><rect x="146" y="47" width="10" height="31" rx="2" fill="#E24B4A"/><rect x="156" y="51" width="8" height="23" rx="2" fill="#A32D2D"/></g>
<g class="pouf" style="transform-origin:100px 168px"><circle cx="58" cy="164" r="5" fill="#5E5E5E"/><circle cx="48" cy="160" r="3" fill="#5E5E5E"/><circle cx="148" cy="164" r="5" fill="#5E5E5E"/><circle cx="158" cy="160" r="3" fill="#5E5E5E"/></g>
<path class="ressort" d="M114 160 l4 -4 l-4 -4 l4 -4 l-4 -4" fill="none" stroke="#B3B3B3" stroke-width="2" stroke-linecap="round"/></g></svg></div>`;
  document.body.prepend(d);
  const t = [], fin = () => {
    if (d.classList.contains('fin')) return; t.forEach(clearTimeout);
    const r = d.querySelector('text').getBoundingClientRect(); d.querySelector('.sc').style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
    d.classList.add('grand', 'fin'); document.documentElement.classList.add('entree');
    setTimeout(() => { d.remove(); st.remove(); document.documentElement.classList.remove('entree'); }, 1000);
  };
  d.addEventListener('pointerdown', fin);
  requestAnimationFrame(() => { d.classList.add('go'); t.push(setTimeout(() => d.classList.add('grand'), 2510), setTimeout(fin, 3760)); });
})();
