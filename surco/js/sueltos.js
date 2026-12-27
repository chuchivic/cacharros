// Lo que hay tirado por el surco: gravilla de los platillos, migas de galleta y pelusas del tamaño de un coche. Todo se coloca por metro de surco.
import * as THREE from 'three';
import { material } from './mundo.js'; import { GLSL_SURCO, P } from './canon.js'; import { azar } from './util.js';

/** Reserva en redondo: los ejemplares que quedan atrás se vuelven a usar delante. */
class Hilera {
  constructor(n, geo, mat, nombre) { this.n = n; const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); if (geo.attributes.normal) g.setAttribute('normal', geo.attributes.normal); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', this.a); g.setAttribute('aB', this.b); g.instanceCount = n; this.malla = new THREE.Mesh(g, mat); this.malla.frustumCulled = false; this.malla.name = nombre; this.pon([]); }
  /** lista ordenada por s: { s, q, y, lado, tam, tipo } */
  pon(lista) { this.lista = lista; this.i = 0; this.j = 0; this.a.array.fill(-1e6); this.a.needsUpdate = true; this.ult = -Infinity; }
  actualiza(s, vista) {
    if (s < this.ult - 1) this.pon(this.lista); this.ult = s; let toca = false;
    while (this.i < this.lista.length && this.lista[this.i].s < s + vista) { const e = this.lista[this.i++]; if (e.s < s - 30) continue; const k = this.j++ % this.n; this.a.array.set([e.s, e.q, (e.y ?? 1) * e.lado, e.tam], k * 4); this.b.array.set([e.tipo ?? 0, azar(this.i * 7 + 3)], k * 2); toca = true; }
    if (toca) this.a.needsUpdate = this.b.needsUpdate = true;
  }
}

