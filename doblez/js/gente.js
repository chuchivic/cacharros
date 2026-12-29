// Los cuatro de la historia, el paraguas y el hilo rojo. No se doblan: están de pie en su azotea y se colocan con el suelo que pisan.
import * as THREE from 'three';
const mat = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
const malla = (g, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); return m; };
const cil = (a, b, h, s = 10) => new THREE.CylinderGeometry(a, b, h, s), bola = (r, s = 14) => new THREE.SphereGeometry(r, s, s * .7 | 0);

export function persona({ ropa, piel = '#eab18a', pelo, falda, mono, melena, boina, piernas = '#38405a' }) {
  const g = new THREE.Group(), c = g.cuerpo = new THREE.Group(); g.add(c); g.pies = [-1, 1].map(e => { const p = new THREE.Group(); p.position.set(e * .17, .85, 0); p.add(malla(cil(.11, .1, .8), piernas, 0, -.4, 0), malla(bola(.15).scale(1, .6, 1.5), '#2b2326', 0, -.78, .07)); c.add(p); return p; });
  c.add(malla(cil(.25, falda ? .58 : .36, falda ? 1.15 : .95, 14), ropa, 0, falda ? 1.2 : 1.3, 0)); c.add(malla(cil(.27, .27, .1, 14), '#fff3da', 0, 1.76, 0));
  g.brazos = [-1, 1].map(e => { const b = new THREE.Group(); b.position.set(e * .3, 1.66, 0); b.add(malla(cil(.1, .09, .72), ropa, 0, -.36, 0), malla(bola(.12), piel, 0, -.76, 0)); b.rotation.z = e * .25; c.add(b); return b; });
  const t = g.cabeza = new THREE.Group(); t.position.y = 2.2; c.add(t); t.add(malla(bola(.42, 18), piel)); const q = malla(bola(.45, 18), pelo, 0, .08, -.09); t.add(q); for (const e of [-1, 1]) { t.add(malla(bola(.05, 8), '#2a1c1a', e * .15, .02, .4)); t.add(malla(bola(.07, 8).scale(1, .7, .4), '#e8836d', e * .25, -.11, .35)); }
  t.add(malla(bola(.06, 8), '#e29a74', 0, -.05, .43)); if (mono) t.add(malla(bola(.22), pelo, 0, .5, -.12)); if (melena) t.add(malla(bola(.4).scale(1, 1.25, .6), pelo, 0, -.25, -.22)); if (boina) { t.add(malla(bola(.44).scale(1.1, .4, 1.1), boina, .04, .36, -.02)); }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.scale.setScalar(1.75); return g;
}
// Paraguas rojo de ocho gajos: abre(0..1)
export function paraguas() {
  const g = new THREE.Group(), n = 8, P = [], I = [], F = 4; for (let i = 0; i <= n; i++) for (let j = 0; j <= F; j++) P.push(0, 0, 0); for (let i = 0; i < n; i++) for (let j = 0; j < F; j++) { const a = i * (F + 1) + j; I.push(a, a + 1, a + F + 2, a, a + F + 2, a + F + 1); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); const t = new THREE.Mesh(b, mat('#e0261f', { side: THREE.DoubleSide, flatShading: true, emissive: '#5a0806' })); t.frustumCulled = false; g.add(t, malla(cil(.035, .035, 2.1, 6), '#4a2c20', 0, 1.05, 0), malla(new THREE.TorusGeometry(.12, .04, 6, 10, Math.PI), '#4a2c20', .12, 0, 0)); g.children[2].rotation.z = Math.PI;
  g.abre = k => { const R = .13 + 1.35 * k; for (let i = 0; i <= n; i++) for (let j = 0; j <= F; j++) { const a = i / n * Math.PI * 2, f = j / F, r = R * Math.sin(f * 1.45) / Math.sin(1.45), y = 2.1 - (1 - k) * f * 1.25 - k * (1 - Math.cos(f * 1.35)) * .85; b.attributes.position.setXYZ(i * (F + 1) + j, Math.cos(a) * r, y, Math.sin(a) * r); } b.attributes.position.needsUpdate = true; b.computeVertexNormals(); }; g.abre(0); return g;
}
// El hilo: un tubo que se rehace cada vez. Siempre se ve, por lejos que esté
export class Hilo {
  constructor(n = 60) { this.n = n; const g = new THREE.BufferGeometry(), I = []; this.p = new Float32Array((n + 1) * 15); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const a = i * 5 + j, b = i * 5 + (j + 1) % 5; I.push(a, b, b + 5, a, b + 5, a + 5); } g.setIndex(I); this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ff2f24', toneMapped: false, fog: false })); this.m.frustumCulled = false; this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); }
  pon(curva, ojo, t, gordo = 1) { const { a, b, n, p } = this, T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(); for (let i = 0; i <= n; i++) { curva(i / n, a); curva(Math.min(1, i / n + .01), b); if (i == n) { curva(.99, b); T.copy(a).sub(b); } else T.copy(b).sub(a); T.normalize(); X.crossVectors(T, { x: .3, y: .1, z: .95 }).normalize(); Y.crossVectors(T, X); const d = a.distanceTo(ojo), r = Math.max(.1, d * .0021) * gordo; for (let j = 0; j < 5; j++) { const q = j / 5 * 6.2832, k = (i * 5 + j) * 3; for (const [e, m] of [[0, 'x'], [1, 'y'], [2, 'z']]) p[k + e] = a[m] + (X[m] * Math.cos(q) + Y[m] * Math.sin(q)) * r; } } this.m.geometry.attributes.position.needsUpdate = true; }
}
