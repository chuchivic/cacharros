// La silla de camping con su vaso de uvas, el cohete atado a un lado, las manos y el reloj de pulsera (que hace de velocímetro).
import * as THREE from 'three';
import { material } from './mundo.js';
import { Obra, solido, lienzo, pantalla } from './obra.js';

const TUBO = 0xc4ccd4;
export const COHETE = { x: 0.62, y: 0.78, z: 0.05, cola: 0.62 };
function asiento() {
  const o = new Obra(), T = { color: TUBO }; /* lo blanco lleva rayas */ o.blanda(0.50, 0.03, 0.46, 0.012, { en: [0, 0.43, 0.02], giro: [0.06, 0, 0] }, 2).blanda(0.50, 0.58, 0.03, 0.012, { en: [0, 0.76, 0.33], giro: [0.22, 0, 0] }, 2);
  for (const l of [-1, 1]) { const x = l * 0.27; o.barra([x, 0.01, -0.28], [x, 0.44, 0.24], 0.012, T, 10).barra([x, 0.01, 0.34], [x, 0.64, -0.20], 0.012, T, 10).barra([x, 0.42, 0.24], [x, 1.08, 0.41], 0.012, T, 10).barra([x, 0.44, -0.21], [x, 0.44, 0.25], 0.012, T, 10).barra([x, 0.645, -0.24], [x, 0.655, 0.30], 0.012, T, 10).blanda(0.055, 0.03, 0.40, 0.013, { en: [x, 0.672, 0.00], color: 0x23262e }, 2); } for (const [y, z] of [[0.01, -0.28], [0.01, 0.34], [0.44, -0.21], [1.08, 0.41]]) o.barra([-0.27, y, z], [0.27, y, z], 0.012, T, 10);
  o.pon(new THREE.TorusGeometry(0.046, 0.006, 6, 20), { en: [-0.335, 0.675, -0.20], giro: [Math.PI / 2, 0, 0], color: 0x23262e }).pon(new THREE.CylinderGeometry(0.050, 0.036, 0.11, 18, 1, true), { en: [-0.335, 0.675, -0.20], color: 0xe8503c }).tubo(0.036, 0.036, 0.01, { en: [-0.335, 0.625, -0.20], color: 0xe8503c }, 18); // el vaso
  const S = { color: 0xe8b04a }; for (const z of [-0.16, 0.20]) for (const y of [0.0, 0.02]) o.barra([0.28, 0.66 + y, z], [COHETE.x - 0.10, COHETE.y + 0.06 - y * 3, z * 0.7], 0.008, S, 6).barra([0.28, 0.44 + y, z], [COHETE.x - 0.08, COHETE.y - 0.09, z * 0.7], 0.008, S, 6); o.barra([-0.27, 0.50, 0.10], [0.27, 0.50, 0.10], 0.02, { color: 0xc8323c }, 8); // cuerdas, y el cinturón
  return o.geometria();
}
function cohete() { // apunta a -Z; el origen es donde va atado
  const o = new Obra(), g = [Math.PI / 2, 0, 0]; o.pon(new THREE.CylinderGeometry(0.115, 0.115, 1.45, 24), { en: [0, 0, -0.10], giro: g }).pon(new THREE.ConeGeometry(0.16, 0.42, 28), { en: [0, 0, -1.03], giro: [-Math.PI / 2, 0, 0], color: 0x2a5fd0 }).pon(new THREE.TorusGeometry(0.118, 0.014, 8, 28), { en: [0, 0, -0.80], color: 0xffc83a, emite: 0.15 }).pon(new THREE.TorusGeometry(0.118, 0.014, 8, 28), { en: [0, 0, 0.58], color: 0xffc83a, emite: 0.15 });
  o.bola(0.035, { en: [0, 0, -1.25], color: 0xffc83a, emite: 0.3 }, 10).barra([0.125, 0, -0.5], [0.125, 0, 0.98], 0.014, { color: 0xc89a5c }).tubo(0.05, 0.085, 0.10, { en: [0, 0, 0.65], giro: g, color: 0x2a2420 }, 14); for (const z of [-0.12, 0.14]) for (const d of [0, 0.022]) o.pon(new THREE.TorusGeometry(0.122, 0.009, 6, 28), { en: [0, 0, z + d], color: 0xe8b04a });
  return o.geometria();
}
export function silla() {
  const G = new THREE.Group(), luzDe = 'L += vec3(0.16, 0.13, 0.12) + vec3(0.35, 0.20, 0.09) * enc;', blanco = 'step(0.98, min(k.r, min(k.g, k.b)))', dos = (p) => ({ brillo: 0.35, luzDe, side: THREE.DoubleSide, patron: p });
  const a = new THREE.Mesh(asiento(), solido(dos(`{ float x = abs(fract(vL.x * 6.2) - 0.5), w = fwidth(vL.x) * 6.2; k.rgb = mix(k.rgb, mix(vec3(0.02, 0.30, 0.13), vec3(0.86, 0.80, 0.66), smoothstep(0.25 - w, 0.25 + w, x)), ${blanco}); }`)));
  const c = new THREE.Mesh(cohete(), solido(dos(`{ float g = atan(vL.y, vL.x) / 6.2832, h = (g + vL.z * 1.3) * 3.0, x = abs(fract(h) - 0.5), w = min(fwidth(vL.z) * 4.0 + 0.01, 0.2); vec3 z = mix(vec3(0.78, 0.018, 0.03), vec3(0.95, 0.78, 0.46), smoothstep(0.25 - w, 0.25 + w, x)); k.rgb = mix(k.rgb, z, ${blanco}); }`))); a.name = 'silla'; c.name = 'cohete'; c.position.set(COHETE.x, COHETE.y, COHETE.z); c.rotation.order = 'YXZ';
  const u = new Obra().bola(0.0165, { color: 0xa6d84a, emite: 0.12 }, 10).geometria(), uvas = new THREE.InstancedMesh(u, solido({ brillo: 0.6, luzDe }), 12), M = new THREE.Matrix4(); for (let i = 0; i < 12; i++) { const p = i < 5 ? 0 : i < 9 ? 1 : 2, q = [5, 4, 3][p], b = i * 6.2832 / q + p, r = [0.024, 0.020, 0.013][p]; uvas.setMatrixAt(i, M.makeTranslation(-0.335 + r * Math.cos(b), 0.690 + p * 0.020, -0.20 + r * Math.sin(b))); } uvas.name = 'uvas'; uvas.frustumCulled = false;
  const suelta = new THREE.Mesh(u, uvas.material); suelta.visible = false; suelta.name = 'uva'; G.add(a, c, uvas, suelta); for (const x of G.children) x.renderOrder = 1; return { grupo: G, asiento: a, cohete: c, uvas, suelta };
}
/** La mecha: un cordel desde quien la enciende hasta la cola del cohete. mecha(t) da el sitio de la llama, en coordenadas de la azotea. */
export const MECHA = new THREE.CatmullRomCurve3([[1.32, 0.02, -1.05], [1.55, 0.02, -0.55], [1.05, 0.02, -0.15], [1.15, 0.03, 0.35], [0.78, 0.30, 0.42], [0.60, 0.44, 0.24]].map((p) => new THREE.Vector3(...p)));
export function mecha() { const u = { uQ: { value: 0 } }, m = new THREE.Mesh(new THREE.TubeGeometry(MECHA, 48, 0.009, 6), material({ propios: u, vert: 'varying float vT; void main(){ vT = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', frag: 'uniform float uQ; varying float vT; void main(){ if (vT < uQ) discard; gl_FragColor = vec4(mix(vec3(0.62, 0.55, 0.42), vec3(1.0, 0.75, 0.3), smoothstep(0.08, 0.0, vT - uQ) * step(0.001, uQ)), 1.0); }' })); m.name = 'mecha'; return { malla: m, u: u.uQ }; }

