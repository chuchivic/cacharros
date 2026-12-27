// El suelo: relieve real de 5 m del IGN, con calzadas, aceras y tierra pintadas en el sombreador a partir de distancias; y el horizonte.
import * as THREE from 'three';
import { material } from './horas.js';

const NX = 240, NZ = 400, LADO = 40; // celdas de 5 m por sector: 200 m
export class Relieve {
  constructor(buf, marco) { this.h = new Uint16Array(buf); [this.x0, this.z0] = marco; }
  punto(i, j) { return this.h[Math.min(NZ - 1, Math.max(0, i)) * NX + Math.min(NX - 1, Math.max(0, j))] / 100 - 20; }
  /** Altura exacta de los triángulos dibujados de cerca. */
  en(x, z) {
    const fx = Math.min(NX - 1.001, Math.max(0, (x - this.x0) / 5 - 0.5)), fz = Math.min(NZ - 1.001, Math.max(0, (z - this.z0) / 5 - 0.5)), j = Math.floor(fx), i = Math.floor(fz), a = fx - j, b = fz - i;
    const p = this.punto(i, j), q = this.punto(i, j + 1), r = this.punto(i + 1, j), s = this.punto(i + 1, j + 1); return a + b < 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
  }
  normal(i, j) { const x = this.punto(i, j - 1) - this.punto(i, j + 1), z = this.punto(i - 1, j) - this.punto(i + 1, j), l = Math.hypot(x, 10, z); return [x / l, 10 / l, z / l]; }
}

function sector(R, si, sj, paso) {
  const i0 = si * LADO, j0 = sj * LADO, i1 = Math.min(NZ - 1, i0 + LADO), j1 = Math.min(NX - 1, j0 + LADO), I = [], J = [], pos = [], nor = [], ind = [];
  for (let i = i0; i < i1; i += paso) I.push(i); I.push(i1); for (let j = j0; j < j1; j += paso) J.push(j); J.push(j1);
  const mete = (i, j, baja = 0) => { pos.push(R.x0 + 2.5 + j * 5, R.punto(i, j) - baja, R.z0 + 2.5 + i * 5); nor.push(...R.normal(i, j)); return pos.length / 3 - 1; };
  for (const i of I) for (const j of J) mete(i, j);
  const n = J.length; for (let a = 0; a < I.length - 1; a++) for (let b = 0; b < n - 1; b++) { const p = a * n + b; ind.push(p, p + n, p + 1, p + n + 1, p + 1, p + n); }
  const falda = (L, fuera) => { let ant = null; for (const [i, j, k] of L) { const v = mete(i, j, fuera ? 25 : 1.5 * paso); if (ant) ind.push(ant[0], k, v, ant[0], v, ant[1], ant[0], v, k, ant[0], ant[1], v); ant = [k, v]; } }; // tapa las rendijas entre niveles
  falda(J.map((j, b) => [i0, j, b]), i0 === 0); falda(J.map((j, b) => [i1, j, (I.length - 1) * n + b]), i1 === NZ - 1); falda(I.map((i, a) => [i, j0, a * n]), j0 === 0); falda(I.map((i, a) => [i, j1, a * n + n - 1]), j1 === NX - 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ind); g.computeBoundingSphere(); return g;
}

