// El quinqué: la ruedecilla de la mecha lo apaga y lo enciende. Apagado, la sala se queda con lo que entra por las ventanas y con los relámpagos.
import * as THREE from 'three';
import { LAMPARA } from './sala.js';
import { U } from './mundo.js';

export class Quinque {
  constructor(M, manos, llama) { this.lampara = M.lampara; this.manos = manos; this.llama = llama; this.encendido = true; this.luz = 1; this.t = 0; this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.alSonar = () => {}; this.alTocar = () => {}; this.alMover = () => {}; }
  rueda(v) { return this.lampara.localToWorld(v.set(...LAMPARA.rueda)); }
  alcance(L) { this.rueda(this.s); const d = Math.min(this.manos.puño(L, this.v).distanceTo(this.s) / 0.12, this.manos.punta(L, this.v).distanceTo(this.s) / 0.09); return d < 1 ? { d, cierre: [0.5, 0.5, 0.6] } : null; }
  coge(L) { this.alterna(); this.alTocar(L, 0.35, 0.05); this.alMover(); }
  suelta() {}
  alterna() { this.encendido = !this.encendido; this.cambio = this.t; if (!this.encendido) U.uPenumbra.value = 0.6; this.alSonar(this.encendido ? 'enciende' : 'apaga', 1); }
  actualiza(dt, t) {
    this.t = t; const d = t - (this.cambio ?? -99), meta = this.encendido ? (d < 0.12 ? 0 : 1 + 0.35 * Math.exp(-(d - 0.12) / 0.25) * Math.sin(d * 9)) : 0; this.luz += (meta - this.luz) * (1 - Math.exp(-dt / (this.encendido ? 0.16 : 0.09))); if (!this.encendido && this.luz < 0.004) this.luz = 0;
    for (const m of this.llama.userData.fuego) m.visible = this.luz > 0.01;
    U.uPenumbra.value += (1 - U.uPenumbra.value) * (1 - Math.exp(-dt / (this.encendido ? 0.7 : 6))); // la vista se va haciendo a la oscuridad de dentro; lo de fuera no cambia
  }
}
