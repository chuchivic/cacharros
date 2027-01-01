import { Varilla } from './varilla.js'; import { MATERIALES } from './materiales.js'; import { Palo } from './palo.js'; import { Piel } from './piel.js'; import { Escena, ASPECTO } from './escena.js'; import { Sonido } from './sonido.js';
const { min, max, abs, hypot, exp, sin, PI, round } = Math, $ = s => document.querySelector(s), lienzo = $('#escena'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const son = new Sonido, botones = [...document.querySelectorAll('[data-cual]')]; let esc;
try { esc = new Escena(lienzo); } catch (e) { $('#no').hidden = false; $('#no').textContent = 'Este navegador no puede dibujar en 3D (le falta WebGL 2).'; throw e; }

// lo que se recuerda: cuántos espaguetis y en cuántos trozos, lo que aguantó el clip y lo que se estiró la masa
const memo = (() => { try { return JSON.parse(localStorage.getItem('crac')) || {}; } catch { return {}; } })(); const guarda = () => { try { localStorage.setItem('crac', JSON.stringify(memo)); } catch { } };
memo.esp ??= {}; const coma = (x, d = 1) => x.toFixed(d).replace('.', ',');

let cual, v, piel, palos, fase, te, cine, pos, lentitud, tocado = false, usado, dobleces, ext, maxEst, quieto, ms, fin, cuadro, antes, agarrado, off, recorre, amago = 0, ocio = 0;
const di = t => { const f = $('#frase'); if (f.textContent != t) f.textContent = t; }, cuenta = (t, u = '') => { const c = $('#cuenta'); c.classList.toggle('si', !!t); if (t) c.innerHTML = t + (u ? `<small>${u}</small>` : ''); };
const INICIO = { espagueti: 'Dóblalo hasta que se parta.', clip: 'Dóblalo y suéltalo.', plastilina: 'Plastilina de silicona. Tira de ella despacio.' };

function pon(c) { const m = MATERIALES[c]; if (piel) piel.fuera(); cual = c; v = new Varilla(m); palos = []; fase = 'entra'; te = calma ? .5 : 0; cine = []; pos = 0; lentitud = 1; usado = false; dobleces = 0; ext = { a: 0, d: 0 }; maxEst = 1; quieto = 0; ms = 0; fin = false; antes = 0; agarrado = null; recorre = null; ocio = 0; amago = 0;
  const { fondo, torno, tinta, ...a } = ASPECTO[c]; piel = new Piel(m, v.n, a); esc.e.add(piel.malla); esc.viste(c); const F = () => new Float64Array(v.n); cuadro = { x: F(), y: F(), z: F(), cal: F(), rad: F(), corte: new Uint8Array(v.n), ds: v.ds };
  document.querySelector('meta[name=theme-color]').content = fondo[0]; cuenta(''); di(c == 'plastilina' && memo.hilo && !memo.seco ? 'Ahora, de un tirón.' : INICIO[c]); rotula(); }
const rotula = () => { for (const b of botones) { const m = b.dataset.cual == cual; b.setAttribute('aria-pressed', m); b.textContent = m && usado ? MATERIALES[cual].otro : MATERIALES[b.dataset.cual].nombre; } };
const usa = () => { if (!usado) { usado = true; rotula(); } };

// ——— el dedo
const coge = (x, y) => { let i = v.n - 1; if (cual == 'clip') { let m = .3; for (let j = 8; j < v.n; j++) { const d = hypot(v.x[j] - x, v.y[j] - y); if (d < m) { m = d; i = j; } } } const d = v.coge(i); off = [d.x - x, d.y - y]; antes = hypot(d.x, d.y); };
function baja(x, y) { amago = 0; ocio = 0; if (fase == 'entra') return; tocado = true;
  if (fase == 'suelto' || fase == 've') { if (cual == 'espagueti') { if (cine.length < 10) return; if (fase == 'suelto') pos = cine.length - 1; fase = 've'; recorre = { x, p: pos }; } else if (palos[0]) { const p = palos[0]; p.pin = { s: 1, x: p.p[1][0], y: p.p[1][1] }; off = [p.pin.x - x, p.pin.y - y]; } return; }
  if (fase == 'mano') coge(x, y); }
function mueve(x, y) { if (recorre) { pos = max(0, min(cine.length - 1, recorre.p + (x - recorre.x) / (esc.hh * esc.cam.aspect * 1.5) * cine.length)); return; } if (v.dedo && off) v.mueve(x + off[0], y + off[1]); else { const p = palos.find(p => p.pin); if (p) { p.pin.x = x + off[0]; p.pin.y = max(-.6, y + off[1]); } } }
function sube() { recorre = null; for (const p of palos) p.pin = null; if (v.dedo && fase != 'lento') suelta(); }
function suelta() { const f = v.fuerza, i = v.dedo.i; v.suelta(); son.masa(0);
  if (cual == 'plastilina') v.suelto = v.rota; else if (!v.rota) { if (cual == 'clip') { if (f > .05) son.toing(min(1, f * 1.5)); if (v.gasto < .12) { if (f > .05) di('Poco, y vuelve. Dóblalo más.'); } else if (dobleces < 3) di('Se queda torcido. Ahora dóblalo a un lado y a otro.'); } else if (f > .35) { di('Si aflojas, vuelve recto.'); son.aire('bandpass', 500, 300, 3, .2, .12); } } }

let dedo = null, donde = [0, 0]; lienzo.addEventListener('pointerdown', e => { if (dedo != null || e.button) return; son.abre(); cierra(); dedo = e.pointerId; lienzo.setPointerCapture(dedo); baja(...donde = esc.punto(e.clientX, e.clientY)); });
lienzo.addEventListener('pointermove', e => { if (e.pointerId == dedo) mueve(...donde = esc.punto(e.clientX, e.clientY)); });
for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, e => { if (e.pointerId == dedo) { dedo = null; sube(); } });
for (const b of botones) b.addEventListener('click', () => { son.abre(); dedo = null; pon(b.dataset.cual); });
// teclado
const teclas = new Set; addEventListener('keydown', e => { $('#teclas').hidden = false; if (e.target.closest?.('button,a') && e.key != 'Escape' && !e.key.startsWith('Arrow')) return; if (e.key.startsWith('Arrow')) { e.preventDefault(); son.abre(); teclas.add(e.key); if (fase == 'mano' && !v.dedo) { baja(0, 0); mueve(0, 0); } else if (fase == 'suelto' && cual == 'espagueti') baja(0, 0); } else if (e.key == ' ') { e.preventDefault(); if (v.dedo) sube(); } else if (e.key == 'Enter') { son.abre(); pon(cual); } else if (e.key == 'Escape') cierra(); });
addEventListener('keyup', e => { teclas.delete(e.key); if (recorre && dedo == null && !teclas.size) recorre = null; }); addEventListener('blur', () => teclas.clear());
function teclea(t, rapido) { if (!teclas.size) return; const k = (rapido ? 4.5 : .9) * t, x = teclas.has('ArrowRight') - teclas.has('ArrowLeft'), y = teclas.has('ArrowUp') - teclas.has('ArrowDown'); if (recorre) { recorre.p = pos = max(0, min(cine.length - 1, pos + x * t * 70)); return; } const d = v.dedo; if (d && dedo == null && fase == 'mano') v.mueve(max(-1.1, min(1.1, d.mx + x * k)), max(.04, min(1.9, d.my + y * k))); }
let mayus = false; for (const n of ['keydown', 'keyup']) addEventListener(n, e => mayus = e.shiftKey);
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); }; $('#ajustes').onclick = () => { const p = $('#panel'); p.hidden = !p.hidden; $('#ajustes').setAttribute('aria-expanded', !p.hidden); }; $('#son').onclick = e => { son.abre(); e.target.setAttribute('aria-pressed', son.cambia()); };

