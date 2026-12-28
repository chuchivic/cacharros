// Mallas de color liso hechas de piezas sueltas, el material que las pinta, y cómo colocarlas a lo largo de la cinta.
import * as THREE from 'three';
import { material, C } from './mundo.js';
import { superficie, punto, eje, medio } from './pista.js';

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
  plano(w, h, op) { return this.pon(new THREE.PlaneGeometry(w, h), op); }
  blanda(w, h, d, r, op, n) { return this.pon(redonda(w, h, d, r, n), op); }
  tubo(r0, r1, l, op, seg = 12) { return this.pon(new THREE.CylinderGeometry(r0, r1, l, seg), op); }
  bola(r, op, seg = 12) { return this.pon(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), op); }
  barra(a, b, r, op, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q); return this.tubo(r, r, d.length(), { ...op, en: A.add(B).multiplyScalar(0.5).toArray(), giro: [e.x, e.y, e.z] }, seg); }
  /** Vuelca otra obra en esta, con una matriz delante. */
  mete(g, M) { const b = this.p.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(M); for (let i = 0; i < g.p.length; i += 3) { v.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.set(g.n[i], g.n[i + 1], g.n[i + 2]).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); } for (const x of g.c) this.c.push(x); for (const i of g.i) this.i.push(b + i); return this; }
  /** Extiende un perfil a lo largo de la cinta, de s0 a s1, cosido fila a fila. perfil(s): puntos [x, y]; la cara buena queda a la izquierda del trazo. */
  barre(s0, s1, perfil, { color = 0xffffff, emite = 0, paso = 10 } = {}) { // color: fijo, o según el metro
    const F = filas(s0, s1, paso), fijo = lineal(typeof color === 'function' ? 0 : color), M = new THREE.Matrix4(), v = new THREE.Vector3(), n = perfil(s0).length - 1, b = this.p.length / 3;
    for (const s of F) { marco(s, 0, 0, M); const P = perfil(s), k = typeof color === 'function' ? lineal(color(s)) : fijo; for (let j = 0; j < n; j++) { const [x0, y0] = P[j], [x1, y1] = P[j + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1; for (const [x, y] of [P[j], P[j + 1]]) { v.set(x, y, 0).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.set(-(y1 - y0) / l, (x1 - x0) / l, 0).transformDirection(M); this.n.push(v.x, v.y, v.z); this.c.push(k.r, k.g, k.b, emite); } } }
    for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < n; j++) { const a = b + (i * n + j) * 2, c = a + n * 2; this.i.push(a, a + 1, c + 1, a, c + 1, c); } return this;
  }
  geometria() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  malla(nombre, mat) { const m = new THREE.Mesh(this.geometria(), mat); m.name = nombre; return m; }
}

/** Cortes entre s0 y s1: más juntos donde la cinta se curva. */
export function filas(s0, s1, paso = 10) {
  const r = [s0]; let s = s0; while (s < s1 - 0.01) { const a = punto(s).a, x = eje(s), w = medio(s); let L = paso; while (L > 0.6) { const f = Math.min(s + L, s1), m = (s + f) / 2; if (Math.abs(punto(f).a - a) < 0.012 && Math.abs(punto(m).a - a) < 0.012 && Math.abs(eje(m) - (x + eje(f)) / 2) < 0.015 && Math.abs(medio(m) - (w + medio(f)) / 2) < 0.03) break; L *= 0.7; } s = Math.min(s + L, s1); r.push(s); } return r;
}
/** Marco de la cinta en (s, x) como matriz: X a la derecha, Y hacia fuera, Z hacia atrás. */
export function marco(s, x, alto = 0, m = new THREE.Matrix4()) {
  const p = superficie(s, x), t = new THREE.Vector3(...p.t), n = new THREE.Vector3(...p.n), d = new THREE.Vector3(1, 0, 0); m.makeBasis(d, n, t.negate()); return m.setPosition(p.px + n.x * alto, p.py + n.y * alto, p.pz + n.z * alto);
}

