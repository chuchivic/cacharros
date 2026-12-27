// Quien va por la sangre: glóbulos rojos que te acompañan, glóbulos blancos y plaquetas con los que se choca, y el polvillo que da velocidad.
// Todo se coloca en la tarjeta con la vía (doblado): aquí sólo se dice cuánto va cada cosa por delante.
import * as THREE from 'three';
import { material, DOBLA } from './mundo.js';
import { azar, BLANCOS, PLAQUETAS, LARGO, acota } from './ruta.js';

const inst = (base, n, at) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'normal', 'uv']) if (base.attributes[k]) g.setAttribute(k, base.attributes[k]); for (const [k, d] of Object.entries(at)) g.setAttribute(k, new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n; return g; };
const malla = (g, mat, nombre, orden) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = nombre; m.renderOrder = orden; return m; };
const GIRA = /* glsl */`mat3 gira(vec3 e, float a){ e = normalize(e); float c = cos(a), s = sin(a), o = 1.0 - c; return mat3(o * e.x * e.x + c, o * e.x * e.y + e.z * s, o * e.z * e.x - e.y * s, o * e.x * e.y - e.z * s, o * e.y * e.y + c, o * e.y * e.z + e.x * s, o * e.z * e.x + e.y * s, o * e.y * e.z - e.x * s, o * e.z * e.z + c); }`;

/** Perfil de un glóbulo rojo de radio 1: hundido por el centro y gordo por el borde. */
export const perfil = (r) => 0.5 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.30 + 2.0 * r * r - 1.12 * r ** 4) * 1.12;
export function globulo(seg = 20, n = 6) { const P = []; for (let i = 0; i <= n; i++) { const r = Math.sin(i / n * Math.PI / 2); P.push(new THREE.Vector2(r, -perfil(r))); } for (let i = n - 1; i >= 0; i--) { const r = Math.sin(i / n * Math.PI / 2); P.push(new THREE.Vector2(r, perfil(r))); } const g = new THREE.LatheGeometry(P, seg), N = g.attributes.normal, q = g.attributes.position; for (let i = 0; i < q.count; i++) if (Math.hypot(q.getX(i), q.getZ(i)) < 1e-4) N.setXYZ(i, 0, Math.sign(q.getY(i)), 0); return g; }

const CARNE = /* glsl */`vec3 gelatina(vec3 n, vec3 v, float ox, float luz, float lt){ float a = max(dot(n, vec3(0.25, 0.80, -0.54)), 0.0), f = 1.0 - max(dot(-v, n), 0.0); vec3 c = mix(sombra(ox) * 1.6, carne(ox) * 1.55, 0.25 + 0.75 * a); c += detras(ox) * (pow(f, 2.2) * 0.75 + 0.16 * max(dot(v, vec3(0.25, 0.80, -0.54)), 0.0)) * (0.55 + 0.45 * luz) * (0.9 + 0.1 * lt); vec3 r = reflect(v, n); return c + vec3(1.0, 0.80, 0.70) * pow(max(dot(r, vec3(0.25, 0.80, -0.54)), 0.0), 26.0) * 0.55; }`;

