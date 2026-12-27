// La radio. El dial gira con la muñeca y mueve la aguja; el mando pequeño da el volumen y, con un toque, la apaga o la enciende. Sólo hay estática:
// silbidos al pasar por una portadora, el chasquido de cada rayo y, muy de vez en cuando, una voz lejana que no se entiende. Quien suena es js/sonido.js.
import * as THREE from 'three';
import { geometria, matInterior } from './interior.js';
import { RADIO, AGUJA } from './sala.js';
import { torsion } from './agarre.js';

const VUELTA = 5.2, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), f = (x) => x.toFixed(5); // rad del dial para recorrer toda la banda
const EJE = new THREE.Vector3(Math.sin(RADIO.giro), 0, Math.cos(RADIO.giro)), enCaja = (x, y, z) => new THREE.Vector3(x * Math.cos(RADIO.giro) + z * Math.sin(RADIO.giro), y, -x * Math.sin(RADIO.giro) + z * Math.cos(RADIO.giro));
export const PORTADORAS = [0.13, 0.37, 0.58, 0.86]; // emisoras de las que sólo queda la portadora

export class Radio {
  /** voz: segundos hasta la primera voz. */
  constructor(p, manos, { voz, azar = Math.random } = {}) {
    this.manos = manos; this.azar = azar; this.pos = 0.475; this.vol = 0.45; this.encendida = true; this.luz = 1; this.gDial = 0; this.sig = voz ?? 200 + 200 * azar(); this.voz = null; this.t = 0; this.calla = false; this.diente = 0; this.mem = new THREE.Quaternion(); this.v = new THREE.Vector3();
    this.alSonar = () => {}; this.alTocar = () => {}; this.alHablar = () => {}; const O = new THREE.Vector3(...RADIO.lugar), c = (k, z) => enCaja(...RADIO[k], RADIO.frente + z); this.sitio = { dial: c('dial', 0.02).add(O), volumen: c('volumen', 0.02).add(O) };
    const id = new Float32Array(p.n); let k = 0; for (let i = 0; i < p.n; i++) { while (i >= p.partes[k]) k++; id[i] = k; } const g = geometria(p); g.setAttribute('aParte', new THREE.BufferAttribute(id, 1)); this.giro = { value: new THREE.Vector4() }; const C = ['esfera', 'dial', 'volumen'].map((q) => c(q, 0)), v3 = (a) => `vec3(${f(a.x)}, ${f(a.y)}, ${f(a.z)})`;
    this.malla = new THREE.Mesh(g, matInterior({ varia: 'varying float vBrilla;', propios: { uGiro: this.giro }, declara: 'uniform vec4 uGiro;', atributos: 'attribute float aParte; uniform vec4 uGiro;',
      deforma: `{ vec3 o = aParte < 1.5 ? ${v3(C[0])} : aParte < 2.5 ? ${v3(C[1])} : ${v3(C[2])}, k = ${v3(EJE)}; float a = aParte < 0.5 ? 0.0 : aParte < 1.5 ? uGiro.x : aParte < 2.5 ? uGiro.y : uGiro.z, c = cos(a), s = sin(a); vec3 q = p - o; p = o + q * c + cross(k, q) * s + k * dot(k, q) * (1.0 - c); n = n * c + cross(k, n) * s + k * dot(k, n) * (1.0 - c); vBrilla = aParte < 1.5 ? 1.0 - 0.45 * smoothstep(0.0, 0.05, length(p - o)) : 0.0; }`,
      brilla: 'col += alb * vec3(1.0, 0.55, 0.2) * vBrilla * uGiro.w * 0.26;' })); this.malla.name = 'mandos'; // la bombilla de la esfera
  }
  alcance(L) {
    let m = null; for (const que of ['dial', 'volumen']) { const s = this.sitio[que], d = Math.min(this.manos.puño(L, this.v).distanceTo(s) / 0.095, this.manos.punta(L, this.v).distanceTo(s) / 0.06) + (que === 'volumen' ? 0.08 : 0); if (d < 1 && !(this.mano?.que === que) && (!m || d < m.d)) m = { que, d }; }
    if (m) { const desde = this.manos.puño(L, new THREE.Vector3()).clone(), s = this.sitio[m.que]; m.cierre = [0.5, 0.6, 0.6]; const pt = this.manos.punta(L, new THREE.Vector3()).sub(desde), meta = s.clone().addScaledVector(EJE, 0.012).sub(pt); m.punto = (v) => v.copy(meta); m.desde = desde; } return m;
  }
  coge(L, a) { this.mano = { L, que: a.que, tot: 0, desde: a.desde }; L.agarre.getWorldQuaternion(this.mem); this.alTocar(L, 0.25, 0.03); this.alSonar('toca', 0.5); }
  perdida(L) { return this.manos.puño(L, this.v).distanceTo(this.mano.desde) > 0.2; }
  suelta(L) { const m = this.mano; this.mano = null; if (m.que === 'volumen' && m.tot < 0.12) { this.pulsa(); this.alTocar(L, 0.45, 0.04); } }
  pulsa() { this.encendida = !this.encendida; if (this.encendida && this.vol < 0.1) this.vol = 0.3; this.alSonar('clic', 1); }
  mueve(d) { const a = this.pos; this.pos = lim(this.pos + d); this.gDial -= (this.pos - a) * VUELTA; }
  /** Una voz ahora mismo, cerca de donde está el dial. */
  habla() { const z = this.azar, dura = 5 + 5 * z(); this.voz = { t: this.t, dura, p: lim(this.pos + (z() - 0.5) * 0.05, 0.03, 0.97), semilla: 1 + Math.floor(z() * 1e6) }; this.alHablar(this.voz); return this.voz; }
  /** Lo clara que llega la voz con el dial donde está: nunca del todo. */
  get claridad() { if (!this.voz) return 0; const d = (this.pos - this.voz.p) / 0.022; return 0.12 + 0.88 * Math.exp(-d * d); }
  /** calla: que no hable nadie ahora (mientras pasa el barco: parecería que responde). */
  actualiza(dt, t) {
    const salto = t < this.t || t - this.t > 0.5; this.t = t; if (salto) { this.voz = null; if (this.sig < t) this.sig = t + 60; }
    const m = this.mano; if (m && dt) { const a = -torsion(m.L, EJE, this.mem); m.tot += Math.abs(a); if (m.que === 'dial') { this.mueve(a / VUELTA); const k = Math.floor(this.pos * 44); if (k !== this.diente) { this.diente = k; this.alTocar(m.L, 0.16, 0.02); this.alSonar('diente', 0.3); } } else if (m.tot > 0.12) { this.vol = lim(this.vol + a / 3.6); this.encendida = this.vol > 0.03; } }
    if (this.voz && t > this.voz.t + this.voz.dura) this.voz = null; if (t >= this.sig) { if (this.calla || !this.encendida) this.sig = t + 20; else { this.habla(); this.sig = t + 260 + 340 * this.azar(); } }
    this.luz += ((this.encendida ? 0.9 + 0.1 * Math.sin(t * 3.1) * Math.sin(t * 7.7) : 0) - this.luz) * (1 - Math.exp(-dt * (this.encendida ? 2.2 : 9))); // las válvulas tardan en calentarse
    this.giro.value.set(Math.PI * (1.15 - 1.3 * this.pos) - AGUJA, this.gDial, -(this.vol - 0.5) * 4.6, this.luz);
  }
}
