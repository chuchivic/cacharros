// El pueblo: cajas encaladas en cuesta, la iglesia arriba y, en las azoteas, las parabólicas pintadas de diana.
import * as T from 'three';

const c = h => new T.Color(h);
const cal = ['#f7f7f2', '#fbf9f1', '#f1f5f8', '#f8f3ea'], zocalo = ['#2f62b8', '#c4532f', '#e0a526', '#2f62b8', '#7d8a94'], persianas = ['#1d7a58', '#2b62b5', '#a8482a', '#1d7a58', '#d79a1f'];

// Junta muchas piezas en una sola malla con color por vértice: el pueblo entero son un par de dibujados.
export class Junta {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); }
  pon(geo, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo; this.e.set(rx, ry, rz); this.m.compose(new T.Vector3(x, y, z), this.q.setFromEuler(this.e), new T.Vector3(sx, sy, sz));
    const nm = new T.Matrix3().getNormalMatrix(this.m), P = g.attributes.position, N = g.attributes.normal, v = new T.Vector3(), k = typeof color == 'function' ? null : c(color);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const q = k || c(color(v.x, v.y, v.z, (i / 3) | 0)); this.c.push(q.r, q.g, q.b);
      v.applyMatrix4(this.m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
    }
    return this;
  }
  caja(x, y, z, w, h, d, color, ry = 0) { return this.pon(CAJA, x, y, z, w, h, d, color, 0, ry); } // x,z al centro; y, la base
  malla(mat, sombra = true) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    const m = new T.Mesh(g, mat); m.castShadow = sombra; m.receiveShadow = true; return m;
  }
}
const CAJA = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), CIL = new T.CylinderGeometry(1, 1, 1, 14).translate(0, .5, 0), BOLA = new T.SphereGeometry(1, 16, 12), CONO = new T.ConeGeometry(1, 1, 4).translate(0, .5, 0), MATA = new T.IcosahedronGeometry(1, 1);
export const material = () => new T.MeshLambertMaterial({ vertexColors: true });

