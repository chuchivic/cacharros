// La lluvia. En el vidrio: gotas gordas simuladas una a una (crecen, se juntan, resbalan y dejan rastro) sobre un rocío de gotas menudas que
// pinta el sombreador del vidrio. Cada rastro queda en una textura, `tBarrido`, que borra rocío y vaho y se va cerrando sola: en el canal rojo los de
// las gotas, y en el verde las huellas de la mano, que tardan el triple.
// Fuera: hilos de lluvia, y los que se cuelan por la ventana abierta.
import * as THREE from 'three';
import { CIELO, SALIDA } from './glsl.js';
import { material, U } from './mundo.js';
import { VIDRIOS, HOJA } from './sala.js';

const MEZCLA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const AZOTE = { N: 1, E: 0.62, O: 0.62, S: 0.3 }; // cuánta lluvia pega en cada lado: el temporal viene del norte
const f = (x) => x.toFixed(4);

/** Gira con la hoja abierta lo que va en ella. */
export const GLSL_HOJA = `uniform vec2 uHoja; vec3 enHoja(vec3 p, float k){ vec2 q = p.xz - vec2(${f(HOJA.eje[0])}, ${f(HOJA.eje[1])}); return k < 0.5 ? p : vec3(q.x * uHoja.x + q.y * uHoja.y + ${f(HOJA.eje[0])}, p.y, -q.x * uHoja.y + q.y * uHoja.x + ${f(HOJA.eje[1])}); }`;
/** Color de una gota: hace de lente y enseña el paisaje del revés, el cielo abajo y el mar arriba. n: pendiente en el plano del vidrio; X: el eje horizontal del vidrio; D: hacia dónde se mira. */
export const GLSL_GOTA = `vec3 enGota(vec2 n, vec3 X, vec3 D, vec3 N, vec3 L, float lampara){ vec3 d = normalize(D - 1.25 * (n.x * X + vec3(0.0, n.y + 0.06, 0.0))); vec3 c = mix(mix(uHorizonte, uClaro, 0.4) * 0.5 * (1.0 + uDestello), cieloLiso(d) * 1.4, smoothstep(-0.16, 0.1, d.y)); c *= 1.0 - 0.3 * dot(n, n);
  vec3 M = normalize(N + 1.1 * (n.x * X + vec3(0.0, n.y, 0.0))); float e = max(dot(reflect(D, M), normalize(L)), 0.0); return c + vec3(1.0, 0.47, 0.155) * lampara * (pow(e, 60.0) * 1.6 + 0.02) / (dot(L, L) + 0.4); }`;

// ---- dónde guarda cada vidrio su trozo de textura: estantes, del más alto al más bajo ----
const LADO = 1024, PXM = 420, HUECO = 4;
export const ATLAS = (() => { const r = VIDRIOS.map(() => null); let x = HUECO, y = HUECO, alto = 0; for (const i of VIDRIOS.map((_, i) => i).sort((a, b) => VIDRIOS[b].h - VIDRIOS[a].h)) { const w = Math.ceil(VIDRIOS[i].w * PXM), h = Math.ceil(VIDRIOS[i].h * PXM); if (x + w + HUECO > LADO) { x = HUECO; y += alto + HUECO; alto = 0; } if (y + h + HUECO > LADO) throw new Error('los vidrios no caben en la textura'); r[i] = [x, y]; x += w + HUECO; alto = Math.max(alto, h); } return r; })();
export const enAtlas = (i, u, v) => [(ATLAS[i][0] + u * PXM) / LADO, (ATLAS[i][1] + v * PXM) / LADO];