/** Color liso con la luz de su sitio. tinte: atributo aTinte por ejemplar (pinta lo que sea blanco puro). antes: GLSL que puede tocar p y n en local. */
export function solido({ tinte = false, antes = '', cabeza = '', brillo = 0, rayos = false, ...op } = {}) {
  return material({ ...op,
    vert: /* glsl */`attribute vec4 aCol; ${tinte ? 'attribute vec4 aTinte;' : ''} uniform float uT, uVel; varying vec3 vN, vW; varying vec4 vC; ${cabeza}
      void main(){ vec3 p = position, n = normal; vC = aCol; ${tinte ? 'vC.rgb = mix(vC.rgb, aTinte.rgb, step(0.98, min(vC.r, min(vC.g, vC.b))));' : ''} ${antes}
        vec4 q = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
        #endif
        q = modelMatrix * q; vW = q.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * (viewMatrix * q); }`,
    frag: /* glsl */`varying vec3 vN, vW; varying vec4 vC; uniform float uRayos;
      void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 c = vC.rgb * alumbra(n) + vC.rgb * vC.a * 2.2;
        ${brillo ? `vec3 v = normalize(vW - cameraPosition), r = reflect(v, n); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-v, n), 0.0), 5.0); c += (mix(uReb, uAmb, r.y * 0.5 + 0.5) * fr + uSolC * pow(max(dot(r, uSol), 0.0), 60.0)) * float(${brillo});` : ''}
        ${rayos ? 'float filo = 1.0 - abs(dot(n, normalize(vW - cameraPosition))); c = mix(c, mix(vec3(0.05, 0.16, 0.62), vec3(0.80, 0.13, 0.01), step(0.12, vC.r - vC.b)) * (0.6 + 0.4 * (1.0 - filo)), uRayos);' : ''}
        gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });
}
/** Lo que se ve al trasluz: tiñe lo que tiene detrás, más cuanto más de canto. Se multiplica, así que no hay que ordenar nada. */
export function trasluz(fondo = 0.45) {
  return material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.MultiplyBlending, premultipliedAlpha: true,
    vert: 'attribute vec4 aCol; varying vec3 vN, vW; varying vec4 vC; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = mat3(modelMatrix) * normal; vC = aCol; gl_Position = projectionMatrix * (viewMatrix * q); }',
    frag: `varying vec3 vN, vW; varying vec4 vC; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vW - cameraPosition))); gl_FragColor = vec4(mix(vec3(1.0), pow(vC.rgb, vec3(0.4545)), min(1.0, ${fondo.toFixed(2)} + vC.a + ${(1 - fondo).toFixed(2)} * f * f)), 1.0); }` });
}

/** Ejemplares de una geometría: lista de { m: Matrix4, tinte?: hex, w?: número libre }. */
export function serie(g, mat, lista, nombre) {
  const M = new THREE.InstancedMesh(g, mat, lista.length), t = new Float32Array(lista.length * 4); lista.forEach((e, i) => { M.setMatrixAt(i, e.m); const c = lineal(e.tinte ?? 0xffffff); t.set([c.r, c.g, c.b, e.w ?? 0], i * 4); }); g.setAttribute('aTinte', new THREE.InstancedBufferAttribute(t, 4)); M.computeBoundingSphere(); M.name = nombre; return M;
}

export const PIEL = [0xf0c6a0, 0xd9a078, 0xa86f48, 0x744a30, 0xe8b48c], PELO = [0x2a211d, 0x5a3a24, 0x8c5a2e, 0xb9b2a6, 0x3a2a3a, 0x9a3f22], ROPA = [0x12808a, 0x3f6fa8, 0x7a4f86, 0x4f7f45, 0xa8485a, 0xe9dcc4, 0x35405a, 0x9a6238];
/** Una persona de juguete, de pie o sentada, mirando a -Z. movil: lo lleva en las manos. cabeza: false si se pone aparte, para moverla. */
export function persona({ ropa = 0x8a9096, piel = PIEL[0], pelo = PELO[0], panta = 0x35405a, brazos = 0, sentada = false, movil = false, cabeza = true } = {}) {
  const g = new Obra(), h = sentada ? -0.38 : 0; if (!sentada) g.blanda(0.28, 0.78, 0.2, 0.08, { en: [0, 0.39, 0], color: panta }, 1); else g.blanda(0.32, 0.18, 0.5, 0.08, { en: [0, 0.48, -0.15], color: panta }, 1).blanda(0.28, 0.44, 0.14, 0.05, { en: [0, 0.22, -0.36], color: panta }, 1);
  g.blanda(0.4, 0.62, 0.24, 0.11, { en: [0, 1.06 + h, 0], color: ropa }, 1); if (cabeza) g.mete(testa({ piel, pelo }), new THREE.Matrix4().makeTranslation(0, 1.42 + h, 0));
  for (const l of [-1, 1]) { const a = [l * 0.2, 1.28 + h, 0], b = brazos ? [l * 0.36, 1.78 + h, -0.05] : movil ? [l * 0.07, 1.06 + h, -0.30] : [l * 0.27, 0.86 + h, -0.12]; g.barra(a, b, 0.05, { color: ropa }, 5).bola(0.06, { en: b, color: piel }, 5); }
  if (movil) g.caja(0.09, 0.17, 0.015, { en: [0, 1.12 + h, -0.33], giro: [-0.7, 0, 0], color: C.hondo }).plano(0.075, 0.15, { en: [0, 1.127 + h, -0.316], giro: [-0.7, 0, 0], color: 0x9fd8ff, emite: 0.6 }); return g;
}
/** La cabeza, con el cuello en el origen. */
export function testa({ piel = PIEL[0], pelo = PELO[0] } = {}) {
  const g = new Obra().bola(0.135, { en: [0, 0.13, 0], color: piel }, 8).bola(0.146, { en: [0, 0.175, 0.025], escala: [1, 0.86, 1], color: pelo }, 7); for (const l of [-1, 1]) g.caja(0.024, 0.036, 0.02, { en: [l * 0.048, 0.125, -0.130], color: 0x1c1a1a }); return g.caja(0.03, 0.035, 0.03, { en: [0, 0.09, -0.137], color: piel });
}

export function lienzo(w, h, fn) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; const x = c.getContext('2d'); fn?.(x); return { c, t, x }; }
export const letra = (p, t) => `${p} ${t}px "Barlow Condensed", "Arial Narrow", sans-serif`;
/** Una imagen que se ve tal cual, sin luz. */
export function pantalla(tex, fuerza = 1) { return material({ propios: { tImg: { value: tex } }, vert: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', frag: `uniform sampler2D tImg; varying vec2 vU; void main(){ gl_FragColor = vec4(texture2D(tImg, vU).rgb * ${fuerza.toFixed(2)}, 1.0); }` }); }

export const en = (x, y, z, gy = 0) => new THREE.Matrix4().makeRotationY(gy).setPosition(x, y, z);
export const grupo = (n, ...x) => { const g = new THREE.Group(); g.name = n; g.add(...x); return g; };
/** Pared vertical en z con un hueco: cuatro trozos. mira: 1 si se ve viniendo hacia -Z. */
export function tabique(o, z, [x0, x1, y0, y1], [a0, a1, b0, b1], color, mira = 1) {
  for (const [l, r, b, t] of [[x0, a0, y0, y1], [a1, x1, y0, y1], [a0, a1, b1, y1], [a0, a1, y0, b0]]) if (r - l > 0.01 && t - b > 0.01) o.plano(r - l, t - b, { en: [(l + r) / 2, (b + t) / 2, z], giro: [0, mira > 0 ? 0 : Math.PI, 0], color });
}

/** Todos los carteles de una escena, en una sola imagen y una sola malla. pinta(x, w, h): lo que lleva cada uno; px: puntos por metro. */
export class Letreros {
  constructor(w = 1024, h = 1024) { this.L = lienzo(w, h); this.w = w; this.h = h; this.x = this.y = this.alto = 0; this.P = []; this.U = []; this.I = []; this.L.x.textBaseline = 'middle'; this.L.x.textAlign = 'center'; }
  pon(M, w, h, px, pinta) {
    const a = Math.round(w * px), b = Math.round(h * px), x = this.L.x; if (this.x + a > this.w) { this.x = 0; this.y += this.alto + 4; this.alto = 0; } if (this.y + b > this.h) console.warn('no caben más letreros'); x.save(); x.translate(this.x, this.y); x.beginPath(); x.rect(0, 0, a, b); x.clip(); pinta(x, a, b); x.restore();
    const u = [this.x, this.y, a, b]; this.x += a + 4; this.alto = Math.max(this.alto, b); this.repite(M, w, h, u); return u;
  }
  /** Otra vez un cartel ya pintado. */
  repite(M, w, h, [a, b, c, d]) { const n = this.P.length / 3, v = new THREE.Vector3(); for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set((i - 0.5) * w, (j - 0.5) * h, 0).applyMatrix4(M); this.P.push(v.x, v.y, v.z); this.U.push((a + 1 + i * (c - 2)) / this.w, 1 - (b + 1 + (1 - j) * (d - 2)) / this.h); } this.I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  malla(nombre, luz) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); this.L.t.needsUpdate = true; const m = new THREE.Mesh(g, cartel(this.L.t, luz)); m.name = nombre; return m; }
}
/** Imagen sin luz pero con la bruma del sitio. calado: lo transparente no se pinta. */
export function cartel(tex, luz, calado = false) { return material({ luz, propios: { tImg: { value: tex } }, vert: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * (viewMatrix * q); }', frag: `uniform sampler2D tImg; varying vec2 vU; varying vec3 vW; void main(){ vec4 c = texture2D(tImg, vU); ${calado ? 'if (c.a < 0.5) discard;' : ''} gl_FragColor = vec4(mix(revela(uNie.rgb), c.rgb, exp(-length(vW - cameraPosition) * uNie.w * 0.6)) * (1.0 - uNegro), 1.0); }` }); }
/** Rótulo sencillo: fondo, texto grande y, si acaso, una línea pequeña debajo. */
export const rotulo = (fondo, tinta, grande, chico) => (x, w, h) => { x.fillStyle = fondo; x.fillRect(0, 0, w, h); x.fillStyle = tinta; const cabe = (t, p) => { x.font = letra(700, p); const a = x.measureText(t).width; if (a > w * 0.9) x.font = letra(700, p * w * 0.9 / a); }; cabe(grande, h * (chico ? 0.52 : 0.68)); x.fillText(grande, w / 2, h * (chico ? 0.38 : 0.53)); if (chico) { cabe(chico, h * 0.27); x.fillText(chico, w / 2, h * 0.78); } };
/** La nube de tu aerolínea, centrada en (a, b). */
export const nube = (x, a, b, r, color) => { x.fillStyle = color; x.beginPath(); for (const [i, j, k] of [[-0.62, 0.12, 0.38], [0, -0.16, 0.56], [0.62, 0.10, 0.42]]) { x.moveTo(a + i * r + k * r, b + j * r); x.arc(a + i * r, b + j * r, k * r, 0, 7); } x.rect(a - 0.62 * r, b + 0.05 * r, 1.24 * r, 0.45 * r); x.fill(); };
/** Franjas de peligro a lo largo de X, en cajas: centro, largo, alto y fondo. */
export function franjas(o, [x, y, z], l, h, d, n = 8) { for (let i = 0; i < n; i++) o.caja(l / n, h, d, { en: [x + (i - (n - 1) / 2) * l / n, y, z], color: i % 2 ? C.hondo : C.seguridad }); return o; }
