// Las manos y el reloj de pulsera: los milisegundos que llevas de viaje, la velocidad de la señal y por dónde vas.
import * as THREE from 'three';
import { material } from './mundo.js';
import { Obra, solido } from './obra.js';

// Mano derecha: puntas de los dedos en -Y, pulgar en -Z y dorso en +X, que es como la entrega WebXR. La izquierda es su espejo.
function mano(l) {
  const o = new Obra(), P = 0xe0a783, q = (f, t, d) => [l * (d + 0.022), -(f - 0.03), -t]; o.blanda(0.03, 0.09, 0.082, 0.014, { en: q(0.005, 0, 0), color: P }, 3);
  for (const [t, a, b, c, r] of [[0.030, 0.045, 0.030, 0.022, 0.0098], [0.010, 0.050, 0.033, 0.023, 0.0102], [-0.011, 0.046, 0.030, 0.022, 0.0098], [-0.030, 0.037, 0.024, 0.019, 0.0088]]) { let f = 0.044, d = 0.002, g = 0.35, p = q(f, t, d); for (const x of [a, b, c]) { f += Math.cos(g) * x; d -= Math.sin(g) * x; g += 0.5; const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.02, { en: n, color: P }, 10); p = n; } o.bola(r * 1.05, { en: q(0.044, t, 0.002), color: P }, 10); }
  { let p = q(-0.022, 0.028, -0.008); o.bola(0.0145, { en: p, color: P }, 10); for (const [f, t, d, r] of [[0.008, 0.056, -0.022, 0.0128], [0.034, 0.066, -0.032, 0.0112]]) { const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.03, { en: n, color: P }, 10); p = n; } }
  o.pon(new THREE.CylinderGeometry(0.027, 0.029, 0.06, 18), { en: q(-0.062, 0, 0), escala: [0.82, 1, 1.05], color: P }).pon(new THREE.CylinderGeometry(0.039, 0.041, 0.035, 20), { en: q(-0.122, 0, 0), escala: [0.85, 1, 1.02], color: 0x18d8ff, emite: 0.6 }).pon(new THREE.CylinderGeometry(0.041, 0.055, 0.17, 20), { en: q(-0.222, 0, 0), escala: [0.88, 1, 1.02], color: 0x4a2a8a });
  return o;
}

/** Reloj digital en la muñeca izquierda. */
class Reloj {
  constructor() {
    this.c = Object.assign(document.createElement('canvas'), { width: 256, height: 192 }); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.NoColorSpace; this.ult = '';
    const o = new Obra(); o.blanda(0.014, 0.050, 0.054, 0.006, { color: 0x1d2226 }, 2).pon(new THREE.TorusGeometry(0.0285, 0.004, 8, 28).scale(0.86, 1.06, 2.6), { en: [-0.028, 0, 0], giro: [Math.PI / 2, 0, 0], color: 0x1d2226 }); this.malla = new THREE.Mesh(o.geometria(), solido({ borde: 0.4, sinBruma: true }));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.050, 0.0375), pantalla(this.tex)); p.position.x = 0.0075; p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); this.malla.add(p); this.malla.name = 'reloj'; this.pon('0,0 ms', '0', 'km/s'); // se lee con el antebrazo cruzado, el pulgar arriba
  }
  pon(arriba, num, pie) {
    const k = arriba + num + pie; if (k === this.ult) return; this.ult = k; const x = this.c.getContext('2d'); x.fillStyle = '#07031a'; x.fillRect(0, 0, 256, 192); x.textAlign = 'center'; x.fillStyle = '#ff5aa8'; x.font = '700 42px "Barlow Condensed", monospace'; x.fillText(arriba, 128, 44, 244); x.fillStyle = '#f4fbff'; x.font = '700 92px "Barlow Condensed", monospace'; x.fillText(num, 128, 130, 244); x.fillStyle = '#4ae4ff'; x.font = '500 34px "Barlow Condensed", monospace'; x.fillText(pie, 128, 176, 244); this.tex.needsUpdate = true;
  }
}
export function pantalla(tex, fuerza = 1) { return material({ propios: { tImg: { value: tex } }, vert: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', frag: `uniform sampler2D tImg; varying vec2 vU; void main(){ gl_FragColor = vec4(texture2D(tImg, vU).rgb * ${fuerza.toFixed(2)}, 1.0); }` }); }

export class Manos {
  constructor(renderer, rig) {
    this.reloj = new Reloj(); const mat = solido({ borde: 0.7, sinBruma: true }); this.mallas = { left: new THREE.Mesh(mano(-1).geometria(), mat), right: new THREE.Mesh(mano(1).geometria(), mat) }; this.reloj.malla.position.set(-0.055, 0.092, 0); this.reloj.malla.rotation.y = Math.PI; this.mallas.left.add(this.reloj.malla);
    this.lados = [0, 1].map((i) => { const g = renderer.xr.getControllerGrip(i), L = { grupo: g, fuente: null, p: new THREE.Vector3(), malla: null, sig: 0, viva: false }; rig.add(g); g.addEventListener('connected', (e) => { L.fuente = e.data; L.malla = this.mallas[e.data.handedness] ?? null; if (L.malla && e.data.gamepad) g.add(L.malla); }); g.addEventListener('disconnected', () => { if (L.malla) g.remove(L.malla); L.malla = L.fuente = null; }); return L; });
  }
  lado(h) { return this.lados.find((l) => l.fuente?.handedness === h); }
  actualiza() { for (const L of this.lados) { L.viva = !!(L.malla && L.fuente?.gamepad && L.grupo.visible); if (L.viva) { L.grupo.updateWorldMatrix(true, false); L.p.set(0, -0.05, 0).applyMatrix4(L.grupo.matrixWorld); } } }
  boton(i) { return this.lados.some((L) => L.fuente?.gamepad?.buttons[i]?.pressed); }
  palanca() { let x = 0; for (const L of this.lados) { const v = L.fuente?.gamepad?.axes[2] ?? 0; if (Math.abs(v) > Math.abs(x)) x = v; } return Math.abs(x) < 0.15 ? 0 : x; }
  vibra(L, f, ms = 40) { const m = L.fuente?.gamepad?.hapticActuators?.[0] ?? L.fuente?.gamepad?.vibrationActuator; if (f > 0.02) m?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); }
  vibran(f, ms) { for (const L of this.lados) this.vibra(L, f, ms); }
}
