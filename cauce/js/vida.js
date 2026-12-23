// Lo que vive encima: hierba, árboles y, si el sitio lo merece, un pueblo.
// Nada está programado por fecha. El pueblo mira el terreno, el agua y la tierra fértil.
import { N, NC } from './nucleo.js';
import { rumbo } from './nombres.js';

const RIO = 2500;      // caudal a partir del que se considera río

/** Hierba y árboles. `dt` en años; se llama después de mover la tierra. */
export function crece(v, dt) {
  const { b, h, L, V, T, W, Z0, Qm, F, cotaNieve, esMar, P } = v;
  const [fl] = v.factores();
  const lluvia = fl < 0.2 ? 0.05 : fl > 2 ? 0.55 : 0.34;
  const arb = Math.min(cotaNieve, 200) - 6;
  const campo = v.campo;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const i = y * N + x, z = b[i];
    if (esMar[i]) { V[i] = 0; T[i] = 0; W[i] = 1; Z0[i] = z; continue; }
    const q = Qm[i];
    // Humedad: la de la lluvia, la que junta el terreno y la que rezuma del agua cercana
    let w = lluvia + 0.1 * Math.log10(1 + q);
    if (h[i] > 0.05 || F[i] - z > 0.1) w = 1;
    const vec = (W[i - 1] + W[i + 1] + W[i - N] + W[i + N]) * 0.25 * 0.94;
    if (vec > w) w = vec;
    if (w > 1) w = 1;
    W[i] += (w - W[i]) * Math.min(1, 0.3 * dt);
    const gx = (b[i + 1] - b[i - 1]) * 0.5, gy = (b[i + N] - b[i - N]) * 0.5, s = Math.sqrt(gx * gx + gy * gy);
    const mueve = Math.abs(z - Z0[i]) / dt; Z0[i] = z;
    const bajoAgua = h[i] > 0.35 || q > 9000;
    let cv = bajoAgua || P[i] > 0 ? 0 : Math.min(1, Math.max(0, (W[i] - 0.12) * 1.75)) * Math.min(1, L[i] * 6 + 0.3) * Math.max(0, Math.min(1, 1.5 - 1.1 * s));
    if (z > arb) cv *= Math.max(0, 1 - (z - arb) / 14);
    const ruina = Math.min(1, Math.max(0, mueve - 0.015) * 9 * dt);
    let ve = V[i];
    ve += (cv - ve) * (cv > ve ? 0.09 : 0.2) * dt;
    ve -= ve * ruina;
    V[i] = ve < 0 ? 0 : ve;
    // Árboles: piden suelo hondo y agua, y salen al lado de otros árboles
    let ct = campo[i] ? 0 : cv > 0.35 && L[i] > 0.18 ? Math.min(1, Math.max(0, W[i] - 0.36) * 3) * (z > arb - 8 ? 0.4 : 1) * (s > 0.9 ? 0.4 : 1) : 0;
    let te = T[i];
    if (ct > te) {
      const semilla = (T[i - 1] + T[i + 1] + T[i - N] + T[i + N]) * 0.25;
      te += (ct - te) * (0.0025 + 0.05 * semilla) * dt;
    } else te += (ct - te) * 0.1 * dt;
    te -= te * ruina;
    if (bajoAgua) te -= te * Math.min(1, 0.4 * dt);
    T[i] = te < 0 ? 0 : te;
  }
}

/** Deja el valle con la vegetación que le tocaría, antes del año 0. */
export function siembra(v, r) {
  for (let i = 0; i < NC; i++) { v.Z0[i] = v.b[i]; v.Qm[i] = v.Q[i]; if (r() < 0.02) v.T[i] = 0.5; }
  for (let k = 0; k < 40; k++) crece(v, 3);
}

// ---------- El pueblo ----------

