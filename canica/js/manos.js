// Las manos: con mandos o con los dedos, si las gafas los siguen. Van en pijama, que es la hora de la siesta.
import * as THREE from 'three';
import { DE, solido } from './mundo.js';
import { Obra } from './obra.js';

// Mano derecha: puntas de los dedos en -Y, pulgar en -Z y dorso en +X, que es como la entrega WebXR. La izquierda es su espejo.
function mano(l) {
  const o = new Obra(), P = 0xe0a783, q = (f, t, d) => [l * (d + 0.022), -(f - 0.03), -t]; o.blanda(0.03, 0.09, 0.082, 0.014, { en: q(0.005, 0, 0), color: P }, 3);
  for (const [t, a, b, c, r] of [[0.030, 0.045, 0.030, 0.022, 0.0098], [0.010, 0.050, 0.033, 0.023, 0.0102], [-0.011, 0.046, 0.030, 0.022, 0.0098], [-0.030, 0.037, 0.024, 0.019, 0.0088]]) {
    let f = 0.044, d = 0.002, g = 0.15, p = q(f, t, d); for (const x of [a, b, c]) { f += Math.cos(g) * x; d -= Math.sin(g) * x; g += 0.22; const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.02, { en: n, color: P }, 10); p = n; } o.bola(r * 1.05, { en: q(0.044, t, 0.002), color: P }, 10);
  }
  let p = q(-0.022, 0.028, -0.008); o.bola(0.0145, { en: p, color: P }, 10); for (const [f, t, d, r] of [[0.008, 0.056, -0.022, 0.0128], [0.034, 0.066, -0.032, 0.0112]]) { const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.03, { en: n, color: P }, 10); p = n; }
  const raya = (v) => (Math.floor(v.y * 60 + 20) % 2 ? 0xdfe8ee : 0x7d9cbc);
  return o.pon(new THREE.CylinderGeometry(0.027, 0.029, 0.06, 18), { en: q(-0.062, 0, 0), escala: [0.82, 1, 1.05], color: P }).pon(new THREE.CylinderGeometry(0.039, 0.041, 0.035, 20), { en: q(-0.122, 0, 0), escala: [0.85, 1, 1.02], color: 0xf2ead8 }).pon(new THREE.CylinderGeometry(0.041, 0.055, 0.17, 20, 10), { en: q(-0.222, 0, 0), escala: [0.88, 1, 1.02], tono: raya, de: DE.tela });
}
const TOCA = [0.02, -0.06, -0.125]; // palma, nudillos y puntas, a lo largo de la mano
export class Manos {
  constructor(renderer, rig) {
    const mat = solido(); this.mallas = { left: new THREE.Mesh(mano(-1).geometria(), mat), right: new THREE.Mesh(mano(1).geometria(), mat) }; for (const k in this.mallas) { this.mallas[k].name = 'mano'; this.mallas[k].frustumCulled = false; }
    this.lados = [0, 1].map((i) => {
      const g = renderer.xr.getControllerGrip(i), h = renderer.xr.getHand(i), L = { grupo: g, dedos: h, fuente: null, puntos: TOCA.map(() => new THREE.Vector3()), malla: null, viva: false, frena: 0, pellizca: false }; rig.add(g, h);
      g.addEventListener('connected', (e) => { L.fuente = e.data; L.malla = this.mallas[e.data.handedness] ?? null; if (L.malla) { rig.add(L.malla); L.malla.visible = false; } }); g.addEventListener('disconnected', () => { if (L.malla) rig.remove(L.malla); L.malla = L.fuente = null; L.viva = L.pellizca = false; }); g.addEventListener('selectstart', (e) => { L.pellizca = !!e.data.hand; }); g.addEventListener('selectend', () => { L.pellizca = false; }); return L;
    });
    this.rig = rig; this.m = new THREE.Matrix4();
  }
  actualiza() {
    for (const L of this.lados) {
      L.viva = false; if (!L.malla || !L.fuente) continue; const M = L.malla;
      if (L.fuente.hand) { // con dedos: la malla se cuelga de la muñeca
        const w = L.dedos.joints?.wrist; if (w?.visible && L.dedos.visible !== false) { const l = L.fuente.handedness === 'left' ? -1 : 1, X = new THREE.Vector3(0, l, 0).applyQuaternion(w.quaternion), Y = new THREE.Vector3(0, 0, 1).applyQuaternion(w.quaternion), Z = new THREE.Vector3(l, 0, 0).applyQuaternion(w.quaternion); M.quaternion.setFromRotationMatrix(this.m.makeBasis(X, Y, Z)); M.position.copy(w.position).addScaledVector(Y, -0.092); L.viva = true; }
      } else if (L.grupo.visible) { M.position.copy(L.grupo.position); M.quaternion.copy(L.grupo.quaternion); L.viva = true; }
      M.visible = L.viva; if (L.viva) { M.updateWorldMatrix(true, false); L.puntos.forEach((p, i) => p.set(0, TOCA[i], 0).applyMatrix4(M.matrixWorld)); }
    }
  }
  boton(i) { return this.lados.some((L) => L.fuente?.gamepad?.buttons[i]?.pressed); }
  /** El gatillo o, sin mandos, el pellizco: mientras se aprieta. */
  aprieta() { return this.boton(0) || this.lados.some((L) => L.pellizca); }
  palanca() { let x = 0; for (const L of this.lados) { const v = L.fuente?.gamepad?.axes[2] ?? 0; if (Math.abs(v) > Math.abs(x)) x = v; } return Math.abs(x) < 0.15 ? 0 : x; }
  vibra(L, f, ms = 40) { const m = L.fuente?.gamepad?.hapticActuators?.[0] ?? L.fuente?.gamepad?.vibrationActuator; if (f > 0.02) m?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); }
  vibran(f, ms) { for (const L of this.lados) this.vibra(L, f, ms); }
}
