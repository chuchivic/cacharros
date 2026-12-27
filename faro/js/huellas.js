// La mano en el cristal: el guante no lo atraviesa, se abre contra él y deja su huella en el vaho y el rocío. La huella la pinta js/lluvia.js.
import * as THREE from 'three';
import { VIDRIOS, HOJA } from './sala.js';

const CERCA = 0.09, SUELTA = -0.012, PISA = 0.008; // m: a qué distancia se abre la mano; margen para despegarse; lo que cede el guante
export class Huellas {
  constructor(manos, lluvia, ventana) { this.manos = manos; this.lluvia = lluvia; this.ventana = ventana; this.e = manos.lados.map(() => ({ k: -1, pts: [], ult: [], prev: [], antes: VIDRIOS.map(() => 1), vel: 0, x: new THREE.Vector3() })); this.alRozar = () => {}; }
  /** Un punto del mundo en el vidrio k: [a lo largo, altura, lo que lo pasa hacia fuera]. */
  enVidrio(k, q) {
    const V = VIDRIOS[k]; let x = q.x, z = q.z; if (V.hoja) { const c = Math.cos(this.ventana.ang), s = Math.sin(this.ventana.ang), a = q.x - HOJA.eje[0], b = q.z - HOJA.eje[1]; x = a * c - b * s + HOJA.eje[0]; z = a * s + b * c + HOJA.eje[1]; }
    const dx = x - V.o[0], dz = z - V.o[2]; return [dx * V.U[0] + dz * V.U[2], q.y - V.o[1], -(dx * V.n[0] + dz * V.n[2])];
  }
  actualiza(dt) {
    if (!dt) return;
    this.manos.lados.forEach((L, i) => {
      const e = this.e[i]; L.empuje.set(0, 0, 0); if (!L.malla?.visible || L.cogida) { e.k = -1; e.antes.fill(1); L.abre *= Math.exp(-dt * 10); return; }
      const P = this.manos.contactos(L, e.pts); let cerca = 9, gana = -1, hondo = 0, sitio = null;
      for (let k = 0; k < VIDRIOS.length; k++) {
        const V = VIDRIOS[k], HONDO = V.hoja && !this.ventana.echada ? 0.06 : 0.16, c = this.enVidrio(k, P[P.length - 4].v); // hondo: hasta dónde se sigue la mano al otro lado; con la hoja suelta, poco, para que no se lleve el guante
        if (c[2] < -0.35 || c[2] > 0.35 || c[0] < -0.2 || c[0] > V.w + 0.2 || c[1] < -0.2 || c[1] > V.h + 0.2) { e.antes[k] = c[2] < 0 ? -1 : 1; continue; } // ni cerca
        const S = P.map((o) => { const s = this.enVidrio(k, o.v); s.vale = s[0] > 0.012 && s[0] < V.w - 0.012 && s[1] > 0.012 && s[1] < V.h - 0.012; return s; }); let m = -9; S.forEach((s, j) => { if (s.vale) m = Math.max(m, s[2] + P[j].r); }); if (m === -9) { e.antes[k] = c[2] < 0 ? -1 : 1; continue; }
        if (m > -CERCA && m < HONDO) cerca = Math.min(cerca, Math.max(0, -m)); const sigue = e.k === k ? m > SUELTA && m < HONDO : m > 0 && e.antes[k] < 0.035; e.antes[k] = sigue ? -1 : m; if (sigue && (gana < 0 || m > hondo)) { gana = k; hondo = m; sitio = S; } // se toca viniendo de dentro
      }
      L.abre += ((cerca < CERCA ? 1 - cerca / CERCA * 0.7 : 0) - L.abre) * (1 - Math.exp(-dt * 14));
      if (gana !== e.k) { e.k = gana; e.ult.length = e.prev.length = 0; e.vel = 0; } if (gana < 0) return;
      const V = VIDRIOS[gana], x = V.n[0], z = V.n[2]; let nx = x, nz = z; if (V.hoja) { const c = Math.cos(this.ventana.ang), s = Math.sin(this.ventana.ang); nx = x * c + z * s; nz = -x * s + z * c; } L.empuje.set(nx, 0, nz).multiplyScalar(Math.max(0, hondo - PISA));
      const toca = this.lluvia.toca, cede = 0.011 + 0.7 * Math.min(0.03, Math.max(0, hondo)); let v = 0, n = 0; // cuanto más se aprieta, más se aplana la mano
       sitio.forEach((s, j) => { // sólo se marca en los fotogramas en que se va a pintar
        const a0 = e.prev[j]; e.prev[j] = s; if (!s.vale || s[2] + P[j].r < hondo - cede) { e.ult[j] = null; return; } if (a0) { v += Math.hypot(s[0] - a0[0], s[1] - a0[1]) / dt; n++; } if (!toca) return;
        const u = e.ult[j] ?? s, r = P[j].r * (P[j].dedo === 5 ? 1.05 : 0.85); this.lluvia.pisa(gana, u[0], u[1], s[0], s[1], r); e.ult[j] = s;
        const a = sitio[j + 1]; if (P[j].dedo < 5 && P[j + 1]?.dedo === P[j].dedo && a?.vale && a[2] + P[j + 1].r >= hondo - cede) this.lluvia.pisa(gana, s[0], s[1], a[0], a[1], r * 0.9); // el dedo entero, no sólo sus yemas
      });
      e.vel += ((n ? v / n : 0) - e.vel) * (1 - Math.exp(-dt * 16)); e.x.copy(P[0].v); this.alRozar(L, Math.min(1, e.vel / 0.6), e.x);
    });
  }
  /** Lo que se roza el cristal, de 0 a 1, y dónde. */
  get roce() { const e = this.e.reduce((a, b) => (b.k >= 0 && b.vel > (a?.vel ?? 0) ? b : a), null); return e ? { f: Math.min(1, e.vel / 0.6), p: e.x } : null; }
}
