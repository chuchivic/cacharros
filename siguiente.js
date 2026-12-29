// El cajón que asoma: al acabar, o tras un rato, pregunta «¿Te ha molado?» y enseña dos cosas del cajón que no has abierto:
// «Me ha molado» lleva a una del mismo rollo y «Otra cosa», a una bien distinta. Un toque y vas. No se envía nada.
// <script src="../siguiente.js" defer></script>
// Sale a los dos tercios de lo que dura (data-min, en la lista), entre 45 segundos y dos minutos y medio de uso, con las manos quietas y por encima de los botones que haya abajo, sin taparlos.
// data-final="#final": en las que tienen un final, sale poco después de verse ese elemento, y no por tiempo.
// data-aparta, en un elemento de la página: tampoco lo tapa (el resultado de una partida, por ejemplo).
// Si la página tiene algo a un lado, puede arrinconarlo con left o right en .cajon-siguiente.
// data-dentro="main": en las que se leen, va ahí dentro, al final y quieto, en vez de asomar.
// Una experiencia que sabe cuándo acaba también puede llamar a Siguiente(espera en ms).
// Nunca salta solo: se queda ahí. Si sigues a lo tuyo, se guarda y vuelve una vez más; si lo cierras, no vuelve.
// Qué hay lo dice la lista de index.html: aquí no se da de alta nada. Las de gafas no salen (tienen virtual/siguiente.js).
(() => {
const yo = document.currentScript, { final = '', dentro = '' } = yo.dataset, base = new URL('./', yo.src);
if (!('adoptedStyleSheets' in document)) return;
const RATO = 150e3, POCO = 45e3, OTRA = 240e3, QUIETO = 3500, CLAVE = 'cacharros.abiertos';
const lee = () => { try { return [].concat(JSON.parse(localStorage.getItem(CLAVE)) ?? []); } catch { return []; } };
const apunta = id => { const l = lee(); if (id && !l.includes(id)) try { localStorage.setItem(CLAVE, JSON.stringify([...l, id])); } catch { /* sin memoria también va */ } };
const aqui = location.pathname.slice(base.pathname.length).split('/')[0];
const baraja = l => { for (let i = l.length; i > 1;) { const j = Math.random() * i-- | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

// ── Cuáles: dos sin abrir y sin gafas, una del mismo rollo que esta y otra que no tenga nada que ver ──
// El rollo sale de la lista de la portada: las palabras de data-busca, el cajón, la cámara y si es de un minuto o de un rato.
const COMODIN = new Set(['juego', 'niños', 'el']);   // palabras de data-busca que no dicen de qué va
let lista = null;
const trae = () => lista ??= fetch(new URL('index.html', base)).then(r => r.ok ? r.text() : Promise.reject()).then(t => [...new DOMParser().parseFromString(t, 'text/html').querySelectorAll('#lista .grupo li')].map(li => {
    const a = li.querySelector('a'), url = new URL(a.getAttribute('href'), base), { busca = '', con = '', para = '', min = 0 } = li.dataset;
    return { url: url.href, id: url.pathname.split('/').filter(Boolean).pop(), nombre: a.textContent, para, min: +min, grupo: li.closest('.grupo').querySelector('h3')?.textContent, palabras: busca.toLowerCase().split(/\s+/).filter(p => p && !COMODIN.has(p)), camara: /camara/.test(con), gafas: /gafas vr/.test(busca) }; }));
const elige = async () => {
  let l; try { l = await trae(); } catch { lista = null; return []; }
  const yo = l.find(d => d.id === aqui), vistos = new Set([...lee(), aqui]), quedan = baraja(l.filter(d => !d.gafas && !vistos.has(d.id)));
  const juntas = d => yo ? d.palabras.filter(p => yo.palabras.includes(p)).length : 0;
  const cerca = d => yo ? 4 * juntas(d) + 3 * (d.grupo === yo.grupo) + 2 * (d.camara && yo.camara) + (d.para === yo.para) : 0;
  // La cámara no se propone de golpe: solo si ya estabas en una
  const parecido = quedan.filter(d => !d.camara || yo?.camara).sort((a, b) => cerca(b) - cerca(a))[0];
  const resto = quedan.filter(d => d !== parecido && !d.camara), distinto = resto.find(d => d.grupo !== yo?.grupo && !juntas(d)) ?? resto[0];
  return [parecido && { ...parecido, boton: 'Me ha molado' }, distinto && { ...distinto, boton: 'Otra cosa' }].filter(Boolean); };

// ── El cajón. Va en su propia sombra: ni la página le cambia nada ni él a la página ──
const hoja = new CSSStyleSheet(); hoja.replaceSync(`
:host{all:initial;position:fixed;z-index:60;left:0;right:0;bottom:var(--b,0px);height:0;pointer-events:none}
:host(.quieto){position:static;display:block;height:auto;width:100%;flex:0 0 100%;grid-column:1/-1;margin:26px 0 0;pointer-events:auto}
.recorta{position:absolute;left:0;right:0;bottom:0;height:150px;overflow:hidden}
.quieto .recorta{position:relative;height:auto;padding-top:4px}
.cajon{position:absolute;left:50%;bottom:0;width:min(430px,100%);transform:translate(-50%,115%);transition:transform .7s cubic-bezier(.2,.9,.3,1.06);visibility:hidden;font:600 14px/1.15 system-ui,sans-serif;color:#fff}
.fuera .cajon{transform:translate(-50%,0);visibility:visible;pointer-events:auto}
.quieto .cajon{position:relative;left:0;transform:none;visibility:visible;margin:0 auto}
.cosas{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:0 10px;list-style:none;margin:0;position:relative}
.cosas::before{content:"";position:absolute;inset:auto 0 0;height:56px;background:#d5342a;border-top:7px solid #ee5a4f;box-shadow:inset 0 4px 0 #86150f;border-radius:5px 5px 0 0;box-sizing:border-box}
.quieto .cosas::before{border-radius:5px}
a{display:flex;flex-direction:column;align-items:center;text-decoration:none;color:inherit;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.asoma{height:74px;width:100%;overflow:hidden;display:flex;justify-content:center;align-items:flex-start}
img{display:block;max-width:92%;height:92px;object-fit:contain;object-position:50% 0;transform:translateY(10px) rotate(var(--g));transition:transform .3s cubic-bezier(.2,.9,.3,1.3);-webkit-user-drag:none}
a:hover img,a:focus-visible img,a:active img{transform:translateY(0) rotate(0)}
span{position:relative;width:100%;height:49px;display:grid;grid-template-columns:minmax(0,1fr);align-content:center;text-align:center;padding:3px 8px 0;box-sizing:border-box}
li{min-width:0}
li+li span{box-shadow:-1px 0 #86150f,inset 1px 0 #ee5a4f}
b{font-size:16px}
small{font:500 12px/1.2 system-ui,sans-serif;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pregunta{position:absolute;left:50%;top:2px;z-index:1;margin:0;padding:6px 10px;white-space:nowrap;background:#fff6e6;color:#3a1310;border-radius:3px;box-shadow:0 2px 6px rgba(0,0,0,.35);transform:translateX(-50%) rotate(-2deg);pointer-events:none}
a:focus-visible{outline:3px solid #ffc42e;outline-offset:-3px;border-radius:6px}
button{position:absolute;right:4px;top:-14px;width:44px;height:44px;padding:0;border:0;background:none;color:#fff;cursor:pointer;display:grid;place-items:center;touch-action:manipulation}
button svg{width:28px;height:28px;background:#86150f;border-radius:50%;padding:7px;box-sizing:border-box}
button:focus-visible{outline:3px solid #ffc42e;outline-offset:-3px;border-radius:50%}
.quieto button{display:none}
@media(prefers-reduced-motion:reduce){.cajon,img{transition:none}}`);
let casa, marco, puesto = false, cerrado = false;
const monta = async () => {
  const l = await elige(); if (l.length < 2 && !dentro || !l.length) return false;
  casa?.remove(); casa = document.createElement('div'); casa.className = 'cajon-siguiente'; const s = casa.attachShadow({ mode: 'open' }); s.adoptedStyleSheets = [hoja];
  marco = document.createElement('div'); marco.className = 'marco'; marco.innerHTML = '<div class="recorta"><nav class="cajon" aria-label="Otros cacharros sin abrir"><p class="pregunta">¿Te ha molado?</p><ul class="cosas"></ul><button type="button" aria-label="Cerrar el cajón"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="m2 2 10 10M12 2 2 12"/></svg></button></nav></div>';
  l.forEach((d, i) => { const li = document.createElement('li'), a = document.createElement('a'), v = document.createElement('div'), im = new Image, n = document.createElement('span'), b = document.createElement('b'), m = document.createElement('small');
    a.href = d.url; a.draggable = im.draggable = false; v.className = 'asoma'; im.alt = ''; im.style.setProperty('--g', [-7, 5][i] + 'deg'); im.onerror = () => { im.onerror = null; im.src = new URL(`portada/${d.id}.jpg`, base); }; im.src = new URL(`portada/recortes/${d.id}-p.webp`, base); b.textContent = d.boton; m.textContent = d.nombre; n.append(b, m);
    v.append(im); a.append(v, n); a.addEventListener('click', () => apunta(d.id)); li.append(a); marco.querySelector('ul').append(li); });
  marco.querySelector('button').addEventListener('click', () => { cerrado = true; guarda(); });
  // Lo que se toca aquí no llega a la experiencia
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown', 'keyup', 'dblclick', 'wheel']) casa.addEventListener(t, e => { e.stopPropagation(); if (e.key === 'Escape') { cerrado = true; guarda(); } }, { passive: true });
  s.append(marco); return true; };
// Por encima de lo que haya abajo: se va subiendo de botón en botón desde el borde, solo por la parte que ocupa el cajón
const seVe = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? getComputedStyle(e).visibility !== 'hidden'); };
const coloca = () => { if (!casa || dentro) return; const H = innerHeight, c = casa.getBoundingClientRect(), medio = c.left + c.width / 2, ancho = Math.min(430, c.width) / 2;
  const l = [...document.querySelectorAll('button,input,select,summary,a,[role=slider],[data-aparta]')].filter(seVe).map(e => e.getBoundingClientRect()).filter(r => r.top > H * .4 && r.top < H && r.right > medio - ancho && r.left < medio + ancho).sort((a, b) => b.bottom - a.bottom);
  const sube = hueco => { let b = 0; for (const r of l) if (r.bottom >= H - b - hueco) b = Math.max(b, H - r.top + 12); return b; };
  const b = sube(126);   // 126: lo que mide. Si así se sube demasiado, basta con respetar lo pegado al borde
  casa.style.setProperty('--b', Math.min(b > H * .55 ? sube(40) : b, H * .55) + 'px'); };

// ── Quieto, al final de la página ──
if (dentro) { const pon = async () => { const el = document.querySelector(dentro); if (!el || !await monta()) return; casa.classList.add('quieto'); marco.classList.add('quieto'); el.append(casa); };
  const ve = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { ve.disconnect(); pon(); } }, { rootMargin: '400px' });
  apunta(aqui); const el = document.querySelector(dentro); if (el) ve.observe(el); return; }