function lienzo(w, h, f) { const e = document.createElement('canvas'); e.width = w; e.height = h; f(e.getContext('2d'), w, h); const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- lo que se lanza ----------
export function cosa(tipo) {
  const J = new Junta(), S = new T.SphereGeometry(1, 28, 18);
  if (tipo == 'naranja') { J.pon(S, 0, 0, 0, 1, .96, 1, '#ff8412'); J.pon(CIL, 0, .93, 0, .09, .1, .09, '#5b6b22'); J.pon(BOLA, .24, 1.02, 0, .27, .05, .14, '#3f8a2d', 0, .3, .2); }
  if (tipo == 'balon') { const col = ['#ffffff', '#1f63c6', '#ffffff', '#e8332c', '#ffffff', '#f6be1a'], g = S.toNonIndexed(), P = g.attributes.position; J.pon(g, 0, 0, 0, 1, 1, 1, (x, y, z, t) => { let a = 0, b = 0; for (let i = 0; i < 3; i++) { a += P.getX(t * 3 + i); b += P.getZ(t * 3 + i); } return Math.abs(P.getY(t * 3)) > .96 ? '#fff' : col[Math.floor((Math.atan2(b, a) / 6.2832 + .5) * 5.999)]; }); }
  if (tipo == 'sandia') J.pon(new T.SphereGeometry(1, 48, 20), 0, 0, 0, 1, .92, 1.14, (x, y, z) => Math.sin(Math.atan2(x, y) * 9 + Math.sin(z * 9) * .5) > .15 ? '#2e7d32' : '#0f4423', 0, .5);
  if (tipo == 'cacerola') { J.pon(CIL, 0, -.6, 0, .92, 1, .92, '#d4262b'); J.pon(CIL, 0, .38, 0, .98, .08, .98, '#e9edf0'); J.pon(CIL, 0, .45, 0, .8, .1, .8, '#d4262b'); J.pon(BOLA, 0, .66, 0, .17, .15, .17, '#23272b'); for (const s of [-1, 1]) J.caja(s * 1.03, .08, 0, .34, .14, .5, '#23272b'); }
  return J.malla(material());
}

// ---------- la azotea de quien juega ----------
export const ESQUINAS = [[-.8, 1.5, -.42], [.8, 1.5, -.42], [-.8, .84, .5], [.8, .84, .5]];
export function azotea() {
  const g = new T.Group(), J = new Junta();
  J.caja(0, -.2, 2, 16, .2, 8, '#c9694a'); // baldosa
  for (let i = -8; i < 8; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) J.caja(i + .5, -.19, -1.4 + j, .97, .2, .97, '#bf5f42');
  J.caja(0, -9, -2, 16, 9.72, .34, '#f7f7f2'); J.caja(0, .72, -2, 16.1, .09, .5, '#c4532f');
  for (const [x, col] of [[-1.62, '#d8246d'], [1.55, '#e53a2b'], [2.7, '#d8246d'], [-3.1, '#e53a2b'], [-5, '#d8246d'], [4.6, '#e53a2b']]) {
    J.pon(CIL, x, .81, -2, .17, .3, .17, '#b9532f'); for (let k = 0; k < 9; k++) J.pon(MATA, x + Math.sin(k * 2.4) * .19, 1.2 + Math.cos(k * 1.7) * .1, -2 + Math.cos(k * 2.4) * .15, .12, .1, .12, k % 3 ? '#2f7d3b' : col);
  }
  for (const s of [-1, 1]) { // el tendedero: poste y travesaño inclinado
    J.pon(CIL, s * .92, 0, 0, .035, 1.24, .035, '#2f62b8'); J.pon(CIL, s * .92, 1.525, -.48, .03, 1.262, .03, '#2f62b8', 2.137);
    J.pon(BOLA, s * .92, 1.53, -.49, .045, .045, .045, '#2f62b8'); J.pon(BOLA, s * .92, .8, .55, .045, .045, .045, '#2f62b8');
  }
  g.add(J.malla(material())); return g;
}
export const tejido = () => { // sábana de rayas con su embozo bordado
  const t = lienzo(512, 512, (g, w, h) => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = i * w / 9 + 9; g.fillStyle = '#ffc21f'; g.fillRect(x, 0, 27, h); g.fillStyle = '#ff9b1a'; g.fillRect(x + 32, 0, 4, h); }
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, 58); g.fillStyle = '#d8246d'; for (let i = 0; i < 16; i++) { const x = (i + .5) * w / 16; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 6, 29 + Math.sin(k * 1.257) * 6, 4.4, 0, 7); g.fill(); } }
    g.strokeStyle = '#e8ddc6'; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); g.globalAlpha = .06; g.fillStyle = '#7a4a10'; for (let i = 0; i < w; i += 4) { g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); }
  }); return t;
};

// ---------- las casas ----------
const FILAS = [
  { z: -9, y: -.7, w: 3.5, xs: [-1.78, 1.78] }, { z: -14, y: 1.5, w: 3.4, xs: [-3.45, 0, 3.45] },
  { z: -19, y: 3.9, w: 4.2, xs: [-4.25, 0, 4.25] }, { z: -24.5, y: 6.6, w: 3.9, xs: [-5.9, -1.97, 1.97, 5.9] }];
export const VECINOS = 12;