// Mano derecha: puntas de los dedos en -Y, pulgar en -Z y dorso en +X, que es como la entrega WebXR. La izquierda es su espejo.
function mano(l) {
  const o = new Obra(), P = 0xe0a783, q = (f, t, d) => [l * (d + 0.022), -(f - 0.03), -t]; o.blanda(0.03, 0.09, 0.082, 0.014, { en: q(0.005, 0, 0), color: P }, 3);
  for (const [t, a, b, c, r] of [[0.030, 0.045, 0.030, 0.022, 0.0098], [0.010, 0.050, 0.033, 0.023, 0.0102], [-0.011, 0.046, 0.030, 0.022, 0.0098], [-0.030, 0.037, 0.024, 0.019, 0.0088]]) { let f = 0.044, d = 0.002, g = 0.35, p = q(f, t, d); for (const x of [a, b, c]) { f += Math.cos(g) * x; d -= Math.sin(g) * x; g += 0.5; const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.02, { en: n, color: P }, 10); p = n; } o.bola(r * 1.05, { en: q(0.044, t, 0.002), color: P }, 10); }
  { let p = q(-0.022, 0.028, -0.008); o.bola(0.0145, { en: p, color: P }, 10); for (const [f, t, d, r] of [[0.008, 0.056, -0.022, 0.0128], [0.034, 0.066, -0.032, 0.0112]]) { const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.03, { en: n, color: P }, 10); p = n; } }
  o.pon(new THREE.CylinderGeometry(0.027, 0.029, 0.06, 18), { en: q(-0.062, 0, 0), escala: [0.82, 1, 1.05], color: P }).pon(new THREE.CylinderGeometry(0.039, 0.041, 0.035, 20), { en: q(-0.122, 0, 0), escala: [0.85, 1, 1.02], color: 0xffffff }).pon(new THREE.CylinderGeometry(0.041, 0.055, 0.17, 20), { en: q(-0.222, 0, 0), escala: [0.88, 1, 1.02], color: 0x1c2036 }); // puño de camisa y chaqueta de fiesta
  return o;
}

