// El canal por el que se rueda, los embudos y el xilófono. Todo sale de la curva de ruta.js.
import * as THREE from 'three';
import { DE, NIVELES, solido } from './mundo.js';
import { Obra } from './obra.js';
import { HUECO, BRAZO, LABIO, RADIO, PIEZAS, EMBUDOS, LAMINAS, en, hondo, lugar } from './ruta.js';

const MIEL = 0xd9a25c, ROJO = 0xd93a26, AZUL = 0x2f6fb0, AMAR = 0xf0b428, VERDE = 0x4f9a5a, ARCO = [0xd8392b, 0xe8772a, 0xf0bb2c, 0x5fa84a, 0x2f93a6, 0x3565b0, 0x7a4aa0, 0xd8392b];
const CUELGA = [6.5, 13]; // cuánto entra el canal en cada embudo: lo justo para pasar por encima del borde
const GARGANTA = 15; // metros de caño que tarda la boca redonda del embudo en volverse tubo
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** El sitio y los ejes del canal en el metro s: c, el centro del círculo del canal; l, a la derecha; u, arriba (peraltados); t, adelante. */
export function marco(s, peralte = true) {
  const p = V(lugar('x', s), lugar('y', s), lugar('z', s)), r = en('rumbo', s), t = V(en('tx', s), en('ty', s), en('tz', s)).normalize(), l = V(Math.cos(r), 0, Math.sin(r)), u = l.clone().cross(t).normalize(), c = p.clone().addScaledVector(u, BRAZO);
  if (peralte) { const a = en('ladeo', s), L = l.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a)); u.multiplyScalar(Math.cos(a)).addScaledVector(l, -Math.sin(a)); l.copy(L); }
  return { p, c, l, u, t, s };
}
/** Barre un perfil (puntos [a la derecha, arriba] desde el centro del canal, con su normal) a lo largo del recorrido. */
function barre(o, s0, s1, perfil, { paso = 2.5, tono, de, tapas = [true, true], cerrado = false, emite = 0 }) {
  const n = Math.max(1, Math.ceil((s1 - s0) / paso)), k = perfil.length, b = o.p.length / 3, col = new THREE.Color(); for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * i / n, m = marco(s); col.set(tono(s)); for (const [x, y, nx, ny] of perfil) { const q = m.c.clone().addScaledVector(m.l, x).addScaledVector(m.u, y), w = V().addScaledVector(m.l, nx).addScaledVector(m.u, ny); o.p.push(q.x, q.y, q.z); o.n.push(w.x, w.y, w.z); o.c.push(col.r, col.g, col.b, emite); o.d.push(de); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < k - 1; j++) { const a = b + i * k + j, c = a + k; o.i.push(a, a + 1, c, a + 1, c + 1, c); }
  if (cerrado) return; for (const [e, i] of [[0, 0], [1, n]]) { if (!tapas[e]) continue; const q = b + i * k, d = o.p.length / 3, m = marco(e ? s1 : s0); for (let j = 0; j < k; j++) { o.p.push(...o.p.slice((q + j) * 3, (q + j) * 3 + 3)); o.n.push(...m.t.clone().multiplyScalar(e ? 1 : -1).toArray()); o.c.push(...o.c.slice((q + j) * 4, (q + j) * 4 + 4)); o.d.push(de); } for (let j = 0; j < k / 2 - 1; j++) { const a = d + j, z = d + k - 1 - j; if (e) o.i.push(a, a + 1, z, a + 1, z - 1, z); else o.i.push(a, z, a + 1, a + 1, z, z - 1); } }
}
/** Perfil del canal: por dentro, el labio y por fuera. */
function canal(R = HUECO, g = 0.55, a = LABIO, n = 12) { const f = []; for (let i = 0; i <= n; i++) { const q = -a + 2 * a * i / n; f.push([R * Math.sin(q), -R * Math.cos(q), -Math.sin(q), Math.cos(q)]); } const o = f.map(([, , nx, ny], i) => { const q = -a + 2 * a * i / n; return [(R + g) * Math.sin(q), -(R + g) * Math.cos(q), -nx, -ny]; }).reverse(); return [...f, ...o]; }
/** La pared del embudo por donde la canica pasa a r metros del centro. */
const pared = (E, r) => { const h = 0.05, m = (hondo(E, r + h) - hondo(E, r - h)) / (2 * h), k = Math.hypot(m, 1); return [r + RADIO * m / k, hondo(E, r) - RADIO / k]; };
const redondo = (R, dentro, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const q = -i / n * Math.PI * 2; const s = dentro ? -1 : 1; return [R * Math.sin(-q), -R * Math.cos(q), s * Math.sin(-q), -s * Math.cos(q)]; });