const NORTE = VIDRIOS.map((v, i) => i).filter((i) => VIDRIOS[i].muro === 'N'), LLEGA = 0.75, DURA = 7.5; // segundos: lo que tarda la rociada en llegar arriba, y lo que tarda la lámina en irse
const MAX = 200, TRAZOS = 320, RESBALA = 0.0029, TOPE = 0.0052; // radios, en metros
export class Lluvia {
  constructor(azar = Math.random) {
    this.azar = azar; this.g = []; this.grupo = new THREE.Group(); this.grupo.name = 'lluvia'; this.reloj = 0; this.borra = 0; this.vez = 0; this.trazos = 0; this.debe = 0; this.calienta = 0; // calienta: segundos que se dibuja todo aunque no haya nada, para que no dé un tirón después
    const pesos = VIDRIOS.map((v) => v.w * v.h * AZOTE[v.muro]); this.total = pesos.reduce((a, b) => a + b); let s = 0; this.reparto = pesos.map((p) => (s += p / this.total));
    const cuadro = (n, attrs) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; const a = attrs.map((k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }); return { g, a }; };
    // las gotas gordas
    this.gotas = cuadro(MAX, ['aO', 'aF']); this.malla = new THREE.Mesh(this.gotas.g, material({ ...MEZCLA, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aO, aF; varying vec2 vQ; varying vec3 vP, vX, vN; varying float vLargo; ${GLSL_HOJA}
        void main(){ vec3 X = vec3(aF.x, 0.0, aF.y), Z = vec3(-aF.y, 0.0, aF.x); float r = aO.w * 1.2; vQ = position.xy; vLargo = aF.z; vec3 p = aO.xyz + X * position.x * r + vec3(0.0, (position.y * (1.0 + aF.z) + aF.z * 0.7) * r, 0.0) - Z * 0.002;
          vP = enHoja(p, aF.w); vec3 o = enHoja(vec3(${f(HOJA.eje[0])}, 0.0, ${f(HOJA.eje[1])}) + X, aF.w) - vec3(${f(HOJA.eje[0])}, 0.0, ${f(HOJA.eje[1])}); vX = o; vN = vec3(-o.z, 0.0, o.x); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
      fragmentShader: `precision highp float; uniform vec3 uLamp; uniform float uLampI; varying vec2 vQ; varying vec3 vP, vX, vN; varying float vLargo; ${CIELO} ${SALIDA} ${GLSL_GOTA}
        void main(){ vec2 q = vQ; q.x /= mix(1.0, 0.5, smoothstep(-0.2, 1.0, q.y) * min(vLargo, 1.0)); float d = dot(q, q); if (d > 1.0) discard; float a = 1.0 - smoothstep(0.72, 1.0, d); vec3 D = normalize(vP - cameraPosition); float s = -sign(dot(vN, D));
          gl_FragColor = vec4(salida(enGota(q * (0.35 + 0.65 * d), vX, D, vN * s, uLamp - vP, uLampI * max(s, 0.0))) * a, a) * 0.94; }`,
    })); this.malla.frustumCulled = false; this.malla.renderOrder = 41; this.malla.name = 'gotas';
    // los rastros
    this.rt = new THREE.WebGLRenderTarget(LADO, LADO, { format: THREE.RGFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, stencilBuffer: false }); U.tBarrido.value = this.rt.texture; this.camara = new THREE.Camera(); this.escena = new THREE.Scene(); this.limpia = true;
    this.rastro = cuadro(TRAZOS, ['aS']); const m = new THREE.Mesh(this.rastro.g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uR: { value: 1 } },
      vertexShader: `attribute vec4 aS; uniform float uR; varying vec2 vQ; varying vec2 vL, vM; void main(){ vM = vec2(step(aS.w, 0.0), step(aS.y, 0.0)); vec2 a = abs(aS.xy), b = vec2(floor(aS.z) + 0.5, abs(aS.w)); float r = fract(aS.z) * 16.0; vec2 d = a - b; float l = length(d); d = l > 0.001 ? d / l : vec2(0.0, 1.0); vec2 n = vec2(-d.y, d.x); vL = vec2(l, r); vQ = vec2(position.x * (r + 1.0), position.y > 0.0 ? l + r + 1.0 : -r - 1.0); gl_Position = vec4((b + d * vQ.y + n * vQ.x) / ${f(LADO / 2)} - 1.0, 0.0, 1.0); }`,
      fragmentShader: 'precision highp float; varying vec2 vQ, vL, vM; void main(){ float d = length(vec2(vQ.x, vQ.y - clamp(vQ.y, 0.0, vL.x))), a = vM.y > 0.5 ? 0.4 * (1.0 - smoothstep(vL.y * 0.35, vL.y, d)) : 1.0 - smoothstep(vL.y - 0.8, vL.y + 0.8, d); gl_FragColor = vec4(a * (1.0 - vM.x), a * vM.x, 0.0, 1.0); }' })); m.frustumCulled = false; m.renderOrder = 2; this.escena.add(m);
    this.cierra = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uM: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uM; void main(){ gl_FragColor = vec4(1.01 / 255.0, uM * 1.01 / 255.0, 0.0, 0.0); }' })); this.cierra.frustumCulled = false; this.cierra.renderOrder = 1; this.escena.add(this.cierra);
    this.grupo.add(this.malla, this.#hilos(), this.#cuela()); for (let i = 0; i < 130; i++) this.#nace(0.7 + 0.9 * azar());
  }
  #hilos() { // los hilos del aire: una caja que se repite alrededor de la torre
    const n = 900, d = new Float32Array(n * 4), z = this.azar; for (let i = 0; i < n * 4; i++) d[i] = z(); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aD', new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
    const m = this.hilos = new THREE.Mesh(g, material({ ...MEZCLA, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aD; uniform float uT, uLluvia; varying float vA, vX; void main(){ vec3 vel = vec3(-0.9, -8.6 - 2.0 * aD.w, 6.2 + 1.5 * aD.w), caja = vec3(20.0, 12.0, 22.0); vec3 p = mod(aD.xyz * caja + vel * uT, caja) - vec3(10.0, 5.0, 12.5);
        float oct = max(max(abs(p.x), abs(p.z)), (abs(p.x) + abs(p.z)) * 0.7071); if (oct < 2.05 || aD.w > uLluvia) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } p.z -= vel.z * 0.028; vec3 V = cameraPosition - p; float l = length(V), an = max(0.0012, l * 0.0009); vec3 lado = normalize(cross(vel, V)) * an; vX = position.x;
        vA = 0.3 * min(1.0, 0.0022 / an) * smoothstep(2.0, 2.4, oct) * (1.0 - smoothstep(8.0, 12.0, l)); gl_Position = projectionMatrix * viewMatrix * vec4(p + lado * position.x + vel * 0.028 * position.y, 1.0); }`,
      fragmentShader: `precision highp float; varying float vA, vX; ${CIELO} ${SALIDA} void main(){ float a = vA * (1.0 - vX * vX); gl_FragColor = vec4(salida(mix(uHorizonte, uClaro, 0.7) * (1.5 + uDestello)) * a, a); }` })); m.frustumCulled = false; m.renderOrder = 26; m.name = 'hilos'; return m;
  }
  #cuela() { // lo que entra por el hueco: gotas finas que la racha mete en la sala y caen
    const n = 70, d = new Float32Array(n * 4), z = this.azar; for (let i = 0; i < n * 4; i++) d[i] = z(); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aD', new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
    const m = this.cuela = new THREE.Mesh(g, material({ ...MEZCLA, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aD; uniform float uT, uAire; varying float vA, vX; void main(){ float vida = 0.42, fase = uT / vida + aD.w * 7.0, k = floor(fase), d = fract(fase) * vida; vec3 z = fract(aD.xyz + k * vec3(0.7549, 0.5698, 0.3247)); if (z.z > uAire * 1.1) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec3 v0 = vec3(-0.5 + 0.7 * (z.x - 0.5), -1.4 - z.y, 1.6 + 1.6 * z.z), p = vec3(mix(${f(HOJA.x[0] + 0.02)}, ${f(HOJA.x[1] - 0.02)}, z.x), mix(${f(HOJA.y[0] + 0.25)}, ${f(HOJA.y[1])}, z.y), ${f(HOJA.z)}) + v0 * d + vec3(0.0, -4.0, -1.8) * d * d, v = v0 + vec3(0.0, -8.0, -3.6) * d; vec3 V = cameraPosition - p; vX = position.x;
        vA = 0.34 * (1.0 - smoothstep(0.55, 1.0, d / vida)) * smoothstep(0.15, 0.35, length(V)); gl_Position = projectionMatrix * viewMatrix * vec4(p + normalize(cross(v, V)) * 0.0011 * position.x + v * 0.011 * position.y, 1.0); }`,
      fragmentShader: `precision highp float; varying float vA, vX; ${CIELO} ${SALIDA} void main(){ float a = vA * (1.0 - vX * vX); gl_FragColor = vec4(salida(mix(uHorizonte, uClaro, 0.7) * (1.6 + uDestello)) * a, a); }` })); m.frustumCulled = false; m.renderOrder = 39; m.name = 'cuela'; return m;
  }

  #nace(escala = 1, k, u, v, r) {
    if (this.g.length >= MAX) return; const z = this.azar; if (k === undefined) { const q = z(); k = this.reparto.findIndex((x) => q <= x); const V = VIDRIOS[k]; u = 0.006 + z() * (V.w - 0.012); v = 0.006 + z() * (V.h - 0.012); r = (0.0012 + 0.0017 * Math.pow(z(), 2.2)) * escala; for (const o of this.g) if (o.k === k && Math.hypot(o.u - u, o.v - v) < o.R + r) { o.R = Math.min(TOPE, Math.cbrt(o.R ** 3 + r ** 3)); return; } } // cae encima de otra: la engorda
    this.g.push({ k, u, v, R: r, r: r * 0.5, vel: 0, lat: 0, gira: 0, cuesta: 0.8 + 0.5 * z(), deja: 0.012 + 0.03 * z(), pu: u, pv: v, frena: 0 });
  }
  /** La rociada de un golpe llega al cristal del norte cuando suena en él (js/sonido.js): 0,75 s después. Los golpes corrientes sólo salpican; la ola grande lo tapa con una lámina de agua que luego escurre (uLamina, en js/cristal.js). */
  rocia(ev) { if (ev.grande) this.lamina = { t: ev.t + LLEGA, lava: false }; else if (ev.f > 0.28) this.salpica = { t: ev.t + LLEGA, n: Math.round(140 * (ev.f - 0.22)) }; }
  #azota(dt, t) {
    const z = this.azar, S = this.salpica, L = this.lamina, uno = (R0, R1, alto) => { const k = NORTE[Math.floor(z() * NORTE.length)], V = VIDRIOS[k]; this.#nace(1, k, 0.006 + z() * (V.w - 0.012), V.h * (alto + (1 - alto) * z()) - 0.006, R0 + (R1 - R0) * z() * z()); };
    if (S && t >= S.t) { for (let i = 0; i < S.n; i++) uno(0.0011, 0.0034, 0); this.salpica = null; }
    const e = L ? t - L.t : -1; if (L && (e > DURA || e < -2)) this.lamina = null; if (!this.lamina || e < 0) { U.uLamina.value.set(0, 0); return; } U.uLamina.value.set(e, 1);
    if (!L.lava && e > 0.25) { L.lava = true; this.g = this.g.filter((o) => VIDRIOS[o.k].muro !== 'N'); for (const k of NORTE) { const V = VIDRIOS[k], n = Math.ceil(V.w * PXM / 24); for (let i = 0; i < n && this.trazos < TRAZOS; i++) { const x = ATLAS[k][0] + (i + 0.5) / n * V.w * PXM; this.rastro.a[0].setXYZW(this.trazos++, x, ATLAS[k][1] + V.h * PXM, Math.floor(x) + 14.5 / 16, ATLAS[k][1]); } } } // se lleva las gotas, el rocío y el vaho
    if (e > 1.3 && e < 5) { this.gotea = (this.gotea ?? 0) + dt * 20; while (this.gotea > 1) { this.gotea--; uno(0.002, 0.0042, 0.45); } } // las que quedan atrás
  }
  actualiza(dt, t, racha) {
    this.#azota(dt, t);
    this.hilos.visible = U.uLluvia.value > 0.02; this.cuela.visible = U.uAire.value > 0.03 && this.hilos.visible || this.calienta > 0; this.calienta -= dt; if (!dt) return; dt = Math.min(dt, 0.05); const z = this.azar, G = this.g, ll = U.uLluvia.value;
    this.debe += dt * ll * (12 + 30 * racha); while (this.debe > 1) { this.debe--; this.#nace(); }
    for (let i = 0; i < G.length; i++) {
      const o = G[i], V = VIDRIOS[o.k]; o.R += 0.000035 * ll * dt; const pasa = o.R / (RESBALA * o.cuesta);
      if (pasa > 1 || o.vel > 0.004) { // se despega, corre a tirones y pierde agua en el rastro
        if (o.frena > 0) o.frena -= dt; else if (z() < dt * 1.1) o.frena = 0.1 + 0.5 * z() * z(); const meta = Math.max(0, pasa * pasa - 0.92) * (o.frena > 0 ? 0.02 : 0.38); o.vel += (Math.min(meta, 0.45) - o.vel) * (1 - Math.exp(-dt * 7));
        o.gira -= dt * o.vel; if (o.gira <= 0) { o.gira = 0.004 + 0.014 * z(); o.lat = (z() - 0.5) * 0.7; } const dv = o.vel * dt, viento = V.muro === 'E' ? 0.25 : V.muro === 'O' ? -0.25 : 0; o.u += (o.lat + viento * racha) * dv; o.v -= dv; o.R = Math.max(0.0007, o.R - dv * 0.0021); o.deja -= dv;
        if (o.deja <= 0) { o.deja = 0.01 + 0.035 * z(); this.#nace(1, o.k, o.u, o.v + o.R * 2.6, 0.0005 + 0.0006 * z()); }
        for (let j = G.length - 1; j >= 0; j--) { const b = G[j]; if (b === o || b.k !== o.k || b.v > o.v + o.R) continue; const du = b.u - o.u, dw = b.v - o.v, D = o.R + b.R; if (du * du + dw * dw < D * D * 0.9) { const m = b.R ** 3 / (b.R ** 3 + o.R ** 3); o.R = Math.min(TOPE, Math.cbrt(o.R ** 3 + b.R ** 3)); o.u += du * m; if (dw < 0) o.v += dw * m; o.frena = 0; G.splice(j, 1); if (j < i) i--; } } // se traga las que encuentra
        o.u = Math.min(V.w - 0.002, Math.max(0.002, o.u)); if (o.v < o.R) { this.#marca(o); G.splice(G.indexOf(o), 1); i--; continue; }
      }
      o.r += (o.R - o.r) * (1 - Math.exp(-dt * 14));
    }
    const [aO, aF] = this.gotas.a; G.forEach((o, i) => { const V = VIDRIOS[o.k]; aO.setXYZW(i, V.o[0] + V.U[0] * o.u, V.o[1] + o.v, V.o[2] + V.U[2] * o.u, o.r); aF.setXYZW(i, V.U[0], V.U[2], Math.min(1.3, o.vel * 9), V.hoja ? 1 : 0); }); this.gotas.g.instanceCount = G.length; for (const a of this.gotas.a) { a.clearUpdateRanges(); a.addUpdateRange(0, G.length * 4); a.needsUpdate = true; } this.malla.visible = G.length > 0;
    this.reloj += dt; this.borra += dt;
  }
  #marca(o) { // un trazo desde donde estaba la última vez. Empaquetado: x, y del origen; x entera y radio en la fracción; y del final
    if (this.trazos >= TRAZOS) return; const A = ATLAS[o.k], r = Math.min(15, o.R * PXM * 1.15); this.rastro.a[0].setXYZW(this.trazos++, A[0] + o.pu * PXM, A[1] + o.pv * PXM, Math.floor(A[0] + o.u * PXM) + r / 16, A[1] + o.v * PXM); o.pu = o.u; o.pv = o.v;
  }
  /** En este fotograma se va a pintar: es cuando la mano tiene que dejar su huella. */
  get toca() { return this.reloj >= 1 / 26; }
  /** La mano pasa por el vidrio k, de (u0, v0) a (u1, v1), con un radio r; todo en metros. Limpia por donde pasa y empaña alrededor (el y del origen, negativo). */
  pisa(k, u0, v0, u1, v1, r) { if (this.trazos + 1 >= TRAZOS) return; const A = ATLAS[k], V = VIDRIOS[k], w = (x) => A[0] + Math.min(V.w, Math.max(0, x)) * PXM, h = (y) => A[1] + Math.min(V.h, Math.max(0, y)) * PXM; for (const [s, q] of [[-1, r + 0.017], [1, r]]) this.rastro.a[0].setXYZW(this.trazos++, w(u0), s * h(v0), Math.floor(w(u1)) + Math.min(15, q * PXM) / 16, -h(v1)); }
  /** Pone al día la textura de los rastros, unas 24 veces por segundo. Se llama antes de dibujar la escena, también dentro de una sesión de VR. */
  pinta(renderer) {
    if (this.reloj < 1 / 26 && !this.limpia) return; this.reloj = 0; for (const o of this.g) if (o.pv - o.v > 0.0008) this.#marca(o); const cierra = this.borra > 0.11; if (!this.trazos && !cierra && !this.limpia) return;
    this.cierra.visible = cierra; if (cierra) { this.borra = 0; this.cierra.material.uniforms.uM.value = ++this.vez % 3 ? 0 : 1; } this.rastro.g.instanceCount = this.trazos; const a = this.rastro.a[0]; a.clearUpdateRanges(); a.addUpdateRange(0, this.trazos * 4); a.needsUpdate = true;
    const rt = renderer.getRenderTarget(), xr = renderer.xr.enabled, ac = renderer.autoClear; renderer.xr.enabled = false; renderer.autoClear = false; renderer.setRenderTarget(this.rt); if (this.limpia) { const c = new THREE.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(c); renderer.setClearColor(0, 0); renderer.clear(); renderer.setClearColor(c, al); this.limpia = false; }
    renderer.render(this.escena, this.camara); renderer.setRenderTarget(rt); renderer.xr.enabled = xr; renderer.autoClear = ac; this.trazos = 0;
  }
}
