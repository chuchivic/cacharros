// Las cuatro válvulas, que se abren justo antes de que llegues, y las cuerdas que las sujetan dentro de los ventrículos.
import * as THREE from 'three';
import { material, DOBLA } from './mundo.js';
import { VALVULAS, S, RECTO, azar } from './ruta.js';
import { CARNE } from './sangre.js';

const NU = 16, NW = 10, PI = Math.PI;
function valvula(q) { // cada hoja es una rejilla: de lado a lado (u) y de la pared a la punta (w)
  const P = [], I = [], ha = PI / q.hojas; for (let h = 0; h < q.hojas; h++) { const b = P.length / 4, ac = PI / 2 + h * 2 * ha + (q.hojas === 2 ? PI / 2 : 0); for (let i = 0; i <= NW; i++) for (let j = 0; j <= NU; j++) P.push(ac, j / NU * 2 - 1, ha, i / NW); for (let i = 0; i < NW; i++) for (let j = 0; j < NU; j++) { const a = b + i * (NU + 1) + j, c = a + NU + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(P.length / 4 * 3), 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(P, 4)); g.setIndex(I); const u = { uK: { value: 0 }, uR: { value: q.r * 1.07 }, uEn: { value: q.s } };
  const m = new THREE.Mesh(g, material({ side: THREE.DoubleSide, propios: u,
    vert: DOBLA + /* glsl */`attribute vec4 aV; uniform float uK, uR, uEn; varying vec3 vP, vN; varying vec4 vQ; varying vec2 vO;
      vec3 hoja(float u, float w){ float k = uK * uK * (3.0 - 2.0 * uK), an = aV.x + u * aV.z * (1.0 - 0.22 * k * w * w), l = w * (1.0 - 0.24 * k * u * u), on = 0.05 * k * w * sin(uT * 7.0 + aV.x * 3.0 + w * 4.0);
        float p = mix(1.0 - w, 1.0 - 0.10 * sin(3.1416 * w) - 0.04 * w + on, k), z = mix(0.40 * sin(w * 1.5708) + 0.10 * (1.0 - u * u) * sin(3.1416 * w), 0.92 * l, k); return vec3(cos(an) * p, sin(an) * p, z) * uR; }
      vec3 sitio(vec3 h){ return doblado(uEn - uS + h.z, h.xy); }
      void main(){ vec3 a = sitio(hoja(aV.y, aV.w)), b = sitio(hoja(aV.y + 0.04, min(aV.w, 0.97))), c = sitio(hoja(aV.y, aV.w - 0.04)), d = sitio(hoja(aV.y, min(aV.w, 0.97))); vP = a; vN = normalize(cross(b - d, a - c + vec3(0.0, 0.0001, 0.0))); vec4 z = via(2, uEn - uS); vQ = vec4(aV.y, aV.w, uEn - uS, z.x); vO = vec2(aV.x, via(3, uEn - uS).x); gl_Position = projectionMatrix * viewMatrix * vec4(a, 1.0); }`,
    frag: CARNE + /* glsl */`varying vec3 vP, vN; varying vec4 vQ; varying vec2 vO;
      void main(){ vec3 d = vP - cameraPosition; float l = length(d), ox = vQ.w; vec3 v = d / l, n = normalize(vN); if (dot(n, v) > 0.0) n = -n; float f = texture2D(tRuido, vec2(vQ.x * 0.9 + vO.x, vQ.y * 0.22)).r, borde = max(smoothstep(0.93, 1.0, abs(vQ.x)) * smoothstep(0.02, 0.15, vQ.y), smoothstep(0.91, 1.0, vQ.y));
        float tras = 0.35 + 0.65 * vQ.y; float ven = smoothstep(0.17, 0.02, texture2D(tCel, vec2(vQ.x * 0.16 + vO.x, vQ.y * 0.22)).g); float bul = 1.0 - vQ.x * vQ.x; vec3 c = mix(vec3(0.62, 0.10, 0.10), vec3(1.05, 0.36, 0.22), ox * 0.4 + 0.6 * f) * (0.22 + 0.55 * bul + 0.35 * max(dot(n, vec3(0.25, 0.80, -0.54)), 0.0)) + detras(ox) * tras * (0.10 + 0.50 * f) * bul; c = mix(c, carne(ox) * 0.7, ven * 0.5); c *= (1.0 - 0.1 * late(vQ.z)); c = mix(c, vec3(1.7, 0.98, 0.50), borde * 0.75);
        vec3 r = reflect(v, n); c += vec3(1.0, 0.85, 0.7) * pow(max(dot(r, vec3(0.1, 0.85, 0.5)), 0.0), 18.0) * 0.5; gl_FragColor = vec4(revela(bruma(c, l, ox, vO.y)), 1.0); }` }));
  m.frustumCulled = false; m.name = 'válvula ' + q.n; m.renderOrder = 3; return { m, u, s: q.s };
}

function cuerdas(q, hasta, semilla) { // de la punta de cada hoja a la pared del ventrículo, donde acaban en un músculo
  const P = [], N = [], C = [], I = [], n = 15, T = 14, L = 8, largo = hasta - q.s, R = q.r;
  for (let i = 0; i < n; i++) {
    const a0 = (i + 0.5) / n * 2 * PI + 0.25 * (azar(semilla + i) - 0.5), grupo = Math.round(a0 / (2 * PI / 5)) * (2 * PI / 5), a1 = a0 + (grupo - a0) * 0.75, z0 = R * 0.80, z1 = largo * (0.66 + 0.20 * azar(semilla + i + 50)), r1 = RECTO.en('r', q.s + z1) + 1.2, b = P.length / 3;
    for (let k = 0; k <= T; k++) { const u = k / T, z = z0 + (z1 - z0) * u, a = a0 + (a1 - a0) * u, r = R * 0.86 + (r1 - R * 0.86) * u ** 1.25 - 0.6 * Math.sin(u * PI), g = 0.045 + 0.95 * Math.max(0, u - 0.62) ** 1.8 * 3.4; for (let j = 0; j <= L; j++) { const t = j / L * 2 * PI, nx = Math.cos(t), ny = Math.sin(t), er = [Math.cos(a), Math.sin(a)], x = er[0] * nx - er[1] * ny, y = er[1] * nx + er[0] * ny; P.push(er[0] * r + x * g, er[1] * r + y * g, z); N.push(x, y, 0); C.push(u); } }
    for (let k = 0; k < T; k++) for (let j = 0; j < L; j++) { const a = b + k * (L + 1) + j, c = a + L + 1; I.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, material({ side: THREE.DoubleSide, propios: { uEn: { value: q.s } }, vert: DOBLA + 'attribute float aU; uniform float uEn; varying vec3 vP, vN; varying vec4 vQ; void main(){ float rel = uEn - uS + position.z; vP = doblado(rel, position.xy); vec3 D, A; marco(normalize(via(1, rel).xyz), D, A); vN = D * normal.x + A * normal.y; vQ = vec4(aU, via(2, rel).x, via(3, rel).x, rel); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    frag: CARNE + 'varying vec3 vP, vN; varying vec4 vQ; void main(){ vec3 d = vP - cameraPosition; float l = length(d); vec3 v = d / l, n = normalize(vN), c = mix(vec3(1.35, 0.92, 0.66) * (0.35 + 0.75 * max(n.y, 0.0)) + vec3(0.25, 0.08, 0.06), gelatina(n, v, vQ.y, vQ.z, late(vQ.w)), smoothstep(0.60, 0.85, vQ.x)); gl_FragColor = vec4(revela(bruma(c, l, vQ.y, vQ.z)), 1.0); }' }));
  m.frustumCulled = false; m.name = 'cuerdas'; m.renderOrder = 4; return { m, a: q.s, b: hasta };
}

export class Corazon {
  constructor() { this.grupo = new THREE.Group(); this.v = VALVULAS.map(valvula); this.c = [cuerdas(VALVULAS[0], S.pulmonar - 6, 1), cuerdas(VALVULAS[2], S.aortica - 6, 100)]; for (const x of [...this.v, ...this.c]) this.grupo.add(x.m); }
  actualiza(v) { this.v.forEach((q, i) => { q.u.uK.value = v.abre[i]; const d = q.s - v.s; q.m.visible = d < 110 && d > -14; }); for (const q of this.c) q.m.visible = q.a - v.s < 110 && v.s - q.b < 14; }
}
