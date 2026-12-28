// Mallas de color liso hechas de piezas sueltas, y el material que las pinta de noche. Aquí están también las bombillas y los lienzos.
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
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.a = []; this.M = null; }
  /** Todo lo que se ponga después va respecto a esta matriz. */
  desde(m = null) { this.M = m; return this; }
  /** Añade una geometría con su sitio, su color y lo que brilla por sí misma. parte: número libre para animar. */
  pon(g, { en = [0, 0, 0], giro = [0, 0, 0], escala = [1, 1, 1], color = 0xffffff, emite = 0, tono = null, parte = 0 } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...en), new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(...escala)); if (this.M) m.premultiply(this.M);
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, k = lineal(color);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const t = tono ? lineal(tono(v)) : k; v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(t.r, t.g, t.b, emite); this.a.push(parte); }
    if (g.index) for (const j of g.index.array) this.i.push(b + j); else for (let j = 0; j < P.count; j++) this.i.push(b + j); return this;
  }
  caja(w, h, d, op) { return this.pon(new THREE.BoxGeometry(w, h, d), op); }
  blanda(w, h, d, r, op, n) { return this.pon(redonda(w, h, d, r, n), op); }
  tubo(r0, r1, l, op, seg = 12) { return this.pon(new THREE.CylinderGeometry(r0, r1, l, seg), op); }
  bola(r, op, seg = 12) { return this.pon(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), op); }
  barra(a, b, r, op, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q); return this.tubo(r, r, d.length(), { ...op, en: A.add(B).multiplyScalar(0.5).toArray(), giro: [e.x, e.y, e.z] }, seg); }
  geometria() { const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aCol', f(this.c, 4)); g.setAttribute('aParte', f(this.a, 1)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  malla(nombre, mat) { const m = new THREE.Mesh(this.geometria(), mat); m.name = nombre; return m; }
}

/** patron: GLSL que puede cambiar el color k (vec4) según vL, el sitio en local.
 *  tinte: atributo aTinte por ejemplar (pinta lo blanco). antes: GLSL que puede tocar p y n en local. luzDe: GLSL que puede cambiar la luz L (vec3).
 *  calle: lo que brilla se enciende con el frente de luz. brillo: reflejo del cielo y del fuego. */
