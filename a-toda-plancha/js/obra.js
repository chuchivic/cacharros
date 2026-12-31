// Mallas de color liso hechas de piezas sueltas, y el material que las pinta. La tabla, la plancha, las manos y las pinzas pasan por aquí. Viene de Viernes, 15:00.
import * as THREE from 'three';
import { material } from './mundo.js';

const lineal = (h) => new THREE.Color(h); // three pasa los colores de pantalla a lineal
export function redonda(w, h, d, r, n = 4) { // caja con los cantos redondeados
  const g = new THREE.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), p = g.attributes.position, q = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const mueve = (x, t, k) => { const u = x / (t / 2), a = Math.abs(u), corte = k / (t / 2); return Math.sign(u) * (a > 0.501 ? corte + (1 - corte) * (a - 0.5) * 2 : a * 2 * corte) * t / 2; }; // los cortes, juntos en las esquinas
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.set(mueve(v.x, w, m.x), mueve(v.y, h, m.y), mueve(v.z, d, m.z)); c.copy(v).clamp(m.clone().negate(), m); v.sub(c); if (v.lengthSq() < 1e-12) v.fromBufferAttribute(q, i); v.normalize(); q.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

export class Obra {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  /** Añade una geometría con su sitio, su color y lo que brilla por sí misma. */
  pon(g, { en = [0, 0, 0], giro = [0, 0, 0], escala = [1, 1, 1], color = 0xffffff, emite = 0, tono = null } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...en), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(...escala)), nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, k = lineal(color);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const t = tono ? lineal(tono(v)) : k; v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(t.r, t.g, t.b, emite); }
    if (g.index) for (const j of g.index.array) this.i.push(b + j); else for (let j = 0; j < P.count; j++) this.i.push(b + j); return this;
  }
  caja(w, h, d, op) { return this.pon(new THREE.BoxGeometry(w, h, d), op); }
  blanda(w, h, d, r, op, n) { return this.pon(redonda(w, h, d, r, n), op); }
  tubo(r0, r1, l, op, seg = 12) { return this.pon(new THREE.CylinderGeometry(r0, r1, l, seg), op); }
  bola(r, op, seg = 12) { return this.pon(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), op); }
  barra(a, b, r, op, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q); return this.tubo(r, r, d.length(), { ...op, en: A.add(B).multiplyScalar(0.5).toArray(), giro: [e.x, e.y, e.z] }, seg); }
  geometria() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/** despues: GLSL que mueve q, ya en el mundo. tinte: atributo aTinte por ejemplar. antes: GLSL que puede tocar p y n en local. luzDe: GLSL que decide `sol` (0..1) y `amb` (1). */
export function solido({ tinte = false, antes = '', cabeza = '', despues = '', luzDe = '', cabezaF = '', propios = {}, brillo = 0, ...op } = {}) {
  return material({ propios, ...op,
    vert: /* glsl */`attribute vec4 aCol; ${tinte ? 'attribute vec4 aTinte;' : ''} uniform float uT, uVel; varying vec3 vN, vW, vL; varying vec4 vC; ${cabeza}
      void main(){ vec3 p = position, n = normal; vC = aCol; vL = p; ${tinte ? 'vC.rgb = mix(vC.rgb, aTinte.rgb, step(0.98, min(vC.r, min(vC.g, vC.b))));' : ''} ${antes}
        vec4 q = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
        #endif
        q = modelMatrix * q; ${despues} vW = q.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * (viewMatrix * q); }`,
    frag: /* glsl */`varying vec3 vN, vW, vL; varying vec4 vC; ${cabezaF}
      void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float sol = 1.0, amb = 1.0; vec3 suma = vec3(0.0); ${luzDe}
        vec3 c = vC.rgb * (SOLC * max(dot(n, uSol), 0.0) * sol + mix(REB, AMB, n.y * 0.5 + 0.5) * amb + suma) + vC.rgb * vC.a * 2.2;
        ${brillo ? `vec3 v = normalize(vW - cameraPosition), r = reflect(v, n); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-v, n), 0.0), 5.0); c += (cielo(vec3(r.x, abs(r.y), r.z)) * fr * amb + SOLC * pow(max(dot(r, uSol), 0.0), 60.0) * sol) * float(${brillo});` : ''}
        gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });
}

/** Ejemplares de una geometría: lista de { m: Matrix4, tinte?: hex, w?: número libre }. */
export function serie(g, mat, lista) {
  const M = new THREE.InstancedMesh(g, mat, lista.length), t = new Float32Array(lista.length * 4); lista.forEach((e, i) => { M.setMatrixAt(i, e.m); const c = lineal(e.tinte ?? 0xffffff); t.set([c.r, c.g, c.b, e.w ?? 0], i * 4); }); g.setAttribute('aTinte', new THREE.InstancedBufferAttribute(t, 4)); M.computeBoundingSphere(); return M;
}