// aire: cuántas parabólicas se mecen de lado a lado
export function pueblo(escena, azar, aire = 0) {
  const g = new T.Group(), J = new Junta(), M = { cajas: [], platos: [], botes: [], ventanas: [] }, casas = [], un = a => a[Math.floor(azar() * a.length)], entre = (a, b) => a + (b - a) * azar();
  const mat = material(), diana = lienzo(256, 256, (k, w) => { for (const [r, q] of [[1, '#f4f6f8'], [.93, '#e02f2a'], [.7, '#f8f8f5'], [.45, '#1f55b4'], [.2, '#ffd22e']]) { k.fillStyle = q; k.beginPath(); k.arc(w / 2, w / 2, r * w / 2, 0, 7); k.fill(); } });
  const mDiana = new T.MeshLambertMaterial({ map: diana }), mDorso = new T.MeshLambertMaterial({ color: '#aab4bd', side: T.BackSide }), gPlato = (() => { const q = new T.SphereGeometry(1.25, 28, 8, 0, Math.PI * 2, 0, .927), P = q.attributes.position, U = q.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 2 + .5, P.getZ(i) / 2 + .5); q.translate(0, -1.25, 0); q.scale(1, -.55, 1); q.rotateX(Math.PI / 2); q.computeVertexNormals(); return q; })();
  const mPalo = new T.MeshLambertMaterial({ color: '#8d99a3' }), lamas = lienzo(64, 128, (k, w, h) => { k.fillStyle = '#fff'; k.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) { k.fillStyle = 'rgba(0,20,40,.42)'; k.fillRect(0, y, w, 2.4); k.fillStyle = 'rgba(0,20,40,.12)'; k.fillRect(0, y + 6, w, 4); } });
  const gLama = new T.PlaneGeometry(1, 1).translate(0, -.5, 0);

  FILAS.forEach((F, f) => {
    const sig = FILAS[f + 1], fondo = sig ? F.z - sig.z : 5, plano = [];
    const medio = Math.max(...F.xs) + F.w / 2; for (let k = 0; k < 6; k++) { plano.push(medio + F.w * (k + .5), -medio - F.w * (k + .5)); }
    for (const x of [...F.xs, ...plano]) {
      const vive = F.xs.includes(x), dz = entre(-.35, .35), y = F.y + (vive ? entre(-.15, .2) : entre(-1.2, 1)), z1 = F.z + dz, z0 = F.z - fondo - .8, h = f ? 4.6 : 9, w = F.w - .02, col = un(cal), zo = un(zocalo);
      const casa = vive ? casas.length : -1;
      J.caja(x, y - h, (z0 + z1) / 2, w, h, z1 - z0, col); J.caja(x, y, z1 - .1, w, .07, .24, vive ? zo : col); // cornisa: tan baja que se rueda por encima
      for (const s of [-1, 1]) J.caja(x + s * (w / 2 - .06), y, (z0 + z1) / 2, .12, .34, z1 - z0, col);
      M.cajas.push({ a: [x - w / 2, y - h, z0], b: [x + w / 2, y, z1], casa });
      const lado = azar() < .5 ? -1 : 1, base = f ? FILAS[f - 1].y : -3.4;
      const vx = x + lado * entre(.5, .85) * (w / 2 - .75), vy = Math.max(base + 1.2, y - 1.12), vw = 1.12, vh = 1.2, pc = un(persianas);
      // hueco oscuro, marco y, encima, la persiana
      J.caja(vx, vy - vh / 2 - .1, z1, vw + .24, vh + .22, .05, zo); J.caja(vx, vy - vh / 2, z1 + .012, vw, vh, .05, '#26384f'); J.caja(vx, vy - vh / 2 - .13, z1 + .1, vw + .36, .09, .3, '#fffdf6');
      if (f == 0) { J.caja(vx, vy - 3.2, z1, .95, 1.75, .06, un(persianas)); J.caja(x, y - 7.4, z1, w, 1, .07, zo); }
      const per = new T.Mesh(gLama, new T.MeshLambertMaterial({ map: lamas, color: pc })); per.position.set(vx, vy + vh / 2, z1 + .075); per.scale.set(vw, vh, 1); per.receiveShadow = true; g.add(per);
      J.caja(vx, vy + vh / 2 - .02, z1 + .03, vw + .08, .17, .16, zo);
      if (!vive) { if (azar() < .5) mata(J, x - lado * w * .25, y - 1.2, z1 + .1, azar); continue; }
      const K = { x: vx, y: vy, z: z1 + .07, w: vw, h: vh, casa, per, abre: 0, quiere: 0, fila: f, centro: [x, y, z1 - 1] }; M.ventanas.push(K); casas.push(K);
      K.gente = vecino(casa, azar); K.gente.position.set(vx, vy - vh / 2, z1 + .04); K.gente.visible = false; g.add(K.gente);
      if (azar() < .45) mata(J, vx - lado * 1.35, vy - .5, z1 + .08, azar);
      // la parabólica, al lado contrario de la ventana
      const R = [.66, .74, .84, .95][f], px = x - lado * entre(.35, .7) * (w / 2 - R), py = y + R + .3, pz = z1 - entre(.7, 1.9), pl = new T.Group();
      pl.position.set(px, py, pz); const n = new T.Vector3(-px * .035, .3, 1).normalize(); pl.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
      const cara = new T.Mesh(gPlato, mDiana), dorso = new T.Mesh(gPlato, mDorso); cara.scale.setScalar(R); dorso.scale.setScalar(R); cara.castShadow = true; pl.add(cara, dorso);
      const palo = new T.Mesh(CIL, mPalo); palo.position.set(px, y, pz - .12); palo.scale.set(.045, R + .3, .045); palo.castShadow = true; g.add(pl, palo);
      M.platos.push({ c: [px, py, pz], n: n.toArray(), r: R, casa, malla: pl, palo, x0: px, va: 0, q0: pl.quaternion.clone(), baila: 0, fase: 0 });
      const bx = x + lado * entre(.35, .8) * (w / 2 - .4);
      if (azar() < .5) { const b = butano(); b.position.set(bx, y, z1 - .55); g.add(b); M.botes.push({ c: [bx, y, z1 - .55], r: .26, h: .85, casa, malla: b, cae: 0 }); }
      else if (azar() < .6) { J.pon(CIL, bx, y, z1 - 3, .025, 2.1, .025, '#8d99a3'); for (let k = 0; k < 4; k++) J.caja(bx, y + 1.5 + k * .16, z1 - 3, .9 - k * .14, .03, .03, '#8d99a3'); }
      else { J.pon(CIL, bx, y, z1 - 3, .5, .9, .5, '#e9edf0'); J.pon(CIL, bx, y + .9, z1 - 3, .52, .07, .52, '#2f62b8'); }
    }
  });
  for (let k = 0, L = [...M.platos]; k < aire; k++) { const D = L.splice(Math.floor(azar() * L.length), 1)[0]; D.va = entre(.55, .8); D.vel = entre(.9, 1.5); D.arr = azar() * 6; }
  // la iglesia
  const ix = entre(-2.6, 2.6), iz = -31.5, iy = 6.2, camp = new T.Group();
  J.caja(ix + 3.4, iy - 3, iz - 1.6, 6, 6.6, 4.4, '#f7f7f2'); J.pon(CONO, ix + 3.4, iy + 3.6, iz - 1.6, 4.4, 1.5, 3.3, '#c4532f', 0, Math.PI / 4);
  J.caja(ix, iy - 3, iz, 2.6, 7.6, 2.6, '#fbf9f1'); J.caja(ix, iy + 4.6, iz, 2.9, .22, 2.9, '#e0a526');
  for (const a of [-1, 1]) for (const b of [-1, 1]) J.caja(ix + a * 1.02, iy + 4.8, iz + b * 1.02, .52, 2.5, .52, '#fbf9f1');
  J.caja(ix, iy + 7.3, iz, 2.9, .24, 2.9, '#e0a526'); J.pon(new T.SphereGeometry(1, 20, 10, 0, 7, 0, 1.571), ix, iy + 7.5, iz, 1.25, 1.5, 1.25, '#2f62b8'); J.pon(CIL, ix, iy + 8.9, iz, .05, 1, .05, '#3b4650'); J.caja(ix, iy + 9.45, iz, .5, .08, .08, '#3b4650');
  J.pon(CIL, ix, iy + 2.7, iz + 1.27, .75, .08, .75, '#fffdf6', Math.PI / 2); J.caja(ix, iy + 2.7, iz + 1.37, .06, .52, .04, '#23272b'); J.pon(CAJA, ix, iy + 2.7, iz + 1.37, .06, .42, .04, '#23272b', 0, 0, -2.094); // las cuatro
  const gc = new T.LatheGeometry([[0, 1.1], [.3, 1.08], [.42, .9], [.5, .45], [.78, .05], [.8, 0]].map(q => new T.Vector2(...q)), 20); gc.translate(0, -1.2, 0);
  camp.add(new T.Mesh(gc, new T.MeshLambertMaterial({ color: '#d99a2b', side: T.DoubleSide }))); camp.children[0].castShadow = true; camp.position.set(ix, iy + 7.15, iz); g.add(camp);
  M.cajas.push({ a: [ix - 1.3, iy - 3, iz - 1.3], b: [ix + 1.3, iy + 4.8, iz + 1.3], casa: -1 }, { a: [ix + .4, iy - 3, iz - 3.8], b: [ix + 6.4, iy + 3.7, iz + .6], casa: -1 }, { a: [ix - 1.1, iy + 5, iz - .8], b: [ix + 1.1, iy + 7.2, iz + 1], casa: -1, campana: true });
  M.campana = { malla: camp, baila: 0, fase: 0, x: ix, y: iy + 6, z: iz };
  // cipreses, más casas al fondo y el monte
  for (let k = 0; k < 16; k++) { const x = entre(-24, 24); if (Math.abs(x - ix - 1.5) < 5) continue; const h = entre(3, 5.5); J.pon(BOLA, x, iy + h * .4, entre(-33, -29), .75, h / 1.6, .75, '#2b6a3f'); }
  for (let k = 0; k < 13; k++) { const x = -30 + k * 5 + entre(-1, 1); J.caja(x, 0, entre(-36, -33), entre(3.4, 5), entre(6.6, 8.4), 4, un(cal)); }
  J.pon(BOLA, -8, -6, -62, 40, 21, 18, '#c9b36a'); J.pon(BOLA, 30, -8, -70, 36, 25, 18, '#b8a964');
  g.add(J.malla(mat)); escena.add(g);
  return { g, M, casas, fuera() { escena.remove(g); g.traverse(o => { if (o.geometry && o.geometry != gLama && o.geometry != CIL) o.geometry.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); gLama.dispose(); } };
}
function mata(J, x, y, z, azar) { for (let k = 0; k < 16; k++) { const r = .2 + azar() * .16; J.pon(MATA, x + (azar() - .5) * 1.1, y + (azar() - .35) * 1.5, z, r, r * .85, .16, azar() < .72 ? (azar() < .5 ? '#d8246d' : '#b81a78') : '#2f7d3b', azar(), azar()); } }
function butano() { const J = new Junta(); J.pon(CIL, 0, 0, 0, .25, .6, .25, '#ff7a14'); J.pon(BOLA, 0, .6, 0, .25, .13, .25, '#ff7a14'); J.pon(CIL, 0, .7, 0, .13, .14, .13, '#d9dde0'); J.pon(CIL, 0, .28, 0, .254, .1, .254, '#d9dde0'); return J.malla(material()); }
function vecino(i, azar) {
  const J = new Junta(), piel = ['#e9a77c', '#c98257', '#f0b890', '#a9693f'][i % 4], ropa = ['#fffdf6', '#8fc7ee', '#f2a0bd', '#f6d35c', '#fffdf6'][i % 5], pelo = ['#2b211c', '#e8e4dc', '#5a3520', '#b9b4ac'][(i * 7 + 1) % 4], g = new T.Group();
  J.pon(BOLA, 0, .3, 0, .31, .4, .17, ropa); J.pon(CIL, 0, .6, 0, .08, .14, .08, piel); J.pon(BOLA, 0, .88, 0, .2, .235, .19, piel); J.pon(BOLA, 0, .97, -.05, .225, .2, .2, pelo);
  for (const s of [-1, 1]) { J.pon(BOLA, s * .075, .9, .175, .028, .034, .02, '#23272b'); J.caja(s * .078, .955, .17, .09, .022, .04, '#23272b'); }
  J.pon(BOLA, 0, .775, .165, .055, .04, .03, '#6d1f1f'); if (i % 3 == 1) for (let k = 0; k < 6; k++) J.pon(BOLA, Math.cos(k) * .19, 1 + Math.sin(k * 1.05) * .13, -.02, .075, .075, .09, '#f28fb5'); // rulos
  g.add(J.malla(material()));
  const B = new Junta(); B.pon(BOLA, 0, .19, 0, .065, .22, .065, piel); B.pon(BOLA, 0, .42, 0, .085, .085, .085, piel); const b = B.malla(material()); b.position.set(i % 2 ? .3 : -.3, .42, .1); g.add(b); g.brazo = b; return g;
}

export function cielo() {
  const g = new T.SphereGeometry(150, 24, 24), P = g.attributes.position, col = [], a = c('#cfe9fb'), b = c('#5aa9ec'), d = c('#1f66c9'), k = new T.Color();
  for (let i = 0; i < P.count; i++) { const h = Math.max(0, P.getY(i) / 150); if (h < .28) k.lerpColors(a, b, h / .28); else k.lerpColors(b, d, Math.min(1, (h - .28) / .4)); col.push(k.r, k.g, k.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
}
