// Lo que hay cerca: la tabla de planchar con su cuadro, la plancha de la mano, las pinzas gigantes y las pelusas.
import * as THREE from 'three';
import { material, U, CURVA, NIVEL } from './mundo.js';
import { Obra, solido } from './obra.js';
import { MARCHAS } from './viaje.js';

const CORAL = 0xe8452c, CROMO = 0xc9d2d8, NEGRO = 0x23262b, HUESO = 0xfff3dc;
function contorno(k = 0) { // la planta de la tabla: punta delante (-Z) y corte recto detrás
  const s = new THREE.Shape(), a = 0.19 + k; s.moveTo(-a, -0.62 - k); s.lineTo(a, -0.62 - k); s.lineTo(a, 0.35); s.bezierCurveTo(a, 0.95, 0.10 + k, 1.28 + k, 0, 1.30 + k); s.bezierCurveTo(-0.10 - k, 1.28 + k, -a, 0.95, -a, 0.35); s.closePath(); return s;
}
export function tabla() {
  const o = new Obra(), ex = (k, h, y, op) => { const g = new THREE.ExtrudeGeometry(contorno(k), { depth: h, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 16 }).rotateX(-Math.PI / 2); o.pon(g, { en: [0, y, 0], ...op }); };
  ex(0, 0.02, 0.36, { color: CROMO }); ex(0.012, 0.03, 0.392, { color: CORAL }); for (let i = 0; i < 22; i++) for (let j = -2; j <= 2; j++) { const z = 0.58 - i * 0.085, x = j * 0.085 + (i % 2) * 0.0425, a = z > -0.35 ? 0.19 : 0.19 * Math.sqrt(Math.max(0, 1 - ((-z - 0.35) / 0.95) ** 2.2)); if (Math.abs(x) < a - 0.012) o.tubo(0.0165, 0.0165, 0.002, { en: [x, 0.4352, z], color: HUESO }, 14); }
  for (const l of [-1, 1]) o.barra([l * 0.12, 0.33, 0.5], [l * 0.12, 0.33, -0.75], 0.014, { color: CROMO }); for (const z of [-0.75, 0.5]) o.barra([-0.12, 0.33, z], [0.12, 0.33, z], 0.014, { color: CROMO });
  o.barra([-0.07, 0.42, -0.86], [-0.07, 0.56, -0.95], 0.008, { color: CROMO }).barra([0.07, 0.42, -0.86], [0.07, 0.56, -0.95], 0.008, { color: CROMO }).blanda(0.40, 0.215, 0.02, 0.009, { en: [0, 0.635, -0.985], giro: [-0.42, 0, 0], color: NEGRO }, 2);
  const m = new THREE.Mesh(o.geometria(), solido({ brillo: 0.35 })); m.name = 'tabla'; return m;
}

/** El cuadro de la tabla: la rueda de la temperatura, los km/h y lo que haga falta decir. */
export class Cuadro {
  constructor() {
    this.c = Object.assign(document.createElement('canvas'), { width: 768, height: 400 }); this.x = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.NoColorSpace; this.tex.anisotropy = 4; this.k = '';
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.198), material({ propios: { tImg: { value: this.tex } }, vert: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', frag: 'uniform sampler2D tImg; varying vec2 vU; void main(){ gl_FragColor = vec4(texture2D(tImg, vU).rgb, 1.0); }' })); this.malla.position.set(0, 0.6398, -0.9743); this.malla.rotation.x = -0.42; this.malla.name = 'cuadro';
  }
  pon({ marcha, kmh, pie, fps = '', unidad = 'km/h' }) {
    const k = [marcha, kmh, pie, fps, unidad].join('|'); if (k === this.k) return; this.k = k; const x = this.x, F = '"Barlow Condensed", "Arial Narrow", sans-serif'; x.fillStyle = '#14181d'; x.fillRect(0, 0, 768, 400);
    const col = ['#7fb8ff', '#ffe08a', '#ffb14a', '#ff7a35', '#ffffff']; MARCHAS.forEach((m, i) => { x.fillStyle = i <= marcha ? col[i] : '#39424c'; x.fillRect(28 + i * 144, 24, 136, 20); x.font = `500 34px ${F}`; x.textAlign = 'center'; x.fillStyle = i === marcha ? '#fff' : '#a9b4be'; x.fillText(m.n, 96 + i * 144, 82); });
    x.fillStyle = marcha < 0 ? '#fff' : col[marcha]; x.textAlign = 'left'; x.font = `700 220px ${F}`; x.fillText(kmh, 28, 286); const a = x.measureText(kmh).width; x.fillStyle = '#d5dde4'; x.font = `500 52px ${F}`; x.fillText(/\d/.test(kmh) ? unidad : '', 46 + a, 286);
    x.font = `500 46px ${F}`; x.fillStyle = '#fff'; x.fillText(pie, 28, 366, fps ? 520 : 712); x.textAlign = 'right'; x.fillStyle = '#a9b4be'; x.fillText(fps, 740, 366); this.tex.needsUpdate = true;
  }
}

/** La plancha: asa a lo largo de -Z y suela hacia abajo. En la mano, el dorso (+X) queda arriba. */
export function plancha() {
  const o = new Obra(), s = new THREE.Shape(); s.moveTo(-0.055, -0.10); s.lineTo(0.055, -0.10); s.bezierCurveTo(0.062, 0.02, 0.03, 0.12, 0, 0.145); s.bezierCurveTo(-0.03, 0.12, -0.062, 0.02, -0.055, -0.10); const ex = (h, e, y, color) => o.pon(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 12 }).rotateX(-Math.PI / 2), { en: [0, y, 0], escala: [e, 1, e], color });
  ex(0.008, 1.04, -0.115, CROMO); ex(0.03, 0.97, -0.10, CORAL); o.blanda(0.05, 0.035, 0.16, 0.016, { en: [0, -0.055, -0.01], color: CORAL }, 3).barra([0, -0.05, -0.085], [0, -0.002, -0.068], 0.014, { color: NEGRO }, 12).barra([0, -0.05, 0.075], [0, -0.002, 0.066], 0.014, { color: NEGRO }, 12).barra([0, 0, -0.07], [0, 0, 0.07], 0.0165, { color: NEGRO }, 14).bola(0.0165, { en: [0, 0, -0.07], color: NEGRO }).bola(0.0165, { en: [0, 0, 0.07], color: NEGRO }).tubo(0.021, 0.023, 0.014, { en: [0, -0.034, -0.045], color: HUESO }, 20);
  const m = new THREE.Mesh(o.geometria(), solido({ brillo: 0.6 })); m.name = 'plancha'; return m;
}