const PIEDRA = () => material({ propios: P,
  vert: /* glsl */`${GLSL_SURCO} attribute vec4 aA; attribute vec2 aB; uniform float uVel, uT; varying vec3 vN, vW, vC; varying float vK;
    void main(){ float d = aA.x - uSr, tam = aA.w; vec3 c = enMio(d, aA.y, abs(aA.z), sign(aA.z)); float a = aB.y * 40.0, b = aB.y * 91.0; mat2 A = mat2(cos(a), -sin(a), sin(a), cos(a)), B = mat2(cos(b), -sin(b), sin(b), cos(b)); vec3 p = position * (0.75 + 0.5 * fract(position.yzx * 3.7 + aB.y * 9.0)), n = normal; p.xz = A * p.xz; p.yz = B * p.yz; n.xz = A * n.xz; n.yz = B * n.yz;
      // a esta velocidad una piedra pequeña es una raya: se estira lo que avanza en medio fotograma y pierde brillo
      float raya = uVel / 144.0 / max(tam, 0.05); p.z *= 1.0 + raya; vK = 1.0 / (1.0 + 0.55 * raya); vC = aB.x > 0.5 ? mix(vec3(0.24, 0.095, 0.030), vec3(0.42, 0.19, 0.065), fract(aB.y * 17.0 + dot(position, vec3(1.7, 2.3, 3.1)))) : mix(vec3(1.25, 1.12, 0.95), vec3(1.1, 0.40, 0.16), step(0.8, fract(aB.y * 31.0)));
      vW = c + p * tam * step(-29.0, d) + vec3(0.0, tam * 0.25, 0.0); vN = n; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
  frag: `varying vec3 vN, vW, vC; varying float vK; void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition), r = reflect(v, n); float m = texture2D(tRuido, vW.xy * 0.35 + vN.xz * 0.2).b; vec3 c = vC * (0.7 + 0.6 * m) * (SOLC * max(dot(n, uSol), 0.0) + AMB + REB * max(-n.y, 0.0)) + SOLC * pow(max(dot(r, uSol), 0.0), 24.0) * 0.7; gl_FragColor = vec4(revela(bruma(c * vK, cameraPosition, vW)), 1.0); }` });

const BORRA = () => material({ propios: P, transparent: true, depthWrite: false,
  vert: /* glsl */`${GLSL_SURCO} attribute vec4 aA; attribute vec2 aB; uniform float uT; varying vec2 vU; varying vec3 vW; varying float vR, vF;
    void main(){ float d = aA.x - uSr, tam = aA.w, viva = step(0.6, d); vec3 c = enMio(d, aA.y, abs(aA.z), sign(aA.z)) + vec3(0.0, tam * 0.68, 0.0); c.y += 0.05 * tam * sin(uT * 1.6 + aB.y * 30.0); vec4 q = viewMatrix * vec4(c, 1.0); q.xy += position.xy * tam * 1.35 * viva; vU = position.xy * 2.0; vR = aB.y; vW = c; vF = smoothstep(0.6, 3.5, d); gl_Position = projectionMatrix * q; }`,
  // un ovillo de fibras: ruido en coordenadas polares, torcido
  frag: `varying vec2 vU; varying vec3 vW; varying float vR, vF; void main(){ float r = length(vU); if (r > 1.0) discard; float a = atan(vU.y, vU.x) / 6.2832; vec2 t = vU * 0.33 + vR * 5.0; float w = texture2D(tRuido, t).r, f = texture2D(tRuido, vec2(a * 5.0 + w * 1.1, r * 0.16 + w * 0.2 + vR)).g, g = texture2D(tRuido, vU * 1.5 + vec2(w, -w) * 0.9 + vR).b; float fibra = 0.55 * f + 0.45 * g, al = smoothstep(0.0, 0.18, fibra + 0.42 - r * 0.92) * (0.72 + 0.28 * smoothstep(0.45, 0.6, g));
    float l = 0.5 + 0.5 * dot(normalize(vec3(vU, 0.55)), normalize(vec3(0.55, 0.75, 0.3))); vec3 c = mix(vec3(0.17, 0.155, 0.17), vec3(0.66, 0.56, 0.48), fibra * fibra * 1.9) * (AMB * 1.1 + SOLC * 0.42 * l * l) + SOLC * 0.07 * smoothstep(0.55, 0.95, r); gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), al * vF); }` });

export class Sueltos {
  constructor() { const pi = new THREE.IcosahedronGeometry(1, 0); this.grupo = new THREE.Group(); this.grava = new Hilera(700, pi, PIEDRA(), 'gravilla'); this.migas = new Hilera(60, new THREE.IcosahedronGeometry(1, 2), PIEDRA(), 'migas'); this.borra = new Hilera(56, new THREE.PlaneGeometry(1, 1), BORRA(), 'pelusas'); this.borra.malla.renderOrder = 110; this.grupo.add(this.grava.malla, this.migas.malla, this.borra.malla); }
  pon(surco) {
    this.grava.pon(surco.grava); const M = [], B = surco.pelusas.map((p) => ({ s: p.s, q: 0, y: 0, lado: 1, tam: 1.0 })), largo = surco.metros(surco.bucle) + 400;
    for (let s = 60, i = 0; s < largo; s += 9 + 26 * azar(i + 31), i++) { if (surco.raya && s > surco.raya.sa && s < surco.raya.sb) continue; const l = azar(i + 500) < 0.5 ? -1 : 1, h = azar(i + 900); if (h < 0.42) M.push({ s, q: 1, y: 1.25 + 0.6 * azar(i + 77), lado: l, tam: 0.5 + 1.7 * azar(i + 1300) ** 2, tipo: 1 }); else B.push(h < 0.8 ? { s, q: 1, y: 1.12 + 0.7 * azar(i + 78), lado: l, tam: 1.6 + 3.2 * azar(i + 1301) } : { s, q: 0.62 + 0.3 * azar(i + 79), y: 1, lado: l, tam: 1.0 + 1.2 * azar(i + 1302) }); }
    B.sort((a, b) => a.s - b.s); this.migas.pon(M); this.borra.pon(B);
  }
  actualiza(s) { this.grava.actualiza(s, 190); this.migas.actualiza(s, 420); this.borra.actualiza(s, 420); }
}
