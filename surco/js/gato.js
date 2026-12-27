// El gato de la casa, enorme y desenfocado, asomado al borde del disco. Sigue la aguja con los ojos y lleva el ritmo con la cabeza.
import * as THREE from 'three';
import { material, hacia } from './mundo.js'; import { azar } from './util.js';

export class Gato {
  constructor() {
    this.u = { uCabeza: { value: 0 }, uParpado: { value: 0 }, uMira: { value: new THREE.Vector2() }, uPupila: { value: 0.4 } }; const D = 2300, az = 27;
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1150), material({ transparent: true, depthWrite: false, propios: this.u,
      vert: 'varying vec2 vP; void main(){ vP = (uv - vec2(0.5, 0.0)) * vec2(2.434, 2.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      frag: /* glsl */`uniform float uCabeza, uParpado, uPupila; uniform vec2 uMira; varying vec2 vP;
        float eli(vec2 p, vec2 c, vec2 r){ vec2 q = (p - c) / r; return (length(q) - 1.0) * min(r.x, r.y); }
        float tri(vec2 p, vec2 a, vec2 b, vec2 c){ vec2 e0 = b - a, e1 = c - b, e2 = a - c, v0 = p - a, v1 = p - b, v2 = p - c; float s = sign(e0.x * e2.y - e0.y * e2.x); vec3 k = vec3(s * (v0.x * e0.y - v0.y * e0.x) / length(e0), s * (v1.x * e1.y - v1.y * e1.x) / length(e1), s * (v2.x * e2.y - v2.y * e2.x) / length(e2)); return -min(min(k.x, k.y), k.z); }
        float t(float d, float f){ return smoothstep(f, -f, d); }
        void main(){ const float F = 0.028; vec2 p = vP, h = p; h.y += uCabeza * 0.075; h -= vec2(0.0, 0.92); float g = uCabeza * 0.05; h = vec2(h.x * cos(g) - h.y * sin(g), h.x * sin(g) + h.y * cos(g)); vec2 m = vec2(abs(h.x), h.y); vec3 PELO = vec3(0.92, 0.44, 0.17), CLARO = vec3(1.0, 0.86, 0.70), OSC = vec3(0.60, 0.20, 0.07);
          float cuerpo = eli(p, vec2(0.0, 0.05), vec2(0.72, 0.74)), cabeza = min(eli(m, vec2(0.0, 0.0), vec2(0.56, 0.46)), eli(m, vec2(0.17, -0.14), vec2(0.30, 0.26))), oreja = tri(m, vec2(0.17, 0.36), vec2(0.50, 0.20), vec2(0.46, 0.74)) - 0.03, pata = eli(vec2(abs(p.x), p.y), vec2(0.36, 0.13), vec2(0.19, 0.14)); float al = 0.0; vec3 c = PELO * 0.5;
          al = t(cuerpo, F); c = mix(PELO * 0.42, CLARO * 0.55, t(eli(p, vec2(0.0, 0.05), vec2(0.30, 0.55)), 0.12)); float a = t(oreja, F); c = mix(c, PELO * 0.85, a); c = mix(c, vec3(0.80, 0.34, 0.27), t(tri(m, vec2(0.25, 0.36), vec2(0.44, 0.27), vec2(0.43, 0.60)), 0.04)); al = max(al, a);
          a = t(cabeza, F); float ray = smoothstep(0.55, 0.9, sin(m.x * 34.0 + 1.6)) * smoothstep(0.14, 0.24, h.y) * smoothstep(0.17, 0.10, m.x) + smoothstep(0.5, 0.9, sin(h.y * 30.0 + m.x * 7.0)) * smoothstep(0.36, 0.44, m.x); vec3 k = mix(PELO, OSC, ray * 0.75); k = mix(k, CLARO, max(t(eli(m, vec2(0.10, -0.20), vec2(0.17, 0.13)), 0.05), t(eli(m, vec2(0.0, -0.34), vec2(0.17, 0.10)), 0.05)));
          vec2 o = m - vec2(0.225, 0.055); float ojo = eli(o, vec2(0.0), vec2(0.118, 0.105 * (1.0 - 0.94 * uParpado))); k = mix(k, OSC * 0.5, t(ojo - 0.018, 0.016)); vec2 mi = vec2(uMira.x * sign(h.x), uMira.y); vec3 iris = mix(vec3(0.95, 0.80, 0.16), vec3(0.32, 0.72, 0.22), smoothstep(0.02, 0.11, length(o - mi))); iris = mix(iris, vec3(0.02), t(eli(o, mi, vec2(0.022 + 0.055 * uPupila, 0.082)), 0.014)); iris += vec3(1.3) * t(length(o - mi - vec2(0.03 * sign(h.x), 0.035)) - 0.012, 0.012); k = mix(k, iris * 1.25, t(ojo, 0.012));
          k = mix(k, vec3(0.75, 0.25, 0.22), t(tri(m, vec2(-0.05, -0.095), vec2(0.05, -0.095), vec2(0.0, -0.15)) - 0.008, 0.014)); k = mix(k, OSC * 0.6, t(abs(length(m - vec2(0.055, -0.17)) - 0.055) - 0.006, 0.012) * step(h.y, -0.17)); c = mix(c, k, a); al = max(al, a); // bigotes
          for (int i = 0; i < 3; i++) { float s = float(i) - 1.0; vec2 b = m - vec2(0.20, -0.17 + s * 0.035); float l = abs(b.y - s * 0.22 * b.x - 0.10 * b.x * b.x) - 0.004; float w = t(l, 0.010) * step(0.0, b.x) * smoothstep(0.52, 0.40, b.x) * 0.8; c = mix(c, vec3(1.0, 0.92, 0.8), w); al = max(al, w); }
          a = t(pata, F); c = mix(c, mix(CLARO, OSC, 0.6 * t(abs(abs(abs(p.x) - 0.36) - 0.055) - 0.006, 0.014) * step(p.y, 0.14)), a); al = max(al, a);
          float luzL = 0.55 + 0.75 * smoothstep(-0.5, 0.9, p.x * 0.35 + p.y * 0.75 - 0.35); gl_FragColor = vec4(revela(c * c * luzL * vec3(1.35, 1.05, 0.80) + vec3(0.5, 0.2, 0.05) * smoothstep(0.10, 0.0, -min(cabeza, oreja)) * step(min(cabeza, oreja), 0.0) * 0.5), al); }` }));
    this.malla.position.copy(hacia(az, 0)).multiplyScalar(D); this.malla.lookAt(0, 0, 0); this.malla.position.y = 1150 / 2 - 90; this.malla.renderOrder = 95; this.malla.name = 'gato'; this.malla.frustumCulled = false; this.sig = 3; this.n = 0; this.c = 0;
  }
  /** gol: golpe de ahora · alto: a qué altura va la aguja · susto: 0..1 */
  actualiza(dt, t, gol, alto, vuela) {
    this.c += (gol - this.c) * Math.min(1, dt * 14); this.u.uCabeza.value = this.c; const p = t - this.sig; this.u.uParpado.value = p > 0 ? Math.max(0, 1 - Math.abs(p - 0.12) / 0.12) : 0; if (p > 0.24) this.sig = t + 2 + 4 * azar(++this.n);
    const m = this.u.uMira.value; m.x += (-0.045 - m.x) * Math.min(1, dt * 5); m.y += ((alto > 0 ? 0.03 : -0.035) - m.y) * Math.min(1, dt * 7); this.u.uPupila.value += ((vuela ? 1 : 0.28) - this.u.uPupila.value) * Math.min(1, dt * 6);
  }
}
