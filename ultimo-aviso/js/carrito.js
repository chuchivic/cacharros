// El carrito, la maleta que hace de asiento, las manos y la etiqueta de equipaje de la muñeca (que da la hora y los km/h).
import * as THREE from 'three';
import { Obra, solido, trasluz, lienzo, letra, pantalla } from './obra.js';
import { C } from './mundo.js';

const TUBO = 0xb4babf, GOMA = 0x3a3f44, CORAL = 0xe2603c;
function chasis() { // sigue la pendiente de la cinta
  const o = new Obra(), t = { color: TUBO };
  o.blanda(0.56, 0.03, 0.86, 0.012, { en: [0, 0.17, -0.1], color: 0x8d9499 }, 1);
  for (const l of [-1, 1]) o.barra([l * 0.29, 0.18, 0.34], [l * 0.27, 0.18, -0.66], 0.018, t).tubo(0.07, 0.07, 0.045, { en: [l * 0.24, 0.07, 0.24], giro: [0, 0, Math.PI / 2], color: GOMA }, 14);
  for (const [y, z] of [[0.18, -0.66], [0.18, -0.4], [0.18, 0.3]]) o.barra([-0.27, y, z], [0.27, y, z], 0.014, t);
  return o.tubo(0.07, 0.07, 0.045, { en: [0, 0.07, -0.56], giro: [0, 0, Math.PI / 2], color: GOMA }, 14);
}
function maleta(color = CORAL, canto = 0x8c3a24) { // tu maleta, el aro de delante y el manillar: van siempre derechos, y el aro se ve aunque mires al frente
  const o = new Obra(); o.blanda(0.46, 0.25, 0.64, 0.05, { en: [0, 0.325, -0.02], color }, 3).blanda(0.475, 0.02, 0.655, 0.01, { en: [0, 0.33, -0.02], color: canto }, 1).blanda(0.16, 0.03, 0.03, 0.012, { en: [0, 0.35, -0.355], color: GOMA }, 1);
  for (const l of [-1, 1]) o.barra([l * 0.27, 0.12, -0.62], [l * 0.25, 0.68, -0.88], 0.018, { color: TUBO }); o.barra([-0.265, 0.68, -0.88], [0.265, 0.68, -0.88], 0.026, { color: CORAL }).barra([-0.26, 0.42, -0.76], [0.26, 0.42, -0.76], 0.012, { color: TUBO });
  for (const l of [-1, 1]) o.barra([l * 0.27, 0.2, 0.36], [l * 0.27, 0.98, 0.46], 0.018, { color: TUBO }).blanda(0.05, 0.05, 0.02, 0.01, { en: [l * 0.14, 0.33, -0.345], color: 0xd9dde0 }, 1); return o.barra([-0.29, 0.98, 0.46], [0.29, 0.98, 0.46], 0.024, { color: GOMA });
}
export function carrito() {
  const G = new THREE.Group(), m = solido({ brillo: 0.4, rayos: true }), base = chasis().malla('chasis', m), alto = maleta().malla('tu maleta', m), ajena = maleta(C.violeta, 0x3f2d6b).malla('la maleta de otro', m); ajena.visible = false; base.matrixAutoUpdate = false; G.add(base, alto, ajena); for (const x of [base, alto, ajena]) x.renderOrder = 1; return { grupo: G, base, alto, /** En los rayos X te cambian la maleta por otra igual, pero morada: la tuya se va en el avión de al lado. */ cambia(si) { alto.visible = !si; ajena.visible = si; } };
}