export class Terreno {
  constructor(R, { suelo, tinte }) {
    this.grupo = new THREE.Group(); this.grupo.name = 'terreno'; this.sectores = [];
    const mat = this.mat = material({
      uniforms: { tSuelo: { value: suelo }, tTinte: { value: tinte } },
      vertexShader: 'varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`
uniform sampler2D tSuelo, tTinte; varying vec3 vP, vN;
float junta(vec2 q, float ancho, float px) { vec2 f = abs(fract(q) - 0.5); float d = 0.5 - max(f.x, f.y); return (1.0 - smoothstep(ancho, ancho + px * 1.5, d)) * clamp(1.2 - px * 3.0, 0.0, 1.0); }
void main() {
  vec2 m = enMapa(vP.xz), p = vP.xz; vec3 s = (texture2D(tSuelo, m).rgb * 255.0 - 128.0) / 16.0; float px = max(length(fwidth(p)) * 0.7, 0.004), w = max(px * 0.7, 0.015);
  vec4 g1 = texture2D(tRuido, p * 0.021), g2 = texture2D(tRuido, p * 0.17), g3 = texture2D(tRuido, p * 1.3); float fino = g3.r - 0.5, medio = g2.g - 0.5, gordo = g1.b - 0.5;
  // campo: el color de la ortofoto, con hierba o tierra al detalle
  vec3 t = texture2D(tTinte, m).rgb; t = pow(t, vec3(2.2)) * 0.72; float verde = smoothstep(-0.005, 0.022, t.g - t.r * 0.86 - 0.003); vec3 c = mix(t * vec3(1.05, 1.0, 0.9), mix(t, vec3(0.105, 0.17, 0.05), 0.6) * 1.15, verde); c *= 1.0 + fino * mix(0.35, 0.75, verde) + medio * 0.5 + gordo * 0.25;
  vec3 arena = vec3(0.38, 0.3, 0.21) * (1.0 + fino * 0.3 + medio * 0.22); c = mix(c, arena, smoothstep(-0.35, 0.25, s.b + medio * 0.6));
  // acera de baldosa
  float ac = smoothstep(-w, w, s.g), pz = length(p); vec2 q = p / 0.4; float tono = texture2D(tRuido, floor(q) * 0.0137).r - 0.5; vec3 a = vec3(0.3, 0.277, 0.252) * (1.0 + tono * 0.22 * clamp(1.5 - px * 4.0, 0.0, 1.0) + medio * 0.18 + gordo * 0.16 + fino * 0.08); a *= 1.0 - 0.3 * junta(q, 0.018, px / 0.4);
  if (pz < 12.7) { // plaza del reloj de sol: baldosa rosa y las horas en claro, abiertas desde el pie del mástil
    vec3 r = vec3(0.42, 0.265, 0.225) * (1.0 + tono * 0.16 + medio * 0.14 + fino * 0.06); r *= 1.0 - 0.25 * junta(q, 0.02, px / 0.4); float l = 0.0;
    for (int h = -6; h <= 6; h++) { float H = float(h) * 0.2618, an = abs(h) == 6 ? sign(float(h)) * 1.5708 : atan(0.6643 * tan(H)); vec2 d = vec2(sin(an), -cos(an)); float u = dot(p, d), v = abs(p.x * d.y - p.y * d.x); l = max(l, (1.0 - smoothstep(0.09, 0.09 + px, v)) * step(1.0, u) * step(u, 11.4)); }
    l = max(l, 1.0 - smoothstep(0.13, 0.13 + px, abs(pz - 11.5))); a = mix(r, vec3(0.6, 0.55, 0.47), l * 0.85); a = mix(a, vec3(0.46, 0.44, 0.42), smoothstep(12.35, 12.35 + px, pz)); }
  c = mix(c, a, ac);
  // bordillo y calzada
  c = mix(c, vec3(0.4, 0.385, 0.36) * (1.0 + medio * 0.2), smoothstep(-0.17 - w, -0.17 + w, s.r) * ac); vec3 b = vec3(0.088, 0.088, 0.094) * (1.0 + fino * 0.42 + medio * 0.3 + gordo * 0.5); b *= 0.82 + 0.18 * smoothstep(0.0, 0.5, s.r); c = mix(c, b, smoothstep(-w, w, s.r));
  c = ilumina(c, vP, normalize(vN), 0.0); gl_FragColor = vec4(acaba(c, vP), 1.0);
  #include <colorspace_fragment>
}` });
    for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) {
      const niveles = [1, 2, 5].map((p) => { const o = new THREE.Mesh(sector(R, i, j, p), mat); o.matrixAutoUpdate = false; o.visible = false; o.renderOrder = 5; this.grupo.add(o); return o; }), c = niveles[0].geometry.boundingSphere.center; this.sectores.push({ niveles, x: c.x, z: c.z });
    }
  }
  cerca(x, z, gigante) { for (const s of this.sectores) { const d = Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) - 100, n = gigante ? (d < 60 ? 1 : 2) : d < 60 ? 0 : d < 300 ? 1 : 2; s.niveles.forEach((m, k) => { m.visible = k === n; }); } }
}

/** Dieciséis kilómetros alrededor, a 200 m por celda, cosidos al borde del barrio. */
export function horizonte(buf, foto, R, marco) {
  const h = new Uint16Array(buf), N = 80, X = -8004, Z = -8139, [bx, bz, bw, bh] = marco, pos = [], uv = [], ind = [], dentro = [], v = new THREE.Vector3(); // esquina noroeste del mapa grande: 345500, 4619150
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    let x = X + 100 + j * 200, z = Z + 100 + i * 200, y = h[i * N + j] / 100 - 100; const d = x > bx && x < bx + bw && z > bz && z < bz + bh; dentro.push(d);
    if (d) { if (x < bx + 200) x = bx + 2.5; else if (x > bx + bw - 200) x = bx + bw - 2.5; if (z < bz + 200) z = bz + 2.5; else if (z > bz + bh - 200) z = bz + bh - 2.5; y = R.en(x, z); }
    pos.push(x, y, z); uv.push((x - X) / 16000, (z - Z) / 16000);
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const p = i * N + j; if (dentro[p] && dentro[p + 1] && dentro[p + N] && dentro[p + N + 1]) continue; ind.push(p, p + N, p + 1, p + N + 1, p + 1, p + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material({ uniforms: { tFoto: { value: foto } }, vertexShader: 'varying vec3 vP, vN; varying vec2 vUv; void main(){ vP = position; vN = normal; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform sampler2D tFoto; varying vec3 vP, vN; varying vec2 vUv; void main() { vec3 c = pow(texture2D(tFoto, vUv).rgb, vec3(2.2)) * 0.62; float urbano = smoothstep(0.25, 0.1, max(c.r - c.b, 0.0) / (c.r + 0.02)); vec3 l = uSolCol * max(dot(normalize(vN), uSol), 0.0) + uCielo; float r = texture2D(tRuido, vP.xz * 0.011).a; l += vec3(5.0, 2.9, 1.3) * uFarola * urbano * smoothstep(0.62, 0.8, r); c = acaba(c * l, vP); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` })); m.name = 'horizonte'; m.frustumCulled = false; m.renderOrder = 6; return m;
}

