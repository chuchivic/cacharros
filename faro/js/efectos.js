// Lo que se ve de cada golpe: la espuma que sube por la roca, el polvo que cae del techo y lo que tiembla o se balancea dentro.
// La vista no se mueve nunca: tiemblan las cosas, no quien mira.
import * as THREE from 'three';
import { CIELO, SALIDA } from './glsl.js';
import { material, U } from './mundo.js';
import { SALA } from './sala.js';
import { topeDe } from './mar.js';

const MEZCLA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const MOVIL = (c, viento, g) => { // con rozamiento: posición exacta en cualquier instante, sin simular nada en JS
  const vt = `vec3(${viento[0].toFixed(3)}, ${(-g / c).toFixed(3)}, ${viento[1].toFixed(3)})`;
  return `vec3 vt = ${vt}; float q = (1.0 - exp(-${c.toFixed(3)} * d)) / ${c.toFixed(3)}; vec3 c = aO.xyz + (aV.xyz - vt) * q + vt * d;`;
};

/** Cartelitos en un anillo: cada tanda pisa a los más viejos. Una llamada, y ninguna cuando no hay nada en el aire. */
class Nube {
  constructor(n, op) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    this.a = ['aO', 'aV', 'aR'].map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; });
    for (let i = 0; i < n; i++) this.a[0].setW(i, -1e4);
    this.n = n; this.i = 0; this.hasta = -1; this.malla = new THREE.Mesh(g, material({ ...MEZCLA, ...op })); this.malla.frustumCulled = false; this.malla.visible = false;
  }
  pon(o, t0, v, vida, r) { const i = this.i; if (this.hasta - t0 > 30) this.hasta = -1; /* el reloj ha vuelto atrás (pruebas) */ this.a[0].setXYZW(i, ...o, t0); this.a[1].setXYZW(i, ...v, vida); this.a[2].setXYZW(i, ...r); this.i = (i + 1) % this.n; this.hasta = Math.max(this.hasta, t0 + vida); }
  sube() { for (const a of this.a) a.needsUpdate = true; }
  actualiza(t) { this.malla.visible = t < this.hasta && t > this.hasta - 30; }
}
const CABEZA = 'attribute vec4 aO, aV, aR; uniform float uT; varying vec2 vUv, vR; varying float vE, vA; varying vec3 vP;';
const CARTEL = 'vec3 F = normalize(cameraPosition - c), D = normalize(vec3(F.z, 0.0, -F.x) + vec3(1e-5, 0.0, 0.0)), S = cross(F, D); float gi = aR.y + aR.z * e, co = cos(gi), si = sin(gi); vec2 k = vec2(position.x * co - position.y * si, position.x * si + position.y * co) * tam; vP = c + D * k.x + S * k.y; vUv = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);';