export class Riel {
  constructor() {
    this.grupo = new THREE.Group(); this.grupo.name = 'riel'; const mat = solido(); this.patas = []; const anade = (o, m, n) => { if (o.i.length) this.grupo.add(o.malla(m, n)); };
    PIEZAS.forEach((q, i) => {
      const o = new Obra(), luego = PIEZAS[i + 1]?.tipo;
      let s1 = q.s1; if (luego === 'embudo') s1 += CUELGA[PIEZAS[i + 1].s0 > 1000 ? 1 : 0]; if (q.tipo === 'madera' && i) s1 = Math.min(s1, q.s1 - 8);
      const trozos = Math.max(1, Math.round((s1 - q.s0) / 24)), a = (s1 - q.s0) / trozos;
      const tira = (tono, de) => { for (let j = 0; j < trozos; j++) barre(o, q.s0 + a * j + 0.10, q.s0 + a * (j + 1) - 0.10, canal(), { tono: (s) => tono(s, j), de }); };
      if (q.tipo === 'madera') tira((s, j) => [MIEL, 0xe0b070, 0xcf9450][j % 3], DE.maderaZ);
      if (q.tipo === 'plastico') tira((s, j) => (i < 4 ? [ROJO, AMAR] : [AZUL, ROJO, AMAR, VERDE])[j % (i < 4 ? 2 : 4)], DE.plastico);
      if (q.tipo === 'metal') tira(() => 0xc9ccd0, DE.metal);
      if (q.tipo === 'carton') { tira(() => 0xc29a6a, DE.carton); const R = 9, s0 = q.s0 + 8, e = q.s1 - 6; for (const [r, dentro] of [[R, true], [R + 0.5, false]]) barre(o, s0, e, redondo(r, dentro).map(([x, y, nx, ny]) => [x, y + R - HUECO - 0.9, nx, ny]), { tono: (s) => (dentro ? 0xb98f5e : 0xc9a274), de: DE.carton, cerrado: true }); for (const s of [s0, e]) this.#aro(o, s, R + 0.25, 0.42, R - HUECO - 0.9, 0xd8b88a, DE.carton); }
      if (q.tipo === 'manguera') { tira(() => 0x3f9fb8, DE.plastico); for (let s = q.s0 + 3; s < s1; s += 9) this.#aro(o, s, HUECO + 0.32, 0.26, 0, 0x8fd6df, DE.plastico); for (const k of [-0.75, 0, 0.75]) { const x = Math.sin(k) * (HUECO + 0.32), y = Math.cos(k) * (HUECO + 0.32); barre(o, q.s0, s1, redondo(0.14, false, 5).map(([a, b, c, e]) => [a + x, b + y, c, e]), { tono: () => 0x8fd6df, de: DE.plastico, cerrado: true, paso: 4 }); } }
      if (q.tipo === 'cano') { const metal = i > 6, E = EMBUDOS[metal ? 1 : 0], hondura = (c) => (s) => new THREE.Color(c).multiplyScalar(0.16 + 0.84 * Math.max(0, 1 - (q.s1 - s) / 24) ** 1.6); this.#garganta(o, E, q.s0, metal ? 0xb9bdc2 : 0xe85a34, metal ? DE.metal : DE.plastico, hondura); for (const [r, dentro] of [[3.9, true], [4.25, false]]) barre(o, q.s0 + GARGANTA, q.s1 + 1, redondo(r, dentro).map(([x, y, nx, ny]) => [x, y + 3.9 - HUECO, nx, ny]), { tono: dentro ? hondura(metal ? 0xb9bdc2 : 0xe85a34) : () => (metal ? 0xb9bdc2 : 0xe85a34), de: metal ? DE.metal : DE.plastico, cerrado: true, paso: 1.5 }); this.#aro(o, q.s1 + 1, 4.08, 0.34, 3.9 - HUECO, metal ? 0xd5d8dc : 0xf0b428, metal ? DE.metal : DE.plastico); }
      if (q.tipo === 'xilofono') { barre(o, q.s0, s1, canal(HUECO + 0.55, 0.5, LABIO * 0.98), { tono: () => 0xa9713c, de: DE.maderaZ }); this.#laminas(); }
      anade(o, mat, q.tipo); if (!['aire', 'embudo', 'cano', 'alfombra'].includes(q.tipo)) for (let j = 0; j < trozos; j += q.tipo === 'xilofono' ? 2 : 1) this.patas.push(q.s0 + a * (j + 0.5));
    });
    EMBUDOS.forEach((E, i) => this.#embudo(E, i, mat)); this.#postes(mat);
  }
  #aro(o, s, R, r, alza, color, de) { const m = marco(s), M = new THREE.Matrix4().makeBasis(m.l, m.u, m.t.clone().negate()), e = new THREE.Euler().setFromRotationMatrix(M); o.aro(R, r, { en: m.c.clone().addScaledVector(m.u, alza).toArray(), giro: [e.x, e.y, e.z], color, de }, 7, 30); }
  /** La boca del embudo: un círculo tumbado que se va volviendo el tubo por el que se cae. Por dentro se oscurece. */
  #garganta(o, E, s0, color, de, hondura) {
    const [r0, y0] = pared(E, E.a - 0.2), n = 28, filas = 14, c = new THREE.Color(), claro = new THREE.Color(color); for (const dentro of [true, false]) {
      const b = o.p.length / 3; for (let i = 0; i <= filas; i++) {
        const f = i / filas, k = f * f * (3 - 2 * f), s = s0 + GARGANTA * f, m = marco(s), g = dentro ? 0 : 0.4, R = 3.9 + g * 0.875, eje = m.c.clone().addScaledVector(m.u, 3.9 - HUECO), centro = V(E.x, y0 - g, E.z).lerp(eje, k); if (dentro) c.copy(claro).lerp(hondura(color)(s0), Math.min(1, f * 5)); else c.copy(claro);
        for (let j = 0; j <= n; j++) { const q = j / n * Math.PI * 2, x = Math.sin(q), y = Math.cos(q), p = V(E.x + (r0 + g) * x, y0 - g, E.z + (r0 + g) * y).lerp(eje.clone().addScaledVector(m.l, R * x).addScaledVector(m.u, -R * y), k), w = p.clone().sub(centro).normalize().multiplyScalar(dentro ? -1 : 1); o.p.push(p.x, p.y, p.z); o.n.push(w.x, w.y, w.z); o.c.push(c.r, c.g, c.b, 0); o.d.push(de); } }
      for (let i = 0; i < filas; i++) for (let j = 0; j < n; j++) { const a = b + i * (n + 1) + j, d = a + n + 1; if (dentro) o.i.push(a, a + 1, d, a + 1, d + 1, d); else o.i.push(a, d, a + 1, a + 1, d, d + 1); } }
  }
  /** Una lámina por nota, del color de su nota. La que se pisa se enciende. */
  #laminas() {
    const o = new Obra(), cual = []; LAMINAS.forEach((L, i) => { const q = o.p.length / 3; barre(o, L.s - 1.7, L.s + 1.7, canal(HUECO, 0.4, LABIO * 0.9), { tono: () => ARCO[[0, 0, 1, 1, 2, 3, 3, 5][L.n]], de: DE.plastico, paso: 1.7 }); for (let k = q; k < o.p.length / 3; k++) cual.push(i); });
    const g = o.geometria(); g.setAttribute('aCual', new THREE.Float32BufferAttribute(cual, 1)); this.uDa = { value: LAMINAS.map(() => -99) }; const n = LAMINAS.length;
    const m = new THREE.Mesh(g, solido({ propios: { uDa: this.uDa }, cabeza: `attribute float aCual; uniform float uDa[${n}]; varying float vDa;`, antes: 'vDa = exp(-max(uT - uDa[int(aCual + 0.5)], 0.0) * 2.2); p.y += -0.10 * vDa * cos((uT - uDa[int(aCual + 0.5)]) * 60.0);', cabezaF: 'varying float vDa;', suma: 'luz += vec3(1.5, 1.4, 1.2) * vDa;' })); m.name = 'laminas'; this.grupo.add(m);
  }
  toca(i, t) { this.uDa.value[i] = t; }
  apaga() { this.uDa.value.fill(-99); }
  #embudo(E, i, mat) {
    const o = new Obra(), color = i ? 0xc3c7cc : 0xe85a34, de = i ? DE.metal : DE.plastico, f = [], N = 40, lado = (r) => pared(E, r);
    for (let j = 0; j <= N; j++) { const r = E.a - 0.2 + (E.R + 2.6 - E.a) * (j / N); f.push(lado(r)); } const g = 0.45, fuera = f.map(([r, y]) => [r + 0.1, y - g]), [R, Y] = f.at(-1);
    o.torno(fuera, { en: [E.x, 0, E.z], color, de }, 72); // por fuera
    { const L = new THREE.LatheGeometry(f.map((p) => new THREE.Vector2(...p)), 96), q = L.index.array, nn = L.attributes.normal; for (let k = 0; k < q.length; k += 3) { const t = q[k]; q[k] = q[k + 1]; q[k + 1] = t; } for (let k = 0; k < nn.count; k++) nn.setXYZ(k, -nn.getX(k), -nn.getY(k), -nn.getZ(k)); o.pon(L, { en: [E.x, 0, E.z], color, de: i ? DE.gajosB : DE.gajosA }); } // por dentro
    o.aro(R + 0.15, 0.7, { en: [E.x, Y - 0.1, E.z], giro: [Math.PI / 2, 0, 0], color: i ? 0xdfe2e6 : AMAR, de }, 8, 72);
    const suelo = i ? 0 : 280, pata = i ? 0xb98a52 : AZUL, dm = i ? DE.maderaY : DE.plastico; for (const a of [2.14, 0.14, -1.86]) { const x = Math.cos(a), z = Math.sin(a); o.barra([E.x + x * (R + 1.2), Y - 0.3, E.z + z * (R + 1.2)], [E.x + x * (R + 7), suelo - 0.5, E.z + z * (R + 7)], i ? 1.5 : 1.1, { color: pata, de: dm }, 14); o.bola(i ? 2.6 : 2, { en: [E.x + x * (R + 1.2), Y + 0.2, E.z + z * (R + 1.2)], color: pata, de: dm }); }
    this.grupo.add(o.malla(mat, 'embudo'));
  }
  /** Los postes: varillas de madera hasta lo que haya debajo. */
  #postes(mat) {
    const o = new Obra(), escalon = (z) => 280 - 20 * Math.max(0, Math.min(14, Math.ceil((-650 - z) / 28))); this.apoyos = [];
    this.patas.forEach((s, i) => { if (s < 26 || (s < 110 && i % 2)) return; const m = marco(s, true); const A = HUECO + 1.75; for (const l of [-1, 1]) {
      const b = m.c.clone().addScaledVector(m.l, l * A * Math.sin(LABIO * 0.8)).addScaledVector(m.u, -A * Math.cos(LABIO * 0.8)), x = b.x, z = b.z; let y = z > -650 ? 280 : z > -1042 ? escalon(z) : 0; for (const n of [NIVELES[1], NIVELES[3]]) if (x > n.x0 && x < n.x1 && z > n.z0 && z < n.z1) y = n.y; const h = b.y - y; if (h < 1.2) continue;
      const r = h > 40 ? 0.85 : 0.6, c = [ROJO, AZUL, AMAR, VERDE][i % 4]; o.barra([x, y - 0.4, z], [x, b.y, z], r, { color: 0xd2a468, de: DE.maderaY }, 10); o.bola(r * 1.9, { en: [x, b.y - 0.2, z], color: c, de: DE.plastico }, 12); o.tubo(r * 2.4, r * 2.8, 0.9, { en: [x, y + 0.40, z], color: c, de: DE.plastico }, 14); this.apoyos.push([x, z, y, h, r]); } });
    this.grupo.add(o.malla(mat, 'postes'));
  }
}
