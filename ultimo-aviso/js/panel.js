// Panel de lamas: cada letra son dos medias fijas y una lama que gira de verdad. Una sola malla; el giro lo hace la tarjeta.
import * as THREE from 'three';
import { material } from './mundo.js';
import { lienzo, letra } from './obra.js';

const LETRAS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÚÓÁÉÍÑ0123456789:·.-', COL = 8, FIL = 6, A = 96, B = 128, FILAS = [{ n: 20, h: 0.32, y: 0.77 }, { n: 17, h: 0.52, y: 0.30 }]; // en partes del alto del panel
let atlas = null; const letras = () => (atlas ??= lienzo(COL * A, FIL * B, (x) => { x.fillStyle = '#23262b'; x.fillRect(0, 0, COL * A, FIL * B); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = letra(700, 116); [...LETRAS].forEach((c, i) => x.fillText(c, (i % COL + 0.5) * A, (Math.floor(i / COL) + 0.54) * B)); }).t);

export class Panel {
  constructor(w, h) {
    const P = [], D = [], I = []; this.celdas = 0; // P: esquina; D: centro, ancho y alto de la celda
    for (const [f, F] of FILAS.entries()) for (let i = 0; i < F.n; i++, this.celdas++) for (const tipo of [0, 1, 2]) { const b = P.length / 3; for (const [x, y] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { P.push(x, y, tipo); D.push(((i + 0.5) / F.n - 0.5) * w * 0.94, (F.y - 0.5) * h, w * 0.94 / F.n * 0.92, F.h * h * (f ? 1 : 0.96)); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(), n = this.celdas * 12; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 4)); this.a = new THREE.Float32BufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aL', this.a); g.setIndex(I); // aL: de qué letra, a cuál, cuántas vueltas y cuánto tarda en empezar
    this.u = { tImg: { value: letras() }, uGira: { value: 99 }, uViva: { value: 0 } }; this.malla = new THREE.Mesh(g, material({ propios: this.u, side: THREE.DoubleSide,
      vert: /* glsl */`attribute vec4 aD, aL; uniform float uGira, uViva; varying vec2 vU; varying vec3 vT;
        float cual(float i){ return i < 0.5 ? aL.x : i > aL.z - 0.5 ? aL.y : mod(aL.x + aL.y + i * 7.0, ${LETRAS.length}.0); }
        void main(){ float f = clamp((uGira - aL.w) * 6.0, 0.0, aL.z), a = min(floor(f), max(aL.z - 1.0, 0.0)), g = (f - a) * 3.14159, y = position.y, tipo = position.z, arriba = 1.0, i = a; vec3 p = vec3(aD.x + position.x * aD.z, aD.y, 0.0); float luz = 1.0;
          if (tipo < 0.5) { i = a + 1.0; p.y += y * aD.w * 0.5; } else if (tipo < 1.5) { arriba = -1.0; p.y -= y * aD.w * 0.5; } else { float c = cos(g); p.y += y * c * aD.w * 0.5; p.z = 0.012 + y * sin(g) * aD.w * 0.5; if (c < 0.0) { arriba = -1.0; i = a + 1.0; } luz = 0.55 + 0.45 * abs(c); }
          i = min(i, aL.z); float k = cual(i); vU = vec2((mod(k, ${COL}.0) + 0.5 + position.x * 0.94) / ${COL}.0, 1.0 - (floor(k / ${COL}.0 + 0.001) + 0.5 - arriba * y * 0.485) / ${FIL}.0); vT = mix(vec3(1.0, 0.97, 0.90), vec3(1.0, 0.66, 0.16), uViva * step(aD.y, 0.0) * step(aL.z - 0.5, i)) * luz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      frag: 'uniform sampler2D tImg; varying vec2 vU; varying vec3 vT; void main(){ gl_FragColor = vec4(texture2D(tImg, vU).rgb * vT, 1.0); }' })); this.malla.name = 'panel'; this.hay = Array(this.celdas).fill(0); this.pon('EMBARCANDO', false, true);
  }
  /** Cambia el rótulo de abajo. yaMismo: sin girar. */
  pon(estado, viva = false, yaMismo = true) {
    const [a, b] = FILAS, izq = Math.floor((b.n - estado.length) / 2), T = 'NUB 407' + ' '.repeat(a.n - 19) + 'PUERTO LIRIO' + (' '.repeat(izq) + estado).padEnd(b.n), va = [...T].map((c) => Math.max(0, LETRAS.indexOf(c)));
    va.forEach((c, i) => { const d = this.hay[i], col = i < a.n ? i : i - a.n, n = c === d ? 0 : 3 + (i * 5) % 4; for (let k = 0; k < 12; k++) this.a.setXYZW(i * 12 + k, d, c, n, col * 0.045 + (i * 7 % 5) * 0.04); }); this.hay = va; this.a.needsUpdate = true; this.u.uGira.value = yaMismo ? 99 : 0; this.u.uViva.value = viva ? 1 : 0;
  }
  actualiza(dt) { this.u.uGira.value = Math.min(99, this.u.uGira.value + dt); }
}
