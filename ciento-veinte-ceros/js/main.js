import { crearLienzo, leeArbol } from './lienzo.js';
import { Chess, jugadas, uci, sitio, miles } from './partidas.js';
import { crearTablero } from './tablero.js';
import { sonido } from './sonido.js';
import { lamina } from './lamina.js';
import { vista, punto, estrellas, FRASES, JUEGO, TOTAL, ACERCA, LLEGA, VUELVE } from './guion.js';
const $ = (i) => document.getElementById(i), q = new URLSearchParams(location.search), calma = matchMedia('(prefers-reduced-motion: reduce)'), cuerpo = document.body;
const trae = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); });
const canvas = $('c'), frase = $('frase'), pie = $('pie'), tab = $('tablero'), suave = (a) => a * a * (3 - 2 * a), mez = (a, b, k) => a + (b - a) * k;
history.scrollRestoration = 'manual';

async function empieza() {
  const [a, r] = await Promise.all([trae('datos/arbol.bin'), trae('datos/red.bin')]), arbol = leeArbol(a), L = crearLienzo(canvas, arbol, r); if (!L) { cuerpo.classList.add('sin'); return; }
  let w = 0, h = 0, vh = 0, dpr = 1, tope = Math.min(2, +q.get('dpr') || 2), t = 0, meta = 0, sucio = true, puesta = null, antes = 0, D = null;
  let fase = 'juego', chess = new Chess(), linea = [], mia = null, ultima = null, mate = false, F = [], hx = 0, hy = 0, crece = [0, 0, 0, 0], baja = 0, espera = 0, avisado = false;
  const estado = { L, arbol, sonido, fijo: null, get t() { return t; }, get fase() { return fase; }, get mia() { return mia; }, get chess() { return chess; }, get crece() { return crece; } };

  // La altura de referencia es la mayor vista: en el móvil la barra del navegador aparece y desaparece y el dibujo no debe saltar
  function mide() {
    const nw = innerWidth, nh = Math.max(innerHeight, nw === w ? h : 0), nd = Math.min(tope, devicePixelRatio || 1); if (nw === w && nh === h && nd === dpr && vh === innerHeight) return;
    if (nw !== w && fase === 'viaje') requestAnimationFrame(() => scrollTo(0, t * innerHeight)); if (nw !== w || nh !== h || nd !== dpr) L.medida(nw, nh, nd); w = nw; h = nh; dpr = nd; vh = innerHeight; canvas.style.height = h + 'px'; sucio = true;
    // Mesa de juego: en vertical el árbol arriba y el tablero abajo; en horizontal, a los lados
    const alto = w / vh < 1, s = alto ? Math.min(w - 64, vh * 0.39, 440) : Math.min(vh - 214, w * 0.44, 560), bx = alto ? w / 2 : Math.max(s / 2 + 28, w * 0.27), by = alto ? vh - 100 - s / 2 : vh / 2 + 28, techo = by - s / 2 - 84;
    D = alto ? { s, bx, by, cx: w / 2, cy: (52 + techo) / 2, R: Math.min(w * 0.46, (techo - 52) / 2) / 0.95 } : { s, bx, by, cx: w * 0.73, cy: vh / 2, R: Math.min(w * 0.24, vh * 0.45) / 0.95 };
    document.documentElement.style.cssText = `--bx:${D.bx}px;--bajo:${vh - (D.by - s / 2) + 12}px;--ancho:${alto ? w - 40 : Math.max(s, 320)}px;--titulo:${alto ? (techo - 52) / 3.05 : vh / 4}px;--cx:${D.cx}px;--cy:${D.cy}px;--izq:${w * 0.46 - Math.min(w, h) * 0.28 - 12}px;--mesa:${D.by + s / 2 + Math.max(32, s * 0.105)}px`; if (fase === 'viaje') mideFinal();
  }
  /** Sitio del tablero al final: lo que deja libre el pie, que en un móvil pequeño ocupa mucho. */
  let S1 = 0, dy1 = 0; function mideFinal() {
    const f = $('final'), era = f.hidden, txt = frase.textContent; f.hidden = false; frase.textContent = F.at(-1)[2]; const r = pie.getBoundingClientRect(); f.hidden = era; frase.textContent = txt; S1 = Math.min(w, h) * 0.56; dy1 = 0;
    if (w / vh < 1) { const a = 58, b = r.top - 10; S1 = Math.min(S1, (b - a) / 1.12); dy1 = Math.min(0, a + (b - a) / 2 - S1 * 0.06 - h / 2); }
  }
  const di = (f) => { if (f === puesta) return; puesta = f; if (f) { frase.textContent = f[2]; frase.dataset.tono = f[3] || ''; } frase.classList.toggle('ve', !!f); };
  const pon = (x, y, s) => { const ve = s > 9; tab.style.visibility = ve ? 'visible' : 'hidden'; if (ve) { tab.style.width = tab.style.height = s + 'px'; tab.style.transform = `translate(${x - s / 2}px,${y - s / 2}px)`; } };
  /** Del encuadre de la mesa (e = 0) a la punta de tu rama (e = 1): los dos son el mismo dibujo a otra escala, así que se pasa de uno a otro con un zoom de punto fijo. */
  function dibujaJuego(e) {
    const R1 = Math.min(w, h * 0.8) * 0.485 * ACERCA, r = D.R * Math.pow(R1 / D.R, e), k = (1 / r - 1 / R1) / (1 / D.R - 1 / R1), x = mez(hx, (w / 2 - D.cx) / D.R, k), y = mez(hy, (D.cy - h / 2) / D.R, k);
    L.pinta({ x, y, radio: r * dpr, frente: -1, crece }); const s0 = Math.min(w, h) * 0.5; pon(mez(D.bx, w / 2, e), mez(D.by, h / 2, e), mez(D.s, s0, e));
  }
  function dibujaViaje() {
    const R = Math.min(w, h * 0.8) * 0.485, p = punto(t), v = vista(p, Math.hypot(w, h) / 2 / R); L.pinta({ x: hx * v.mira, y: hy * v.mira, radio: R * v.aumento * dpr, frente: v.frente, astros: estrellas(t) }); estado.v = v;
    const c = v.aumento / ACERCA, fin = t > VUELVE, lejos = (1 - v.mira) * R * v.aumento; pon(w / 2 + hx * lejos, h / 2 - hy * lejos + (fin ? dy1 * c : 0), (fin ? S1 : Math.min(w, h) * 0.5) * c);
    di(F.find((f) => t >= f[0] && t < f[1]) || null); cuerpo.classList.toggle('negro', p > 8); const ya = t > LLEGA - 0.12; if ($('final').hidden === ya) { $('final').hidden = !ya; if (ya && !avisado) { avisado = true; sonido.raya(0.9); } } $('baja').classList.toggle('ve', t < 0.3);
  }

  const T = crearTablero(tab, mueve), LARGO = [900, 1300, 1700, 2600];
  function refresca() {
    const n = linea.length; mia = n ? sitio(arbol.hijos, linea) : null; mate = chess.isCheckmate(); T.pon(chess, ultima, fase === 'juego' && n < 4); $('jugadas').textContent = mia ? notacion() : 'Juegan blancas'; $('bDeshacer').disabled = !n || n > 3; $('bAzar').disabled = n > 3; cuerpo.classList.toggle('abre', !n);
    if (n) { const ind = [...mia.indices]; while (ind.length < 4) ind.push(0); L.hilo(ind); } di([0, 0, JUEGO[n](n && miles(mia.indices[n - 1] + 1))]); sucio = true;
  }
  const notacion = () => mia.san.map((s, i) => (i % 2 ? s : `${i / 2 + 1}.${s}`)).join(' ');
  function mueve(m) { if (fase !== 'juego' || linea.length > 3) return; const lista = jugadas(chess), k = linea.length; chess.move(m); linea.push(uci(m)); ultima = m; crece[k] = 0; refresca(); T.alternativas(lista, m); sonido.jugada(k); if (k === 3) { const i = mia.indices[3]; hx = arbol.pos[3][i * 2] / 32000; hy = arbol.pos[3][i * 2 + 1] / 32000; espera = calma.matches ? 1600 : 2900; } }
  function viaja() { fase = 'viaje'; baja = 1; F = FRASES(miles(mia.indices[3] + 1), miles(arbol.N[3]), mate); puesta = 0; T.pon(chess, ultima, false); cuerpo.classList.remove('juego', 'abre', 'cae'); scrollTo(0, 0); t = meta = 0; sucio = true; mideFinal(); }
  function otra() { fase = 'juego'; chess = new Chess(); linea = []; ultima = null; crece = [0, 0, 0, 0]; baja = 0; espera = 0; avisado = false; cuerpo.classList.add('juego'); cuerpo.classList.remove('negro', 'cae'); $('final').hidden = true; $('baja').classList.remove('ve'); scrollTo(0, 0); t = meta = 0; puesta = 0; refresca(); }
  const abre = (l) => { chess = new Chess(); linea = []; for (const u of l) { const m = jugadas(chess).find((x) => uci(x) === u); if (!m) return false; chess.move(m); linea.push(u); ultima = m; } if (linea.length !== 4) return false; crece = [1, 1, 1, 1]; refresca(); const i = mia.indices[3]; hx = arbol.pos[3][i * 2] / 32000; hy = arbol.pos[3][i * 2 + 1] / 32000; viaja(); return true; };

  $('bDeshacer').onclick = () => { linea.pop(); chess.undo(); crece[linea.length] = 0; ultima = chess.history({ verbose: true }).at(-1) || null; refresca(); };
  $('bAzar').onclick = () => { const l = jugadas(chess); mueve(l[Math.random() * l.length | 0]); };
  $('bSonido').onclick = (e) => { e.currentTarget.setAttribute('aria-pressed', sonido.cambia()); };
  // El sonido viene puesto: arranca con el primer toque o tecla, que es cuando el navegador deja.
  for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if ($('bSonido').getAttribute('aria-pressed') === 'true') sonido.enciende(); }, true);
  $('bOtra').onclick = otra; $('bCuentas').onclick = () => $('cuentas').showModal();
  let url = null; $('bLamina').onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true; try { const g = await lamina(L, { chess, ultima, notacion: notacion(), numero: miles(mia.indices[3] + 1), total: miles(arbol.N[3]), mate }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(g); const n = `ciento-veinte-ceros-${mia.indices[3] + 1}.png`, f = new File([g], n, { type: 'image/png' }), c = $('bCompartir'); $('imagen').src = url; $('bBajar').href = url; $('bBajar').download = n; c.hidden = !navigator.canShare?.({ files: [f] }); c.onclick = () => navigator.share({ files: [f] }).catch(() => {}); $('lamina').showModal(); } catch (x) { console.error(x); } b.disabled = false; sucio = true;
  };
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });

  // Con movimiento reducido no hay viaje: se salta de parada en parada
  const paradas = FRASES('', '').map((f, i, l) => (i ? (i === l.length - 1 ? TOTAL : (f[0] + f[1]) / 2) : 0));
  // Calidad: si faltan fotogramas mientras se mueve, baja la resolución y no vuelve a subirla
  let lentos = 0, cuenta = 0; const m = $('medidor'), tiempos = []; if (q.has('medidor')) m.hidden = false;
  function paso(ahora) {
    requestAnimationFrame(paso); const dt = Math.min(100, ahora - antes); antes = ahora; let mueveSe = false;
    if (fase === 'juego') {
      for (let k = 0; k < linea.length; k++) if (crece[k] < 1 && (!k || crece[k - 1] > 0.5)) { crece[k] = calma.matches ? 1 : Math.min(1, crece[k] + dt / LARGO[k]); mueveSe = true; }
      if (espera > 0 && crece[3] === 1 && (espera -= dt) <= 0) { if (calma.matches) return viaja(); baja = 1e-6; cuerpo.classList.add('cae'); di(null); }
      if (baja > 0) { baja = Math.min(1, baja + dt / 3000); mueveSe = true; if (baja === 1) { viaja(); } }
      if (fase === 'juego' && (mueveSe || sucio)) { dibujaJuego(suave(baja)); sucio = false; }
    }
    if (fase === 'viaje') {
      if (estado.fijo !== null) meta = estado.fijo; let n = calma.matches ? paradas.reduce((x, y) => (Math.abs(y - meta) < Math.abs(x - meta) ? y : x)) : t + (meta - t) * (1 - Math.exp(-dt / 70)); if (Math.abs(n - meta) < 0.0004 && !calma.matches) n = meta;
      mueveSe = n !== t; t = n; if (mueveSe || sucio) { dibujaViaje(); sucio = false; } sonido.sigue(t, dt);
    }
    if (mueveSe && !document.hidden) { tiempos.push(dt); if (tiempos.length > 90) tiempos.shift(); if (++cuenta > 20) { lentos += dt > 22 ? 1 : -0.35; lentos = Math.max(0, lentos); if (lentos > 24 && tope > 1 && !q.has('dpr')) { tope = Math.max(1, tope - 0.5); lentos = 0; mide(); } } } else cuenta = 0;
    if (!m.hidden && tiempos.length) { const o = [...tiempos].sort((x, y) => x - y); m.textContent = `${Math.round(1000 / (o.reduce((x, y) => x + y) / o.length))} fps, peor ${o[o.length * 0.95 | 0].toFixed(0)} ms, x${dpr}, ${miles(L.info.trazos)} trazos`; }
  }
  const lee = () => { if (fase === 'viaje') meta = Math.max(0, scrollY / innerHeight); };
  addEventListener('scroll', lee, { passive: true }); addEventListener('resize', () => { mide(); lee(); }); calma.addEventListener('change', () => { sucio = true; }); document.addEventListener('visibilitychange', () => sonido.calla(document.hidden));
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || fase !== 'viaje' || document.querySelector('dialog[open]')) return; const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); scrollBy(0, d * innerHeight * 0.3); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); canvas.addEventListener('webglcontextrestored', () => location.reload());
  mide(); if (!abre((q.get('partida') || '').split('-'))) otra(); requestAnimationFrame(paso);
  window.ceros = Object.assign(estado, { dibuja: (x) => { t = x; dibujaViaje(); }, abre, mueve: (u) => { const x = jugadas(chess).find((y) => uci(y) === u); if (x) mueve(x); return !!x; } }); cuerpo.classList.remove('cargando');
}
empieza().catch((e) => { console.error(e); cuerpo.classList.add('sin'); });
