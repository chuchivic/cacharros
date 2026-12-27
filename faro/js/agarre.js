// Coger cosas. Cada cosa que se puede coger se apunta aquí con:
//   alcance(L)     por dónde la cogería esa mano, o null. Devuelve al menos { d } (0: encima; 1: al límite): si llega a varias, gana la más cercana
//   coge(L, a)     acaba de cogerla           suelta(L, a)   la ha soltado          perdida(L)   opcional: la mano se ha ido demasiado lejos
// y, si quiere que el guante se quede pegado, `a.punto(v)`: dónde está en el mundo el hueco del puño. `a.cierre` limita cuánto se cierran los dedos.
import * as THREE from 'three';

export class Agarres {
  constructor(manos) { this.manos = manos; this.cosas = []; this.previo = manos.lados.map(() => false); this.veda = () => false; /* veda(L): esa mano está a otra cosa */ this.q = new THREE.Vector3(); }
  apunta(...cosas) { this.cosas.push(...cosas); return this; }
  actualiza() {
    this.manos.lados.forEach((L, i) => {
      const aprieta = !!L.malla && L.aprieta;
      if (aprieta && !this.previo[i] && !L.cogida && !this.veda(L)) {
        let mejor = null; for (const c of this.cosas) { const a = c.alcance(L); if (a && (!mejor || a.d < mejor.a.d)) mejor = { c, a }; }
        if (mejor) { L.cogida = mejor.a; L.cosa = mejor.c; mejor.c.coge(L, mejor.a); }
      }
      if (L.cogida && (!aprieta || L.cosa.perdida?.(L, L.cogida))) this.suelta(L);
      this.previo[i] = aprieta;
    });
  }
  suelta(L) { const { cosa, cogida } = L; L.cosa = L.cogida = null; cosa.suelta(L, cogida); }
  /** El guante se queda en lo que sujeta aunque la mano real no siga su camino exacto, y no atraviesa el vidrio que toca (L.empuje). */
  acopla(dt) {
    for (const L of this.manos.lados) if (L.malla) {
      const m = L.malla.position, q = this.q;
      if (L.cogida?.punto) { L.cogida.punto(q); L.agarre.worldToLocal(q); this.manos.hueco(L, v0); m.lerp(q.sub(v0), 1 - Math.exp(-dt * 26)); }
      else if (L.empuje.lengthSq() > 1e-8) { this.manos.puño(L, q).add(L.empuje); L.agarre.worldToLocal(q); this.manos.hueco(L, v0); m.lerp(q.sub(v0), 1 - Math.exp(-dt * 60)); }
      else if (m.lengthSq() > 1e-8) m.multiplyScalar(Math.exp(-dt * 18)); else m.set(0, 0, 0);
    }
  }
}
const v0 = new THREE.Vector3();

const dq = new THREE.Quaternion(), qa = new THREE.Quaternion();
/** Lo que ha girado la muñeca alrededor de un eje desde la última vez (rad). memoria: un cuaternión que guarda la postura anterior. */
export function torsion(L, eje, memoria) {
  L.agarre.getWorldQuaternion(qa); dq.copy(memoria).invert().premultiply(qa); memoria.copy(qa);
  const a = 2 * Math.atan2(dq.x * eje.x + dq.y * eje.y + dq.z * eje.z, dq.w); return Math.atan2(Math.sin(a), Math.cos(a));
}
