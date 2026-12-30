import { Sol, estrella, corazon, normaliza, superficie, ANGULO, ALTURA } from './sol.js';
import { Escena, PRADO, CLARO } from './escena.js';
import { Lente } from './lente.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, exp, log, hypot, PI, sin } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, q = new URLSearchParams(location.search), nodo = $('#escena'), trazo = $('#trazo'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches;
const ABAJO = .34, ARRIBA = 12, HUECO = .025, FRASE = {   // metros a los que empieza y acaba el cartón, y medio agujero
  arbol: 'Las manchas de sol debajo de un árbol son redondas. Las hojas no lo son, y los huecos que dejan tampoco.',
  corta: 'Recorta un agujero en este cartón, con la forma que quieras.', chico: 'Un poco más grande, que no pasa la luz.',
  sube: 'Ahora súbelo: arrastra hacia arriba.', medio: 'Se va borrando…', arriba: 'Redonda. Y dará igual lo que recortes.',
  luna: 'Porque no es la forma del agujero: es una foto del Sol. Arrastra la Luna y tápalo.', mordida: 'Lo que le pasa al Sol le pasa a la mancha. Del revés, como en un espejo.',
  todo: 'Y debajo del árbol, todas a la vez. Sigue moviendo la Luna.', dibuja: 'Dibuja otro Sol, con la forma que quieras.', tuyo: 'Todas son fotos de tu Sol. Dibuja otro encima si quieres.' };
const sol = new Sol(+q.get('puntos') || 64), son = new Sonido, lente = new Lente($('#sol')); let esc;
try { esc = new Escena(nodo, sol, { calidad: tactil ? .8 : 1, semilla: +q.get('semilla') || undefined }); } catch (e) { console.error(e); $('#no').hidden = false; $('#no').textContent = 'Este navegador no puede dibujar en 3D.'; document.body.classList.add('lista'); throw e; }
let fase = '', t = 0, desde = 0, h = 0, hMeta = 0, visto = false, soplo = .4, noche = 0, luna = { x: 1.75, y: 1.15 }, lunaVista = { ...luna }, amago = 0, silueta = null, dedo = null, linea = [], corte = 0, sucio = true, cae = null, movida = 0;
const di = k => { if ($('#frase').dataset.k !== k) { $('#frase').dataset.k = k; $('#frase').textContent = FRASE[k]; } }, boton = (id, texto) => { const b = $(id); if (b.hidden === !!texto) b.hidden = !texto; if (texto && b.textContent !== texto) b.textContent = texto; };
const camara = (o, ya) => { Object.assign(esc.meta, o); if (ya) Object.assign(esc.camara, esc.meta); };
const ponLuna = (x, y) => { const d = hypot(x, y), k = d > 2.3 ? 2.3 / d : 1; luna = { x: x * k, y: y * k }; sucio = true; };
function ve(f) { fase = f; desde = t; document.body.dataset.fase = f; boton('#sigue'); boton('#otra'); $('#fin').hidden = f !== 'fin'; document.body.classList.toggle('mirilla', ['luna', 'todo', 'fin', 'dibuja'].includes(f)); $('#alto').classList.toggle('ve', f === 'sube'); linea = []; borra();
  if (f === 'arbol') { di('arbol'); boton('#sigue', '¿Por qué?'); silueta = null; luna = { x: 1.75, y: 1.15 }; lunaVista = { ...luna }; sucio = true; h = hMeta = 0; visto = false; camara({ ...PRADO, y: 0, ancho: 1.25, cabeceo: 62 }); }
  if (f === 'corta') { di('corta'); esc.recorta(null); h = hMeta = ABAJO; visto = false; esc.ponCarton(h); cae = null; esc.pieza.visible = false; camara({ x: CLARO.x, z: esc.carton.position.z, y: h, ancho: esc.w > esc.h ? .112 : .078, cabeceo: 86 }); }
  if (f === 'sube') di('sube');
  if (f === 'luna') { di('luna'); movida = 0; camara({ ...CLARO, y: 0, ancho: .5, cabeceo: 60 }); hMeta = ARRIBA; }
  if (f === 'todo') { di('todo'); movida = 0; camara({ ...PRADO, y: 0, ancho: 1.05, cabeceo: 62 }); son.campana(); }
  if (f === 'fin') { son.campana(5); camara({ ...PRADO, y: 0, ancho: 1.05, cabeceo: 62 }); if (silueta) { silueta = null; sucio = true; } $('#frase').dataset.k = ''; $('#frase').textContent = ''; }
  if (f === 'dibuja') { di('dibuja'); boton('#otra', 'El Sol de siempre'); } }
