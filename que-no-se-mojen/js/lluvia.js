// La lluvia, gota a gota. Cada una cae por su cuenta y mira su casilla del techo: si hay mano, salpica en la piel; si no, sigue. Las que ya iban por debajo cuando llega la mano acaban de caer.
import * as THREE from 'three';
import { material } from './luz.js';
import { NX, X0, Z0, CASILLA } from './techo.js';
import { CASAS, cerro } from './pueblo.js';

const N = 2600, GRUESAS = 140, NUBE = 0.56, CAE = 0.95, SALPICA = 720, VIDA = 0.24; // gotas; las que escurren de la mano; m; m/s; salpicaduras a la vez; s
export class Lluvia {
  /** alDar(mano, x, z): una gota le ha dado a una mano. */
  constructor(techo, piso, alDar) {
    this.techo = techo; this.piso = piso; this.alDar = alDar; this.g = new Float32Array((N + GRUESAS) * 4); this.vy = new Float32Array(GRUESAS); this.fuerza = 0; this.dadas = 0; this.t = 0; this.s = 0; this.o = 0;
    const plano = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; };
    const g = plano(N + GRUESAS); this.aG = new THREE.InstancedBufferAttribute(this.g, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aG', this.aG); // x, y, z, largo (0: no está)
    this.gotas = new THREE.Mesh(g, material({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vert: /* glsl */`attribute vec4 aG; varying vec2 vU; varying float vA; void main(){ vec3 o = (uInv * vec4(cameraPosition, 1.0)).xyz, d = o - aG.xyz; float l = length(d); vec3 x = normalize(vec3(d.z, 0.0, -d.x)); float gorda = step(0.02, aG.w), w = mix(0.00042, 0.0011, gorda) * max(1.0, l * 1.35), h = mix(aG.w, 0.008, gorda);
        vU = vec2(position.x, position.y); vA = mix(0.50, 0.9, gorda) * smoothstep(0.17, 0.32, l) * smoothstep(${NUBE.toFixed(2)}, ${(NUBE - 0.07).toFixed(2)}, aG.y); vec3 p = aG.xyz + x * position.x * w + vec3(0.0, position.y * h, 0.0); gl_Position = aG.w > 0.0 ? projectionMatrix * (modelViewMatrix * vec4(p, 1.0)) : vec4(2.0, 2.0, 2.0, 1.0); }`,
      frag: /* glsl */`varying vec2 vU; varying float vA; void main(){ float a = (1.0 - vU.x * vU.x) * mix(1.0, 0.15, vU.y) * vA; gl_FragColor = vec4(revela(uCielo * 1.45 + uSol * 0.6 + 0.08), a); }` })); this.gotas.frustumCulled = false; this.gotas.renderOrder = 6; this.gotas.name = 'gotas';
    const h = plano(SALPICA); this.sal = new Float32Array(SALPICA * 4).fill(-9); this.tipo = new Float32Array(SALPICA); this.aS = new THREE.InstancedBufferAttribute(this.sal, 4).setUsage(THREE.DynamicDrawUsage); this.aT = new THREE.InstancedBufferAttribute(this.tipo, 1).setUsage(THREE.DynamicDrawUsage); h.setAttribute('aS', this.aS); h.setAttribute('aT', this.aT);
    this.uR = { value: 0 }; this.gotitas = new THREE.Mesh(h, material({ propios: { uR: this.uR }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vert: /* glsl */`attribute vec4 aS; attribute float aT; uniform float uR; varying vec2 vU; varying float vE, vT; void main(){ vE = (uR - aS.w) / ${VIDA.toFixed(2)}; vT = aT; vU = vec2(position.x, position.y * 2.0 - 1.0); vec3 o = (uInv * vec4(cameraPosition, 1.0)).xyz, d = o - aS.xyz, x = normalize(vec3(d.z, 0.0, -d.x)), p = aS.xyz;
        if (aT < 0.5) p += vec3(vU.x, 0.0, vU.y) * 0.0052 + vec3(0.0, 0.0008, 0.0); else { float R = aT < 1.5 ? 0.006 : 0.012; p += x * vU.x * R + normalize(cross(d, x)) * -vU.y * R * -1.0; p += normalize(d) * 0.003; }
        gl_Position = vE >= 0.0 && vE < 1.0 ? projectionMatrix * (modelViewMatrix * vec4(p, 1.0)) : vec4(2.0, 2.0, 2.0, 1.0); }`,
      frag: /* glsl */`varying vec2 vU; varying float vE, vT; void main(){ float a = 0.0; if (vT < 0.5) { float r = length(vU), k = 0.15 + 0.8 * vE; a = smoothstep(0.16, 0.0, abs(r - k)) * 0.42; } else { for (int i = 0; i < 5; i++) { float f = float(i) - 2.0; vec2 q = vec2(f * 0.42 * vE, -0.25 + (1.5 - 0.16 * f * f) * vE - 1.5 * vE * vE); a = max(a, smoothstep(0.17, 0.07, length(vU - q))); } a *= vT < 1.5 ? 0.6 : 0.9; }
        a *= 1.0 - vE * vE; if (a < 0.01) discard; gl_FragColor = vec4(revela(uCielo * 1.5 + uSol * 0.8 + 0.1), a); }` })); this.gotitas.frustumCulled = false; this.gotitas.renderOrder = 5; this.gotitas.name = 'salpicaduras';
    // la altura de los tejados, para que la lluvia también dé en ellos
    this.firme = new Float32Array(techo.alto.length); for (let c = 0; c < this.firme.length; c++) { const x = X0 + (c % NX + 0.5) * CASILLA, z = Z0 + (Math.floor(c / NX) + 0.5) * CASILLA; let y = cerro(x, z); for (const k of CASAS) { const u = x - k.x + k.n[0] * k.d / 2, v = z - k.z + k.n[1] * k.d / 2, a = u * k.n[1] - v * k.n[0], b = u * k.n[0] + v * k.n[1]; if (Math.abs(a) < k.w / 2 + 0.007 && Math.abs(b) < k.d / 2 + 0.007) y = Math.max(y, k.h + 0.032 * (1 - Math.abs(b) / (k.d / 2)) + 0.004); } this.firme[c] = y; }
    this.reinicia();
  }
  reinicia() { this.g.fill(0); this.sal.fill(-9); this.vy.fill(0); this.fuerza = 0; for (let i = 0; i < N; i++) this.g[i * 4 + 1] = -Math.random() * NUBE; }
  salpica(x, y, z, tipo) { const i = this.s = (this.s + 1) % SALPICA; this.sal.set([x, y, z, this.t], i * 4); this.tipo[i] = tipo; }
  /** Una gota gorda que escurre: de la punta de un dedo o del chorro. */
  escurre(x, y, z) { const i = this.o = (this.o + 1) % GRUESAS; this.g.set([x, y, z, 0.03], (N + i) * 4); this.vy[i] = 0; }
  actualiza(dt, manos) {
    this.t += dt; this.uR.value = this.t; if (this.t > 600) { this.t -= 600; for (let i = 0; i < SALPICA; i++) this.sal[i * 4 + 3] -= 600; } const { g, techo, piso, firme } = this, baja = CAE * dt, van = N * this.fuerza; this.dadas = 0;
    for (let i = 0; i < N; i++) {
      const j = i * 4; let y = g[j + 1]; if (g[j + 3] === 0) { if (i >= van) continue; y -= baja; if (y > 0 && y < NUBE) { g[j + 1] = y; continue; } } // esperando su turno para nacer
      else { const antes = y; y -= baja; const x = g[j], z = g[j + 2], c = techo.casilla(x, z); if (c >= 0) { const a = techo.alto[c];
        if (a > 0 && y <= a && antes >= techo.bajo[c]) { this.dadas++; this.salpica(x, a, z, 1); this.alDar(techo.de[c], x, z); y = -1; } else if (y <= firme[c]) { if (firme[c] < 0.004) piso.gota(c); if (i % 3 === 0) this.salpica(x, firme[c], z, 0); y = -1; } } else if (y < -0.03) y = -1;
        if (y > -1) { g[j + 1] = y; continue; } if (i >= van) { g[j + 3] = 0; g[j + 1] = Math.random() * NUBE; continue; } }
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()); g[j] = Math.cos(a) * r * 0.49; g[j + 2] = -0.05 + Math.sin(a) * r * 0.31; g[j + 1] = NUBE - Math.random() * baja; g[j + 3] = 0.009 + Math.random() * 0.008;
    }
    for (const m of manos) { if (!m.esta) continue; while (m.goteo >= 1) { m.goteo--; const b = m.P, h = [9, 14, 19, 24, 4, 21][Math.floor(Math.random() * 6)], o = [9, 14, 19, 24, 4, 21][Math.floor(Math.random() * 6)], k = b[h].y < b[o].y ? h : o; this.escurre(b[k].x, b[k].y - 0.009, b[k].z); } if (m.cae.hay && Math.random() < dt * 60 * m.caudal) this.salpica(m.cae.x + (Math.random() - 0.5) * 0.014, 0.003, m.cae.z + (Math.random() - 0.5) * 0.014, 2); if (m.cae.hay) { const c = techo.casilla(m.cae.x, m.cae.z); if (c > 0) { piso.gota(c, 0.5); piso.gota(c + 2, 0.4); piso.gota(c - 2, 0.4); } } }
    for (let i = 0; i < GRUESAS; i++) { const j = (N + i) * 4; if (!g[j + 3]) continue; this.vy[i] += 3.4 * dt; const y = g[j + 1] -= this.vy[i] * dt, c = techo.casilla(g[j], g[j + 2]), f = c < 0 ? -0.05 : Math.max(0, firme[c]); if (y > f) continue; g[j + 3] = 0; if (c >= 0) { this.salpica(g[j], f, g[j + 2], 2); if (f < 0.004) piso.gota(c, 1); } }
    this.aG.needsUpdate = this.aS.needsUpdate = this.aT.needsUpdate = true; this.gotas.visible = this.fuerza > 0 || this.quedan(); 
  }
  quedan() { for (let i = 0; i < N + GRUESAS; i += 1) if (this.g[i * 4 + 3]) return true; return false; }
}