export function cielo() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: /* glsl */`varying vec3 vD; void main() { vec3 d = normalize(vD), c = cieloEn(vec3(d.x, max(d.y, 0.0), d.z)); float h = max(d.y, 0.0);
  if (h > 0.015) { vec2 q = d.xz / (h + 0.16) * 0.055; float n = texture2D(tRuido, q + uT * 0.00016).b * 0.62 + texture2D(tRuido, q * 2.7 - uT * 0.0002).g * 0.27 + texture2D(tRuido, q * 7.0).g * 0.11, k = smoothstep(0.52, 0.74, n) * smoothstep(0.015, 0.14, h); vec3 nube = uCielo * 0.75 + uSolCol * (0.24 + 0.3 * pow(max(dot(d, uSol), 0.0), 4.0)); c = mix(c, nube, k * 0.72);
    if (uCanal > 1.5) { vec2 e = d.xz / (h + 0.5) * 90.0, f = fract(e) - 0.5; float r = texture2D(tRuido, floor(e) * 0.00390625 + 0.002).r; c += vec3(0.7, 0.75, 0.85) * step(0.83, r) * smoothstep(0.16, 0.0, length(f)) * (1.0 - k) * smoothstep(0.03, 0.3, h); } }
  float s = dot(d, uSol); c += uSolCol * (uCanal > 1.5 ? smoothstep(0.9997, 0.99985, s) * 9.0 : smoothstep(0.9996, 0.9999, s) * 5.0); c *= 0.5; c = clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 10; m.name = 'cielo'; return m;
}
