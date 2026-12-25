// Ajedrez de viaje torneado en plástico: formas bajas y rotundas, con una espiga que entra en la ranura del tablero.
import { LatheGeometry, Vector2, Shape, ExtrudeGeometry, BoxGeometry, CylinderGeometry, SphereGeometry, BufferGeometry, Float32BufferAttribute, Matrix4 } from '../lib/three.min.js';

export const PIE = { p: 0.27, r: 0.33, n: 0.33, b: 0.33, q: 0.36, k: 0.37 };
/** Une geometrías sin índice en una sola. */
function junta(...gs) {
  const P = [], N = []; for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('normal', new Float32BufferAttribute(N, 3)); return g;
}
const mueve = (g, x, y, z, ry = 0, rz = 0) => g.applyMatrix4(new Matrix4().makeRotationZ(rz)).applyMatrix4(new Matrix4().makeRotationY(ry)).applyMatrix4(new Matrix4().makeTranslation(x, y, z));

export function hazPiezas(calidad) {
  const S = [20, 32, 48][calidad];
  // Perfil con esquinas suavizadas: [radio, altura, redondeo]
  const torno = (ps) => {
    const o = []; ps.forEach(([x, y, r = 0], k) => { if (!r || !k || k === ps.length - 1) return o.push(new Vector2(x, y)); const a = ps[k - 1], b = ps[k + 1], la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), q = Math.min(r, la * 0.5, lb * 0.5), A = [x + (a[0] - x) * q / la, y + (a[1] - y) * q / la], B = [x + (b[0] - x) * q / lb, y + (b[1] - y) * q / lb]; for (let i = 0; i <= 4; i++) { const t = i / 4, s = 1 - t; o.push(new Vector2(s * s * A[0] + 2 * s * t * x + t * t * B[0], s * s * A[1] + 2 * s * t * y + t * t * B[1])); } });
    return new LatheGeometry(o, S);
  };
  const base = (r) => [[0, 0], [r, 0, 0.03], [r, 0.12, 0.05], [r * 0.8, 0.17, 0.03]];
  const cono = (r, h, a, c) => [...base(r), [r * 0.62, 0.24, 0.05], [a, h, 0.05], [c, h + 0.01, 0.02], [c, h + 0.075, 0.03], [a * 0.95, h + 0.085, 0.02]];
  const p = torno([...cono(0.27, 0.42, 0.105, 0.185), [0.09, 0.53], ...bola(0.165, 0.66)]);
  const r = junta(torno([...base(0.33), [0.24, 0.26, 0.05], [0.20, 0.62, 0.08], [0.275, 0.70, 0.04], [0.275, 0.84, 0.015], [0.19, 0.84, 0.01], [0.19, 0.77], [0, 0.77]]), ...[0, 1, 2, 3].map((k) => mueve(new BoxGeometry(0.17, 0.12, 0.09), Math.cos(k * Math.PI / 2 + Math.PI / 4) * 0.23, 0.88, Math.sin(k * Math.PI / 2 + Math.PI / 4) * 0.23, -k * Math.PI / 2 + Math.PI / 4)));
  const b = junta(torno([...cono(0.33, 0.62, 0.115, 0.215), [0.10, 0.73, 0.02], [0.195, 0.90, 0.12], [0.15, 1.06, 0.1], [0.05, 1.20, 0.03], [0.045, 1.21], ...bola(0.062, 1.26)]), mueve(new BoxGeometry(0.30, 0.035, 0.16), 0.10, 1.03, 0, 0, 0.85));
  const q = junta(torno([...cono(0.36, 0.84, 0.125, 0.24), [0.13, 0.95, 0.03], [0.27, 1.24, 0.03], [0.22, 1.25, 0.02], [0.15, 1.20, 0.02], [0, 1.28]]), ...Array.from({ length: 8 }, (_, k) => mueve(new SphereGeometry(0.052, 10, 8), Math.cos(k * Math.PI / 4) * 0.245, 1.265, Math.sin(k * Math.PI / 4) * 0.245)), mueve(new SphereGeometry(0.085, 14, 10), 0, 1.36, 0));
  const k = junta(torno([...cono(0.37, 0.94, 0.135, 0.255), [0.14, 1.05, 0.03], [0.255, 1.32, 0.05], [0.20, 1.40, 0.05], [0, 1.44]]), mueve(new BoxGeometry(0.075, 0.30, 0.075), 0, 1.55, 0), mueve(new BoxGeometry(0.23, 0.075, 0.075), 0, 1.57, 0));
  // Caballo: perfil recortado con cantos redondeados
  const c = new Shape(); c.moveTo(-0.20, 0); c.lineTo(0.21, 0); c.bezierCurveTo(0.23, 0.20, 0.04, 0.26, 0.08, 0.40); c.bezierCurveTo(0.14, 0.40, 0.20, 0.33, 0.27, 0.31); c.bezierCurveTo(0.34, 0.31, 0.38, 0.38, 0.36, 0.44); c.bezierCurveTo(0.29, 0.56, 0.22, 0.68, 0.10, 0.74); c.lineTo(0.05, 0.86); c.lineTo(-0.02, 0.75); c.bezierCurveTo(-0.24, 0.70, -0.30, 0.34, -0.20, 0);
  const ca = new ExtrudeGeometry(c, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.045, bevelSegments: calidad + 2, curveSegments: 10 + calidad * 4 }); ca.translate(0, 0, -0.07);
  const n = junta(torno([...base(0.33), [0.25, 0.22, 0.03], [0.24, 0.27, 0.03], [0, 0.28]]), mueve(ca, -0.01, 0.27, 0), ...[-0.128, 0.128].map((z) => mueve(new CylinderGeometry(0.03, 0.03, 0.02, 10).applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)), 0.12, 0.88, z)));
  return { p, r, n, b, q, k };
}
function bola(r, y) { const o = []; for (let i = 1; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * (0.18 + 0.82 * i / 12); o.push([Math.max(0, Math.cos(a) * r), y + Math.sin(a) * r]); } return o; }