function rojos(n = 78) {
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a.set([(i + azar(i)) / n, azar(i + 200), 0.30 + 0.68 * Math.sqrt(azar(i + 400)), 0.40 + 0.30 * azar(i + 600)], i * 4); b.set([azar(i + 800) - 0.5, azar(i + 1000) - 0.5, azar(i + 1200) - 0.5, azar(i + 1400)], i * 4); }
  const u = { uDer: { value: 0 }, uPiel: { value: LARGO + 6 } }; return { u, malla: malla(inst(globulo(), n, { aC: a, aG: b }), material({ propios: u,
    vert: DOBLA + GIRA + /* glsl */`attribute vec4 aC, aG; uniform float uDer, uPiel; varying vec3 vP, vN, vL; varying vec3 vQ;
      void main(){ float L = 112.0, rel = mod(aC.x * L - uDer * (0.65 + 0.7 * aG.w), L) - 13.0; vec4 c = via(0, rel), z = via(2, rel); float tam = aC.w * mix(1.0, 0.80, z.w), R = c.w * 0.92 - tam;
        tam *= smoothstep(-13.0, -9.0, rel) * smoothstep(99.0, 84.0, rel) * (1.0 - z.w * smoothstep(5.0, 2.5, abs(rel))); float an = aC.y * 6.283 + uT * 0.10 * (aG.w - 0.5); float lu = via(3, rel).z; tam *= step(uS + rel, 1.0e4) * mix(1.0, smoothstep(-0.5, -2.0, rel - uPiel + uS), lu); vec2 off = max(R, 0.1) * mix(aC.z * (1.0 - 0.92 * z.w), 0.93, lu) * vec2(cos(an), sin(an));
        vec2 e = off - uOff; float le = max(length(e), 0.05); off = uOff + e / le * max(le, (1.55 + aC.w) * smoothstep(5.5, 1.8, abs(rel)) * (1.0 - z.w)); // los que van a tu lado te dejan sitio
        mat3 M = gira(aG.xyz + vec3(0.001), aG.w * 40.0 + uT * (0.35 + 0.8 * aG.w)); vec3 p = position; p.y *= 1.0 + 0.5 * z.w; p.xz *= 1.0 - 0.15 * z.w; vP = doblado(rel, off) + M * p * tam; vN = M * normal; vL = position; vQ = vec3(z.x, via(3, rel).x, rel); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    frag: CARNE + `varying vec3 vP, vN, vL; varying vec3 vQ; void main(){ vec3 d = vP - cameraPosition; float l = length(d); vec3 c = gelatina(normalize(vN), d / l, vQ.x, vQ.y, late(vQ.z)); c *= 0.42 + 0.58 * smoothstep(0.12, 0.72, length(vL.xz)); float ad = (vQ.z - uAdr) / 15.0; c += vec3(1.3, 0.6, 0.1) * exp(-ad * ad) * 0.35 * smoothstep(-24.0, -4.0, uAdr); gl_FragColor = vec4(revela(bruma(c, l, vQ.x, vQ.y)), 1.0); }` }), 'glóbulos rojos', 2) };
}

/** Blancos y plaquetas: van a la mitad de deprisa que tú, en el mismo sentido, y al chocar salen despedidos. */
function estorbos(base, lista, n, nombre, frag) { // en la tarjeta sólo están los n siguientes
  const D = lista.map((q, i) => [0, 0, -99, azar(i + 55)]), g = inst(base, n, { aO: new Float32Array(n * 4), aD: new Float32Array(n * 4) }), { aO, aD } = g.attributes; aO.setUsage(THREE.DynamicDrawUsage); aD.setUsage(THREE.DynamicDrawUsage); let ini = -1;
  const carga = (i0) => { ini = i0; for (let k = 0; k < n; k++) { const q = lista[i0 + k]; if (q) { aO.setXYZW(k, q.s, q.x, q.y, q.tam); aD.setXYZW(k, ...D[i0 + k]); } else { aO.setXYZW(k, -999, 0, 0, 0); aD.setXYZW(k, 0, 0, -99, 0); } } aO.needsUpdate = aD.needsUpdate = true; };
  return { malla: malla(g, material({ vert: DOBLA + GIRA + /* glsl */`attribute vec4 aO, aD; varying vec3 vP, vN, vL; varying vec3 vQ;
      void main(){ float rel = (aO.x - uS) * 0.5, th = uT - aD.z, k = step(0.0, aD.z) * (1.0 - exp(-3.5 * max(th, 0.0))); rel += k * 2.2; vec2 off = aO.yz + aD.xy * k * 1.3; float R = max(0.2, via(0, rel).w - aO.w * 0.9), lo = length(off); off *= min(1.0, R / max(lo, 0.01));
        float tam = aO.w * smoothstep(-13.0, -8.0, rel) * smoothstep(92.0, 70.0, rel), gol = step(0.0, aD.z) * exp(-3.0 * max(th, 0.0)) * sin(max(th, 0.0) * 14.0); mat3 M = gira(vec3(aD.w - 0.5, 0.6, fract(aD.w * 7.0) - 0.5), aD.w * 30.0 + uT * 0.5); vec3 q = M * position; q *= 1.0 + 0.22 * gol; vL = position; vP = doblado(rel, off) + q * tam; vN = M * normal; vQ = vec3(via(2, rel).x, via(3, rel).x, rel); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    frag: CARNE + 'varying vec3 vP, vN, vL; varying vec3 vQ; void main(){ vec3 d = vP - cameraPosition; float l = length(d); vec3 v = d / l, n = normalize(vN), c; float a = max(dot(n, vec3(0.25, 0.80, -0.54)), 0.0), f = 1.0 - max(dot(-v, n), 0.0);' + frag + 'gl_FragColor = vec4(revela(bruma(c, l * 0.8, vQ.x, vQ.y)), 1.0); }' }), nombre, 1),
    coloca(s) { let i = lista.findIndex((q) => (q.s - s) * 0.5 > -13); if (i < 0) i = lista.length; if (i !== ini) carga(i); }, choca(i, x, y, t) { D[i].splice(0, 3, x, y, t); carga(ini); }, vacia() { for (const d of D) d.splice(0, 3, 0, 0, -99); ini = -1; } };
}
function erizo(detalle, bulto) { // bola con bultos suaves
  const g = new THREE.IcosahedronGeometry(1, detalle), p = g.attributes.position, v = new THREE.Vector3(), N = Array.from({ length: 34 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 34, a = i * 2.39996; return new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); }), h = (u) => { let m = 0; for (const x of N) m = Math.max(m, u.dot(x)); return 1 + bulto * acota((m - 0.90) * 10) ** 1.5; }, n = g.attributes.normal, t = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); t.set(v.z, v.x, v.y).cross(v).normalize(); b.crossVectors(v, t); const e = 0.05, a = h(v); q.copy(v).addScaledVector(t, e).normalize(); q.multiplyScalar(h(q)); r.copy(v).addScaledVector(b, e).normalize(); r.multiplyScalar(h(r)); v.multiplyScalar(a); q.sub(v).cross(r.sub(v)).normalize(); if (q.dot(v) < 0) q.negate(); n.setXYZ(i, q.x, q.y, q.z); p.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/** Polvillo: el plasma, la adrenalina o el oxígeno, según por dónde se vaya. Está quieto en la sangre lenta de la pared: por eso pasa deprisa. */