// ——— lo que pasa en cada cuadro
function graba() { cine.push({ x: cuadro.x.slice(), y: cuadro.y.slice(), z: cuadro.z.slice(), cal: cuadro.cal.slice(), corte: cuadro.corte.slice(), ms, foco: [...esc.foco], cerca: esc.cerca }); }
function lento(t) { const r = 3.5e-4 * (1 + (ms / .9) ** 2); let q = r * t; while (q > 1e-9) { const n = v.roturas.length; q -= v.avanza(q); for (let i = n; i < v.roturas.length; i++) { son.lento(.5); if (!calma) esc.temblor = .012; } } ms = (v.t - v.roturas[0].t) * 1e3; cuenta(coma(ms, 2), 'ms');
  if (ms > 8.5) { fase = 'suelto'; const tr = v.trozos(), n = tr.length; for (const [a, b] of tr.slice(1)) palos.push(new Palo(v, a, b, .22)); const u = palos.at(-1); if (dedo != null) { u.pin = { s: 1, x: u.p[1][0], y: u.p[1][1] }; off = [u.pin.x - donde[0], u.pin.y - donde[1]]; } v.suelta(); quieto = 0; son.vuelve(n - 1); cuenta(n, 'trozos'); memo.esp[n] = (memo.esp[n] || 0) + 1; guarda();
    const tot = Object.values(memo.esp).reduce((a, b) => a + b, 0), dos = memo.esp[2] || 0; di((solo ? `Lo sueltas y se parte en ${n}: es la onda. ` : `En ${n} trozos. `) + (n == 2 ? '¡En dos! Casi nunca pasa.' : tot > 2 && !dos ? `Llevas ${tot} y ninguno en dos.` : 'Casi nunca son dos.') + ' Arrastra de lado para verlo otra vez.'); } }

