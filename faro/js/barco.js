// Un barco. Una sola vez por sesión, su luz cruza el horizonte de oeste a este, muy lejos. No responde a nada.
import * as THREE from 'three';
import { material } from './mundo.js';
import { SALA } from './sala.js';

const LEJOS = 310, MEDIO = 0.95, TARDA = 230; // m; rad a cada lado del norte; segundos en cruzar
const LUCES = [[0, 8, 1, 0.74, 0.4, 1], [-11, 5.5, 1, 0.66, 0.34, 0.45], [8, 4.4, 0.25, 0.9, 0.5, 0.36]]; // la del palo, la de popa y la verde de estribor: a lo largo del casco, altura, color y fuerza
const paso = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

export class Barco {
  /** cuando: segundos desde que se entra hasta que asoma. */
  constructor({ cuando, azar = Math.random } = {}) {
    this.azar = azar; this.cuando = cuando; this.sale = null; this.prepara = -9; const pos = [], luz = [], ind = []; LUCES.forEach(([l, y, r, g, b, k], i) => { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(a, c, l); luz.push(r * k, g * k, b * k, y); } ind.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLuz', new THREE.Float32BufferAttribute(luz, 4)); g.setIndex(ind); this.sitio = { value: new THREE.Vector4() };
    this.malla = new THREE.Mesh(g, material({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 aLuz; uniform vec4 uSitio; varying vec2 vQ; varying vec3 vC; void main(){ vQ = position.xy; vec3 c = uSitio.xyz; vec2 r = normalize(vec2(-c.z, c.x)); c.xz += r * position.z; c.y += aLuz.w; vC = aLuz.rgb * uSitio.w; vec4 p = viewMatrix * vec4(c, 1.0); p.xy += position.xy * 0.024 * -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'precision highp float; varying vec2 vQ; varying vec3 vC; void main(){ float d = length(vQ); if (d > 1.0) discard; float n = 1.0 - smoothstep(0.045, 0.125, d), a = n + 0.3 * exp(-d * 5.0) * (1.0 - d); gl_FragColor = vec4(vC * a, n * max(vC.r, vC.g)); }' }, { uSitio: this.sitio })); this.malla.frustumCulled = false; this.malla.renderOrder = 24; this.malla.visible = false; this.malla.name = 'barco'; this.pasando = false;
  }
  /** Empieza una sesión: habrá un barco, y sólo uno. */
  sesion(t) { this.sale = t + (this.cuando ?? 240 + 300 * this.azar()); this.prepara = t + 1; }
  llama(t) { this.sale = t; }
  actualiza(t, bruma = 1) {
    const u = this.sale === null ? -1 : (t - this.sale) / TARDA; this.pasando = u >= 0 && u <= 1; this.malla.visible = this.pasando || t < this.prepara; this.sitio.value.w = 0; if (!this.pasando) return; // el primer segundo se dibuja sin luz: así su sombreador ya está compilado cuando haga falta
    const a = (u * 2 - 1) * MEDIO;
    const mece = 1.5 * Math.sin(t * 0.61) + 0.9 * Math.sin(t * 0.43 + 2), tapa = 0.5 + 0.5 * Math.sin(t * 0.61 + 0.6 + 0.8 * Math.sin(t * 0.17)), ve = paso(0, 0.07, u) * (1 - paso(0.93, 1, u)) * (0.3 + 0.7 * paso(0.05, 0.4, tapa)) * (0.82 + 0.18 * Math.sin(t * 2.3) * Math.sin(t * 1.7 + 1)); // las olas lo tapan a medias y la bruma lo hace temblar
    this.sitio.value.set(Math.sin(a) * LEJOS, SALA.mar + mece, -Math.cos(a) * LEJOS, ve * bruma);
  }
}
