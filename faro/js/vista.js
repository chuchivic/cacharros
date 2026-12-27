// Qué puede verse desde donde están los ojos. Lo de dentro se dibuja si cae en la vista; lo de fuera, sólo si además se ve por el hueco de alguna ventana.
// Es prudente: ante la duda, se dibuja. La imagen sale idéntica con y sin recorte (pruebas/recorte.mjs lo comprueba).
// Lo que se recorta son Tramos: una geometría repartida en trozos, cada uno con su casco: { puntos: x, y, z de los vértices de un casco que lo contiene, dentro: es de la sala, asomado: sólo se ve sacando la cabeza }. Si el casco
// es un prisma de pie lleva también su planta (base: x, z...; lo, hi: de qué altura a cuál): entonces se recorta de verdad contra el hueco, y no sobra casi nada.
import * as THREE from 'three';
import { SALA, MUROS, VENTANAS } from './sala.js';

const HUECOS = VENTANAS.map((v) => { const k = MUROS.find((m) => m.nombre === v.muro), P = (u, y, f) => new THREE.Vector3(k.p[0] + k.U[0] * u - k.n[0] * f, y, k.p[2] + k.U[2] * u - k.n[2] * f); return [0, SALA.muro].map((f) => [P(v.u[0], v.v[0], f), P(v.u[1], v.v[0], f), P(v.u[1], v.v[1], f), P(v.u[0], v.v[1], f)]).map((q) => Object.assign(q, { n: k.n })); }); // de cada ventana, su contorno en la cara de dentro del muro y en la de fuera
const FUERA = MUROS.map((k) => ({ n: k.n, d: k.n[0] * (k.p[0] - k.n[0] * SALA.muro) + k.n[2] * (k.p[2] - k.n[2] * SALA.muro) })), JUSTO = 0.02;
const a = new THREE.Vector3(), b = new THREE.Vector3(), mundo = new THREE.Matrix4(), m4 = new THREE.Matrix4(), m4b = new THREE.Matrix4();

/** Todos los puntos quedan al otro lado del plano (x, y, z, d), que empieza en P[o]. */
function aparta(P, o, puntos) { const x = P[o], y = P[o + 1], z = P[o + 2], d = P[o + 3] + 0.01; for (let i = 0; i < puntos.length; i += 3) if (x * puntos[i] + y * puntos[i + 1] + z * puntos[i + 2] + d > 0) return false; return true; }

const TOPE = 64; let P = new Float64Array(TOPE), Q = new Float64Array(TOPE);
/** Los n / 2 puntos que hay en P, con cualquier altura de lo a hi, quedan al otro lado del plano. */
function fuera(L, o, n, lo, hi) { const x = L[o], z = L[o + 2], d = L[o + 3] + 0.01 + Math.max(L[o + 1] * lo, L[o + 1] * hi); for (let i = 0; i < n; i += 2) if (x * P[i] + z * P[i + 1] + d > 0) return false; return true; }
/** Lo que queda de un prisma tras cortarlo por los costados del hueco, ¿asoma por él y cae en la vista? */
function cabe({ base, lo, hi }, h, vista) {
  let n = base.length; for (let i = 0; i < n; i++) P[i] = base[i];
  for (let o = 0; o < h.n * 4 && n; o += 4) { const x = h.planos[o], y = h.planos[o + 1], z = h.planos[o + 2], d = h.planos[o + 3] + 0.01; if (Math.abs(y) > 1e-4) continue; // los de arriba y abajo, luego
    let m = 0; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, a = x * P[i] + z * P[i + 1] + d, b = x * P[j] + z * P[j + 1] + d; if (a >= 0) { Q[m++] = P[i]; Q[m++] = P[i + 1]; } if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); Q[m++] = P[i] + (P[j] - P[i]) * t; Q[m++] = P[i + 1] + (P[j + 1] - P[i + 1]) * t; } } const w = P; P = Q; Q = w; n = m; }
  if (!n) return false;
  for (let o = 0; o < h.n * 4; o += 4) if (Math.abs(h.planos[o + 1]) > 1e-4 && fuera(h.planos, o, n, lo, hi)) return false; for (let o = 0; o < 20; o += 4) if (fuera(vista, o, n, lo, hi)) return false; return true;
}