function anda(t) { teclea(t, mayus);
  if (fase == 'entra') { te += t; if (te > .42) { fase = 'mano'; if (tocado) son.aprieta(); } }
  if (fase == 'mano') {
    // sin tocar nada, la punta cede un poco y vuelve: es la pista
    if (!tocado && !calma) { ocio += t; if (ocio > 2.6 && !v.dedo) { v.coge(v.n - 1); amago = .001; } if (amago && v.dedo) { amago += t; const q = sin(min(1, amago / 1.1) * PI) ** 2 * (cual == 'plastilina' ? .1 : .2), m = v.mat.L; v.mueve(q * 1.3, m - q * .25 * (cual == 'plastilina' ? -1 : 1)); if (amago > 1.1) { v.suelta(); amago = 0; ocio = -2; } } }
    const g = v.gasto; lentitud += (1 - lentitud) * (1 - exp(-t * (lentitud < .5 ? 1.1 : 4))); let q = t * lentitud; while (q > 1e-6) { const n = v.roturas.length; q -= v.avanza(q); if (v.roturas.length > n) { rompe(v.roturas.at(-1)); if (fase != 'mano') break; } }
    if (cual == 'espagueti') { if (v.dedo && !amago) { if (v.fuerza > .5) son.cruje(t * (v.fuerza - .4) * 14); if (v.fuerza > .25) usa(); } }
    else if (cual == 'clip' && !v.rota) { const dg = v.gasto - g; if (dg > 1e-5) son.quejido(dg, max(...v.cansancio)); let s = 0; for (const a of v.thp) s += a; if (abs(s - ext.a) > .4 && Math.sign(s - ext.a) != ext.d) { ext.d = Math.sign(s - ext.a); dobleces++; usa(); cuenta(dobleces, dobleces == 1 ? 'doblez' : 'dobleces'); } if (ext.d && (s - ext.a) * ext.d > 0) ext.a = s; else if (!ext.d && !v.gasto) ext.a = s;
      const c = max(...v.cansancio); if (c > .6) di('Ya va flojo.'); else if (dobleces > 3) di('El doblez se calienta. En uno de verdad no se ve, pero se nota con el dedo.'); }
    else if (cual == 'plastilina') { const d = v.dedo; if (d && !amago) { const l = hypot(d.x, d.y), e = l / v.mat.L; son.masa(v.rota ? 0 : max(0, l - antes) / max(t, .004)); antes = l; if (!v.rota && e > 1.25) { usa(); if (e > maxEst) { maxEst = e; cuenta('×' + coma(e)); } } } if (v.golpe) { son.plof(min(1, v.golpe / 5)); v.golpe = 0; } } }
  else if (fase == 'lento') lento(t);
  else if (fase == 'suelto') { let q = 0; for (const p of palos) { p.paso(t, f => cual == 'clip' ? son.tintin(f) : son.palito(f, p.L)); q = max(q, ...p.v.flat().map(abs)); } quieto = q < .25 ? quieto + t : 0; if (cual == 'clip') v.enfria(t); }
  else if (fase == 've' && !recorre) { pos += t * 60; if (pos >= cine.length - 1) { fase = 'suelto'; cuenta(v.trozos().length, 'trozos'); } }
  const m = fase == 'lento' ? 1 : 0; if (!calma) esc.cerca += (m - esc.cerca) * (1 - exp(-t * (m ? 2.4 : 5))); }

function rompe(r) { usa();
  if (cual == 'espagueti') { fase = 'lento'; v.gamma = .5; v.quieto = true; ms = 0; solo = !v.dedo; son.crac(0, .5); son.frena(); esc.temblor = calma ? 0 : .02; di(''); let x = 0, y = 0; for (let i = 0; i < v.n; i++) { x += v.x[i] / v.n; y += v.y[i] / v.n; } esc.foco = [x, y]; return; }
  if (cual == 'clip') { fase = 'suelto'; const p = new Palo(v, r.s + 1, v.N, 1), d = v.dedo; palos = [p]; if (d && dedo != null) p.pin = { s: (d.i - r.s - 1) / (v.N - r.s - 1), x: d.x, y: d.y }; v.suelta(); son.tac(); esc.temblor = calma ? 0 : .02; memo.clip = max(memo.clip || 0, dobleces); guarda(); cuenta(dobleces, 'dobleces'); di(`Ha aguantado ${dobleces} dobleces. Ninguna lo habría partido sola.`); return; }
  son.masa(0); const e = max(maxEst, 1); if (r.como == 'seco') { memo.seco = 1; son.seco(); lentitud = .06; esc.temblor = calma ? 0 : .015; di(memo.hilo ? 'Despacio es un líquido. De golpe, un sólido.' : 'De un tirón se parte en seco. ¿Y despacio?'); } else { const f = memo.hilo || 0; memo.hilo = max(f, e); son.hilo(); cuenta('×' + coma(e)); di(memo.seco ? 'Despacio es un líquido. De golpe, un sólido.' : `Se ha estirado ${coma(e)} veces su largo. Ahora, otra y de un tirón.`); } guarda(); if (!v.dedo) v.suelto = true; }

