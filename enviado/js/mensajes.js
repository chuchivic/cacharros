// Los demás mensajes: los que se leen (unas decenas, colocados por el segundo en que pasan) y el gentío (mil y pico, cada uno con su estela).
import * as THREE from 'three';
import { material, malla, U, GENTIO, NEON, PALETA, TRAMOS, PASO } from './mundo.js';
import { MENSAJES, DE_RAMA, AUDIO, CADENA, HABLAR, acota, azar, suave } from './ruta.js';

const MAX = 80, LEJOS = 72;
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** Bocadillo de canto redondo con pico. aE: esquina (-1..1) y desvío desde ella, para que el radio no cambie con el tamaño. */
function bocadillo() {
  const O = [], R = 0.24, arco = (sx, sy, a0) => { for (let i = 0; i <= 4; i++) { const a = a0 + i * Math.PI / 8; O.push([sx, sy, Math.cos(a) * R - sx * R, Math.sin(a) * R - sy * R]); } };
  arco(1, 1, 0); arco(-1, 1, Math.PI / 2); O.push([-1, -1, 0, 0.42], [-1, -1, -0.30, -0.10], [-1, -1, 0.42, 0]); arco(1, -1, 1.5 * Math.PI);
  const e = [], q = [], n = [], ix = [], N = O.length, v = (o, z, nx, ny, nz) => { e.push(...o); q.push(0, 0, z); n.push(nx, ny, nz); return e.length / 4 - 1; };
  const c = v([0, 0, 0, 0], 1, 0, 0, 1), f = O.map((o) => v(o, 1, 0, 0, 1)); for (let i = 0; i < N; i++) ix.push(c, f[i], f[(i + 1) % N]);
  for (let i = 0; i < N; i++) { const a = O[i], b = O[(i + 1) % N], A = [a[0] * 2 + a[2], a[1] + a[3]], B = [b[0] * 2 + b[2], b[1] + b[3]], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, k = [v(a, 1, dy / l, -dx / l, 0), v(b, 1, dy / l, -dx / l, 0), v(a, -1, dy / l, -dx / l, 0), v(b, -1, dy / l, -dx / l, 0)]; ix.push(k[0], k[2], k[1], k[1], k[2], k[3]); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 4)); g.setIndex(ix); return g;
}
const COLOCA = 'attribute vec4 aP, aD, aUV, aC; varying vec2 vP, vD; varying vec3 vW, vN; varying vec4 vC, vU; mat3 gira(float a){ float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }';

