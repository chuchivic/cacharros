// El cajón que asoma: al acabar, o tras un rato, saca una cosa que no has abierto, con su frase. Un toque y vas.
// Primero, una del mismo rollo; «Otro» la cambia por una bien distinta.
// Encima, un papel sobre la experiencia en la que estás: «Quédatelo» la pone en tu balda y «Pásalo» la comparte. No se envía nada.
// <script src="../siguiente.js" defer></script>
// Sale a los dos tercios de lo que dura (data-min, en la lista), entre 45 segundos y dos minutos y medio de uso, con las manos quietas y por encima de los botones que haya abajo, sin taparlos.
// data-final="#final": en las que tienen un final, sale poco después de verse ese elemento, y no por tiempo.
// data-aparta, en un elemento de la página: tampoco lo tapa (el resultado de una partida, por ejemplo).
// Si la página tiene algo a un lado, puede arrinconarlo con left o right en .cajon-siguiente.
// data-dentro="main": en las que se leen, va ahí dentro, al final y quieto, en vez de asomar.
// Una experiencia que sabe cuándo acaba también puede llamar a Siguiente(espera en ms).
// Nunca salta solo: se queda ahí. Si sigues a lo tuyo, se guarda y vuelve una vez más; si lo cierras, no vuelve.
// Cuál toca lo decide elige.js con la lista de index.html: aquí no se da de alta nada. Las de gafas no salen (tienen virtual/siguiente.js).
// Dentro de la llegada (portada/llegada.js) el cajón ya está a la vista: no se pone otro, solo se le dice cuándo ha acabado.
(() => {
const yo = document.currentScript, { final = '', dentro = '' } = yo.dataset, base = new URL('./', yo.src);
if (!('adoptedStyleSheets' in document)) return;
const RATO = 150e3, POCO = 45e3, OTRA = 240e3, QUIETO = 3500;
const aqui = location.pathname.slice(base.pathname.length).split('/')[0];
const llegada = (() => { try { return parent !== window && parent.Llegada || null; } catch { return null; } })();
let modulo = null, lista = null;
const elige = () => modulo ??= import(new URL('elige.js?v=3', base)), trae = () => lista ??= elige().then(m => m.trae(base));
elige().then(m => m.apunta(aqui)).catch(() => {});

// ── El cajón. Va en su propia sombra: ni la página le cambia nada ni él a la página ──
const hoja = new CSSStyleSheet(); hoja.replaceSync(`
:host{all:initial;position:fixed;z-index:60;left:0;right:0;bottom:var(--b,0px);height:0;pointer-events:none}
:host(.quieto){position:static;display:block;height:auto;width:100%;flex:0 0 100%;grid-column:1/-1;margin:26px 0 0;pointer-events:auto}
.recorta{position:absolute;left:0;right:0;bottom:0;height:160px;overflow:hidden}
.quieto .recorta{position:relative;height:auto;padding-top:4px}
.cajon{position:absolute;left:50%;bottom:0;width:min(430px,100%);height:142px;transform:translate(-50%,115%);transition:transform .7s cubic-bezier(.2,.9,.3,1.06);visibility:hidden;font:600 14px/1.15 system-ui,sans-serif;color:#fff}
.fuera .cajon{transform:translate(-50%,0);visibility:visible;pointer-events:auto}
.quieto .cajon{position:relative;left:0;transform:none;visibility:visible;margin:0 auto}
.frente{position:absolute;inset:auto 0 0;height:66px;background:#d5342a;border-top:7px solid #ee5a4f;box-shadow:inset 0 4px 0 #86150f;border-radius:5px 5px 0 0;box-sizing:border-box}
.quieto .frente{border-radius:5px}
.ir{position:absolute;inset:0 104px 0 0;display:block;text-decoration:none;color:inherit;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.asoma{position:absolute;left:10px;bottom:59px;width:112px;height:67px;overflow:hidden;display:flex;justify-content:center;align-items:flex-start}
img{display:block;max-width:92%;height:92px;object-fit:contain;object-position:50% 0;transform:translateY(8px) rotate(-6deg);transition:transform .3s cubic-bezier(.2,.9,.3,1.3);-webkit-user-drag:none}
.cambia img{transform:translateY(80px) rotate(0);transition:transform .16s ease-in}
.ir:hover img,.ir:focus-visible img,.ir:active img{transform:translateY(0) rotate(0)}
.letras{position:absolute;inset:auto 0 0;height:59px;display:grid;align-content:center;padding:4px 0 0 14px;box-sizing:border-box}
b{font-size:15px;line-height:1.12;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
small{font:500 12px/1.2 system-ui,sans-serif;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
button{position:absolute;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.otro{right:0;bottom:0;width:104px;height:59px;display:grid;place-content:center;justify-items:center;gap:6px;font-size:16px;padding-top:3px}
.otro i{width:66px;height:11px;border-radius:3px 3px 9px 9px;background:#fff;box-shadow:0 3px 0 #86150f}
.papel{position:absolute;left:132px;bottom:64px;padding:8px 4px 0;text-align:center;color:#3a1310;background:#fff6e6;border-radius:3px;box-shadow:0 2px 6px rgba(0,0,0,.35);transform:rotate(-1.5deg)}
.papel p{margin:0;white-space:nowrap}
.papel button{position:static;min-height:44px;padding:0 9px;text-decoration:underline;text-underline-offset:4px;font-size:15px}
.cierra{right:2px;bottom:66px;width:44px;height:44px;display:grid;place-items:center}
svg{width:28px;height:28px;background:#86150f;border-radius:50%;padding:7px;box-sizing:border-box}
a:focus-visible,button:focus-visible{outline:3px solid #ffc42e;outline-offset:-3px;border-radius:6px}
.quieto .cierra,[hidden]{display:none}
@media(max-width:359px){.papel{left:112px}.papel button{padding:0 6px}}
@media(prefers-reduced-motion:reduce){.cajon,img,.cambia img{transition:none}}`);
let casa, marco, puesto = false, cerrado = false, orden = [], cual = 0;
const $ = s => marco.querySelector(s);
const pinta = () => { const d = orden[cual % orden.length], im = $('img');
  $('.ir').href = d.url; $('b').textContent = d.frase || d.nombre; $('small').textContent = d.frase ? d.nombre : ''; im.onerror = () => { im.onerror = null; im.src = new URL(`portada/${d.id}.jpg`, base); }; im.src = new URL(`portada/recortes/${d.id}-p.webp`, base); };
const monta = async () => {
  try { const [m, l] = await Promise.all([elige(), trae()]); orden = m.siguientes(l, aqui); cual = 0; } catch { lista = null; return false; }
  if (!orden.length) return false;
  casa?.remove(); casa = document.createElement('div'); casa.className = 'cajon-siguiente'; const s = casa.attachShadow({ mode: 'open' }); s.adoptedStyleSheets = [hoja];
  marco = document.createElement('div'); marco.className = 'marco';
  marco.innerHTML = '<div class="recorta"><nav class="cajon" aria-label="Otro cacharro sin abrir"><div class="frente"></div><a class="ir" draggable="false"><span class="asoma"><img alt="" draggable="false"></span><span class="letras" aria-live="polite"><b></b><small></small></span></a><button class="otro" type="button">Otro<i></i></button><div class="papel"><p aria-live="polite"></p><button class="mio" type="button"></button><button class="pasa" type="button">Pásalo</button></div><button class="cierra" type="button" aria-label="Cerrar el cajón"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="m2 2 10 10M12 2 2 12"/></svg></button></nav></div>';
  pinta();
  $('.ir').addEventListener('click', () => modulo.then(m => m.apunta(orden[cual % orden.length].id)));
  $('.otro').hidden = orden.length < 2; $('.otro').addEventListener('click', () => { cual++; marco.classList.add('cambia'); setTimeout(() => { pinta(); marco.classList.remove('cambia'); }, 170); });
  // «Quédatelo» y, si ya es tuyo, «Soltarlo»
  const m = await modulo, papel = () => { const mio = m.mios().includes(aqui); $('.papel p').textContent = mio ? 'Está en tu balda' : '¿Te ha molado?'; $('.mio').textContent = mio ? 'Soltarlo' : 'Quédatelo'; };
  papel(); $('.mio').addEventListener('click', () => { m.quedate(aqui, !m.mios().includes(aqui)); papel(); });
  $('.pasa').hidden = !window.Comparte || !!dentro;   // en las que se leen, «Compartir» ya está justo encima
  $('.pasa').addEventListener('click', e => window.Comparte(e.currentTarget));
  $('.cierra').addEventListener('click', () => { cerrado = true; guarda(); });
  // Lo que se toca aquí no llega a la experiencia
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown', 'keyup', 'dblclick', 'wheel']) casa.addEventListener(t, e => { e.stopPropagation(); if (e.key === 'Escape') { cerrado = true; guarda(); } }, { passive: true });
  s.append(marco); return true; };
// Por encima de lo que haya abajo: se va subiendo de botón en botón desde el borde, solo por la parte que ocupa el cajón
const seVe = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? getComputedStyle(e).visibility !== 'hidden'); };
const coloca = () => { if (!casa || dentro) return; const H = innerHeight, c = casa.getBoundingClientRect(), medio = c.left + c.width / 2, ancho = Math.min(430, c.width) / 2;
  const l = [...document.querySelectorAll('button,input,select,summary,a,[role=slider],[data-aparta]')].filter(seVe).map(e => e.getBoundingClientRect()).filter(r => r.top > H * .4 && r.top < H && r.right > medio - ancho && r.left < medio + ancho).sort((a, b) => b.bottom - a.bottom);
  const sube = hueco => { let b = 0; for (const r of l) if (r.bottom >= H - b - hueco) b = Math.max(b, H - r.top + 12); return b; };
  const b = sube(142);   // 142: lo que mide. Si así se sube demasiado, basta con respetar lo pegado al borde
  casa.style.setProperty('--b', Math.min(b > H * .55 ? sube(40) : b, H * .55) + 'px'); };