// El trazo del dedo, para recortar el cartón y para dibujar el Sol
const borra = () => { const c = trazo.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, trazo.width, trazo.height); };
function dibujaTrazo() { borra(); const c = trazo.getContext('2d'), e = trazo.width / esc.w; c.setTransform(e, 0, 0, e, 0, 0); c.lineCap = c.lineJoin = 'round';
  if (fase === 'corta' && !linea.length) { const l = min(1, (t - desde - .7) / .6); if (l <= 0) return; const [x, y] = centro(), r = radio(); c.globalAlpha = l * .6; c.strokeStyle = '#4b2c12'; c.lineWidth = 2; c.setLineDash([7, 7]); c.beginPath(); estrella.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + a * r, y - b * r)); c.closePath(); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; return; }
  if (linea.length < 2) return; const vela = fase === 'dibuja'; for (const [w, s] of vela ? [[14, 'rgba(255,170,60,.35)'], [5, '#fff3c4']] : [[5, 'rgba(255,232,190,.55)'], [2.4, '#2c1808']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); linea.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); } }
const centro = () => esc.enPantalla(CLARO.x, h, esc.carton.position.z), radio = () => { const a = centro(), b = esc.enPantalla(CLARO.x + HUECO, h, esc.carton.position.z); return b[0] - a[0]; };
function recorta(s) { const f = normaliza(s, HUECO); esc.recorta(f); esc.pieza.visible = true; esc.pieza.scale.setScalar(1); cae = { t: 0 }; son.cae(); ve('sube'); }
function suelta() { const s = linea.filter((p, i) => !i || hypot(p[0] - linea[i - 1][0], p[1] - linea[i - 1][1]) > 1).map(([x, y]) => [x, -y]); linea = []; borra(); let largo = 0; for (let i = 1; i < s.length; i++) largo += hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  if (fase === 'corta') { if (largo < 12) return recorta(estrella); if (largo < 70 || superficie(s) < 250) return di('chico'); recorta(s); }   // un toque corta por la línea de puntos
  if (fase === 'dibuja' && largo > 70 && superficie(s) > 500) { silueta = sol.silueta(s); di('tuyo'); son.campana(2); } }
nodo.addEventListener('pointerdown', e => { if (dedo) return; son.abre(); if (e.button) return; try { nodo.setPointerCapture(e.pointerId); } catch { /* ya se fue */ } dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (fase === 'corta' || fase === 'dibuja') linea = [[e.clientX, e.clientY]]; });
nodo.addEventListener('pointermove', e => { if (e.pointerId !== dedo?.id) return; const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y; dedo.x = e.clientX; dedo.y = e.clientY; const d = hypot(dx, dy);
  if (fase === 'arbol') { soplo = min(2.6, soplo + d * .006); if (d > 14) son.hoja(); }
  else if (fase === 'corta' || fase === 'dibuja') { linea.push([e.clientX, e.clientY]); corte += d; if (corte > 26 && fase === 'corta') { corte = 0; son.tijera(); } dibujaTrazo(); }
  else if (fase === 'sube') hMeta = lim(hMeta * exp(-dy / (esc.h * .17)), ABAJO, ARRIBA);
  else { ponLuna(luna.x + dx / lente.k, luna.y - dy / lente.k); movida += d; } });