/** Reloj digital en la muñeca izquierda: la hora y los km/h. */
class Reloj {
  constructor() {
    this.L = lienzo(256, 192); this.ult = ''; const o = new Obra(); o.blanda(0.014, 0.050, 0.054, 0.006, { color: 0x1d2226 }, 2).pon(new THREE.TorusGeometry(0.0285, 0.004, 8, 28).scale(0.86, 1.06, 2.6), { en: [-0.028, 0, 0], giro: [Math.PI / 2, 0, 0], color: 0x1d2226 }); this.malla = o.malla('reloj', solido({ brillo: 0.5 }));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.034), pantalla(this.L.t)); p.position.x = 0.0075; p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); this.malla.add(p); this.pon('23:59:49', '0', 'km/h'); // se lee con el antebrazo cruzado, el pulgar arriba
  }
  pon(hora, num, pie) {
    const k = hora + num + pie; if (k === this.ult) return; this.ult = k; const { x, t } = this.L; x.fillStyle = '#0d1420'; x.fillRect(0, 0, 256, 192); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#ffcf6a'; x.font = '500 46px "Barlow Condensed", monospace'; x.fillText(hora, 128, 46); x.fillStyle = '#ffffff'; x.font = '700 112px "Barlow Condensed", monospace'; x.fillText(num, 128, 144); x.fillStyle = '#9fb8d8'; x.font = '500 34px "Barlow Condensed", monospace'; x.fillText(pie, 128, 180); t.needsUpdate = true;
  }
}

export class Manos {
  constructor(renderer, rig) {
    this.rig = rig;
    const mat = solido({ brillo: 0.12, luzDe: 'L += vec3(0.24, 0.18, 0.16) + vec3(0.35, 0.20, 0.09) * enc;' }), u = new Obra().bola(0.0165, { color: 0xa6d84a, emite: 0.15 }, 10).geometria(); this.reloj = new Reloj(); this.mallas = {}; this.uva = {};
    for (const [n, l] of [['left', -1], ['right', 1]]) { const m = this.mallas[n] = mano(l).malla('mano', mat), g = this.uva[n] = new THREE.Mesh(u, mat); g.position.set(-0.024 * l, -0.036, -0.056); g.name = 'uvaMano'; g.visible = false; m.add(g); } this.reloj.malla.position.set(-0.055, 0.092, 0); this.reloj.malla.rotation.y = Math.PI; this.mallas.left.add(this.reloj.malla);
    this.lados = [0, 1].map((i) => { const g = renderer.xr.getControllerGrip(i), L = { grupo: g, fuente: null, p: new THREE.Vector3(), malla: null, viva: false, lejos: true }; rig.add(g); g.addEventListener('connected', (e) => { L.fuente = e.data; L.malla = this.mallas[e.data.handedness] ?? null; if (L.malla && e.data.gamepad) { L.malla.position.set(0, 0, 0); L.malla.rotation.set(0, 0, 0); g.add(L.malla); } }); g.addEventListener('disconnected', () => { if (L.malla) g.remove(L.malla); L.malla = L.fuente = null; }); return L; });
  }
  actualiza() { for (const L of this.lados) { L.viva = !!(L.malla && L.fuente?.gamepad && L.grupo.visible); if (L.viva) { L.p.set(0, -0.03, -0.03).applyMatrix4(L.grupo.matrix).applyMatrix4(this.rig.matrix); /* respecto a la silla, no al mundo: así da igual lo deprisa que vaya */ } } }
  /** Con pendientes, cada mano lleva una uva. Devuelve la mano que acaba de llegar a la boca. */
  aLaBoca(boca, pendientes) { let q = null; for (const L of this.lados) { if (!L.viva) continue; const d = L.p.distanceTo(boca); if (d > 0.24) L.lejos = true; if (d < 0.165 && L.lejos && pendientes > 0 && !q) { L.lejos = false; q = L; } } for (const l of ['left', 'right']) this.uva[l].visible = pendientes > 0 && (this.lados.find((L) => L.fuente?.handedness === l)?.lejos ?? true); return q; }
  boton(i) { return this.lados.some((L) => L.fuente?.gamepad?.buttons[i]?.pressed); }
  vibra(L, f, ms = 40) { const m = L.fuente?.gamepad?.hapticActuators?.[0] ?? L.fuente?.gamepad?.vibrationActuator; if (f > 0.02) m?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); }
  vibran(f, ms) { for (const L of this.lados) this.vibra(L, f, ms); }
}
