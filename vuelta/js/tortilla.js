// La tortilla en 3D, sacada cada cuadro del corte de la física: cada columna del corte es un aro (un rectángulo de esquinas redondas,
// tan ancho como la cuerda del círculo en ese punto), y los aros seguidos se cosen en piel. Los trozos se cierran por sus puntas:
// redondos por el borde de la tortilla y planos, con lo de dentro a la vista, por donde se ha partido.
import * as T from 'three';
import { NC, NR, RP } from './fisica.js';
const { sin, cos, PI, min, max, hypot, sqrt } = Math;
const L = 20, MAXV = NC * L + 2 * NC * (2 * L + 1) + 8, MAXI = (NC - 1) * L * 6 + 2 * NC * L * 15;
const lienzo = (w, f, color = true) => { const c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w); const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
let semilla = 11; const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

export class TortillaMalla {
  constructor(M) {
    this.M = M; const g = this.g = new T.BufferGeometry();
    this.pos = new Float32Array(MAXV * 3); this.col = new Float32Array(MAXV * 3); this.uv = new Float32Array(MAXV * 2); this.idx = new Uint16Array(MAXI);
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(this.col, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(this.uv, 2).setUsage(T.DynamicDrawUsage)); g.setIndex(new T.BufferAttribute(this.idx, 1).setUsage(T.DynamicDrawUsage));
    // la piel: dorada por donde ha estado en el fuego, con sus manchas tostadas y el bulto de las patatas
    const manchas = lienzo(512, (c, w) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); for (let k = 0; k < 900; k++) { const x = az() * w, y = az() * w, r = 2 + az() ** 2 * 26, o = .04 + az() * .16; c.fillStyle = `rgba(${110 + az() * 40 | 0},${55 + az() * 30 | 0},${15 + az() * 10 | 0},${o})`; c.beginPath(); c.ellipse(x, y, r, r * (.5 + az() * .5), az() * 3, 0, 7); c.fill(); } for (let k = 0; k < 140; k++) { c.fillStyle = `rgba(70,32,8,${.1 + az() * .25})`; c.beginPath(); c.arc(az() * w, az() * w, 1 + az() * 3, 0, 7); c.fill(); } });
    const bultos = lienzo(256, (c, w) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, w); for (let k = 0; k < 120; k++) { const x = az() * w, y = az() * w, r = 6 + az() * 16, d = c.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, 'rgba(255,255,255,.5)'); d.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = d; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } for (let k = 0; k < 400; k++) { c.fillStyle = `rgba(0,0,0,${.1 + az() * .2})`; c.beginPath(); c.arc(az() * w, az() * w, 1 + az() * 2.5, 0, 7); c.fill(); } }, false);
    this.piel = new T.MeshPhysicalMaterial({ vertexColors: true, map: manchas, bumpMap: bultos, bumpScale: 2.2, roughness: .5, clearcoat: .35, clearcoatRoughness: .5 });
    // por dentro: el huevo, más o menos cuajado, y las patatas en láminas
    const jugosa = 1 - M.cuaje;
    const dentro = lienzo(256, (c, w) => { c.fillStyle = jugosa > .6 ? '#f6d460' : '#f3dc8e'; c.fillRect(0, 0, w, w); for (let k = 0; k < 70; k++) { const x = az() * w, y = az() * w; c.save(); c.translate(x, y); c.rotate(az() * PI); c.fillStyle = `hsl(48 ${55 + az() * 20}% ${82 + az() * 8}%)`; c.beginPath(); c.ellipse(0, 0, 10 + az() * 18, 3 + az() * 5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(190,150,60,.35)'; c.lineWidth = 1.5; c.stroke(); c.restore(); } if (jugosa > .3) for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(250,200,40,${.25 * jugosa})`; c.beginPath(); c.arc(az() * w, az() * w, 4 + az() * 12, 0, 7); c.fill(); } });
    this.corte = new T.MeshPhysicalMaterial({ map: dentro, roughness: .55 - .35 * jugosa, clearcoat: .6 * jugosa, clearcoatRoughness: .2 });
    this.o = new T.Mesh(g, [this.piel, this.corte]); this.o.castShadow = this.o.receiveShadow = true; this.o.frustumCulled = false;
    this.frito = new T.Color(); this.crudo = new T.Color(jugosa > .6 ? '#f1cf62' : '#ecd07c'); this.oro = new T.Color('#cf8f33'); this.negro = new T.Color('#2a170b');
    this.c = new Float64Array(NC * 9); // por columna: centro x, y, dirección del grueso dx, dy, medio grueso, media cuerda, radio de la esquina, u
  }
  // pon la forma de la tortilla de la física. tostado: lo quemada que está por abajo, de 0 a 1
  pon(t, tostado = 0) {
    const { x } = t, C = this.c; this.frito.copy(this.oro).lerp(this.negro, min(1, tostado) ** 1.4);
    for (let i = 0; i < NC; i++) { const b = i * NR * 2, a = (i * NR + NR - 1) * 2, m = b + 2, dx = x[a] - x[b], dy = x[a + 1] - x[b + 1], l = hypot(dx, dy) || 1e-6, h = l / 2 + RP * .85, half = t.cuerda[i] / 2, o = i * 9;
      C[o] = (x[a] + x[b]) / 4 + x[m] / 2; C[o + 1] = (x[a + 1] + x[b + 1]) / 4 + x[m + 1] / 2; C[o + 2] = dx / l; C[o + 3] = dy / l; C[o + 4] = h; C[o + 5] = half; C[o + 6] = min(h, half) * .96; C[o + 7] = t.u[i]; }
    // tiras de columnas seguidas del mismo trozo, sin lo que se ha comido el perro
    const tiras = []; let i0 = -1; for (let i = 0; i <= NC; i++) { const vale = i < NC && !t.comida[i]; if (vale && i0 < 0) i0 = i; const corta = i == NC || !vale || (i < NC - 1 && t.piezas[i + 1] != t.piezas[i]); if (i0 >= 0 && (corta || i == NC - 1)) { tiras.push([i0, i]); i0 = -1; } if (!vale) i0 = -1; }
    this.nv = 0; this.ni = 0; const piel = [], corte = [];
    for (const [a, b] of tiras) {
      const aros = []; for (let i = a; i <= b; i++) aros.push(this.aro(i, 0, 1, 1));
      for (let k = 0; k < aros.length - 1; k++) this.cose(aros[k], aros[k + 1], piel);
      for (const lado of [-1, 1]) {
        const e = lado < 0 ? a : b, o = e * 9, n = lado < 0 ? a + 1 : b - 1; let tx, ty;
        if (b > a) { tx = C[o] - C[n * 9]; ty = C[o + 1] - C[n * 9 + 1]; const l = hypot(tx, ty) || 1; tx /= l; ty /= l; } else { tx = C[o + 3] * lado; ty = -C[o + 2] * lado; }
        const borde = lado < 0 ? e == 0 : e == NC - 1, ext = borde ? max(.004, t.R - Math.abs(C[o + 7])) + .003 : b > a ? .0018 : .0035, dentro = lado < 0 ? aros[0] : aros.at(-1);
        if (borde) { // el canto redondo de la tortilla
          const r1 = this.aro(e, ext * .55 * lado, .78, .86, tx, ty), r2 = this.aro(e, ext * .92 * lado, .4, .52, tx, ty), p = this.punto(C[o] + tx * ext, C[o + 1] + ty * ext, 0, 0, C[o + 7] + lado * ext, .5);
          if (lado > 0) { this.cose(dentro, r1, piel); this.cose(r1, r2, piel); for (let k = 0; k < L; k++) piel.push(r2 + k, r2 + (k + 1) % L, p); }
          else { this.cose(r1, dentro, piel); this.cose(r2, r1, piel); for (let k = 0; k < L; k++) piel.push(p, r2 + (k + 1) % L, r2 + k); }
        } else { // por donde se ha partido: un poco de piel y la cara de dentro
          const r1 = this.aro(e, ext * lado, .97, .97, tx, ty), r2 = this.aro(e, ext * lado, .97, .97, tx, ty, true), p = this.punto(C[o] + tx * ext + C[o + 2] * C[o + 4] * .15, C[o + 1] + ty * ext + C[o + 3] * C[o + 4] * .15, 0, 0, null, .5); this.uv[p * 2] = .5;
          if (lado > 0) { this.cose(dentro, r1, piel); for (let k = 0; k < L; k++) corte.push(r2 + k, r2 + (k + 1) % L, p); } else { this.cose(r1, dentro, piel); for (let k = 0; k < L; k++) corte.push(p, r2 + (k + 1) % L, r2 + k); }
        }
      }
    }
    const I = this.idx; I.set(piel, 0); I.set(corte, piel.length); const g = this.g; g.clearGroups(); g.addGroup(0, piel.length, 0); g.addGroup(piel.length, corte.length, 1); g.setDrawRange(0, piel.length + corte.length);
    for (const n of ['position', 'color', 'uv']) { const A = g.attributes[n]; A.needsUpdate = true; A.clearUpdateRanges?.(); A.addUpdateRange?.(0, this.nv * A.itemSize); }
    g.index.needsUpdate = true; g.index.clearUpdateRanges?.(); g.index.addUpdateRange?.(0, piel.length + corte.length); g.computeVertexNormals(); g.computeBoundingSphere();
  }
  punto(px, py, pz, cy, u, v) { const k = this.nv++, P = this.pos, Q = this.col, U = this.uv, R2 = 2 * this.M.R; P[k * 3] = px; P[k * 3 + 1] = py; P[k * 3 + 2] = pz; const s = min(1, max(0, (cy + .25) / .9)), f = s * s * (3 - 2 * s), c = this._c ??= new T.Color(); c.copy(this.frito).lerp(this.crudo, f); Q[k * 3] = c.r; Q[k * 3 + 1] = c.g; Q[k * 3 + 2] = c.b; U[k * 2] = typeof u == 'number' ? u / R2 + .5 : 0; U[k * 2 + 1] = v; return k; }
  // un aro de L puntos alrededor de la columna i, corrido d por la tira y encogido (sz de ancho, sy de grueso). cara: para la cara del corte
  aro(i, d, sz, sy, tx = 0, ty = 0, cara = false) {
    const C = this.c, o = i * 9, cx = C[o] + tx * d, cy0 = C[o + 1] + ty * d, ux = C[o + 2], uy = C[o + 3], h = C[o + 4] * sy, half = C[o + 5] * sz, rr = min(C[o + 6] * min(sy, sz), half, h), a = half - rr, dome = h * .1, k0 = this.nv, R2 = 2 * this.M.R;
    for (let k = 0; k < L; k++) {
      let z, y; if (k < 7) { const f = PI / 2 - PI * k / 6; z = a + rr * cos(f); y = h * sin(f); }
      else if (k < 10) { z = a * (.5 - (k - 7) * .5); y = -h; } else if (k < 17) { const f = -PI / 2 - PI * (k - 10) / 6; z = -a + rr * cos(f); y = h * sin(f); } else { z = a * (-.5 + (k - 17) * .5); y = h; }
      if (y > 0) y += dome * (1 - (z / max(1e-6, half)) ** 2) * y / h; // la cara de arriba, algo abombada
      const px = cx + ux * y, py = cy0 + uy * y;
      if (cara) this.punto(px, py, z, 0, null, 0), this.uv.set([.5 + z / R2 * 1.4, .5 + y / R2 * 3], (this.nv - 1) * 2);
      else this.punto(px, py, z, y / (C[o + 4] || 1), C[o + 7] + d, z / R2 + .5);
    }
    return k0;
  }
  cose(a, b, I) { for (let k = 0; k < L; k++) { const k1 = (k + 1) % L; I.push(a + k, a + k1, b + k1, a + k, b + k1, b + k); } }
}