// ── Asomando ──
let usado = 0, toca = RATO, veces = 0, ultimo = performance.now(), abajo = 0, pide = 0, acabo = false, medido = !!final;
const guarda = () => { marco?.classList.remove('fuera'); puesto = false; pide = 0; toca = usado + OTRA; };
const asoma = async () => { puesto = true; if (!await monta()) { cerrado = true; return; } document.body.append(casa); coloca(); marco.getBoundingClientRect(); marco.classList.add('fuera'); veces++; };
// Mientras hay un dedo puesto o el ratón se mueve, no sale. Si está fuera y se sigue a lo de antes, se guarda
addEventListener('pointerdown', e => { if (casa && e.composedPath().includes(casa)) return; abajo++; ultimo = performance.now(); if (puesto && marco?.classList.contains('fuera')) guarda(); }, { capture: true, passive: true });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { abajo = 0; ultimo = performance.now(); }, { capture: true, passive: true });
for (const t of ['pointermove', 'keydown', 'wheel']) addEventListener(t, () => { ultimo = performance.now(); }, { capture: true, passive: true });
addEventListener('resize', coloca);
let antes = performance.now();
setInterval(() => { const t = performance.now(), dt = Math.min(1500, t - antes); antes = t; if (document.hidden) return;
  usado += dt; if (puesto) return coloca();
  if (!medido && usado > POCO - 15e3) { medido = true; trae().then(l => { const m = l.find(d => d.id === aqui)?.min; if (m && !veces) toca = Math.min(RATO, Math.max(POCO, m * 40e3)); }).catch(() => { lista = null; }); }   // 40 s por minuto: dos tercios
  if (final && !acabo) { const f = document.querySelector(final); if (f && seVe(f)) { acabo = true; pide = t + 7000; } }
  if (cerrado || veces > 1 || abajo || document.fullscreenElement) return;
  if (pide ? t > pide && t - ultimo > 1200 : (!final || acabo) && usado > toca && t - ultimo > QUIETO) asoma(); }, 500);
window.Siguiente = (espera = 0) => { if (!puesto && !cerrado) pide = performance.now() + espera; };
apunta(aqui);
})();
