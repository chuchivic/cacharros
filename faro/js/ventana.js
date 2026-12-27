// La hoja de la ventana norte (el agarre lo resuelve js/agarre.js): se coge por la manilla (o por el canto, si ya está abierta) con el agarre o el gatillo y se mueve con la mano.
// Suelta, la empuja el viento, que viene del norte y la abre hacia dentro. Lo demás pregunta por `abierta` y `aire`.
import * as THREE from 'three';
import { HOJA } from './sala.js';
import { U } from './mundo.js';

const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), LARGO = HOJA.eje[0] - HOJA.manilla[0], ENCAJA = 0.14; // 4 cm en la manilla

export class Ventana {
  constructor(M, manos, azar = Math.random) {
    this.hoja = M.hoja; this.manilla = M.manilla; this.manos = manos; this.azar = azar; this.ang = 0; this.vel = 0; this.gira = 0; this.echada = true; this.lado = null; this.mando = null; this.abierta = 0; this.aire = 0; this.cruje = 0; this.t = 0;
    this.alSonar = () => {}; this.alTocar = () => {}; this.p = new THREE.Vector3(); this.q = new THREE.Vector3();
    M.hoja.add(M.manilla); M.manilla.position.set(HOJA.manilla[0] - HOJA.eje[0], HOJA.manilla[1], HOJA.manilla[2] - HOJA.eje[1]);
  }
  /** Punto de la hoja (r: distancia a las bisagras; y; sale: cuánto asoma hacia la sala, cerrada) en el mundo. */
  punto(r, y, sale, v) { const c = Math.cos(this.ang), s = Math.sin(this.ang); return v.set(HOJA.eje[0] - r * c + sale * s, y, HOJA.eje[1] + r * s + sale * c); }
  #angulo(v) { return Math.atan2(v.z - HOJA.eje[1], HOJA.eje[0] - v.x); }
  /** Por dónde la cogería esta mano, o null. */
  alcance(L) {
    if (this.lado) return null; const p = this.manos.puño(L, this.p); let a = null, d = p.distanceTo(this.punto(LARGO - 0.03, HOJA.manilla[1] - 0.03, 0.035, this.q)) / 0.12; if (d < 1) a = { d, r: LARGO, y: HOJA.manilla[1], sale: 0.034, manilla: true };
    else if (this.ang > 0.05 && p.y > HOJA.y[0] && p.y < HOJA.y[1] && (d = p.distanceTo(this.punto(LARGO + 0.01, p.y, 0, this.q)) / 0.09) < 1) a = { d, r: LARGO + 0.01, y: p.y, sale: 0, manilla: false };
    if (a) a.punto = (v) => { const k = a.manilla ? this.gira : 0; return this.punto(a.r - 0.05 * k, a.manilla ? a.y - 0.05 * (1 - k) : a.y, a.sale, v); }; return a;
  }
  coge(L) { this.lado = L; this.mando = null; this.desvio = this.#angulo(this.manos.puño(L, this.p)) - this.ang; if (this.echada) { this.echada = false; this.alSonar('manilla', 1); this.alTocar(L, 0.4, 0.06); } else this.alTocar(L, 0.25, 0.04); }
  suelta() { this.lado = null; }
  perdida(L, a) { return this.manos.puño(L, this.p).distanceTo(this.punto(a.r, this.p.y, 0, this.q)) > 0.3; }
  #cierra() { this.echada = true; this.mando = null; this.vel = 0; this.ang = 0; this.alSonar('cierra', 1); }
  /** Sin gafas: la abre o la cierra sola, a ritmo de mano. */
  alterna() { if (this.lado) return; this.mando = this.echada || this.mando === 'cierra' ? 'abre' : 'cierra'; if (this.echada) { this.echada = false; this.alSonar('manilla', 1); } }

  actualiza(dt, t, racha) {
    this.t = t; const antes = this.ang;
    const sujeta = this.lado?.cogida.manilla || this.mando === 'abre' && this.ang < 0.3; this.gira += ((sujeta || (!this.echada && this.ang < ENCAJA) ? 1 : this.ang > ENCAJA ? 0.25 : 0) - this.gira) * (1 - Math.exp(-dt * 16));
    if (this.lado) { const meta = lim(this.gira > 0.6 ? this.#angulo(this.manos.puño(this.lado, this.p)) - this.desvio : 0, 0, HOJA.tope), a = this.ang + (meta - this.ang) * (1 - Math.exp(-dt * 24)); this.vel = dt ? (a - this.ang) / dt : 0; this.ang = a; }
    else if (this.mando) { const meta = this.mando === 'abre' ? 1.45 : 0, v = lim((meta - this.ang) * 3.2, -1.9, 1.9), a = Math.max(0, this.ang + (meta ? v * (this.ang < 0.1 ? lim(this.gira * 1.4) : 1) : Math.min(v, -0.35)) * dt); this.vel = dt ? (a - this.ang) / dt : 0; this.ang = a; if (Math.abs(meta - a) < 0.02) { if (meta) this.mando = null; else this.#cierra(); } }
    else if (!this.echada) {
      if (this.ang < ENCAJA) { this.ang += (0 - this.ang) * (1 - Math.exp(-dt * 14)) - 0.05 * dt; if (this.ang <= 0.004) this.#cierra(); } // casi cerrada, encaja sola
      else { // la empuja el viento; en el tope bate un poco
        const w = 0.35 + 0.9 * racha, bate = Math.sin(t * 5.1) * Math.sin(t * 1.7) + 0.5 * Math.sin(t * 8.3 + 1); this.vel += (1.5 * w * Math.max(0.15, Math.cos(this.ang * 0.8)) + 0.7 * w * bate * lim(this.ang) - 1.9 * this.vel) * dt; this.ang += this.vel * dt;
        if (this.ang > HOJA.tope) { this.ang = HOJA.tope; if (this.vel > 0.35) this.alSonar('tope', lim(this.vel * 0.5)); this.vel *= -0.22; }
      }
    }
    this.cruje += Math.abs(this.ang - antes); if (this.cruje > 0.5) { this.cruje = 0; this.alSonar('cruje', lim(Math.abs(this.vel) * 0.6, 0.15)); }
    this.hoja.rotation.y = this.ang; this.manilla.rotation.z = this.gira * Math.PI / 2; U.uHoja.value.set(Math.cos(this.ang), Math.sin(this.ang));
    this.abierta = this.echada ? 0 : Math.pow(lim(this.ang / 1.15), 0.6); // por una rendija ya entra casi todo
    this.aire += (this.abierta * (0.35 + 0.65 * racha) - this.aire) * (1 - Math.exp(-dt * (this.abierta ? 9 : 14))); if (this.aire < 1e-3) this.aire = 0; U.uAire.value = this.aire;
    U.uVaho.value += ((1 - 0.75 * this.abierta) - U.uVaho.value) * (1 - Math.exp(-dt / 9)); // con aire fresco, el vaho se va
    if (this.lado) { const tira = this.aire * (0.05 + 0.13 * lim(0.5 + 0.5 * Math.sin(t * 11) * Math.sin(t * 4.3 + 1))); if (this.aire > 0.05) this.alTocar(this.lado, tira, 0.03); } // el viento tira de la hoja
  }
  /** De 0 a 1: el punto está asomado por el hueco abierto (la cabeza puede salir sin que se haga de noche). */
  asoma(p) { if (this.ang < 0.7) return 0; return lim(Math.min(p.x - HOJA.x[0] + 0.05, HOJA.x[1] + 0.05 - p.x, p.y - HOJA.y[0], HOJA.y[1] - p.y, p.z + 2.0) / 0.05); }
  /** Qué es la ventana norte para una mano que está en p: 'cristal' (la hoja, esté donde esté), 'aire' (el hueco) o null (no es cosa suya). */
  toca(p, m) {
    if (this.ang < 0.02 || p.y < HOJA.y[0] || p.y > HOJA.y[1]) return null; const dx = p.x - HOJA.eje[0], dz = p.z - HOJA.eje[1], c = Math.cos(this.ang), s = Math.sin(this.ang), r = -dx * c + dz * s, f = dx * s + dz * c; // en la hoja: a lo largo desde las bisagras, y de grueso
    if (r > 0 && r < HOJA.eje[0] - HOJA.x[0] + 0.01 && Math.abs(f + 0.014) < m) return 'cristal'; return p.x > HOJA.x[0] && p.x < HOJA.x[1] && p.z < -1.57 ? 'aire' : null;
  }
}
