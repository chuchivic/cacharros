// Coger, llevar, pasar de mano, soltar y lanzar. Lo que se coge es una Cosa (cosas.js), con:
//   cuerpo         su cuerpo físico; `cuerpo.dista(p)` dice a qué distancia está un punto de su superficie
//   fino, gordo    a cuánto se quedan las yemas al pellizcarla y cuánto se cierra el puño al rodearla: son sus umbrales
//   partes         lo que se mueve por separado: { p (centro, en la cosa), r, fino, gordo, sola, puede(), coge(P), mueve(P, dt), suelta() }; con sola: false, la cosa la tiene que sujetar la otra mano
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const LLEGA = { pinza: 0.032, palma: 0.060 }, ESPERA = 0.5; // m hasta la superficie; s que lo cogido espera a una mano que se ha dejado de ver
const v1 = new V(), v2 = new V(), q1 = new Q(), q2 = new Q();

export class Agarre {
  constructor(manos, fisica, cosas) { Object.assign(this, { manos, fisica, cosas }); this.t = 0; this.alCoger = this.alSoltar = this.alRozar = () => {}; }
  /** Lo más cercano a esa mano: { c, parte, d } con d de 0 (tocando) a 1 (al límite). */
  busca(L, hasta = 1) {
    let m = null; for (const c of this.cosas) {
      if (c.cuerpo.estado === 'fuera' || c.veda) continue; if (c.cuerpo.p.distanceTo(L.palma) > c.cuerpo.radio + 0.25) continue; const otra = c.dueño && c.dueño !== L;
      for (const P of c.partes) { if (!P.puede() || (!P.sola && !otra)) continue; c.mundo(P.p, v1); const d = Math.min((v1.distanceTo(L.pinza) - P.r) / LLEGA.pinza, (v1.distanceTo(L.palma) - P.r) / (LLEGA.palma * 0.8)) - 0.25; if (d < hasta && (!m || d < m.d)) m = { c, parte: P, d }; } // una parte gana, de cerca, a la cosa entera
      const d = Math.max(0, Math.min(c.cuerpo.dista(L.pinza) / LLEGA.pinza, c.cuerpo.dista(L.palma) / LLEGA.palma)) /* dentro cuenta como tocando: si no, meter la palma ganaría a la parte */; if (d < hasta && (!m || d < m.d)) m = { c, parte: null, d };
    } return m;
  }
  /** La mano se queda con algo, en la postura en que está. */
  toma(L, c, parte = null) {
    if (L.tiene) this.suelta(L); const T = L.tiene = { c, parte, abre: 0, rp: new V(), rq: new Q(), sp: new V(), sq: new Q(), visto: true, hist: [], manda: false }; L.aparta.set(0, 0, 0);
    if (parte) { c.local(L.pinza, v1); T.en = c.mundo(parte.p, new V()).sub(L.pinza); parte.coge(v1, L); } else { const antes = c.dueño; if (antes?.tiene) antes.tiene.manda = false; if (!antes) this.fisica.avisa(c.cuerpo); c.cuerpo.estado = 'mano'; c.dueño = L; T.manda = true; this.#fija(L); c.alCoger?.(L, antes); }
    this.alCoger(L, c, parte); return T;
  }
  /** Guarda la postura de la cosa respecto a la muñeca: desde aquí se mueve con ella, sin saltar. */
  #fija(L) { const T = L.tiene, B = T.c.cuerpo; q1.copy(L.E.q).invert(); T.rp.copy(B.p).sub(L.E.p).applyQuaternion(q1); T.rq.copy(q1).multiply(B.q); T.sp.set(0, 0, 0); T.sq.identity(); T.hist.length = 0; }
  suelta(L, seco = false) {
    const T = L.tiene; if (!T) return; L.tiene = null; const { c, parte } = T; if (parte) { parte.suelta?.(L); this.alSoltar(L, c, parte, 0); return; } if (!T.manda) return;
    const otra = this.manos.lados.find((o) => o !== L && o.tiene?.c === c && !o.tiene.parte); if (otra && otra.ve) { c.dueño = otra; otra.tiene.manda = true; this.#fija(otra); return; }
    for (const o of this.manos.lados) if (o !== L && o.tiene?.c === c && o.tiene.parte) this.suelta(o);
    const B = c.cuerpo; c.dueño = null; B.estado = 'libre'; B.mueve = 1; B.sueño = 0; B.v.set(0, 0, 0); B.w.set(0, 0, 0); if (!seco) this.#lanza(T, B); this.alSoltar(L, c, null, B.v.length()); c.alSoltar?.(L);
  }
  /** La velocidad al soltar: la del tramo más rápido de la última décima. Al abrir la mano ya se está frenando. */
  #lanza(T, B) {
    const H = T.hist, fin = H[H.length - 1]; if (!fin || H.length < 3) return; let mejor = 0, a = null, b = null; for (let i = 0; i < H.length; i++) { if (fin.t - H[i].t > 0.13) continue; for (let j = i + 1; j < H.length; j++) { const dt = H[j].t - H[i].t; if (dt < 0.034 || dt > 0.07) continue; const s = H[i].p.distanceTo(H[j].p) / dt; if (s > mejor) { mejor = s; a = H[i]; b = H[j]; } } } if (!a) return;
    const dt = b.t - a.t; B.v.subVectors(b.p, a.p).divideScalar(dt); q1.copy(a.q).invert().premultiply(b.q); if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); const an = 2 * Math.acos(lim(q1.w, -1, 1)), s = Math.sqrt(1 - q1.w * q1.w); if (s > 1e-4) B.w.set(q1.x, q1.y, q1.z).multiplyScalar(an / s / dt).clampLength(0, 14); else B.w.set(0, 0, 0);
    if (mejor < 0.35) { B.v.multiplyScalar(0.5 * mejor / 0.35); B.w.multiplyScalar(0.3); } else B.v.multiplyScalar(1.12); // dejar algo no es lanzarlo
  }
  actualiza(dt) {
    this.t += dt; for (const c of this.cosas) { c.cerca = 0; }
    for (const L of this.manos.lados) { if (L.tiene) this.#lleva(L, dt); if (!L.tiene) this.#tantea(L, dt); }
  }
  #tantea(L, dt) {
    L.aparta.multiplyScalar(Math.exp(-dt * 16)); if (!L.ve || L.ocupada || L.es === 'raton') { L.roza = null; L.lista = 0; return; }
    const m = this.busca(L, 2.4), c = m?.parte ?? m?.c; const abierta = c ? !L.cierra(c) : !L.cierra({ fino: 0.03, gordo: 0.4 }); if (abierta) L.lista = 0.22; else L.lista = Math.max(0, (L.lista ?? 0) - dt); // un puño que ya venía cerrado no arrastra lo que encuentra
    if (!m) { L.roza = null; return; } const k = lim((2.4 - m.d) / 1.4); if (k > m.c.cerca) { m.c.cerca = k; m.c.hacia.copy(L.pinza); m.c.parteCerca = m.parte; }
    if (m.d < 1) { if (L.roza !== m.c) { L.roza = m.c; this.alRozar(L, m.c); } if (L.lista > 0 && !abierta) { L.lista = 0; this.toma(L, m.c, m.parte); } } else L.roza = null;
  }
  #lleva(L, dt) {
    const T = L.tiene, c = T.c, u = T.parte ?? c;
    if (!L.ve) { T.visto = false; if (T.manda) { c.cuerpo.v.set(0, 0, 0); c.cuerpo.w.set(0, 0, 0); } if (L.sinVer > ESPERA) this.suelta(L, true); return; } // se queda donde estaba
    if (!T.visto) T.abre = -0.15; if (L.es !== 'raton') { T.abre = L.abre(u) && T.abre < 0 ? T.abre + dt : L.abre(u) ? T.abre + dt : 0; if (T.abre > 0.045) { this.suelta(L); return; } }
    if (T.parte) { v1.copy(L.pinza); c.local(v1, v1); T.parte.mueve(v1, dt, L); if (!L.tiene || L.tiene !== T) return; if (!T.parte.puede() || (!T.parte.sola && !c.dueño)) { this.suelta(L); return; } c.mundo(T.parte.p, v2).sub(T.en).sub(L.pinza); L.aparta.lerp(v2, 1 - Math.exp(-dt * 40)); if (v2.length() > 0.16) this.suelta(L); return; }
    if (!T.manda) { L.aparta.multiplyScalar(Math.exp(-dt * 16)); if (c.cuerpo.dista(L.palma) > 0.14 && c.cuerpo.dista(L.pinza) > 0.10) L.tiene = null; return; }
    const B = c.cuerpo; v1.copy(T.rp).applyQuaternion(L.E.q).add(L.E.p); q1.copy(L.E.q).multiply(T.rq);
    if (!T.visto) { T.visto = true; T.hist.length = 0; T.sp.subVectors(B.p, v1); T.sq.copy(B.q).multiply(q2.copy(q1).invert()); } // ha vuelto: se engancha con suavidad
    const k = Math.exp(-dt * 13); T.sp.multiplyScalar(k); T.sq.slerp(q2.identity(), 1 - k); v2.copy(B.p); q2.copy(B.q); B.p.copy(v1).add(T.sp); B.q.copy(T.sq).multiply(q1).normalize(); T.quiere ??= new V(); T.quiere.copy(B.p); this.fisica.separa(B);
    B.v.subVectors(B.p, v2).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 4); q2.invert().premultiply(B.q); const s = q2.w < 0 ? -2 : 2; B.w.set(q2.x, q2.y, q2.z).multiplyScalar(s / Math.max(dt, 1e-3)).clampLength(0, 14);
    L.aparta.lerp(v2.subVectors(B.p, v1), 1 - Math.exp(-dt * 45)); const H = T.hist; H.push({ t: this.t, p: T.quiere.clone(), q: B.q.clone() }); while (H.length > 24) H.shift();
  }
}