const fuera = e => { if (e.pointerId !== dedo?.id) return; dedo = null; if (fase === 'corta' || fase === 'dibuja') e.type === 'pointerup' ? suelta() : (linea = [], borra()); };
for (const n of ['pointerup', 'pointercancel']) nodo.addEventListener(n, fuera);
nodo.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // si no, tras un arrastre rápido el navegador se come el toque siguiente en un botón
nodo.addEventListener('contextmenu', e => e.preventDefault());
const sigue = () => { son.abre(); if (fase === 'arbol') ve('corta'); else if (fase === 'corta') recorta(estrella); else if (fase === 'sube' && visto) ve('luna'); else if (fase === 'dibuja') { silueta = sol.silueta(corazon); di('tuyo'); } };
$('#sigue').onclick = sigue; $('#otra').onclick = () => { son.abre(); ve(fase === 'dibuja' ? 'fin' : 'corta'); }; $('#repite').onclick = () => { son.abre(); ve('arbol'); }; $('#suyo').onclick = () => { son.abre(); ve('dibuja'); };
$('#ajustes').onclick = () => { const p = $('#panel'); p.hidden = !p.hidden; $('#ajustes').setAttribute('aria-expanded', !p.hidden); }; $('#son').onclick = () => { son.abre(); $('#son').setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;
addEventListener('pointerdown', e => { if (!e.target.closest('#panel,#ajustes')) { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); } });
addEventListener('keydown', e => { if (e.target.closest('button,a') || e.ctrlKey || e.metaKey || e.altKey) return; const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) sigue(); } else if (k) { e.preventDefault(); son.abre(); if (fase === 'sube') hMeta = lim(hMeta * exp(k[1] * .22), ABAJO, ARRIBA); else if (['luna', 'todo', 'fin'].includes(fase)) { ponLuna(luna.x + k[0] * .1, luna.y + k[1] * .1); movida += 6; } else if (fase === 'arbol') soplo = min(2.6, soplo + .3); } });
document.addEventListener('visibilitychange', () => { if (son.c) document.hidden ? son.c.suspend() : son.c.resume(); });
function mueve(dt) { t += dt; const va = (v, m, k) => v + (m - v) * (1 - exp(-dt * k));
  soplo = va(soplo, calma ? .12 : .4 + .22 * sin(t * .37) + .15 * sin(t * .9), .7); esc.u.uAire.value = soplo; tViento += dt * (.6 + soplo * .55);
  lunaVista.x = va(lunaVista.x, luna.x - amago * .7, 16); lunaVista.y = va(lunaVista.y, luna.y - amago * .5, 16);
  if (!silueta && (sucio || hypot(lunaVista.x - (sol.lx ?? 9), lunaVista.y - (sol.ly ?? 9)) > .003)) { const fuera = ['arbol', 'corta', 'sube'].includes(fase); sol.eclipse(fuera ? 9 : lunaVista.x, fuera ? 9 : lunaVista.y); sol.lx = lunaVista.x; sol.ly = lunaVista.y; sucio = false; }
  const tapado = silueta ? 0 : 1 - min(1, sol.area); noche = va(noche, tapado, 6);
  if (h > 0 || hMeta > 0) { const antes = h; h = fase === 'corta' ? h : exp(va(log(max(h, .01)), log(max(hMeta, .01) * exp(fase === 'sube' && !dedo && hMeta < .6 ? amago * .5 : 0)), 9)); if (h !== antes || fase === 'corta') esc.ponCarton(h); }
  if (fase === 'sube') { const p = lim(log(h / ABAJO) / log(ARRIBA / ABAJO), 0, 1), f = p * p * (3 - 2 * p); camara({ x: CLARO.x, y: 0, z: CLARO.z - .13 * (1 - f), ancho: .5 + .12 * f, cabeceo: 58 }); $('#alto').textContent = 'Cartón a ' + (h < 1 ? Math.round(h * 100) + ' cm' : h.toFixed(h < 10 ? 1 : 0).replace('.', ',') + ' m');
    const [x, y] = esc.enPantalla(CLARO.x, 0, CLARO.z + .15); $('#alto').style.transform = `translate(${x | 0}px,${min(y, esc.h - 110) | 0}px) translate(-50%,0)`;
    if (!visto) { if (p > .97) { visto = true; son.campana(-3); } else if (p > .35) di('medio'); } if (visto) { di('arriba'); boton('#sigue', '¿Por qué?'); boton('#otra', 'Recortar otro'); } }
  if (fase === 'luna') { if (sol.area < .72) di('mordida'); if (movida > 30 && sol.area < .6) mordido += dt; if (mordido > 2.6) { mordido = 0; ve('todo'); } } else mordido = 0;
  if (fase === 'todo' && (movida > 90 && t - desde > 6 || t - desde > 13) && !dedo) ve('fin');
  if (fase === 'todo' && esc.carton.visible && Math.abs(esc.camara.x - PRADO.x) < .3) { h = hMeta = 0; esc.ponCarton(0); }
  if (fase === 'arbol' && esc.carton.visible) esc.ponCarton(0);
  if (cae) { cae.t += dt; const y = max(.004, ABAJO - 4.9 * cae.t ** 2 * .5), k = lim(1 - y / ABAJO, 0, 1); esc.pieza.position.set(CLARO.x + .03 * k, y, CLARO.z - ABAJO / Math.tan(ALTURA) + .02 * k); esc.pieza.rotation.set(-PI / 2 + (y > .005 ? sin(k * 5) * .5 : .03), 0, k * .9); if (cae.t > 6) { esc.pieza.scale.setScalar(max(.001, 7 - cae.t)); if (cae.t > 7) { cae = null; esc.pieza.visible = false; } } }
  // Lo que se abre el ojo: en la sombra se ve más, y con el Sol a medias también
  const u = esc.u.uGana.value, a = sol.area, disco = PI * (ANGULO * h / sin(ALTURA)) ** 2 * a; u.x = GANA; u.y = esc.hueco ? min(9, 1.2 * (esc.hueco + disco) / esc.hueco) : 1; u.z = silueta ? 1.05 : .42 + .58 * min(1, a) ** .5;
  esc.cielo.intensity = (h > 0 && fase !== 'corta' ? .8 - .25 * lim((h - .5) / 4, 0, 1) : .64) * (1 - .45 * noche); esc.cielo.color.setRGB(.62 - .2 * noche, .72 - .1 * noche, .87); esc.dia.color.setRGB(1, .87 - .02 * noche, .64 + .1 * noche);
  esc.mira(1 - exp(-dt * (fase === 'sube' ? 4.5 : 2.6))); son.sigue(dt, soplo, noche); if (fase === 'corta' && !linea.length) dibujaTrazo(); }