class Ojo {
  constructor() { this.p = new THREE.Vector3(); this.f = new THREE.Frustum(); this.vista = new Float64Array(20); this.huecos = HUECOS.map(() => ({ hay: false, n: 0, planos: new Float64Array(36) })); this.asomado = false; }
  /** m: matriz del ojo en el mundo; proy: su proyección. */
  pon(m, proy) {
    const p = this.p.setFromMatrixPosition(m); this.f.setFromProjectionMatrix(m4.copy(m).invert().premultiply(proy)); [0, 1, 2, 3, 5].forEach((k, i) => { const { normal: n, constant: d } = this.f.planes[k]; this.vista[i * 4] = n.x; this.vista[i * 4 + 1] = n.y; this.vista[i * 4 + 2] = n.z; this.vista[i * 4 + 3] = d; });
    this.asomado = false; for (const { n, d } of FUERA) if (n[0] * p.x + n[2] * p.z - d < JUSTO) this.asomado = true; if (this.asomado) return;
    HUECOS.forEach((caras, k) => {
      const h = this.huecos[k]; h.n = 0; h.hay = false;
      for (const q of caras) { // los cuatro planos que pasan por el ojo y por cada canto del hueco
        const [q0, q1, q2, q3] = q; if (q.n[0] * (p.x - q0.x) + q.n[2] * (p.z - q0.z) < JUSTO) continue; // con la cabeza metida en el grueso del muro, su cara de dentro ya no tapa nada
        const mx = (q0.x + q2.x) / 2 - p.x, my = (q0.y + q2.y) / 2 - p.y, mz = (q0.z + q2.z) / 2 - p.z;
        for (const [u, v] of [[q0, q1], [q1, q2], [q2, q3], [q3, q0]]) { a.subVectors(u, p).cross(b.subVectors(v, p)).normalize(); if (a.x * mx + a.y * my + a.z * mz < 0) a.negate(); const o = 4 * h.n++; h.planos[o] = a.x; h.planos[o + 1] = a.y; h.planos[o + 2] = a.z; h.planos[o + 3] = -a.dot(p); }
      }
      { const [q] = caras[1], o = 4 * h.n++, n = caras[1].n; h.planos[o] = -n[0]; h.planos[o + 1] = 0; h.planos[o + 2] = -n[2]; h.planos[o + 3] = n[0] * q.x + n[2] * q.z; } // y al otro lado del muro
      h.hay = true; for (let i = 0; i < 20 && h.hay; i += 4) if (caras.every((q) => q.every((v) => this.vista[i] * v.x + this.vista[i + 1] * v.y + this.vista[i + 2] * v.z + this.vista[i + 3] < -0.01))) h.hay = false; // el hueco mismo está fuera de la vista
    });
  }
  ve(casco) {
    const { puntos, dentro, asomado } = casco;
    for (let i = 0; i < 20; i += 4) if (aparta(this.vista, i, puntos)) return false; if (dentro || this.asomado) return true; if (asomado) return false;
    for (const h of this.huecos) { if (!h.hay) continue; let pasa = true; for (let i = 0; i < h.n * 4 && pasa; i += 4) if (aparta(h.planos, i, puntos)) pasa = false; if (pasa && (!casco.base || cabe(casco, h, this.vista))) return true; } return false;
  }
}

