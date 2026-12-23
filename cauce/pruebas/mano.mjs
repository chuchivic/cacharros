// Lo que puede hacer la mano: presas, reventones, tala, clima y rebobinado. Cada prueba dice qué mide.
//   node pruebas/mano.mjs [presa|tala|clima|resto|historia]
import { nuevoValle, pasaTierra, correAgua, mano } from '../js/valle.js';
import { Historia } from '../js/historia.js';
const N = 256, NC = N * N, cual = process.argv[2];
const anos = (v, n, h, dt = 1) => { const f = v.anio + n; while (v.anio < f - 1e-6) { pasaTierra(v, dt); v.aguaDeLosAnios(0.16); v.arrastre = v.crecida > 0 ? 0.5 : 0; correAgua(v, 3); if (h?.toca(v)) h.guarda(v); } };
const ok = (c, t) => { console.log(c ? 'bien ' : 'MAL  ', t); if (!c) process.exitCode = 1; };
const cuadra = (v, q) => { const u = v.auditoria(); ok(Math.abs(u.errorTierraRel) < 1e-11 && Math.abs(u.errorAguaRel) < 1e-10, `${q}: tierra ${u.errorTierraRel.toExponential(1)}, agua ${u.errorAguaRel.toExponential(1)}`); };

const PRUEBAS = {
  presa() {
    const v = nuevoValle('montana', 7); v.arrastre = 1; v.crecida = 0; v.proxCrecida = 1e9;
    // Dónde el valle es estrecho: se prueba en varios puntos del río y se queda el más cerrado
    let m = null;
    for (let k = Math.floor(v.camino.length * 0.3); k < v.camino.length * 0.8; k += 4) {
      const i = v.camino[k], x = i % N, y = i / N | 0, a = v.camino[k - 6], c = v.camino[k + 6], dx = c % N - a % N, dy = (c / N | 0) - (a / N | 0), l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, z = v.b[i] + 9;
      const lado = (s) => { for (let r = 1; r < 40; r++) { const X = Math.round(x + nx * r * s), Y = Math.round(y + ny * r * s); if (X < 2 || Y < 2 || X > N - 3 || Y > N - 3) return 99; if (v.b[Y * N + X] > z) return r + 1; } return 99; };
      const p = lado(1), q = lado(-1); if (p + q < (m?.l ?? 70)) m = { l: p + q, x0: x + nx * p, y0: y + ny * p, x1: x - nx * q, y1: y - ny * q, i, k };
    }
    const p = mano.presa(v, m); v.pasoTierra(1e-4, true); console.log('presa de', m.l * 10, 'm, corona a', ((p.corona - p.fondo) * 10).toFixed(0), 'm del fondo');
    const abajo = v.camino.slice(m.k + 12, m.k + 30), arriba = v.camino.slice(Math.max(0, m.k - 25), m.k - 4);
    const med = (l, f) => l.reduce((a, i) => a + f(i), 0) / l.length, q = (i) => Math.hypot(v.qx[i], v.qy[i]);
    const q0 = med(abajo, q), h0 = med(arriba, (i) => v.h[i]); let lleno = 0, seco = 1e9;
    for (let k = 1; k <= 60; k++) { for (let j = 0; j < 125; j++) { v.pasoAgua(2); if (j % 2) v.aguaDeLosAnios(0.002); } const a = med(arriba, (i) => v.h[i]); seco = Math.min(seco, med(abajo, q)); const nivel = Math.max(...arriba.map((i) => v.b[i] + v.h[i])); if (!lleno && nivel > p.corona - 0.3) lleno = k * 20; if (k % 15 === 0) console.log('  t', k * 20, 's  calado arriba', a.toFixed(2), 'caudal abajo', med(abajo, q).toFixed(2)); if (lleno && k * 20 > lleno + 200) break; }
    const h1 = med(arriba, (i) => v.h[i]);
    ok(h1 > h0 + 2, `el embalse sube de ${h0.toFixed(1)} a ${h1.toFixed(1)}`); ok(seco < q0 * 0.5, `aguas abajo el río baja del ${(seco / q0 * 100).toFixed(0)} % de su caudal`); ok(lleno > 0, `se llena y rebosa a los ${lleno} s`);
    cuadra(v, 'con la presa llena');
    const vol0 = v.totales().agua; const r = mano.revienta(v, { x: (m.x0 + m.x1) / 2, y: (m.y0 + m.y1) / 2 }); v.pasoTierra(1e-4, true); ok(r, 'revienta'); let pico = 0, umax = 0;
    for (let k = 0; k < 60; k++) { v.pasoAgua(10); pico = Math.max(pico, med(abajo, q)); for (const i of abajo) umax = Math.max(umax, q(i) / Math.max(v.h[i], 0.1)); }
    ok(pico > q0 * 3, `la ola lleva ${(pico / q0).toFixed(1)} veces el caudal normal, hasta ${umax.toFixed(1)} de velocidad`); v.pasoAgua(1500); ok(med(arriba, (i) => v.h[i]) < h1 * 0.6, `el embalse baja a ${med(arriba, (i) => v.h[i]).toFixed(1)}`);
    let mal = 0; for (let i = 0; i < NC; i++) if (!Number.isFinite(v.h[i]) || v.h[i] < 0) mal++; ok(!mal, 'sin aguas negativas ni infinitas'); cuadra(v, 'después de reventar');
  },
  tala() {
    // Dos valles gemelos; a uno se le quita el bosque de media cuenca. Se compara el barro que baja y lo que pierde la ladera
    const corre = (tala) => {
      const v = nuevoValle('montana', 7); anos(v, 60); const bosque = [], arroyos = []; for (let y = 4; y < N - 4; y++) for (let x = 4; x < N - 4; x++) { const i = y * N + x; if (v.Q[i] < 140 || v.Q[i] > 2500) continue; let t = 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) t += v.T[i + a * N + b]; if (t > 15) arroyos.push(i); }
      for (let i = 0; i < NC; i++) if (v.T[i] > 0.3 && v.Q[i] < 2500) bosque.push(i);
      const L0 = bosque.map((i) => v.b[i]), s0 = v.libro.tierraSale, b0 = v.libro.bruto; let c = 0, t = 0;
      if (tala) for (let y = 12; y < 256; y += 12) for (let x = 12; x < 256; x += 12) mano.tala(v, { x, y, r: 24 });
      for (let k = 0; k < 20; k++) { anos(v, 1); for (const i of arroyos) { c += v.C[i]; t++; } }
      return { sale: Math.round(v.libro.tierraSale - s0), bruto: Math.round(v.libro.bruto - b0), barro: c / t, ladera: bosque.reduce((a, i, k) => a + Math.max(0, L0[k] - v.b[i]), 0) / bosque.length * 10 };
    };
    const a = corre(false), b = corre(true); console.log('  con bosque', a, '\n  talado', b);
    ok(b.ladera > a.ladera * 1.5, `en 20 años las laderas que tenían bosque pierden ${b.ladera.toFixed(2)} m en vez de ${a.ladera.toFixed(2)}`); ok(b.barro > a.barro * 1.3, `los arroyos del bosque bajan ${(b.barro / a.barro).toFixed(2)} veces más cargados y en todo el valle se arranca ${(b.bruto / a.bruto).toFixed(2)} veces más tierra`);
  },
  clima() {
    const base = nuevoValle('montana', 7); base.crecida = 0; const q = (v) => v.camino.reduce((a, i) => a + Math.hypot(v.qx[i], v.qy[i]), 0) / v.camino.length; const r = {};
    for (const c of ['normal', 'lluvia', 'tormenta', 'sequia', 'deshielo']) { const v = nuevoValle('montana', 7); v.crecida = 0; mano.clima(v, { clima: c }); v.pasoAgua(2200); r[c] = q(v); cuadra(v, c); }
    console.log('  caudal medio', Object.fromEntries(Object.entries(r).map(([k, x]) => [k, +x.toFixed(3)])));
    ok(r.lluvia > r.normal * 1.2 && r.tormenta > r.lluvia, 'lluvia y tormenta crecen el río'); ok(r.sequia < r.normal * 0.6, 'la sequía lo encoge'); ok(r.deshielo > r.normal * 1.1, 'el deshielo lo crece');
  },
  resto() {
    // Roca dura donde el río más excava, frente al mismo valle sin ella
    const a = nuevoValle('meseta', 7), b0 = Float32Array.from(a.b), cam = a.camino.slice(); anos(a, 120); let i = cam[0]; for (const c of cam) if (b0[c] - a.b[c] > b0[i] - a.b[i]) i = c;
    const v = nuevoValle('meseta', 7); for (let k = 0; k < 6; k++) mano.roca(v, { x: i % N, y: i / N | 0, r: 9 }); const z = v.b[i]; anos(v, 120); const sin = b0[i] - a.b[i], con = z - v.b[i];
    ok(con < sin * 0.5, `en 120 años el río excava ${(sin * 10).toFixed(0)} m, y con roca dura ${(con * 10).toFixed(0)}`); cuadra(v, 'roca');
    const w = nuevoValle('meseta', 7), x = 70, y = 60, cerca = () => { let q = 0; for (let b = -12; b < 13; b++) for (let a = -12; a < 13; a++) q = Math.max(q, w.Q[(y + b) * N + x + a]); return q | 0; }, q0 = cerca();
    ok(mano.manantial(w, { x, y }) === 'abierto', 'manantial abierto'); anos(w, 10); ok(cerca() > q0 * 5, `y corre (caudal ${q0} → ${cerca()})`); ok(mano.manantial(w, { x, y }) === 'cerrado', 'y se cierra'); cuadra(w, 'manantial');
    const T = () => w.T.reduce((a, b) => a + b), t0 = T(); let q = 0; for (let k = 0; k < NC; k++) if (w.h[k] < 0.01 && w.T[k] < 0.05 && k % N > 30 && k % N < 220 && k > N * 30) { q = k; break; } mano.planta(w, { x: q % N, y: q / N | 0, r: 10 }); ok(T() > t0 + 5, 'plantar planta');
  },
  historia() {
    const v = nuevoValle('meseta', 7), h = new Historia(56); h.guarda(v); anos(v, 260, h); const f = h.fotos[Math.floor(h.fotos.length * 0.5)], anio = f.anio, ref = Float32Array.from(f.R, (x, i) => x + f.L[i]);
    const [i0, i1, t] = h.busca(anio); h.vuelve(v, t > 0.5 ? i1 : i0); let d = 0; for (let i = 0; i < NC; i++) d = Math.max(d, Math.abs(v.R[i] + v.L[i] - ref[i]));
    ok(Math.abs(v.anio - anio) < 0.01 && d < 1e-3, `rebobinar al año ${anio.toFixed(0)} devuelve el terreno exacto (diferencia ${d.toExponential(1)})`); ok(h.fotos.at(-1).anio <= anio + 0.01, 'lo que venía después desaparece');
    anos(v, 60, h); cuadra(v, 'y la historia sigue desde ahí'); console.log('  fotos', h.fotos.length, 'de', h.fotos[0].anio, 'a', h.fotos.at(-1).anio.toFixed(0));
  },
};
for (const k of cual ? [cual] : Object.keys(PRUEBAS)) { console.log('·', k); PRUEBAS[k](); }