export function pasoPueblo(v, dt) {
  const p = v.pueblo;
  if (!p) return busca(v);
  const { b, h, V, Qm, W, campo, T } = v, r = v.rnd;
  p.edad += dt;
  // Comida: tierra llana y verde a la que se llega andando
  let fert = 0, agua = 0;
  const R = 26, x0 = Math.round(p.x), y0 = Math.round(p.y);
  for (let y = Math.max(1, y0 - R); y < Math.min(N - 1, y0 + R); y += 2) for (let x = Math.max(1, x0 - R); x < Math.min(N - 1, x0 + R); x += 2) {
    const i = y * N + x, d = Math.hypot(x - x0, y - y0);
    if (d > R) continue;
    if (Qm[i] > 600 && d < 16) agua = Math.max(agua, Math.min(1, Qm[i] / 3000));
    const s = Math.abs(b[i + 1] - b[i - 1]) + Math.abs(b[i + N] - b[i - N]);
    if (s < 0.5 && h[i] < 0.1) fert += V[i] * W[i] * (1 - d / R * 0.6);
  }
  p.tope = 14 + fert * 5.5 * (0.15 + 0.85 * agua) * (p.puentes.some((q) => q.vivo) ? 1.25 : 1);
  if (v.clima === 'sequia') p.tope *= 0.45;
  p.hab += p.hab * 0.022 * (1 - p.hab / p.tope) * dt * (p.hab > p.tope ? 1.6 : 1);
  // Casas
  const quiere = Math.min(130, Math.ceil(p.hab / 6.5));
  let vivas = 0;
  for (const c of p.casas) if (c.vivo) vivas++;
  let obras = Math.max(1, Math.round(dt * (0.3 + vivas * 0.04)));
  while (vivas < quiere && obras-- > 0) { if (!construye(v, p)) break; vivas++; }
  if (vivas > quiere + 3) {
    const c = p.casas.filter((q) => q.vivo).at(-1); c.vivo = 0; c.fin = v.anio; vivas--;
  }
  // Campos de labor: comen monte y sujetan menos la tierra
  if (r() < 0.25 * dt) {
    const nc = Math.min(700, p.hab * 1.1);
    for (let k = 0; k < 60 && p.campos < nc; k++) {
      const a = r() * 6.283, d = 3 + Math.sqrt(r()) * (7 + Math.sqrt(p.hab) * 0.8);
      const x = Math.round(p.x + Math.cos(a) * d), y = Math.round(p.y + Math.sin(a) * d);
      if (x < 3 || y < 3 || x > N - 4 || y > N - 4) continue;
      const i = y * N + x;
      const s = Math.abs(b[i + 1] - b[i - 1]) + Math.abs(b[i + N] - b[i - N]);
      if (campo[i] || s > 0.36 || h[i] > 0.02 || V[i] < 0.25 || Qm[i] > 500) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const j = i + dy * N + dx; if (!campo[j] && h[j] < 0.02) { campo[j] = 1 + ((x * 7 + y * 13) & 3); T[j] = 0; p.campos++; }
      }
    }
    // El campo que se lleva el río deja de serlo
    let n = 0;
    for (let i = 0; i < NC; i++) if (campo[i]) { if (h[i] > 0.3 || V[i] < 0.06 || p.hab < 12) campo[i] = 0; else n++; }
    p.campos = n;
  }
  // Puentes
  if (p.hab > 90 && r() < 0.06 * dt && p.puentes.filter((q) => q.vivo).length < 1 + p.hab / 260) tiende(v, p);
  for (const q of p.puentes) if (q.vivo && !q.seco) {
    const m = v.Qm[Math.round((q.y0 + q.y1) / 2) * N + Math.round((q.x0 + q.x1) / 2)];
    let mx = m; for (let t = 0.1; t < 1; t += 0.1) mx = Math.max(mx, v.Qm[Math.round(q.y0 + (q.y1 - q.y0) * t) * N + Math.round(q.x0 + (q.x1 - q.x0) * t)]);
    if (mx < 700 && v.anio - q.nace > 20) { q.seco = 1; v.avisa('puente', `El río se ha mudado y el puente de ${p.nombre} se ha quedado sin trabajo.`, q.x0, q.y0); }
  }
  // Hitos
  for (const [n, t] of [[60, `${p.nombre} ya tiene iglesia. Y campana, para quien duerma cerca.`], [150, `${p.nombre} pasa de 150 vecinos. Ya hay dos que no se hablan.`], [350, `${p.nombre} llega a 350 vecinos y se empieza a llamar villa.`], [600, `${p.nombre}, 600 almas. Alguien ha pedido un mercado.`]])
    if (p.hab > n && p.hito < n) { p.hito = n; v.avisa('pueblo', t, p.x, p.y); }
  if (p.hab < 5 || vivas === 0) {
    v.avisa('pueblo', `El último vecino de ${p.nombre} ha cerrado la puerta. Se queda el viento.`, p.x, p.y);
    v.pueblo = null; v.ruinas = p.casas.filter((c) => c.vivo); campo.fill(0); v.esperaPueblo = 60;
  }
}