/** Pinzas de la ropa, enormes, clavadas a los lados. Al correr se estiran un poco, como en una foto movida. */
export class Pinzas {
  constructor(n) {
    const o = new Obra(); for (const l of [-1, 1]) o.blanda(0.24, 2.7, 0.10, 0.03, { en: [0, 1.25, l * 0.17], giro: [l * 0.085, 0, 0], color: 0xd49a55 }, 2); o.pon(new THREE.TorusGeometry(0.12, 0.022, 8, 24).rotateY(Math.PI / 2), { en: [0.13, 1.35, 0], color: CROMO }).pon(new THREE.TorusGeometry(0.12, 0.022, 8, 24).rotateY(Math.PI / 2), { en: [-0.13, 1.35, 0], color: CROMO }).barra([-0.14, 1.35, 0], [0.14, 1.35, 0], 0.05, { color: CROMO });
    this.malla = new THREE.InstancedMesh(o.geometria(), solido({ cabeza: CURVA + 'uniform float uAvance;', antes: 'p.z *= 1.0 + uAvance * 0.9;', despues: 'q.xy += centro(q.z);' }), n); this.malla.frustumCulled = false; this.malla.name = 'pinzas'; this.m = new THREE.Matrix4();
  }
  pon(V) { V.pinzas.forEach((p, i) => { this.m.makeTranslation(p.l * (V.forma.w + 0.38), NIVEL - 0.15, V.s - p.s); this.malla.setMatrixAt(i, this.m); }); this.malla.instanceMatrix.needsUpdate = true; }
}

/** Pelusas: rayas que pasan alrededor de la cabeza, más largas cuanto más se corre. */
export function pelusas(n = 170) {
  const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  for (let i = 0; i < n; i++) a.set([Math.random() * 2 - 1, Math.random(), Math.random() * 64, Math.random()], i * 4); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, material({ transparent: true, depthWrite: false, propios: {}, vert: /* glsl */`attribute vec4 aP; varying float vF; ${CURVA} uniform float uTira, uAvance, uPrisa, uCierre; uniform vec4 uForma;
    void main(){ float w = min(uForma.x, 4.0) + 0.1, x = aP.x * w; x += sign(x) * 0.42 * (1.0 - abs(aP.x)); float y = 0.35 + aP.y * mix(3.2, uForma.w - 0.6, uCierre), z = mod(aP.z + uTira, 64.0) - 58.0; vec2 c = centro(z);
      float l = 0.04 + uAvance * 0.8; vec4 A = viewMatrix * vec4(x + c.x, y + c.y, z - l, 1.0), B = viewMatrix * vec4(x + c.x, y + c.y, z, 1.0), P = position.y > 0.5 ? B : A; vec2 d = normalize(B.xy * -A.z - A.xy * -B.z + vec2(0.00001, 0.0)); P.xy += vec2(-d.y, d.x) * position.x * (0.0028 + 0.0030 * aP.w);
      vF = smoothstep(-58.0, -30.0, z) * smoothstep(6.0, 1.0, z) * smoothstep(0.02, 0.25, uPrisa) * step(uAltura, 2.0); gl_Position = projectionMatrix * P; }`, frag: 'varying float vF; void main(){ gl_FragColor = vec4(mix(vec3(1.0), vec3(1.0, 0.80, 0.50), uCalor), vF * 0.6); }' })); m.frustumCulled = false; m.renderOrder = 95; m.name = 'pelusas'; return m;
}

/** El cono de vapor al pasar la barrera del sonido: sale una vez, en algo más de medio segundo. */
export function cono() {  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.80, 1.8, 48, 6, true).rotateX(-Math.PI / 2), material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vert: 'uniform float uBoom; varying float vK; void main(){ vK = uv.y; vec3 p = position; p.xy *= 0.55 + uBoom * 0.45; p.z = p.z - 3.2 + uBoom * 4.4; p.y += 1.02; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', frag: 'uniform float uBoom; varying float vK; void main(){ gl_FragColor = vec4(1.0, 1.0, 1.0, 4.0 * vK * (1.0 - vK) * sin(3.1416 * clamp(uBoom, 0.0, 1.0)) * 0.55); }' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 96; m.name = 'cono'; return m; }