export class Efectos {
  constructor(M, azar = Math.random) {
    this.M = M; this.azar = azar; this.t = 0; this.pend = { x: 0, z: 0, vx: 0, vz: 0 }; this.tiembla = 0; this.taza = 0; this.sopla = 0; this.aire = 0; this.baila = { x: 0, y: 0, z: 0, rx: 0, rz: 0 }; this.calienta = 0; this.debe = 0; // baila: el tembleque de lo que hay en la mesa
    this.grupo = new THREE.Group(); this.grupo.name = 'efectos';
    const luzF = 'vec3 luz = mix(uHorizonte, uClaro, 0.45) * (1.0 + uDestello);';
    // la rociada: jirones de agua estirados hacia donde salieron, que se rompen en gotas según envejecen. aR: tamaño, cuánto se estira, cuánto cubre, azar
    this.espuma = new Nube(460, {
      vertexShader: `${CABEZA} varying float vC; uniform vec2 uLamina, uHoja; void main(){ float d = uT - aO.w, e = d / aV.w; if (d < 0.0 || e >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        ${MOVIL(0.85, [0.6, 4.2], 9.81)} if (uLamina.y > 0.0 && uLamina.x > 0.25 && uLamina.x < 0.8 && uHoja.x > 0.999 && cameraPosition.z > -1.55 && c.z < -4.0) { float x = mix(cameraPosition.x, c.x, (cameraPosition.z + 1.6) / (cameraPosition.z - c.z)); if (abs(x) < 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } } // detrás de la lámina de agua no se ve
        float tam = aR.x * (0.5 + 1.1 * sqrt(e)), es = mix(aR.y, 1.0 + 0.3 * (aR.y - 1.0), smoothstep(0.1, 0.9, e)); vR = vec2(aR.w, fract(aR.w * 7.31)); vE = e; vC = aR.z;
        vA = smoothstep(0.0, 0.05, e) * (1.0 - smoothstep(0.55, 1.0, e)) * smoothstep(2.9, 5.5, length(c.xz) - tam) * smoothstep(${(SALA.mar - 1.5).toFixed(1)}, ${(SALA.mar + 1).toFixed(1)}, c.y);
        vec3 F = normalize(cameraPosition - c), T = aV.xyz + vec3(6.0 * (aR.w - 0.5), 0.5, 6.0 * (fract(aR.w * 13.7) - 0.5)); T = normalize(T - F * dot(T, F) + vec3(0.0, 1e-4, 0.0)); vec3 S = cross(T, F); vUv = position.xy; vP = c + (S * position.x / es + T * position.y) * tam * sqrt(es); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
      fragmentShader: `precision highp float; uniform sampler2D tGotas; uniform vec3 uHazC; varying vec2 vUv, vR; varying float vE, vA, vC; varying vec3 vP; ${CIELO} ${SALIDA}
        void main(){ float r = dot(vUv, vUv); if (r > 1.0) discard; float n = texture2D(tRuido, vUv * vec2(0.21, 0.08) + vR).g, g = texture2D(tRuido, vUv * vec2(0.62, 0.27) + vR.yx).r, bo = 1.0 - r;
          float den = 1.25 * bo + (n - 0.5) * 2.6 + (g - 0.5) * 2.0 - 0.3 - 0.55 * vE, cuerpo = smoothstep(0.0, 1.15, den) * smoothstep(0.0, 0.5, bo) * 0.9; // bruma con grumos, que por los bordes se deshace en gotas sueltas
          float suelta = texture2D(tGotas, vUv * vec2(0.9, 0.62) + vR).b * smoothstep(-0.55, 0.5, den) * smoothstep(0.0, 0.7, bo);
          float a = max(cuerpo, 0.7 * suelta) * vA * vC; if (a < 0.006) discard;
          ${luzF} float dist = length(cameraPosition - vP); vec3 V = (vP - cameraPosition) / dist; vec3 col = luz * (0.3 + 0.84 * g + 0.2 * vUv.y * (1.0 - vE) + 0.25 * suelta); float lat = abs(vP.x * uHaz.y - vP.z * uHaz.x); col += uHazC * 0.1 * exp(-lat * lat * 0.05);
          col = mix(col, bruma(normalize(V.xz)), niebla(dist)); gl_FragColor = vec4(salida(col) * a, a); }`,
    });
    this.espuma.malla.renderOrder = 25; this.espuma.malla.name = 'espuma';
    this.polvo = new Nube(90, {
      vertexShader: `${CABEZA} void main(){ float d = uT - aO.w, e = d / aV.w; if (d < 0.0 || e >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        ${MOVIL(9, [0.012, 0.03], 3.6)} c.x += 0.02 * sin(d * 1.7 + aR.y); c.z += 0.02 * cos(d * 1.3 + aR.y * 2.0); float tam = aR.x; vR = aR.zw; vE = e; vA = smoothstep(0.0, 0.03, e) * (1.0 - smoothstep(0.7, 1.0, e)) * smoothstep(0.0, 0.06, c.y); ${CARTEL} }`,
      fragmentShader: `precision highp float; uniform vec3 uLamp; uniform float uLampI; varying vec2 vUv, vR; varying float vE, vA; varying vec3 vP; ${CIELO} ${SALIDA}
        void main(){ float r = dot(vUv, vUv); if (r > 1.0) discard; float a = (1.0 - smoothstep(0.15, 1.0, r)) * vA * 0.6; vec3 L = uLamp - vP; ${luzF} vec3 col = vec3(0.62, 0.58, 0.52) * (vec3(1.0, 0.47, 0.155) * uLampI / (dot(L, L) + 0.12) * 0.5 + luz * 0.7); gl_FragColor = vec4(salida(col) * a, a); }`,
    });
    this.polvo.malla.renderOrder = 38; this.polvo.malla.name = 'polvo'; this.grupo.add(this.espuma.malla, this.polvo.malla);
  }

  golpe(ev) {
    const z = this.azar, { f, t } = ev, an0 = Math.atan2(ev.z, ev.x), r = Math.hypot(ev.x, ev.z), sube = ev.grande ? 32 : 10 + 16 * f, abre = 0.3 + 0.42 * f, m = ev.grande ? 11 : Math.round(3 + 6 * f), por = ev.grande ? 13 : Math.round(9 + 12 * f), sale = SALA.mar + (ev.y - SALA.mar) * 0.3;
    // revienta en chorros, cada uno con su fuerza y su momento; el del centro sube más y antes
    for (let k = 0; k < m; k++) {
      const l = ((k + z()) / m * 2 - 1) * abre, c = 1 - Math.abs(l) / abre, a = an0 + l, v = sube * (0.45 + 0.4 * c + 0.22 * z()), t1 = t + (1 - c) * 0.3 + z() * 0.12, cae = (z() - 0.35) * 2.4, R = r + (z() - 0.5) * 2, tu = l / abre * (3 + 6 * f) + (z() - 0.5) * 4; // se abren en abanico
      for (let i = 0; i < por; i++) { const u = (i + z()) / por, w = 1 - u; this.espuma.pon([Math.cos(a) * R + (z() - 0.5) * 0.9, sale + z(), Math.sin(a) * R + (z() - 0.5) * 0.9], t1 + 0.1 * w * z(), [Math.cos(a) * cae - Math.sin(a) * (tu * u + (z() - 0.5) * 5 * (0.3 + u)), v * (0.25 + 0.75 * u), Math.sin(a) * cae + Math.cos(a) * (tu * u + (z() - 0.5) * 5 * (0.3 + u))], 1.1 + 0.9 * f + z() * 0.7, [(0.4 + 0.62 * w + 0.35 * z()) * (0.8 + 0.5 * f), 1.3 + 1.3 * u * z() + 0.4 * u, 0.75 + 0.25 * z(), z()]); }
    }
    // y una neblina que se queda y se la lleva el viento
    for (let i = 0, n = Math.round(8 + 16 * f); i < n; i++) { const a = an0 + (z() + z() - 1) * abre * 1.2, R = r + (z() - 0.6) * 3; this.espuma.pon([Math.cos(a) * R, sale + z() * 2, Math.sin(a) * R], t + 0.15 + z() * 0.5, [(z() - 0.5) * 3, sube * (0.2 + 0.55 * z()), (z() - 0.3) * 2], 2 + 1.6 * f + z(), [(0.9 + 0.7 * z()) * (0.7 + 0.5 * f), 1.1, 0.35 + 0.2 * z(), z()]); }
    this.espuma.sube();
    if (f > 0.45) {
      const m = Math.round(20 + 65 * (f - 0.45) / 0.55), g = 3 + Math.floor(3 * f), focos = Array.from({ length: g }, () => [(z() - 0.5) * 2.3, (z() - 0.5) * 2.3]); // cae de las juntas del techo, a montoncitos
      for (let i = 0; i < m; i++) { const [x, y] = focos[i % g], e = z(); this.polvo.pon([x + (z() - 0.5) * 0.35, SALA.alto - 0.03, y + (z() - 0.5) * 0.05], t + 0.05 + e * e * 1.1, [(z() - 0.5) * 0.15, -0.2 - z() * 0.5, (z() - 0.5) * 0.15], 4 + z() * 2.2, [0.0014 + 0.003 * z() * z(), z() * 6.28, z() * 3, z()]); }
      this.polvo.sube();
    }
    this.tiembla = Math.max(this.tiembla, f); this.taza = Math.max(this.taza, f); if (f > 0.4) this.sopla = f;
    // el empujón viene del norte, con algo de lado
    this.pend.vx += 0.3 * f; this.pend.vz += 0.3 * f * (z() - 0.5) * 1.2;
  }

  /** El trueno se nota en los vidrios y, si es cercano, en la taza. */
  trueno(r) { if (r.f > 0.4) { this.tiembla = Math.max(this.tiembla, 0.5 * r.f); this.taza = Math.max(this.taza, 0.28 * (r.f - 0.4)); } }

  /** El viento le arranca el labio a la ola grande mientras viene, y al tropezar con las peñas salta por delante. */
  #labio(dt, t, o) {
    if (o.a < 5 || o.s < -150 || o.s > -13) return; const z = this.azar, rompe = Math.min(1, Math.max(0, (o.s + 42) / 16)); this.debe += dt * (22 + 50 * rompe); if (this.debe < 1) return;
    while (this.debe >= 1) {
      this.debe--; const l = (z() + z() - 1) * (55 - 33 * rompe) + 2, s = o.s + 2 + Math.min(0.5 * o.a, 2.2 + 0.25 * o.a), x = o.x * s - o.z * l, y = o.z * s + o.x * l, R = Math.hypot(x, y); if (R < 9) continue; const v = 13 + 5 * z(), h = SALA.mar + topeDe(o.a, R) - 0.6 + 0.8 * z();
      this.espuma.pon([x, h, y], t, [o.x * v + (z() - 0.5) * 3, 1.5 + 3 * z() + rompe * 9 * z(), o.z * v], 0.9 + 0.9 * z(), [(0.7 + 0.9 * z()) * (1 - 0.15 * rompe), 1.6 + z(), 0.35 + 0.4 * rompe, z()]);
    }
    this.espuma.sube();
  }

  /** aire: el que entra por la ventana, de 0 a 1. grande: por dónde va la ola grande (Oleada.grande). */
  actualiza(dt, t, aire = 0, grande = null) {
    if (grande && dt) this.#labio(dt, t, grande);
    this.t = t; this.aire = aire; this.espuma.actualiza(t); this.polvo.actualiza(t); if (this.calienta > 0) { this.calienta -= dt; this.espuma.malla.visible = this.polvo.malla.visible = true; } const P = this.pend, W2 = 3.35 ** 2, M = this.M;
    for (let q = 0, h = dt / 2; q < 2; q++) { P.vx += (-W2 * P.x - 0.42 * P.vx + aire * (0.62 + 0.45 * Math.sin(t * 2.7) * Math.sin(t * 1.1 + 2))) * h; P.vz += (-W2 * P.z - 0.42 * P.vz) * h; P.x += P.vx * h; P.z += P.vz * h; }
    const tope = 0.14; P.x = Math.max(-tope, Math.min(tope, P.x)); P.z = Math.max(-tope, Math.min(tope, P.z));
    M.lampara.rotation.set(0.006 * Math.sin(t * 1.9) - P.x, 0, 0.005 * Math.sin(t * 2.13 + 1) + P.z);
    this.tiembla *= Math.exp(-dt / 0.6); this.taza *= Math.exp(-dt / 0.42); this.sopla *= Math.exp(-dt / 0.35); if (this.tiembla < 1e-3) this.tiembla = 0; U.uTiembla.value = this.tiembla;
    const a = this.taza > 0.02 ? this.taza : 0; const B = this.baila; B.x = a * 0.0006 * Math.sin(t * 131); B.y = a * 0.0016 * Math.abs(Math.sin(t * 74)); B.z = a * 0.0006 * Math.sin(t * 117 + 1); B.rx = a * 0.014 * Math.sin(t * 74); B.rz = a * 0.014 * Math.sin(t * 91 + 2);
  }
  /** Factor de la llama: el golpe la encoge un momento, y el aire la hace temblar. */
  get llama() { const t = this.t, a = this.aire; return (1 - 0.3 * this.sopla * (0.6 + 0.4 * Math.sin(t * 41))) * (1 - a * (0.24 + 0.2 * Math.sin(t * 13.7) * Math.sin(t * 5.3) + 0.12 * Math.sin(t * 29 + 3 * Math.sin(t * 3.1)))); }
}
