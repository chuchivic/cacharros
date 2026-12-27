// La vibración de los mandos: depende de la fuerza de la ola y de lo que toca cada mano. En el aire, un golpe sordo;
// en la pared, el cristal o la mesa, claro; y en el mecanismo, además, un temblor continuo con cada tic. El trueno, más largo y más
// blando, llega con el sonido y nunca con el destello.
import * as THREE from 'three';
import { MUROS, VENTANAS, MECANISMO, FONDO_VIDRIO, dentro } from './sala.js';

//            golpe: cuánto llega · cola: cuánto dura el temblor (s) · zumba: castañeteo del vidrio
export const TACTO = { aire: { golpe: 0.3, cola: 0.1, zumba: 0 }, mesa: { golpe: 0.8, cola: 0.28, zumba: 0 }, pared: { golpe: 0.85, cola: 0.4, zumba: 0 }, cristal: { golpe: 1, cola: 0.5, zumba: 0.6 }, mecanismo: { golpe: 0.9, cola: 0.35, zumba: 0 } };
const CERCA = 0.035, HONDO = 0.3, CADA = 0.026;

/** Qué hay bajo un punto de la sala: 'aire', 'mesa', 'pared', 'cristal' o 'mecanismo'. */
export function toca(p, m = CERCA) {
  if (Math.abs(p.x - MECANISMO[0]) < 0.19 + m && Math.abs(p.z - MECANISMO[2]) < 0.19 + m && p.y < 1.08 + m && p.y > 0) return 'mecanismo';
  if (p.x > 0.92 - m && p.x < 1.58 && p.z > -1.07 - m && p.z < -0.07 + m && p.y > 0.67 && p.y < 0.765 + m) return 'mesa';
  if (dentro(p.x, p.z, m) || p.y < 0 || p.y > 2.4) return 'aire';
  let r = 'aire';
  for (const k of MUROS) {
    const x = p.x - k.p[0], z = p.z - k.p[2], d = x * k.n[0] + z * k.n[2], u = x * k.U[0] + z * k.U[2]; if (d > m || d < -HONDO || u < 0 || u > k.l) continue;
    const v = VENTANAS.find((w) => w.muro === k.nombre && u > w.u[0] && u < w.u[1] && p.y > w.v[0] && p.y < w.v[1]);
    if (!v) r = 'pared'; else if (d < m - FONDO_VIDRIO) return 'cristal'; // el vidrio está metido en el hueco
  }
  return r;
}

/** Fuerza de la vibración, de 0 a 1. f: fuerza de la ola; d: segundos desde el golpe; t: reloj del mundo. */
export function fuerza(sitio, f, d, t) {
  const k = TACTO[sitio]; let v = 0;
  if (f > 0 && d >= 0 && d < 5) { const g = Math.pow(f, 0.7) * k.golpe, cola = k.cola * (0.6 + 1.2 * f); v = g * (Math.exp(-Math.max(0, d - 0.05) / cola) + 0.22 * Math.exp(-d / (cola * 3)) * (sitio === 'aire' ? 0 : 1)); if (k.zumba) v *= 1 - k.zumba * (Math.floor(d / 0.052) % 2); }
  if (sitio === 'mecanismo') v = Math.max(v, 0.11 + ((t * 2) % 1 < 0.09 ? 0.3 : 0));
  return Math.min(1, v);
}

/** Lo mismo para un trueno: r, el rayo; d: segundos desde que llega el sonido. Rueda: sube, baja y vuelve. */
export function fuerzaTrueno(sitio, r, d) {
  if (!r || d < 0 || d > r.dura) return 0; const k = Math.max(0.55, TACTO[sitio].golpe), u = d / r.dura, s = r.semilla * 40, rueda = 0.55 + 0.45 * Math.sin(d * 3.1 + s) * Math.sin(d * 1.3 + s * 2), grano = 0.72 + 0.28 * Math.sin(d * 47 + s);
  const v = 0.8 * Math.pow(r.f, 0.85) * k * Math.min(1, d / (0.05 + 0.35 * (1 - r.f))) * Math.pow(1 - u, 1.7) * (Math.exp(-d / 0.5) + (1 - Math.exp(-d / 0.5)) * rueda) * grano; return v < 0.035 ? 0 : v;
}

const PUNTOS = [[-0.004, -0.02, -0.01], [0.024, -0.095, -0.012]]; // palma y yemas, en el espacio de agarre de la derecha
export class Vibra {
  constructor(manos) { this.manos = manos; this.p = new THREE.Vector3(); this.estado = manos.lados.map(() => ({ sitio: 'aire', sig: 0, toque: 0, mas: 0, hasta: 0, gota: 0 })); this.reloj = 0; this.tocaAntes = null; }
  /** Un toque propio en un mando: fuerza y segundos. */
  toque(L, v, s) { const e = this.estado[this.manos.lados.indexOf(L)]; if (!e) return; if (this.reloj > e.hasta || v >= e.mas) { e.mas = v; e.hasta = this.reloj + s; } }
  /** ev: el último golpe de mar; tr: el último trueno que ha llegado; azota: la lluvia que pega en el cristal, de 0 a 1. */
  actualiza(dt, t, ev, tr, azota = 0) {
    this.reloj += dt; const r = this.reloj;
    this.manos.lados.forEach((L, i) => {
      const e = this.estado[i], motor = L.malla && (L.fuente?.gamepad?.hapticActuators?.[0] ?? L.fuente?.gamepad?.vibrationActuator); if (!motor?.pulse) { e.sitio = 'aire'; return; }
      const s = L.fuente.handedness === 'left' ? -1 : 1; let sitio = 'aire'; for (const q of PUNTOS) { L.agarre.localToWorld(this.p.set(q[0] * s, q[1], q[2])); const a = this.tocaAntes?.(this.p, CERCA) ?? toca(this.p, e.sitio === 'aire' ? CERCA : CERCA + 0.012); if (a !== 'aire') { sitio = a; if (a !== 'pared') break; } } // un poco más de margen para soltar que para tocar
      if (sitio !== e.sitio) { if (sitio !== 'aire') e.toque = r + 0.03; e.sitio = sitio; }
      if (r < e.sig) return; let v = ev ? fuerza(sitio, ev.f, t - ev.t, t) : fuerza(sitio, 0, 9, t); if (tr) v = Math.max(v, fuerzaTrueno(sitio, tr, t - tr.llega)); if (sitio === 'cristal' && azota > 0.03 && r > e.gota) { e.gota = r + (0.04 + 0.3 * Math.random()) / (0.35 + azota); v = Math.max(v, 0.05 + 0.08 * Math.random() * azota); } // con la mano en el vidrio se nota repiquetear la lluvia, muy flojo
      if (r < e.toque) v = Math.max(v, 0.22); if (r < e.hasta) v = Math.max(v, e.mas);
      if (v > 0.02) { e.sig = r + CADA; const h = motor.pulse(v, 45); h?.catch?.(() => {}); }
    });
  }
}
