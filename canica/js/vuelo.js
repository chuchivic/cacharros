// La cámara en una pantalla normal: la cabina va con la canica. En las gafas no se usa: allí la vista no gira nunca sola (mareo).
// Sin DOM. Da `q`, el giro de la cabina entera, y `ancho`, los grados que se abre la vista.
// La cabina se compone así: rumbo · cuesta · ladeo · peonza. En los embudos se baja girando a la izquierda y la cabina gira despacio a la derecha (la peonza): por eso el agujero cruza por delante, se va por detrás y vuelve.
import * as THREE from 'three';
import { G, EMBUDOS, PIEZAS, en, pieza, acota, suave } from './ruta.js';

const TAU = Math.PI * 2, PEONZA = [1, 2], MIRA = 0.7; // vueltas de la vista a la derecha en cada embudo; lo que falta para la última al llegar a la boca
const CONOS = PIEZAS.filter((p) => p.tipo === 'embudo').map((p, i) => ({ s0: p.s0, s1: p.s1, E: EMBUDOS[i], n: PEONZA[i] }));
const TIEMBLA = { madera: 0.5, carton: 1, plastico: 0.35, xilofono: 0.7, metal: 0.35, manguera: 0.6, embudo: 0.25, cano: 1.3, alfombra: 0.6, aire: 0 };

/** Hacia dónde mira la cabina en el embudo, en radianes a la derecha desde que se entró. Siempre crece: acaba mirando al agujero, y al caer termina la vuelta. */
export function peonza(c, s) {
  const f = acota((s - c.s0 - 10) / (c.s1 - c.s0 - 10)), g = (Math.hypot(f, 0.12) - 0.12) / (Math.hypot(1, 0.12) - 0.12);
  return (TAU * c.n - MIRA) * g + MIRA * suave(c.s1, c.s1 + 16, s);
}
/** Lo que se inclina la cabina hacia el agujero: poco al entrar, casi volcada en la boca. */
export function asoma(s) { const c = CONOS.find((q) => s > q.s0 && s < q.s1 + 14); if (!c) return 0; const f = acota((s - c.s0) / (c.s1 - c.s0)); return (0.22 + 0.36 * f) * suave(c.s0 + 6, c.s0 + 34, s) * (1 - suave(c.s1 - 4, c.s1 + 14, s)); }

export class Vuelo {
  constructor() { this.q = new THREE.Quaternion(); this.lisa = new THREE.Quaternion(); this.m = new THREE.Quaternion(); this.e = new THREE.Quaternion(); this.eje = new THREE.Vector3(); this.reinicia(); }
  reinicia() { this.rumbo = this.cuesta = this.ladeo = this.gira = this.ancho = this.golpe = this.vgolpe = this.t = 0; this.q.identity(); this.lisa.identity(); }
  /** Un porrazo: la cabeza se hunde y vuelve. */
  porrazo(k) { this.vgolpe -= k; }
  /** v: viaje; ritmo: a qué velocidad pasa el tiempo; calmado: quien ha pedido menos movimiento. */
  actualiza(dt, v, ritmo = 1, calmado = false) {
    const rueda = v.fase === 'rueda', vel = rueda ? v.v : 0, s = v.s, tipo = pieza(s).tipo, k = calmado ? 0.35 : 1, cono = tipo === 'embudo' || tipo === 'cano', va = suave(1, 9, vel);
    const mira = s + (cono ? 1.5 : 1.5 + vel * 0.30), ah = vel * vel * en('kh', s); // se mira un poco por delante, como al conducir
    const tras = (x, a, r) => x + (a - x) * (1 - Math.exp(-dt * ritmo * r)); // va detrás, sin tirones
    this.rumbo = rueda || v.fase === 'fin' ? tras(this.rumbo, en('rumbo', mira), cono ? 9 : 4.5) : 0;
    this.cuesta = tras(this.cuesta, k * va * Math.asin(acota(en('ty', mira), -1, 1)) * (tipo === 'cano' ? 1.15 : 0.8), tipo === 'cano' ? 7 : 4);
    this.ladeo = tras(this.ladeo, k * (cono ? -asoma(s) : va * (acota(Math.atan(ah / G) * 0.45, -0.32, 0.32) - v.psi * 0.22)), 4.5);
    { const c = CONOS.find((q) => s > q.s0 && s < q.s1 + 40); this.gira = 0; if (c) { const g = en('rumbo', c.s0) - this.rumbo + (calmado ? 0 : peonza(c, s)); this.gira = s < c.s1 ? g : (g - TAU * Math.round(g / TAU)) * (1 - suave(c.s1 + 8, c.s1 + 40, s)); } } // se quita lo que gira la canica y se pone lo que gira la vista
    this.ancho = tras(this.ancho, calmado ? 0 : 9 * suave(8, 38, vel) + (tipo === 'cano' ? 13 : 0), tipo === 'cano' ? 5 : 2);
    // la cabeza: al caer flota, y con los golpes se hunde. Un muelle
    const tira = calmado || !rueda ? 0 : acota(-vel * vel * en('kv', s), -14, 14) * 0.45; this.vgolpe += (tira - this.golpe * 60 - this.vgolpe * 9) * dt; this.golpe = acota(this.golpe + this.vgolpe * dt, -0.16, 0.13);
    this.t += dt * vel; const m = calmado ? 0 : TIEMBLA[tipo] * 0.0032 * acota(vel / 25), t = this.t; // el traqueteo va con los metros, no con el reloj
    const Q = this.m, gira = (x, y, z, a) => Q.multiply(this.e.setFromAxisAngle(this.eje.set(x, y, z), a));
    Q.identity(); gira(0, 1, 0, -this.rumbo); gira(1, 0, 0, this.cuesta); gira(0, 0, 1, -this.ladeo); gira(0, 1, 0, -this.gira);
    this.lisa.slerp(Q, 1 - Math.exp(-dt * ritmo * 13)); Q.copy(this.lisa); gira(1, 0, 0, m * (Math.sin(t * 1.7) + 0.6 * Math.sin(t * 2.9 + 1))); gira(0, 0, 1, m * Math.sin(t * 1.3 + 2)); this.q.copy(Q);
    return this;
  }
}