export class Vista {
  constructor() { this.ojos = [new Ojo(), new Ojo()]; this.n = 0; this.mallas = []; this.activa = true; }
  /** Busca en la escena lo que se puede recortar. */
  apunta(escena) { this.mallas.length = 0; escena.traverse((o) => { if (o.isTramos) this.mallas.push(o); }); }
  /** Sin gafas: un ojo, el de la cámara. */
  camara(cam) { cam.updateWorldMatrix(true, false); this.n = 1; this.ojos[0].pon(cam.matrixWorld, cam.projectionMatrix); }
  /** Con gafas: las vistas que da WebXR en este fotograma, dentro de `rig`. */
  gafas(vistas, rig) { this.n = Math.min(2, vistas?.length ?? 0); rig.updateWorldMatrix(true, false); for (let i = 0; i < this.n; i++) { this.ojos[i].pon(mundo.fromArray(vistas[i].transform.matrix).premultiply(rig.matrixWorld), m4b.fromArray(vistas[i].projectionMatrix)); } }
  recorta() { for (const m of this.mallas) m.reparte(this.activa && this.n ? this : null); }
  ve(casco) { for (let i = 0; i < this.n; i++) if (this.ojos[i].ve(casco)) return true; return false; }
}

/** Las ocho esquinas de la caja que contiene a los vértices que usa un índice. */
export function caja(pos, ind) { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const i of ind) for (let k = 0; k < 3; k++) { const x = pos[i * 3 + k]; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; } const r = []; for (let i = 0; i < 8; i++) r.push(i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]); return new Float32Array(r); }

/** El casco de una caja como prisma. */
export const prisma = (p) => ({ puntos: p, base: new Float32Array([p[0], p[2], p[21], p[2], p[21], p[23], p[0], p[23]]), lo: p[1], hi: p[22] });

/** Una geometría en trozos seguidos dentro de su índice. Los que se ven y van seguidos salen en una sola llamada. trozos: [{ ini, n, casco }]. */
export class Tramos extends THREE.Group {
  constructor(g, material, trozos, { orden = 0, nombre = '', max = 8 } = {}) {
    super(); this.isTramos = true; this.name = nombre; this.trozos = trozos;
    for (let i = 0; i < Math.min(max, Math.ceil(trozos.length / 2)); i++) { const h = new THREE.BufferGeometry(); for (const [n, at] of Object.entries(g.attributes)) h.setAttribute(n, at); h.setIndex(g.index); h.boundingSphere = g.boundingSphere; const m = new THREE.Mesh(h, material); m.frustumCulled = false; m.renderOrder = orden; m.name = nombre; this.add(m); }
  }
  /** vista: a quién preguntar qué se ve; sin ella, todo. */
  reparte(vista) {
    const M = this.children, T = this.trozos; let k = 0, ini = -1, fin = 0;
    for (let i = 0; i <= T.length; i++) {
      const ve = i < T.length && (!vista || vista.ve(T[i].casco)); if (ve && ini < 0) ini = T[i].ini; if (ve) fin = T[i].ini + T[i].n;
      if (!ve && ini >= 0 && (k < M.length - 1 || i === T.length)) { M[k].geometry.setDrawRange(ini, fin - ini); M[k++].visible = true; ini = -1; } // si faltan mallas, la última se lleva todo lo que quede hasta el final
    }
    for (; k < M.length; k++) M[k].visible = false;
  }
}

/** Reordena los triángulos de una geometría por trozos. clave(x, y, z, i): a cuál va el que tiene ahí su centro (i: su primer vértice). casco(puntos, k): lo que se apunta en cada uno. */
export function trocea(g, material, clave, casco, op) {
  const pos = g.attributes.position.array, ind = g.index.array, T = new Map(); for (let i = 0; i < ind.length; i += 3) { const p = ind[i], q = ind[i + 1], r = ind[i + 2], m = (k) => (pos[p * 3 + k] + pos[q * 3 + k] + pos[r * 3 + k]) / 3, k = clave(m(0), m(1), m(2), p); let l = T.get(k); if (!l) T.set(k, l = []); l.push(p, q, r); }
  const junto = new ind.constructor(ind.length), trozos = []; let o = 0; for (const [k, l] of [...T].sort((x, y) => x[0] - y[0])) { junto.set(l, o); trozos.push({ ini: o, n: l.length, casco: casco(caja(pos, l), k) }); o += l.length; }
  g.setIndex(new THREE.BufferAttribute(junto, 1)); return new Tramos(g, material, trozos, op);
}
