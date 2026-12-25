import { crearLienzo, leeArbol } from './lienzo.js';
import { sitio, miles } from './partidas.js';
import { vista, FRASES, TOTAL } from './guion.js';
const $ = (i) => document.getElementById(i), q = new URLSearchParams(location.search), calma = matchMedia('(prefers-reduced-motion: reduce)');
const trae = (u) => window.DATOS?.[u] ?? fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); });
const canvas = $('c'), frase = $('frase');

async function empieza() {
  const [a, r] = await Promise.all([trae('datos/arbol.bin'), trae('datos/red.bin')]), arbol = leeArbol(a), L = crearLienzo(canvas, arbol, r);
  if (!L) { document.body.classList.add('sin'); return; }
  let mia; try { mia = sitio(arbol.hijos, (q.get('partida') || 'e2e4-e7e5-g1f3-b8c6').split('-').slice(0, 4)); if (mia.indices.length < 4) throw 0; } catch { mia = sitio(arbol.hijos, ['e2e4', 'e7e5', 'g1f3', 'b8c6']); }
  L.hilo(mia.indices); const hoja = mia.indices[3], hx = arbol.pos[3][hoja * 2] / 32000, hy = arbol.pos[3][hoja * 2 + 1] / 32000, F = FRASES(miles(hoja + 1), miles(arbol.N[3]));
  let w = 0, h = 0, dpr = 1, tope = Math.min(2, +q.get('dpr') || 2), t = 0, meta = 0, sucio = true, puesta = null, antes = 0;
  // La altura de referencia es la mayor vista: en el móvil la barra del navegador aparece y desaparece y el dibujo no debe saltar
  const mide = () => { const nw = innerWidth, nh = Math.max(innerHeight, nw === w ? h : 0); if (nw === w && nh === h && dpr === Math.min(tope, devicePixelRatio)) return; w = nw; h = nh; dpr = Math.min(tope, devicePixelRatio || 1); canvas.style.height = h + 'px'; document.documentElement.style.setProperty('--alto', h + 'px'); L.medida(w, h, dpr); sucio = true; };
  const lee = () => { meta = Math.max(0, scrollY / innerHeight); };
  const estado = { L, arbol, mia, get t() { return t; }, fijo: null };
  function dibuja() {
    const R = Math.min(w, h * 0.8) * 0.485, v = vista(t, Math.hypot(w, h) / 2 / R); L.pinta({ x: hx * v.mira, y: hy * v.mira, radio: R * v.aumento * dpr, frente: v.frente }); estado.v = v;
    const f = F.find((f) => t >= f[0] && t < f[1]) || null; if (f !== puesta) { puesta = f; if (f) { frase.textContent = f[2]; frase.dataset.tono = f[3] || ''; } frase.classList.toggle('ve', !!f); }
    document.body.classList.toggle('negro', t > 8);
  }
  const paradas = F.map((f, i) => (i ? Math.min(TOTAL, (f[0] + Math.min(f[1], TOTAL)) / 2) : 0));
  // Calidad: si faltan fotogramas mientras se mueve, baja la resolución y no vuelve a subirla
  let lentos = 0, cuenta = 0; const m = $('medidor'), tiempos = []; if (q.has('medidor')) m.hidden = false;
  function paso(ahora) {
    requestAnimationFrame(paso); const dt = Math.min(100, ahora - antes); antes = ahora; if (estado.fijo !== null) meta = estado.fijo;
    let n = calma.matches ? paradas.reduce((a, b) => (Math.abs(b - meta) < Math.abs(a - meta) ? b : a)) : t + (meta - t) * (1 - Math.exp(-dt / 70)); if (Math.abs(n - meta) < 0.0004 && !calma.matches) n = meta;
    const mueve = n !== t; t = n; if (mueve || sucio) { dibuja(); sucio = false; }
    if (mueve && !document.hidden) { tiempos.push(dt); if (tiempos.length > 90) tiempos.shift(); if (++cuenta > 20) { lentos += dt > 22 ? 1 : -0.35; lentos = Math.max(0, lentos); if (lentos > 24 && tope > 1 && !q.has('dpr')) { tope = Math.max(1, tope - 0.5); lentos = 0; mide(); } } } else cuenta = 0;
    if (!m.hidden && tiempos.length) { const o = [...tiempos].sort((a, b) => a - b); m.textContent = `${Math.round(1000 / (o.reduce((a, b) => a + b) / o.length))} fps, peor ${o[o.length * 0.95 | 0].toFixed(0)} ms, x${dpr}, ${miles(L.info.trazos)} trazos`; }
  }
  addEventListener('scroll', lee, { passive: true }); addEventListener('resize', () => { mide(); lee(); }); calma.addEventListener('change', () => { sucio = true; });
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); scrollBy(0, d * innerHeight * 0.3); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); canvas.addEventListener('webglcontextrestored', () => location.reload());
  mide(); lee(); t = calma.matches ? 0 : meta; sucio = true; requestAnimationFrame(paso); window.ceros = Object.assign(estado, { dibuja: (x) => { t = x; dibuja(); } }); document.body.classList.remove('cargando');
}
empieza().catch((e) => { console.error(e); document.body.classList.add('sin'); });