let tViento = 20, mordido = 0; const GANA = +q.get('gana') || 16;
const pinta = () => { esc.pinta(tViento); if (document.body.classList.contains('mirilla')) lente.pinta(lunaVista, silueta, t); };
const mide = () => { const d = min(devicePixelRatio || 1, innerWidth > 900 ? 1.75 : 2.5); esc.tam(innerWidth, innerHeight, d); trazo.width = innerWidth * d; trazo.height = innerHeight * d; }; addEventListener('resize', () => { mide(); if (!vivo) pinta(); });
// Si el aparato no llega, la cuenta de la luz se hace con menos detalle
let vivo = !q.has('para'), ayer = 0, lento = 0, cuadros = 0, suma = 0;
function bucle(ms) { if (!vivo) return; requestAnimationFrame(bucle); const real = (ms - ayer) / 1000, dt = min(.05, real); ayer = ms; if (!(dt > 0)) return; mueve(dt); pinta();
  if (real < 4) { cuadros++; suma += real; if (suma > 1) { const f = cuadros / suma; if (q.has('fps')) $('#fps').textContent = `${f.toFixed(0)} fps · luz ${esc.luz.width}×${esc.luz.height}`; lento = f < 45 ? lento + 1 : 0; if ((lento > 1 || f < 20) && esc.calidad > .3) { esc.calidad = max(.3, esc.calidad * lim(Math.sqrt(f / 50), .5, .85)); esc.mide(); lento = 0; } cuadros = suma = 0; } } }
mide(); ve('arbol'); Object.assign(esc.camara, esc.meta, { ancho: 1.5 }); mueve(1e-3); pinta(); document.body.classList.add('lista');
if (window.Amago) { const puede = f => () => fase === f && !dedo; Amago(nodo, g => { amago = g; }, { puede: () => puede('sube')() && !visto && h < .5 || puede('luna')() && movida < 5, de: [] }); }
window.redondeles = { esc, sol, son, get estado() { return { fase, h, luna, area: sol.area, frase: $('#frase').textContent, silueta: !!silueta }; }, haz(s, paso = 1 / 30) { vivo = false; for (; s > 0; s -= paso) { mueve(paso); if (sol.inquieto > 0) sol.paso(); } pinta(); pinta(); return this.estado; }, ve };
requestAnimationFrame(bucle);
