// Levantar la losa: se coge por el borde, con una mano o con las dos, se inclina bajo la lámpara y, alta y de cara, al soltarla se cuelga.
// Todo en coordenadas de la mesa (losa.grupo). Estados: mesa, mano, vuelve, enseña (solo en pantalla), pared y nueva.
import * as THREE from 'three';
import { ANCHO, FONDO } from './losa.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UNO = V(1, 1, 1), suave = (t) => t * t * (3 - 2 * t);
export class Alza {
  /** hay(): si tiene pintura · cuelga(): prepara el cuadro y devuelve su sitio (matriz en la mesa) · llega(): ya está en la pared · lista(): la losa nueva ya está pintada */
  constructor(losa, o) { Object.assign(this, { losa, ...o, c: losa.cuerpo, estado: 'mesa', t: 0, manos: new Map(), P: V(), G: Q(), lista0: false, luz: losa.u.uLuz.value.clone(), k: 0 }); }
  get fuera() { return this.estado !== 'mesa'; }
  cambia(e) { this.estado = e; this.t = 0; this.P.copy(this.c.position); this.G.copy(this.c.quaternion); this.losa.fuera = e !== 'mesa'; }
  /** ¿Está la mano en el borde? Vale también con la losa en el aire. */
  cerca(p) { const q = p.clone().sub(this.c.position).applyQuaternion(this.c.quaternion.clone().invert()), x = Math.abs(q.x) - ANCHO / 2, z = Math.abs(q.z) - FONDO / 2; return Math.abs(q.y) < 0.055 && Math.max(x, z) < 0.05 && Math.max(x, z) > -0.045; }
  coge(i, p, q) { if (!['mesa', 'mano', 'vuelve'].includes(this.estado) || !this.cerca(p)) return false; this.manos.set(i, { p: p.clone(), q: q.clone(), y: p.y, sin: 0 }); this.ancla(); return true; }
  /** Al cambiar las manos que la sujetan se vuelve a apuntar por dónde la tiene cada una: así no da saltos. */
  ancla() { const inv = this.c.quaternion.clone().invert(); for (const m of this.manos.values()) { m.l = m.p.clone().sub(this.c.position).applyQuaternion(inv); m.g = m.q.clone().invert().multiply(this.c.quaternion); } }
  mueve(i, p, q) { const m = this.manos.get(i); if (m) { m.p.copy(p); m.q.copy(q); m.sin = 0; } }
  suelta(i, cuelga = true) { if (!this.manos.delete(i)) return; if (this.manos.size) { this.ancla(); return; } if (this.estado !== 'mano') return; if (cuelga && this.enAlto) this.alaPared(); else this.cambia('vuelve'); }
  deja() { this.manos.clear(); if (this.estado === 'mano') this.cambia('vuelve'); }
  /** Alta y de cara a quien mira: es cuando se enciende el hueco de la pared. */
  get enAlto() { return this.estado === 'mano' && this.c.position.y > 0.2 && V(0, 1, 0).applyQuaternion(this.c.quaternion).y < 0.8 && V(0, 1, 0).applyQuaternion(this.c.quaternion).z > 0.35 && this.hay(); }
  alaPared() { this.sitio = this.cuelga(); this.fin = { p: V(), q: Q() }; this.sitio.decompose(this.fin.p, this.fin.q, V()); this.cambia('pared'); }
  /** En pantalla: se levanta sola, se inclina para que corra el brillo y va a la pared. */
  sola() { if (this.estado !== 'mesa' || !this.hay()) return false; this.cambia('enseña'); return true; }
  actualiza(dt) {
    const { c, manos } = this; this.t += dt; for (const [i, m] of manos) if ((m.sin += dt) > 1) this.suelta(i, false); // la mano se ha perdido de vista
    if (this.estado === 'mesa' || this.estado === 'vuelve') { const M = [...manos.values()]; if (M.length > 1 || (M.length && M[0].p.y - M[0].y > 0.03)) { this.cambia('mano'); this.alCoger(); this.ancla(); } }
    if (this.estado === 'mano') this.sigue(dt);
    else if (this.estado === 'vuelve') { const k = 1 - Math.exp(-dt * 8); c.position.lerp(V(), k); c.quaternion.slerp(Q(), k); if (c.position.length() < 0.0015 && c.quaternion.w > 0.99998) { c.position.set(0, 0, 0); c.quaternion.identity(); this.cambia('mesa'); this.alPosar(); } }
    else if (this.estado === 'enseña') { const s = suave(Math.min(1, this.t / 0.7)), b = Math.sin(Math.min(1, Math.max(0, this.t - 0.5) / 1.5) * Math.PI * 2); c.position.set(0, 0.16 * s, 0.02 * s); c.quaternion.setFromEuler(new THREE.Euler((0.42 + 0.16 * b) * s, 0, -0.3 * b * s)); if (this.t > 2.1) this.alaPared(); }
    else if (this.estado === 'pared') { const t = Math.min(1, this.t / 1.1), s = suave(t); c.position.lerpVectors(this.P, this.fin.p, s); c.position.y += Math.sin(Math.PI * s) * 0.06; c.quaternion.slerpQuaternions(this.G, this.fin.q, suave(Math.min(1, t * 1.25))); this.k = s; if (t === 1) { this.llega(); c.visible = false; this.cambia('nueva'); } }
    else if (this.estado === 'nueva') { if (!c.visible) { if (this.t > 0.35 && this.lista()) { c.visible = true; this.k = 0; this.t = 0; } } if (c.visible) { const t = Math.min(1, this.t / 0.5); c.position.set(0, 0.22 * (1 - t * t), 0); c.quaternion.identity(); if (t === 1) { this.cambia('mesa'); this.alPosar(); } } }
    // la lámpara y la habitación se quedan en su sitio: es la losa la que se mueve debajo
    c.updateMatrix(); const u = this.losa.u; u.uCuerpo.value.copy(c.matrix); u.uLuz.value.copy(this.luz).applyMatrix4(c.matrix.clone().invert()).lerp(this.luz, this.k);
  }
  sigue(dt) {
    const { c } = this, M = [...this.manos.values()], q = M[0].q.clone().multiply(M[0].g), p = V(); if (!M.length) return;
    if (M.length > 1) { const [a, b] = M; q.slerp(b.q.clone().multiply(b.g), 0.5); const d = b.l.clone().sub(a.l).applyQuaternion(q), e = b.p.clone().sub(a.p); if (d.length() > 0.08 && e.length() > 0.04) q.premultiply(Q().setFromUnitVectors(d.normalize(), e.normalize())); p.copy(a.p).add(b.p).multiplyScalar(0.5).sub(a.l.clone().add(b.l).multiplyScalar(0.5).applyQuaternion(q)); }
    else p.copy(M[0].p).sub(M[0].l.clone().applyQuaternion(q));
    let baja = 0; for (const x of [-1, 1]) for (const z of [-1, 1]) baja = Math.min(baja, p.y + V(x * ANCHO / 2, 0, z * FONDO / 2).applyQuaternion(q).y); p.y -= baja; // no atraviesa la mesa
    const k = 1 - Math.exp(-dt * 16); c.position.lerp(p, k); c.quaternion.slerp(q, k);
  }
}