// ── Quieto, al final de la página ──
if (dentro) { const pon = async () => { if (llegada) return llegada.acaba(true); const el = document.querySelector(dentro); if (!el || !await monta()) return; casa.classList.add('quieto'); marco.classList.add('quieto'); el.append(casa); };
  const ve = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { ve.disconnect(); pon(); } }, { rootMargin: '400px' });
  const el = document.querySelector(dentro); if (el) ve.observe(el); return; }

// ── Asomando ──
let usado = 0, toca = RATO, veces = 0, ultimo = performance.now(), abajo = 0, pide = 0, acabo = false, medido = !!final;
const guarda = () => { llegada?.acaba(false); marco?.classList.remove('fuera'); puesto = false; pide = 0; toca = usado + OTRA; };
const asoma = async () => { puesto = true; if (llegada) { veces++; llegada.acaba(true); return; } if (!await monta()) { cerrado = true; return; } document.body.append(casa); coloca(); marco.getBoundingClientRect(); marco.classList.add('fuera'); veces++; };
// Mientras hay un dedo puesto o el ratón se mueve, no sale. Si está fuera y se sigue a lo de antes, se guarda
addEventListener('pointerdown', e => { if (casa && e.composedPath().includes(casa)) return; abajo++; ultimo = performance.now(); if (puesto && (llegada || marco?.classList.contains('fuera'))) guarda(); }, { capture: true, passive: true });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { abajo = 0; ultimo = performance.now(); }, { capture: true, passive: true });
for (const t of ['pointermove', 'keydown', 'wheel']) addEventListener(t, () => { ultimo = performance.now(); }, { capture: true, passive: true });
addEventListener('resize', coloca);
let antes = performance.now();
setInterval(() => { const t = performance.now(), dt = Math.min(1500, t - antes); antes = t; if (document.hidden) return;
  usado += dt; if (puesto) return llegada || coloca();
  if (!medido && usado > POCO - 15e3) { medido = true; trae().then(l => { const m = l.find(d => d.id === aqui)?.min; if (m && !veces) toca = Math.min(RATO, Math.max(POCO, m * 40e3)); }).catch(() => { lista = null; }); }   // 40 s por minuto: dos tercios
  if (final && !acabo) { const f = document.querySelector(final); if (f && seVe(f)) { acabo = true; pide = t + 7000; } }
  if (cerrado || veces > 1 || abajo || document.fullscreenElement) return;
  if (pide ? t > pide && t - ultimo > 1200 : (!final || acabo) && usado > toca && t - ultimo > QUIETO) asoma(); }, 500);
window.Siguiente = (espera = 0) => { if (!puesto && !cerrado) pide = performance.now() + espera; };
})();