function compone() { const c = cuadro, { n, N } = v;
  if (fase == 've') { const f = cine[min(cine.length - 1, pos | 0)], g = cine[min(cine.length - 1, (pos | 0) + 1)], k = pos % 1; for (const s of ['x', 'y', 'z', 'cal']) for (let i = 0; i < n; i++) c[s][i] = f[s][i] + (g[s][i] - f[s][i]) * k; c.corte.set(f.corte); cuenta(coma(f.ms, 2), 'ms'); esc.foco = f.foco; if (!calma) esc.cerca = f.cerca; }
  else { c.x.set(v.x); c.y.set(v.y); c.z.fill(0); c.corte.set(v.corte); if (fase == 'suelto') { if (cual == 'espagueti') { const q = exp(-quietoT * 14), b = v.trozos()[0][1]; for (let i = 0; i <= b; i++) { c.x[i] *= q; c.y[i] = i * v.ds + (v.y[i] - i * v.ds) * q; } } for (const p of palos) p.pon(c.x, c.y, c.z); }
    if (cual == 'espagueti') { const lim = v.mat.kRota * v.ds, on = fase == 'lento'; for (let i = 0; i < n; i++) { const q = on ? max(0, min(1, (abs(v.th[i]) / lim - .72) / .4)) : 0; c.cal[i] = q * q * (3 - 2 * q); } } else if (cual == 'clip') for (let i = 0; i < n; i++) c.cal[i] = min(.9, max(0, v.calor[i] - .1) * .8); }
  if (v.fluye) { for (let i = 0; i < n; i++) { const a = i && !v.corte[i - 1] ? v.radio(i - 1) : 0, b = i < N && !v.corte[i] ? v.radio(i) : 0; c.rad[i] = min(.125, a && b ? (a + b) / 2 : a || b || .02); } for (let k = 0; k < 5; k++) { let a = c.rad[0]; for (let i = 1; i < N; i++) { const q = c.rad[i]; c.rad[i] = v.corte[i - 1] || v.corte[i] ? q : (a + 2 * q + c.rad[i + 1]) / 4; a = q; } } } else c.rad.fill(v.mat.r);
  if (fase == 'entra') { const k = min(1, te / .3), y = (1 - k) ** 2 * 1.3; for (let i = 0; i < n; i++) c.y[i] += y; }
  const ab = v.fluye ? .07 : .012, cierre = fase == 'entra' ? .07 * (1 - max(0, min(1, (te - .28) / .12))) : 0; esc.mordazas(ab + cierre); esc.vueltas.position.y = fase == 'entra' ? (1 - min(1, te / .3)) ** 2 * 1.3 : 0; piel.pinta(c); }

let ult = 0, quietoT = 0, solo = false, media = 16, lentos = 0; function bucle(T) { requestAnimationFrame(bucle); const real = T - ult, t = min(.034, max(.001, real / 1e3)); ult = T; if (document.hidden) return; quietoT = fase == 'suelto' ? quietoT + t : 0; anda(t); compone(); if (cual == 'espagueti' && (fase == 'lento' || fase == 'suelto' && quieto < .3 && cine.length < 900)) graba(); esc.coloca(t); esc.pinta();
  // si el aparato no llega, menos puntos
  if (real < 200) { media += (real - media) * .05; if (media > 21 && ++lentos > 50 && esc.calidad > 1) { esc.calidad = max(1, esc.calidad - .35); lentos = 0; media = 16; esc.mide(); } } }
addEventListener('resize', () => esc.mide()); document.addEventListener('visibilitychange', () => { if (document.hidden) son.c?.suspend(); else if (tocado) son.c?.resume(); });
esc.mide(); pon('espagueti'); requestAnimationFrame(bucle);
// para las pruebas
window.crac = { get fase() { return fase; }, get v() { return v; }, get palos() { return palos; }, get cine() { return cine; }, get dobleces() { return dobleces; }, get media() { return media; }, esc, pon };
