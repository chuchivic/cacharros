// Mide si la pieza que mueve se ve en cada plano, en vertical y en horizontal: node pruebas/planos.mjs [arregla]
// Con «arregla» busca el giro y la subida de cámara más pequeños que la dejan a la vista.
import { crearLinea, movimientos, xz } from '../js/partida.js';
import { TRAMOS, instante, viajeCamara } from '../js/guion.js';
import { encuadre, mezclaFoto } from '../js/camara.js';
import { PerspectiveCamera, Vector3 } from '../lib/three.min.js';
const L = crearLinea(movimientos()), ALTO = { p: 0.9, r: 1.02, n: 1.24, b: 1.28, q: 1.5, k: 1.8 }, ANCHO = { p: 0.17, r: 0.24, n: 0.27, b: 0.19, q: 0.22, k: 0.24 };
const pos = [0, 0, 0], cam = { position: { set(...p) { pos.splice(0, 3, ...p); } }, lookAt() {}, setViewOffset() {}, updateProjectionMatrix() {}, updateMatrixWorld() {} };
const VELAS = [[-6.35, 2.6, 0.32, 3.3], [-6.35, -3.1, 0.32, 3.3]];
/** Parte de la pieza (0..1) que otras tapan desde la cámara. */
export function tapado(foto, n, W, H, id = L.jugadas[n - 1].id) {
  encuadre(cam, W, H, foto); const S = L.sitio[n], [px, pz] = xz(S[id]), h = ALTO[L.tipos[n][id]], r = ANCHO[L.tipos[n][id]] * 0.75, dx = pos[0] - px, dz = pos[2] - pz, l = Math.hypot(dx, dz) || 1, lx = dz / l, lz = -dx / l; let t = 0, c = 0;
  for (const f of [0.12, 0.35, 0.6, 0.82, 0.97]) for (const s of [-1, 0, 1]) {
    const x = px + lx * s * r, y = h * f, z = pz + lz * s * r; let b = false; const vx = pos[0] - x, vy = pos[1] - y, vz = pos[2] - z, q = vx * vx + vz * vz;
    const mira = (ox, oz, R, A) => { const k = ((ox - x) * vx + (oz - z) * vz) / q; if (k <= 0.01 || k >= 1) return; if (Math.hypot(x + vx * k - ox, z + vz * k - oz) < R && y + vy * k < A) b = true; };
    S.forEach((o, i) => { if (i !== id && o >= 0) { const [ox, oz] = xz(o), ti = L.tipos[n][i]; mira(ox, oz, ANCHO[ti] * 0.85, ALTO[ti]); mira(ox, oz, 0.33, 0.3); } }); VELAS.forEach((v) => mira(...v)); c++; if (b) t++;
  }
  return t / c;
}
// Con jaque tienen que verse la pieza que lo da y el rey que lo recibe. Se prueba también a los lados, por el balanceo de la cámara
const rey = (n) => L.piezas.find((p) => p.tipo === 'k' && p.color !== L.jugadas[n - 1].color).id;
const peor = (f, n) => Math.max(...[-2, 0, 2].flatMap((a) => { const g = { ...f, az: f.az + a }; return [[390, 844], [1440, 900]].flatMap(([w, h]) => [tapado(g, n, w, h), ...(L.jugadas[n - 1].jaque ? [tapado(g, n, w, h, rey(n))] : [])]); })), arregla = process.argv[2]; let mal = 0;
for (const t of TRAMOS.filter((t) => t.tipo === 'jugada')) {
  const v = peor(t.foto, t.n); if (v <= 0.34) continue; mal++; let m = { c: 1e9 };
  if (arregla) for (let a = -75; a <= 75; a += 3) for (let e = 0; e <= 16; e += 2) { const f = { ...t.foto, az: t.foto.az + a, el: t.foto.el + e }, w = peor(f, t.n), c = Math.max(0, w - 0.2) * 260 + Math.abs(a) + e * 3; if (c < m.c) m = { c, a: f.az, e: f.el, w }; }
  console.log(`${t.id.padEnd(4)} ${L.jugadas[t.n - 1].es.padEnd(6)} tapada ${(v * 100).toFixed(0)} %` + (arregla ? `  → az ${m.a}, el ${m.e} (${(m.w * 100).toFixed(0)} %)` : ''));
}
console.log(mal ? `${mal} planos con la pieza tapada` : 'bien  la pieza que mueve se ve en los 45 planos'); if (mal && !arregla) process.exitCode = 1;

// El tablero no se pierde: en pausas, jaques, entregas y mate se ven las 64 casillas, y la cámara no viaja mientras se mueve la pieza
const ENTREGAS = [22, 35, 36, 38, 43], TAM = [[360, 640], [390, 844], [820, 1180], [1280, 720], [1440, 900]], pt = new Vector3(); let peros = 0; const pero = (t) => { peros++; process.exitCode = 1; console.log('MAL   ' + t); };
const encuadra = (f, W, H) => { const c = new PerspectiveCamera(34, W / H, 0.2, 400); encuadre(c, W, H, f); return c; };
const dentro = (f, W, H) => { const c = encuadra(f, W, H); let n = 0; for (let k = 0; k < 64; k++) { const [x, z] = xz(k); pt.set(x, 0.05, z).project(c); const px = (pt.x + 1) / 2 * W, py = (1 - pt.y) / 2 * H; if (px > 4 && px < W - 4 && py > 50 && py < H - 4) n++; } return n; };
TRAMOS.forEach((t, i) => {
  const antes = TRAMOS[i - 1], j = t.tipo === 'jugada' && L.jugadas[t.n - 1], clave = t.tipo === 'pausa' || j && (j.jaque || j.mate || ENTREGAS.includes(t.n));
  if (j && antes.tipo !== 'apertura' && Math.abs(t.foto.az - antes.foto.az) > 30) pero(`${t.id} gira ${Math.abs(t.foto.az - antes.foto.az)}°`);
  if (!clave) return; if (t.foto.el < 40) pero(`${t.id} se ve desde ${t.foto.el}°, demasiado bajo`);
  for (const [W, H] of TAM) { const n = dentro(t.foto, W, H); if (n < 64) pero(`${t.id} enseña ${n} casillas en ${W}×${H}`); }
  if (!j) return; const [a, b] = viajeCamara(t); let previo = null;
  for (let u = 0; u <= 1.0001; u += 0.01) {
    const v = instante(i, u) - (t.n - 1); if (v > 0.25 && v < 0.69) { if (u > a + 0.005 && u < b - 0.005) pero(`${t.id}: la cámara viaja con la pieza en el aire (${u.toFixed(2)})`); if (t.quieta && dentro(antes.foto, 390, 844) < 64) pero(`${t.id}: la pieza sale con el tablero cortado`); }
    // Entre dos planos enteros la distancia no puede dar saltos
    const k = Math.min(1, Math.max(0, (u - a) / (b - a))), c = encuadra(k >= 1 ? mezclaFoto(t.foto, t.foto, 0) : mezclaFoto(antes.foto, t.foto, k), 390, 844).position.clone(); if (previo && c.distanceTo(previo) > 1.3) pero(`${t.id}: tirón de cámara en ${u.toFixed(2)}`); previo = c;
  }
});
if (!peros) console.log('bien  en los momentos clave se ve el tablero entero, y la cámara espera a la pieza');