export function solido({ tinte = false, antes = '', cabeza = '', luzDe = '', patron = '', cabezaF = '', propios = {}, brillo = 0, calle = false, ...op } = {}) {
  return material({ propios, ...op,
    vert: /* glsl */`attribute vec4 aCol; attribute float aParte; ${tinte ? 'attribute vec4 aTinte;' : ''} varying vec3 vN, vW, vL; varying vec4 vC; ${cabeza}
      void main(){ vec3 p = position, n = normal; vC = aCol; vL = p; ${tinte ? 'vC.rgb = mix(vC.rgb, aTinte.rgb, step(0.98, min(vC.r, min(vC.g, vC.b))));' : ''} ${antes}
        vec4 q = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
        #endif
        q = modelMatrix * q; vW = q.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * (viewMatrix * q); }`,
    frag: /* glsl */`varying vec3 vN, vW, vL; varying vec4 vC; ${cabezaF}
      void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float enc = encendido(vW); vec3 L = luz(vW, n, enc); ${luzDe}
        vec4 k = vC; ${patron} vec3 c = k.rgb * L + k.rgb * k.a * ${calle ? 'mix(0.05, 1.0, enc)' : '1.0'};
        ${brillo ? `vec3 v = normalize(vW - cameraPosition), r = reflect(v, n); float fr = 0.05 + 0.95 * pow(1.0 - max(dot(-v, n), 0.0), 5.0); c += (cielo(r) * 1.5 + L * 0.5 * smoothstep(0.55, 0.95, r.y)) * fr * float(${brillo.toFixed(2)});` : ''}
        gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });
}

/** Ejemplares de una geometría: lista de { m: Matrix4, tinte?: hex, w?: número libre }. */
export function serie(nombre, g, mat, lista) {
  const M = new THREE.InstancedMesh(g, mat, lista.length), t = new Float32Array(lista.length * 4); lista.forEach((e, i) => { M.setMatrixAt(i, e.m); const c = lineal(e.tinte ?? 0xffffff); t.set([c.r, c.g, c.b, e.w ?? 0], i * 4); }); g.setAttribute('aTinte', new THREE.InstancedBufferAttribute(t, 4)); M.computeBoundingSphere(); M.name = nombre; return M;
}
export const pose = (x, y, z, giro = 0, e = 1) => new THREE.Matrix4().makeRotationY(giro).scale(new THREE.Vector3(e, e, e)).setPosition(x, y, z);

/** Lienzo con su textura. */
export function lienzo(w, h) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return { c, x: c.getContext('2d'), t, w, h }; }
/** Imagen que brilla: teles, esferas, rótulos. calle: se enciende con el frente. */
export function pantalla(tex, { fuerza = 1, calle = false } = {}) { return material({ propios: { tImg: { value: tex } }, vert: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * (viewMatrix * q); }', frag: `uniform sampler2D tImg; varying vec2 vU; varying vec3 vW; void main(){ gl_FragColor = vec4(texture2D(tImg, vU).rgb * ${fuerza.toFixed(2)} * ${calle ? 'mix(0.35, 1.0, encendido(vW))' : '1.0'}, 1.0); }` }); }

/** Todas las bombillas de la ciudad en una llamada. lista: { p: [x,y,z], c: color, r: radio, fija?: siempre encendida }.
 *  Con la velocidad se alargan en rayas, como en una foto movida: así no parpadean al pasar. */
export function bombillas(lista, nombre = 'bombillas') {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), P = new Float32Array(lista.length * 4), C = new Float32Array(lista.length * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = lista.length;
  lista.forEach((b, i) => { const c = lineal(b.c); P.set([...b.p, b.r ?? 0.06], i * 4); C.set([c.r, c.g, c.b, b.fija ? 1 : 0], i * 4); }); g.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4));
  const m = new THREE.Mesh(g, material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vert: /* glsl */`attribute vec4 aP, aC; varying vec2 vU; varying float vR; varying vec3 vC;
      void main(){ vec3 w = aP.xyz; float e = max(encendido(w), max(aC.a, 0.04)); vec4 A = viewMatrix * vec4(w, 1.0), B = viewMatrix * vec4(w + vec3(0.0, uMov.y, -uMov.x) * 0.022, 1.0); float d = -max(A.z, B.z), l = max(-A.z, 0.1);
        float r = max(aP.w * 2.6, l * 0.0021); vec2 a = A.xy, b = B.xy * (A.z / min(B.z, -0.05)), t = b - a; float s = length(t); t = s > 0.0001 ? t / s : vec2(1.0, 0.0); s = min(s, r * 30.0); vec2 o = vec2(-t.y, t.x);
        vR = s / r; vU = vec2(position.x * 2.0, (position.y + 0.5) * (vR + 2.0) - 1.0); vec4 q = A; q.xy = a + o * vU.x * r + t * vU.y * r; float vis = smoothstep(0.7, 2.4, d); vC = aC.rgb * e * vis / (1.0 + vR * 0.10) * min(1.0, 0.35 + aP.w * 1.7 / r) * exp(-l * 0.0008); if (vis <= 0.0) q = vec4(0.0, 0.0, 5.0, 1.0); gl_Position = projectionMatrix * q; }`,
    frag: `varying vec2 vU; varying float vR; varying vec3 vC; void main(){ float r = length(vec2(vU.x, vU.y - clamp(vU.y, 0.0, vR))); if (r > 1.0) discard; vec3 c = pow(vC, vec3(0.4545)); gl_FragColor = vec4(c * (1.0 - r) * (1.0 - r) * 0.62 + mix(c, vec3(max(c.r, max(c.g, c.b))), 0.22) * smoothstep(0.42, 0.18, r), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 120; m.name = nombre; return m;
}