/** ¿Hay un sitio bueno? Cerca del agua pero por encima de ella, llano, verde y que no se mueva. */
function busca(v) {
  if (v.esperaPueblo > 0) { v.esperaPueblo -= 1; return; }
  const { b, h, V, Qm, F, W } = v, r = v.rnd;
  let mejor = 0.52, bx = 0, by = 0;
  for (let k = 0; k < 260; k++) {
    const x = 18 + (r() * (N - 36)) | 0, y = 18 + (r() * (N - 36)) | 0, i = y * N + x;
    if (h[i] > 0 || V[i] < 0.3 || v.fama[i] > 0.4) continue;
    let mi = 1e9, ma = -1e9, verde = 0, n = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const j = i + dy * N + dx; if (b[j] < mi) mi = b[j]; if (b[j] > ma) ma = b[j]; }
    if (ma - mi > 1.7) continue;
    let dq = 99, zq = 0;
    for (let d = 3; d < 15; d += 2) for (let a = 0; a < 16; a++) {
      const X = Math.round(x + Math.cos(a * 0.3927) * d), Y = Math.round(y + Math.sin(a * 0.3927) * d);
      if (X < 1 || Y < 1 || X > N - 2 || Y > N - 2) continue;
      const j = Y * N + X;
      verde += V[j] * W[j]; n++;
      if (d < dq && (Qm[j] > 1500 || F[j] - b[j] > 0.8 || v.esMar[j])) { dq = d; zq = Math.max(b[j], F[j]); }
    }
    if (dq > 14) continue;
    const alto = b[i] - zq;
    if (alto < 0.7 || alto > 9) continue;
    const nota = 0.75 * verde / n + 0.35 * (1 - (ma - mi) / 1.7) + 0.2 * (1 - dq / 15) + 0.1 * Math.min(1, alto / 2) - 0.5 * v.fama[i];
    if (nota > mejor) { mejor = nota; bx = x; by = y; }
  }
  if (!bx) { v.paciencia = 0; return; }
  v.paciencia = (v.paciencia || 0) + 1;
  if (v.paciencia < 4) return;
  const nombre = v.nombres.pueblos[v.numPueblos++ % v.nombres.pueblos.length];
  v.pueblo = { nombre, x: bx, y: by, hab: 14, edad: 0, tope: 40, casas: [], puentes: [], campos: 0, hito: 0, riada: -99 };
  for (let k = 0; k < 3; k++) construye(v, v.pueblo);
  v.avisa('pueblo', `Unas familias levantan tres casas al ${rumbo(bx, by).slice(4)} y llaman al sitio ${nombre}.`, bx, by);
}

function apto(v, x, y) {
  if (x < 4 || y < 4 || x > N - 5 || y > N - 5) return -1;
  const i = Math.round(y) * N + Math.round(x), { b, h, Qm, fama } = v;
  if (h[i] > 0.01 || Qm[i] > 260 || v.P[i] > 0) return -1;
  let mi = 1e9, ma = -1e9, agua = -1e9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * N + dx; if (b[j] < mi) mi = b[j]; if (b[j] > ma) ma = b[j]; if (h[j] > 0.1) return -1; }
  if (ma - mi > 1.5) return -1;
  for (let dy = -4; dy <= 4; dy += 2) for (let dx = -4; dx <= 4; dx += 2) { const j = i + dy * N + dx; if (h[j] > 0.15) agua = Math.max(agua, b[j] + h[j]); }
  const alto = b[i] - agua;
  if (alto < 0.45 + 1.6 * fama[i]) return -1;
  return 1 - (ma - mi) * 0.4 - fama[i];
}

function construye(v, p) {
  const r = v.rnd; let mejor = -1, bx, by;
  const vivas = p.casas.filter((c) => c.vivo);
  const conPuente = p.puentes.some((q) => q.vivo && !q.seco);
  for (let k = 0; k < 26; k++) {
    const c = vivas.length && k % 3 ? vivas[(r() * vivas.length) | 0] : p;
    const a = r() * 6.283, d = 1.5 + r() * 3.4;
    const x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d;
    let n = apto(v, x, y);
    if (n < 0) continue;
    let cerca = 99; for (const q of vivas) cerca = Math.min(cerca, Math.hypot(q.x - x, q.y - y));
    if (cerca < 1.45) continue;
    if (!conPuente && cruzaRio(v, p.x, p.y, x, y)) continue;
    n += 0.5 / (1 + Math.hypot(x - p.x, y - p.y) * 0.15) - (cerca > 4 ? 0.3 : 0);
    if (n > mejor) { mejor = n; bx = x; by = y; }
  }
  if (mejor < 0) return false;
  // La fachada mira cuesta abajo, como en los pueblos de ladera
  const i = Math.round(by) * N + Math.round(bx), b = v.b;
  let ang = Math.atan2(b[i - N] - b[i + N], b[i - 1] - b[i + 1]);
  if (Math.hypot(b[i - N] - b[i + N], b[i - 1] - b[i + 1]) < 0.1) ang = Math.atan2(p.y - by, p.x - bx);
  p.casas.push({ x: bx, y: by, a: ang + (r() - 0.5) * 0.3, z: b[i], t: r(), nace: v.anio, vivo: 1 });
  v.campo[i] = 0; v.T[i] = 0;
  if (p.casas.length > 260) p.casas = p.casas.filter((c) => c.vivo);
  return true;
}