export class Mensajes {
  constructor(lamina) {
    this.l = lamina; this.grupo = new THREE.Group(); const g = bocadillo(), h = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); h.index = q.index; h.setAttribute('position', q.attributes.position); this.a = {}; for (const k of ['aP', 'aD', 'aUV', 'aC']) { const b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); b.setUsage(THREE.DynamicDrawUsage); this.a[k] = b; g.setAttribute(k, b); h.setAttribute(k, b); }
    const propios = { tImg: { value: lamina.textura } };
    this.cuerpo = malla(g, material({ propios, vert: /* glsl */`attribute vec4 aE; ${COLOCA} void main(){ vec2 r = aE.xy * aD.xy + aE.zw * min(1.0, aD.y * 2.0); vec3 p = vec3(r, position.z * 0.09) * aD.z; vP = r; vD = aD.xy; vC = aC; vU = aUV; mat3 G = gira(aP.w); vN = normal; vW = aP.xyz + G * p; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
      frag: /* glsl */`uniform sampler2D tImg; varying vec2 vP, vD; varying vec3 vW, vN; varying vec4 vC, vU;
        void main(){ vec2 q = abs(vP) - vD + 0.24; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.24; vec3 c; vec2 uv = vP / vD * 0.5 + 0.5; float foto = step(1.5, vC.a), viva = foto > 0.5 ? vC.a - 2.0 : vC.a;
          if (vN.z < 0.5) c = vC.rgb * 1.7 * viva; else { c = vC.rgb * (0.16 + 0.16 * uv.y) * viva; if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) { vec4 t = texture2D(tImg, vU.xy + uv * vU.zw); vec3 k = pow(t.rgb, vec3(2.2)); c = mix(c, foto > 0.5 ? k * 0.9 : k * 1.5, t.a * (foto > 0.5 ? smoothstep(-0.07, -0.10, d) : 1.0)); }
            c += (vC.rgb * 1.8 + 0.12) * viva * smoothstep(-0.075, -0.045, d); }
          gl_FragColor = vec4(revela(bruma(c, vW)), 1.0); }` }), 'mensajes', 3, false);
    this.halo = malla(h, material({ propios, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vert: /* glsl */`${COLOCA} void main(){ vD = aD.xy; vP = position.xy * (aD.xy + 0.8); vC = aC; vU = aUV; vN = vec3(0.0); vW = aP.xyz + gira(aP.w) * vec3(vP * aD.z, -0.12); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
      frag: 'varying vec2 vP, vD; varying vec3 vW; varying vec4 vC; void main(){ vec2 q = abs(vP) - vD + 0.24; float d = max(length(max(q, 0.0)) - 0.24, 0.0), a = max(0.0, 1.0 - d / 0.78); gl_FragColor = vec4(pow(vC.rgb, vec3(0.6)) * a * a * a * 0.42 * exp(-length(vW - cameraPosition) * uNieb * 1.2), 1.0); }' }), 'halos', 120, false);
    this.grupo.add(this.cuerpo, this.halo, this.#gentio(), this.#audio()); this.n = 0;
    const lista = (m, i) => ({ t: m[0], x: m[1], y: m[2], v: m[3], k: m[4], alto: m[5], c: m[4].startsWith('gato') ? 0xffffff : PALETA[(i * 5 + 1) % PALETA.length] }); this.todos = MENSAJES.map(lista); this.rama = DE_RAMA.map(([c, l, ...m], i) => ({ ...lista(m, i + 3), cruce: c, lado: l }));
  }
  #gentio(N = 1300) {
    const g = new THREE.InstancedBufferGeometry(), p = [], ix = []; for (const z of [0, 1]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(x, y, z); ix.push(0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    const a = new Float32Array(N * 4), b = new Float32Array(N * 4); for (let i = 0; i < N; i++) { a.set([azar(i) * 6.2832, azar(i + 3000), azar(i + 6000), 0.25 + 0.75 * azar(i + 9000)], i * 4); b.set([...lin(PALETA[Math.floor(azar(i + 12000) * PALETA.length)]), i / N], i * 4); } g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = N;
    // cada uno va un poco más despacio o más deprisa que tú: position.z = 0, el bocadillo; 1, su estela, que se queda atrás
    return malla(g, material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, propios: { uMin: GENTIO.rMin, uMax: GENTIO.rMax, uCuanto: GENTIO.cuanto, uAnda: this.anda = { value: 0 } },
      vert: /* glsl */`attribute vec4 aR, aK; uniform float uMin, uMax, uCuanto, uAnda, uVel; uniform vec2 uCurva[${TRAMOS}]; uniform vec4 uHablar; varying vec2 vP; varying vec3 vC; varying float vA, vE;
        void main(){ float L = 240.0, v = (aR.w - 0.42) * 0.8, z = fract(aR.z + uAnda * v) * L - L + 14.0, r = mix(uMin, uMax, sqrt(aR.y)), a = aR.x + 0.25 * sin(uAnda * 40.0 * aR.w + aR.x * 5.0); vec2 c = vec2(cos(a), sin(a)) * r + vec2(0.0, 1.1);
          float dz = z - uHablar.z, h = uHablar.w * exp(-dz * dz / 160.0); vec2 e = c - uHablar.xy; float le = length(e) + 0.01; c += e / le * h * 3.6 * smoothstep(7.0, 0.0, le);
          float k = clamp(-z / ${PASO.toFixed(1)}, 0.0, ${(TRAMOS - 1.01).toFixed(2)}); int i = int(k); c += mix(uCurva[i], uCurva[i + 1], fract(k));
          float s = step(aK.w, uCuanto) * smoothstep(-L + 14.0, -L + 60.0, z) * smoothstep(13.0, 5.0, z), w = 0.16 + 0.22 * fract(aK.w * 91.7); vec3 p; vec2 t = vec2(-sin(a), cos(a)); vE = position.z;
          if (vE < 0.5) p = vec3(c + (position.x * vec2(1.0, 0.0) * w + position.y * vec2(0.0, 1.0) * 0.12) * s, z); else p = vec3(c + t * position.x * 0.045 * s, z + 0.05 + (position.y + 1.0) * 0.5 * (1.5 + uVel * 0.03) * s);
          vP = position.xy; vC = aK.rgb; vA = (vE < 0.5 ? 1.0 : 0.75 * (0.5 - 0.5 * position.y)) * (0.35 + 0.65 * smoothstep(-200.0, -40.0, z)) * mix(1.0, 0.30, smoothstep(-20.0, -5.0, z)); // de cerca se apagan: pasarían como destellos
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      frag: 'varying vec2 vP; varying vec3 vC; varying float vA, vE; void main(){ float a = vA; vec3 c = pow(vC, vec3(0.55)); if (vE < 0.5) { vec2 q = max(abs(vP) - vec2(0.72, 0.45), 0.0) / vec2(0.28, 0.55); float d = dot(q, q); if (d > 1.0) discard; float letra = step(abs(abs(vP.y) - 0.32), 0.13) * step(-0.65, vP.x) * step(vP.x, vP.y > 0.0 ? 0.6 : 0.15); c = c * 0.75 + letra * 0.6; } else a *= 1.0 - vP.x * vP.x; gl_FragColor = vec4(c * a, 1.0); }' }), 'gentío', 118, false);
  }
  #audio() { // el audio de siete minutos: un bocadillo de sesenta metros con su onda
    const A = AUDIO, g = new THREE.BoxGeometry(0.5, A.alto, A.largo, 1, 1, 1); this.largo = malla(g, material({ vert: 'varying vec3 vP, vW, vN; void main(){ vP = position; vN = normal; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', propios: { uSuena: this.suena = { value: 0 } },
      frag: /* glsl */`varying vec3 vP, vW, vN; uniform float uSuena; void main(){ vec2 m = vec2(${(A.largo / 2).toFixed(1)}, ${(A.alto / 2).toFixed(2)}), p = vec2(-vP.z, vP.y); vec2 q = abs(p) - m + 0.5; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.5; vec3 K = vec3(0.392, 1.0, 0.027), c = K * 0.035; if (d > 0.0 && abs(vN.x) > 0.5) discard;
        float x = p.x + m.x, h = 0.10 + 1.15 * smoothstep(0.34, 0.74, texture2D(tRuido, vec2(x * 0.021, 0.37)).r) * (0.55 + 0.45 * sin(x * 0.9)), y = abs(p.y) - h * m.y * 0.80 * smoothstep(0.0, 4.0, m.x - abs(p.x)); // una onda seguida: con barras parpadearía al pasar
        float oido = smoothstep(0.3, -0.3, x - 2.0 * m.x * uSuena); c += mix(vec3(0.10, 0.28, 0.03), vec3(0.9, 1.3, 0.5), oido) * (smoothstep(0.03, -0.03, y) * 0.55 + smoothstep(0.10, 0.04, abs(y)) * 1.1); c += K * 1.6 * smoothstep(-0.14, -0.08, d); if (abs(vN.x) < 0.5) c = K * 1.3; gl_FragColor = vec4(revela(bruma(c, vW)), 1.0); }` }), 'audio', 3, false); this.largo.visible = false; return this.largo;
  }
  pon(k, x, y, z, { alto = 1, giro = 0, color = 0xffffff, escala = 1, viva = 1 } = {}) {
    if (this.n >= MAX || escala < 0.01) return; const i = this.n++ * 4, [w, h] = this.l.mide(k, alto), foto = this.l.d.get(k).foto; this.a.aP.array.set([x, y, z, giro], i); this.a.aD.array.set([w / 2, h / 2, escala, 0], i); this.a.aUV.array.set(this.l.uv(k), i); this.a.aC.array.set([...lin(foto ? 0xffffff : color), viva + (foto ? 2 : 0)], i);
  }
  #curva(z) { const C = U.uCurva.value, k = acota(-z / PASO, 0, TRAMOS - 1.01), i = Math.floor(k), f = k - i; return [C[i].x + (C[i + 1].x - C[i].x) * f, C[i].y + (C[i + 1].y - C[i].y) * f]; }
  actualiza(dt, v, t) {
    this.n = 0; this.audioCerca = 0; U.uHablar.value.w = 0; const T = v.tau, anda = v.fase === 'anda';
    if (anda) {
      this.anda.value = (this.anda.value + dt * 0.16 * (v.modo === 'calma' ? 0.5 : 1)) % 1000;
      const pasa = (m) => { const z = (T - m.t) * m.v; if (z < -LEJOS || z > 9) return; const e = suave(-LEJOS, -LEJOS + 18, z), [cx, cy] = this.#curva(z), b = 0.10 * Math.sin(t * 1.1 + m.t * 7), k = -m.x / Math.abs(m.x); this.pon(m.k, m.x * (1 + 0.5 * suave(-8, -50, z)) + cx, m.y + cy + b, z, { alto: m.alto, giro: k * 0.34, color: m.c, escala: e }); };
      this.todos.forEach(pasa); for (const m of this.rama) if (v.ramas[m.cruce] === m.lado) pasa(m);
      { const A = AUDIO, u = (T - A.a) / (A.b - A.a), z0 = u * A.largo; this.largo.visible = z0 > -60 && z0 < A.largo + 14; if (this.largo.visible) { const [cx, cy] = this.#curva(Math.min(0, z0 - A.largo / 2)); this.largo.position.set(A.x + cx, A.y + cy, z0 - A.largo / 2); this.largo.scale.setScalar(1); this.suena.value = acota(u * 0.8 + 0.1); this.audioCerca = suave(-20, 0, z0) * suave(A.largo + 10, A.largo - 6, z0); this.pon('audio7', A.x + 0.4 + cx, A.y + A.alto / 2 + 1.0 + cy, z0 + 0.1, { alto: 0.9, giro: 0.3, color: NEON.lima }); } }
      { const H = HABLAR, z = (T - H.t) * H.v; if (z > -LEJOS && z < 12) { const [cx, cy] = this.#curva(z), x = -2.7 * suave(-28, -4, z) + cx; this.pon('hablar', x - 0.6, 1.5 + cy, z, { alto: 1.15, giro: 0.12, color: 0xff1020, escala: suave(-LEJOS, -LEJOS + 14, z) }); U.uHablar.value.set(x, 1.5 + cy, z, suave(-LEJOS, -40, z)); } }
      if (T > CADENA.t && T < CADENA.fin + 1.2) this.#cadena(T, v, t);
    } else this.largo.visible = false;
  }
  #cadena(T, v, t) { // cada copia sale de la que tenía a la mitad de su número
    const C = CADENA, sitio = (i) => { const a = 1.35 + i * 2.39996, r = i ? 3.6 + (i % 4) * 0.75 : 0; return i ? [Math.cos(a) * r, 1.4 + Math.sin(a) * r, -13 - (i % 5) * 2.4 - i * 0.15] : [0.4, 4.3, -13]; }, f = suave(C.fin - 0.6, C.fin + 1.0, T); // al final se deshacen sin pasarte por encima
    for (let i = 0; i < C.copias; i++) { const n = i ? Math.floor(Math.log2(i)) + 1 : 0, u = suave(0, 0.5, T - C.t - n * C.paso + (i ? 0 : 0.4)); if (u <= 0) continue; const a = sitio(i), b = sitio(i ? i - 2 ** (n - 1) : 0), z = a[2] * u + b[2] * (1 - u) - 14 * f, [cx, cy] = this.#curva(z); this.pon('cadena', a[0] * u + b[0] * (1 - u) + cx, a[1] * u + b[1] * (1 - u) + cy + 0.08 * Math.sin(t * 2 + i), z, { alto: 0.62, color: PALETA[(i * 3) % PALETA.length], escala: (1 - f) * (i ? 0.4 + 0.6 * u : u) * (0.85 + 0.15 * Math.cos(i)), giro: -a[0] * 0.05 }); }
  }
  /** Al acabar de colocar: manda a la tarjeta los que haya. */
  cierra() { for (const m of [this.cuerpo, this.halo]) { m.geometry.instanceCount = this.n; m.visible = this.n > 0; } if (this.n) for (const k in this.a) this.a[k].needsUpdate = true; this.grupo.children[2].visible = GENTIO.cuanto.value > 0.002; }
}