// Mano derecha: puntas de los dedos en -Y, pulgar en -Z y dorso en +X, que es como la entrega WebXR. La izquierda es su espejo.
function mano(l) {
  const o = new Obra(), P = 0xd9a583, q = (f, t, d) => [l * (d + 0.022), -(f - 0.03), -t]; o.blanda(0.03, 0.09, 0.082, 0.014, { en: q(0.005, 0, 0), color: P }, 3);
  for (const [t, a, b, c, r] of [[0.030, 0.045, 0.030, 0.022, 0.0098], [0.010, 0.050, 0.033, 0.023, 0.0102], [-0.011, 0.046, 0.030, 0.022, 0.0098], [-0.030, 0.037, 0.024, 0.019, 0.0088]]) { let f = 0.044, d = 0.002, g = 0.35, p = q(f, t, d); for (const x of [a, b, c]) { f += Math.cos(g) * x; d -= Math.sin(g) * x; g += 0.5; const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.02, { en: n, color: P }, 10); p = n; } o.bola(r * 1.05, { en: q(0.044, t, 0.002), color: P }, 10); }
  { let p = q(-0.022, 0.028, -0.008); o.bola(0.0145, { en: p, color: P }, 10); for (const [f, t, d, r] of [[0.008, 0.056, -0.022, 0.0128], [0.034, 0.066, -0.032, 0.0112]]) { const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.03, { en: n, color: P }, 10); p = n; } }
  return o.pon(new THREE.CylinderGeometry(0.027, 0.029, 0.06, 18), { en: q(-0.062, 0, 0), escala: [0.82, 1, 1.05], color: P }).pon(new THREE.CylinderGeometry(0.041, 0.055, 0.2, 20), { en: q(-0.19, 0, 0), escala: [0.88, 1, 1.02], color: 0x7d858c });
}

/** Los huesos de esa misma mano: sólo se ven en los rayos X. */
function huesos(l) {
  const o = new Obra(), k = { color: C.hueso }, q = (f, t, d) => [l * (d + 0.022), -(f - 0.03), -t], hueso = (a, b, r) => o.barra(a, b, r * 0.62, k, 6).bola(r, { ...k, en: a }, 6).bola(r, { ...k, en: b }, 6);
  for (const [t, a, b, c] of [[0.030, 0.045, 0.030, 0.022], [0.010, 0.050, 0.033, 0.023], [-0.011, 0.046, 0.030, 0.022], [-0.030, 0.037, 0.024, 0.019]]) { hueso(q(-0.040, t * 0.45, 0.0), q(0.036, t, 0.002), 0.0062); let f = 0.044, d = 0.002, g = 0.35, p = q(f, t, d); for (const x of [a, b, c]) { f += Math.cos(g) * x; d -= Math.sin(g) * x; g += 0.5; const n = q(f, t, d); hueso(p, n, 0.0058); p = n; } }
  hueso(q(-0.040, 0.016, -0.004), q(0.008, 0.056, -0.022), 0.0068); hueso(q(0.008, 0.056, -0.022), q(0.034, 0.066, -0.032), 0.006); for (const [f, t] of [[-0.052, 0.014], [-0.052, 0], [-0.052, -0.014], [-0.064, 0.008], [-0.064, -0.008]]) o.bola(0.0085, { ...k, en: q(f, t, 0) }, 6);
  hueso(q(-0.080, 0.013, 0), q(-0.285, 0.020, 0), 0.0105); hueso(q(-0.080, -0.014, 0), q(-0.285, -0.020, 0), 0.0085); return o;
}

/** Etiqueta de equipaje, atada a la muñeca izquierda: vuelo, hora y km/h. */
class Etiqueta {
  constructor() {
    const L = lienzo(256, 192); this.x = L.x; this.t = L.t; this.ult = ''; const o = new Obra(); o.blanda(0.008, 0.066, 0.086, 0.003, { color: 0xf2f0ea }, 1).pon(new THREE.TorusGeometry(0.0285, 0.004, 8, 28).scale(0.86, 1.06, 2.6), { en: [-0.028, 0, 0], giro: [Math.PI / 2, 0, 0], color: 0xf2f0ea }); this.malla = o.malla('etiqueta', solido());
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.080, 0.060), pantalla(this.t)); p.name = 'etiqueta impresa'; p.position.x = 0.0045; p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0))); this.malla.add(p); this.pon('18:52', '0', 'km/h');
  }
  pon(hora, num, pie) {
    const k = hora + num + pie; if (k === this.ult) return; this.ult = k; const x = this.x; x.fillStyle = '#f7f5ef'; x.fillRect(0, 0, 256, 192); x.fillStyle = '#17191b'; x.fillRect(0, 0, 256, 44); x.fillStyle = '#f7f5ef'; x.font = letra(700, 36); x.textAlign = 'left'; x.fillText('NUB 407', 10, 34); x.textAlign = 'right'; x.fillText(hora, 246, 34);
    x.fillStyle = '#17191b'; x.textAlign = 'center'; x.font = letra(700, num.length > 3 ? 84 : 108); x.fillText(num, 128, 132); x.font = letra(500, 34); x.fillText(pie, 128, 166); for (let i = 0, a = 12; a < 244; i++) { const w = 1 + (i * 7 % 4); x.fillRect(a, 174, w, 14); a += w + 2 + (i * 5 % 3); } this.t.needsUpdate = true;
  }
}

