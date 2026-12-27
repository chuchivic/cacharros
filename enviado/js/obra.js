// Mallas de color liso hechas de piezas sueltas, y el material que las pinta. Todo lo que no es cristal ni mar pasa por aquí.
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
  /** Añade una geometría con su sitio, su color y lo que brilla por sí misma (emite: 0 nada, 1 neón). */
  pon(g, { en = [0, 0, 0], giro = [0, 0, 0], escala = [1, 1, 1], color = 0xffffff, emite = 0, tono = null } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...en), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(...escala)), nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, k = lineal(color);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const t = tono ? lineal(tono(v)) : k; v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(t.r, t.g, t.b, emite); }
    if (g.index) for (const j of g.index.array) this.i.push(b + j); else for (let j = 0; j < P.count; j++) this.i.push(b + j); return this;
  }
  caja(w, h, d, op) { return this.pon(new THREE.BoxGeometry(w, h, d), op); }
  blanda(w, h, d, r, op, n) { return this.pon(redonda(w, h, d, r, n), op); }
  tubo(r0, r1, l, op, seg = 12) { return this.pon(new THREE.CylinderGeometry(r0, r1, l, seg), op); }
  bola(r, op, seg = 12) { return this.pon(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), op); }
  aro(R, r, op, seg = 40, lados = 8, arco = Math.PI * 2) { return this.pon(new THREE.TorusGeometry(R, r, lados, seg, arco), op); }
  barra(a, b, r, op, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q); return this.tubo(r, r, d.length(), { ...op, en: A.add(B).multiplyScalar(0.5).toArray(), giro: [e.x, e.y, e.z] }, seg); }
  /** Tubo que pasa por una lista de puntos, con las esquinas suaves. */
  hilo(puntos, r, op, { cerrado = false, seg = 64, lados = 6, tension = 0.5 } = {}) { return this.pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map((q) => new THREE.Vector3(...q)), cerrado, 'catmullrom', tension), seg, r, lados, cerrado), op); }
  geometria() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/** Material de todo lo sólido: dos luces de neón, borde encendido y lo que brille. antes: GLSL que puede tocar p y n en local.
 *  luzDe: GLSL que puede tocar `base`, `emite` y `suma`. borde: cuánto se encienden los cantos. nucleo: lo blanco que es el neón por dentro. tinte: atributo aTinte por ejemplar (sustituye al blanco). mio: el blanco es el color de tu mensaje. */
export function solido({ tinte = false, mio = false, antes = '', cabeza = '', luzDe = '', cabezaF = '', propios = {}, borde = 0.5, nucleo = 0.55, sinBruma = false, ...op } = {}) {
  return material({ propios, ...op,
    vert: /* glsl */`attribute vec4 aCol; ${tinte ? 'attribute vec4 aTinte; varying float vQ;' : ''} uniform float uT, uVel; varying vec3 vN, vW, vL; varying vec4 vC; ${mio ? 'uniform vec3 uMio;' : ''} ${cabeza}
      void main(){ vec3 p = position, n = normal; vC = aCol; vL = p; float blanco = step(0.98, min(vC.r, min(vC.g, vC.b))); ${tinte ? 'vQ = aTinte.w; vC.rgb = mix(vC.rgb, aTinte.rgb, blanco);' : ''} ${mio ? 'vC.rgb = mix(vC.rgb, uMio, blanco);' : ''} ${antes}
        vec4 q = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
        #endif
        q = modelMatrix * q; vW = q.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * q; }`,
    frag: /* glsl */`varying vec3 vN, vW, vL; varying vec4 vC; ${tinte ? 'varying float vQ;' : ''} ${cabezaF}
      void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (!gl_FrontFacing) n = -n; vec3 base = vC.rgb, suma = vec3(0.0); float emite = vC.a; ${luzDe}
        float fr = pow(1.0 - max(dot(v, n), 0.0), 3.0); vec3 c = base * luz(n) * 1.5 * (1.0 - min(emite, 1.0)) + base * emite * 2.0 + mix(uLA, uLB, smoothstep(-0.5, 0.5, n.x)) * fr * ${borde.toFixed(2)} * (1.0 - min(emite, 1.0)) + vec3(${nucleo.toFixed(2)}) * emite * pow(max(dot(v, n), 0.0), 6.0) + suma;
        gl_FragColor = vec4(revela(${sinBruma ? 'c' : 'bruma(c, vW)'}), 1.0); }` });
}

/** Ejemplares de una geometría: lista de { m: Matrix4, tinte?: hex, w?: número libre }. */
export function serie(g, mat, lista, nombre = '') {
  const M = new THREE.InstancedMesh(g, mat, lista.length), t = new Float32Array(lista.length * 4); lista.forEach((e, i) => { M.setMatrixAt(i, e.m); const c = lineal(e.tinte ?? 0xffffff); t.set([c.r, c.g, c.b, e.w ?? 0], i * 4); }); g.setAttribute('aTinte', new THREE.InstancedBufferAttribute(t, 4)); M.computeBoundingSphere(); M.name = nombre; return M;
}
/** Cubo de un metro, en blanco, para repetirlo. */
export const cubo = () => new Obra().caja(1, 1, 1, { color: 0xffffff }).geometria();
export const pose = (en, giro = [0, 0, 0], escala = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(...en), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(...escala));