function motas(n = 230) {
  const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([azar(i + 3000), azar(i + 3300) * 6.283, 0.25 + 0.72 * Math.sqrt(azar(i + 3600)), azar(i + 3900)], i * 4);
  const u = { uAnda: { value: 0 }, uOro: { value: 0 } }; return { u, malla: malla(inst(new THREE.PlaneGeometry(1, 1), n, { aM: a }), material({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, propios: u,
    vert: DOBLA + /* glsl */`attribute vec4 aM; uniform float uAnda, uOro; varying vec2 vU; varying vec4 vC; varying float vPu;
      void main(){ float L = 70.0, rel = mod(aM.x * L - uAnda, L) - 6.0; vec4 z = via(2, rel), c = via(0, rel); vec3 T = normalize(via(1, rel).xyz); float R = min(c.w, 7.0) * 0.93, pu = z.z, ra = R * mix(aM.z, 0.98 - 0.75 * fract(aM.w * 5.0 + uT * 0.45), pu); vec2 off = ra * vec2(cos(aM.y), sin(aM.y)); vec2 e = off - uOff; float le = max(length(e), 0.05); off = uOff + e / le * max(le, 1.15 * smoothstep(4.0, 1.5, abs(rel)));
        vec3 p = doblado(rel, off), vi = normalize(p - cameraPosition), la = normalize(cross(T, vi)); float g = mix(0.018 + 0.030 * aM.w * aM.w, 0.05 + 0.07 * aM.w, pu) * (1.0 + 0.8 * uOro), lar = g + mix(uVel * 0.022, uVel * 0.004, pu); vec3 lo = normalize(cross(vi, la)); lo = mix(T, lo, pu);
        p += la * position.x * 2.0 * g + lo * position.y * 2.0 * lar; vU = position.xy * 2.0; vPu = pu; float al = smoothstep(-6.0, -1.0, rel) * smoothstep(64.0, 40.0, rel) * smoothstep(0.7, 2.0, distance(p, cameraPosition)); vC = vec4(mix(mix(vec3(1.0, 0.50, 0.42), vec3(1.5, 0.95, 0.35), max(uOro, z.x * 0.6)), vec3(0.85, 1.10, 1.20), pu), al * mix(0.50 + 0.35 * uOro, 0.75, pu)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    frag: 'varying vec2 vU; varying vec4 vC; varying float vPu; void main(){ float r = length(vU); if (r > 1.0) discard; float a = mix(1.0 - r * r, 0.25 + 0.75 * smoothstep(0.55, 0.95, r) + smoothstep(0.35, 0.0, length(vU - vec2(-0.35, 0.40))), vPu) * smoothstep(1.0, 0.88, r) * vC.a; gl_FragColor = vec4(revela(vC.rgb) * a, a * 0.45); }' }), 'polvillo', 20) };
}

export class Sangre {
  constructor() {
    this.grupo = new THREE.Group(); this.r = rojos(); this.m = motas(); this.oro = 0;
    this.b = estorbos(erizo(9, 0.13), BLANCOS, 6, 'glóbulos blancos', 'float nu = smoothstep(0.55, 0.0, length(vL - vec3(0.15, 0.1, 0.2))); c = mix(vec3(0.27, 0.12, 0.22), vec3(0.92, 0.72, 0.62), 0.08 + 0.92 * a) * (0.75 + 0.30 * vQ.y); c *= 0.62 + 0.38 * smoothstep(0.99, 1.11, length(vL)); c += detras(vQ.x) * pow(f, 2.0) * 0.55; c = mix(c, vec3(0.40, 0.16, 0.52), 0.42 * smoothstep(0.75, 1.0, dot(-v, normalize(n + vec3(0.25, 0.1, 0.0)))));');
    this.p = estorbos(erizo(3, 0.45).scale(1, 0.55, 1), PLAQUETAS, 13, 'plaquetas', 'c = mix(vec3(0.34, 0.11, 0.02), vec3(1.25, 0.66, 0.15), 0.12 + 0.88 * a) + vec3(1.4, 0.9, 0.4) * pow(f, 2.0) * 0.7;');
    this.grupo.add(this.r.malla, this.b.malla, this.p.malla, this.m.malla); this.vacia();
  }
  vacia() { this.oro = 0; this.r.u.uDer.value = 30; this.b.vacia(); this.p.vacia(); }
  actualiza(dt, v, onda) { this.b.coloca(v.s); this.p.coloca(v.s); const u = this.r.u.uDer; u.value += dt * v.v * (0.10 - 0.20 * (onda - 0.4)) * (1 - v.tr.en('cap', v.s)); this.m.u.uAnda.value = (this.m.u.uAnda.value + v.v * dt) % 70; const q = v.adrenalina > 0 && v.tau < 34 ? 1 : 0; this.oro += (q - this.oro) * Math.min(1, dt * (q ? 1.5 : 0.4)); this.m.u.uOro.value = this.oro; }
}
export { CARNE, LARGO };