function cruzaRio(v, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let k = 1; k < n; k++) { const i = Math.round(y0 + (y1 - y0) * k / n) * N + Math.round(x0 + (x1 - x0) * k / n); if (v.Qm[i] > RIO) return true; }
  return false;
}

/** Busca el paso más estrecho del río cerca del pueblo. */
function tiende(v, p) {
  const { b, h, Qm } = v; let mejor = 1e9, q = null;
  const R = 20;
  for (let y = Math.max(6, p.y - R | 0); y < Math.min(N - 6, p.y + R); y++) for (let x = Math.max(6, p.x - R | 0); x < Math.min(N - 6, p.x + R); x++) {
    const i = y * N + x;
    if (Qm[i] < RIO || h[i] < 0.1) continue;
    if (p.puentes.some((c) => c.vivo && Math.hypot((c.x0 + c.x1) / 2 - x, (c.y0 + c.y1) / 2 - y) < 9)) continue;
    const nivel = b[i] + h[i];
    for (let a = 0; a < 8; a++) {
      const cx = Math.cos(a * 0.3927), cy = Math.sin(a * 0.3927), e = [0, 0];
      for (let l = 0; l < 2; l++) {
        const sg = l ? -1 : 1;
        for (let d = 1; d < 7; d += 0.5) {
          const j = Math.round(y + cy * d * sg) * N + Math.round(x + cx * d * sg);
          if (h[j] < 0.03 && b[j] > nivel + 0.25) { e[l] = d + 0.4; break; }
        }
      }
      if (!e[0] || !e[1]) continue;
      const largo = e[0] + e[1], z0 = b[Math.round(y + cy * e[0]) * N + Math.round(x + cx * e[0])], z1 = b[Math.round(y - cy * e[1]) * N + Math.round(x - cx * e[1])];
      if (Math.abs(z0 - z1) > 2) continue;
      const nota = largo + Math.abs(z0 - z1) + 0.25 * Math.hypot(x - p.x, y - p.y);
      if (nota < mejor) { mejor = nota; q = { x0: x + cx * e[0], y0: y + cy * e[0], x1: x - cx * e[1], y1: y - cy * e[1], z0, z1, nace: v.anio, vivo: 1, seco: 0 }; }
    }
  }
  if (!q) return;
  p.puentes.push(q);
  const n = p.puentes.filter((c) => c.vivo).length;
  v.avisa('puente', n === 1 ? `${p.nombre} tiende su primer puente. Los del otro lado no estaban avisados.` : `Otro puente en ${p.nombre}. Ya van ${n}.`, q.x0, q.y0);
}

/** Riadas y corrimientos: lo que le pasa al pueblo cuando el agua sube. */
export function riadas(v) {
  const p = v.pueblo; if (!p) return;
  const { b, h, fama } = v; let mojadas = 0, caidas = 0;
  for (const c of p.casas) if (c.vivo) {
    const i = Math.round(c.y) * N + Math.round(c.x), d = h[i];
    if (d > 0.12) { mojadas++; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = i + dy * N + dx; if (j >= 0 && j < NC) fama[j] = Math.min(1, fama[j] + 0.08); } }
    if (d > 0.55 || Math.abs(b[i] - c.z) > 1.3) { c.vivo = 0; c.fin = v.anio; caidas++; p.hab = Math.max(3, p.hab - 3.5); } else c.z += (b[i] - c.z) * 0.002;
  }
  for (const q of p.puentes) if (q.vivo) {
    const i = Math.round(q.y0) * N + Math.round(q.x0), j = Math.round(q.y1) * N + Math.round(q.x1);
    if (h[i] > 0.5 || h[j] > 0.5 || b[i] < q.z0 - 1.1 || b[j] < q.z1 - 1.1 || b[i] > q.z0 + 1.5 || b[j] > q.z1 + 1.5) {
      q.vivo = 0; q.fin = v.anio;
      v.avisa('riada', `El río se ha llevado un puente de ${p.nombre}. Vuelven las barcas.`, q.x0, q.y0);
    }
  }
  if (caidas > 0) { p.perdidas = (p.perdidas || 0) + caidas; }
  if (p.perdidas > 1 && v.anio - p.riada > 12 && v.reloj - (p.relojRiada ?? -1e9) > 25) {
    v.avisa('riada', `Riada en ${p.nombre}: ${p.perdidas} casas menos. Dicen que ahora construirán más arriba.`, p.x, p.y);
    p.riada = v.anio; p.relojRiada = v.reloj; p.perdidas = 0;
  } else if (mojadas > 2 && caidas === 0 && v.anio - p.riada > 12 && v.reloj - (p.relojRiada ?? -1e9) > 25) {
    v.avisa('riada', `En ${p.nombre} el agua llega a la puerta. Algunos sacan los muebles; otros, las botas.`, p.x, p.y);
    p.riada = v.anio; p.relojRiada = v.reloj;
  }
}