export class Manos {
  constructor(renderer, rig) {
    this.rig = rig; this.cola = []; this.etiqueta = new Etiqueta(); const mat = solido({ brillo: 0.12 }); this.mallas = { left: mano(-1).malla('mano izquierda', mat), right: mano(1).malla('mano derecha', mat) }; const e = this.etiqueta.malla; e.position.set(-0.055, 0.092, 0); e.rotation.y = Math.PI; this.mallas.left.add(e); for (const m of Object.values(this.mallas)) m.renderOrder = 1;
    this.piel = mat; this.trasluz = trasluz(0.42); this.huesos = [[-1, 'left'], [1, 'right']].map(([l, n]) => { const h = huesos(l).malla('huesos', solido({ luz: 'rayos' })); h.visible = false; this.mallas[n].add(h); return h; });
    this.lados = [0, 1].map((i) => {
      const g = renderer.xr.getControllerGrip(i), L = { grupo: g, fuente: null, p: new THREE.Vector3(), q: new THREE.Vector3(), ant: null, v: new THREE.Vector3(), malla: null, viva: false, frena: 0 }; rig.add(g);
      g.addEventListener('connected', (e) => { L.fuente = e.data; L.malla = this.mallas[e.data.handedness] ?? null; if (L.malla && e.data.gamepad) { L.malla.position.set(0, 0, 0); L.malla.rotation.set(0, 0, 0); g.add(L.malla); } }); g.addEventListener('disconnected', () => { if (L.malla) g.remove(L.malla); L.malla = L.fuente = L.ant = null; }); return L;
    });
  }
  /** Dentro de la máquina, las manos se ven por dentro. */
  rayos(si) { if (si === this.porDentro) return; this.porDentro = si; for (const m of Object.values(this.mallas)) { m.material = si ? this.trasluz : this.piel; m.renderOrder = si ? 120 : 1; } for (const h of this.huesos) h.visible = si; }
  lado(h) { return this.lados.find((l) => l.fuente?.handedness === h); }
  /** p: la mano en el mundo. q y v: su sitio y su velocidad respecto al carrito, que es lo que vale para el manotazo. */
  actualiza(dt) {
    for (const p of this.cola) { p.t -= dt; if (p.t <= 0) { if (p.l) this.vibra(p.l, p.f, p.ms); else this.vibran(p.f, p.ms); } } this.cola = this.cola.filter((p) => p.t > 0);
    for (const L of this.lados) {
      L.viva = !!(L.malla && L.fuente?.gamepad && L.grupo.visible); if (!L.viva) { L.ant = null; continue; } L.grupo.updateWorldMatrix(true, false); L.p.set(0, -0.05, 0).applyMatrix4(L.grupo.matrixWorld);
      this.rig.updateMatrix(); L.q.set(0, -0.05, 0).applyMatrix4(L.grupo.matrix).applyMatrix4(this.rig.matrix); if (L.ant && dt > 0) L.v.copy(L.q).sub(L.ant).divideScalar(dt); else L.v.set(0, 0, 0); (L.ant ??= new THREE.Vector3()).copy(L.q);
    }
  }
  boton(i) { return this.lados.some((L) => L.fuente?.gamepad?.buttons[i]?.pressed); }
  palanca() { let x = 0; for (const L of this.lados) { const v = L.fuente?.gamepad?.axes[2] ?? 0; if (Math.abs(v) > Math.abs(x)) x = v; } return Math.abs(x) < 0.15 ? 0 : x; }
  vibra(L, f, ms = 40) { const m = L?.fuente?.gamepad?.hapticActuators?.[0] ?? L?.fuente?.gamepad?.vibrationActuator; if (f > 0.02) m?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); }
  /** Un dibujo de pulsos: [cuándo (s), fuerza, cuánto (ms)]. Sin mano, en las dos. */
  late(pulsos, l = null) { for (const [t, f, ms] of pulsos) this.cola.push({ t, f, ms, l }); }
  vibran(f, ms) { for (const L of this.lados) this.vibra(L, f, ms); }
}
