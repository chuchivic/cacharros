// De dónde salen las manos: de los dedos que siguen las gafas, de los mandos o del ratón. Cada lado acaba siendo lo mismo para quien coge (agarre.js):
//   E        el esqueleto (mano.js), con la muñeca ya en el mundo        ve      si ahora mismo se la está viendo
//   cierra/abre(cosa)   ¿está cerrando o abriendo la mano, para algo de ese grueso? Coger y soltar tienen umbrales distintos
import * as THREE from 'three';
import { Esqueleto, MallaMano, NOMBRES } from './mano.js';

const V = THREE.Vector3, Q = THREE.Quaternion, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const HOLGURA = 0.018, CEDE = 0.16; // lo que hay que abrir de más para soltar: metros entre las yemas y cierre del puño
const AGARRE = [-1, 1].map((l) => new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V(0, 0, l), new V(l, 0, 0), new V(0, 1, 0)))); // de cómo se lleva el mando a cómo va la muñeca

/** Quita el temblor sin retrasar los gestos rápidos: cuanto más deprisa va, menos filtra (1€). */
class Calma {
  constructor() { this.p = new V(); this.q = new Q(); this.v = 0; this.w = 0; this.nuevo = true; }
  pasa(p, q, dt) {
    if (this.nuevo) { this.p.copy(p); this.q.copy(q); this.v = this.w = 0; this.nuevo = false; return; }
    const a = (hz) => 1 / (1 + 1 / (2 * Math.PI * hz * dt)); this.v += (this.p.distanceTo(p) / dt - this.v) * a(6); this.w += (this.q.angleTo(q) / dt - this.w) * a(6); this.p.lerp(p, a(4 + 38 * this.v)); this.q.slerp(q, a(4 + 7 * this.w));
  }
}

export class Lado {
  constructor(l) {
    Object.assign(this, { l, id: l < 0 ? 'left' : 'right', E: new Esqueleto(l), malla: new MallaMano(l), es: null, ve: false, sinVer: 9, fuente: null, calma: new Calma(), gatillo: 0, apreton: 0, junta: 1, cierre: 0, aparta: new V(), tiene: null, ocupada: false, tacto: 0 }); this.pinza = new V(); this.palma = new V();
  }
  /** fino: separación de las yemas a la que esto ya está cogido; gordo: cierre del puño que lo rodea. */
  cierra(c) { return this.es === 'dedos' ? this.junta < c.fino || this.cierre > c.gordo : this.gatillo > 0.55 || this.apreton > 0.55; }
  abre(c) { return this.es === 'dedos' ? this.junta > c.fino + HOLGURA && this.cierre < c.gordo - CEDE : this.gatillo < 0.35 && this.apreton < 0.35; }
}

const p = new V(), q = new Q(), m = new THREE.Matrix4(), rq = new Q();
export class Manos {
  constructor(renderer, rig, escena) {
    this.renderer = renderer; this.rig = rig; this.lados = [new Lado(-1), new Lado(1)]; for (const L of this.lados) escena.add(L.malla.malla);
    this.fuentes = [0, 1].map((i) => { const F = { mando: renderer.xr.getControllerGrip(i), dedos: renderer.xr.getHand(i), f: null }; rig.add(F.mando, F.dedos); F.mando.addEventListener('connected', (e) => { F.f = e.data; }); F.mando.addEventListener('disconnected', () => { F.f = null; }); return F; });
  }
  get sinMandos() { const l = this.lados.filter((L) => L.es === 'dedos' || L.es === 'mando'); return l.length > 0 && l.every((L) => L.es === 'dedos'); }
  actualiza(dt) {
    this.rig.updateMatrixWorld(true); this.rig.getWorldQuaternion(rq);
    for (const L of this.lados) {
      if (L.es === 'raton') { this.#siente(L, dt); continue; } const F = this.fuentes.find((F) => F.f?.handedness === L.id); L.fuente = F?.f ?? null; let visto = false;
      if (F?.f?.hand) {
        const J = F.dedos.joints ?? {}, W = J.wrist; visto = !!W?.visible && NOMBRES.every((d) => d.every((n) => J[n]?.visible)); L.es = 'dedos';
        if (visto) { p.copy(W.position).applyMatrix4(this.rig.matrixWorld); q.copy(rq).multiply(W.quaternion); if (!L.ve) L.calma.nuevo = true; L.calma.pasa(p, q, dt); L.E.p.copy(L.calma.p); L.E.q.copy(L.calma.q); L.E.copia(J); L.gatillo = L.apreton = 0; }
      } else if (F?.f?.gamepad) {
        const b = F.f.gamepad.buttons; visto = F.mando.visible; if (L.es !== 'mando') { L.es = 'mando'; L.calma.nuevo = true; } L.gatillo = b[0]?.value ?? 0; L.apreton = b[1]?.value ?? 0;
        if (visto) { m.multiplyMatrices(this.rig.matrixWorld, F.mando.matrix); p.set(0.022 * L.l, 0.092, 0).applyMatrix4(m); q.copy(rq).multiply(F.mando.quaternion).multiply(AGARRE[L.l < 0 ? 0 : 1]); L.E.p.copy(p); L.E.q.copy(q); this.#postura(L, dt, [3, 4, 5].some((i) => b[i]?.touched), b[0]?.touched); }
      }
      L.sinVer = visto ? 0 : L.sinVer + dt; L.ve = visto; if (!F?.f && !L.tiene && L.sinVer > 0.5) L.es = null; if (visto) this.#siente(L, dt);
    }
  }
  /** Los dedos que no se ven: del gatillo y del agarre salen la pinza y el puño. */
  #postura(L, dt, pulgar, indice) {
    const a = L.apreton, g = L.gatillo, pz = lim(g - a), r = 0.16; L.E.postura([Math.max(pulgar ? 0.35 : 0.1, a * 0.9), Math.max(r + (indice ? 0.08 : 0), a * 0.92, g * a), r + a * 0.84, r + a * 0.84, r + a * 0.84], pz, 1 - Math.exp(-dt * 24));
  }
  #siente(L, dt) { const E = L.E; if (L.es === 'raton') this.#postura(L, dt, false, false); L.junta = E.junta; L.cierre = E.cierre; E.palma(L.palma); if (L.es === 'dedos') E.entre(L.pinza); else L.pinza.set(-0.026 * L.l, -0.078, -0.104).applyQuaternion(E.q).add(E.p); }
  /** Al final del fotograma, cuando lo que se lleva ya está en su sitio: los dedos se paran donde tocan. */
  dibuja(dt, tapada = false) {
    for (const L of this.lados) { const T = L.tiene, M = L.malla; let meta = L.es && (L.ve || (T && L.sinVer < 0.5)) && !tapada ? 1 : 0; if (L.es === 'raton') meta = T ? 1 : 0; M.ve.value = lim(M.ve.value + (meta ? dt / 0.12 : -dt / 0.35)); L.E.dibuja(dt, T ? (p) => T.c.cuerpo.dista(p) : null, L.aparta); M.pon(L.E); }
  }
  boton(i) { return this.lados.some((L) => L.es === 'mando' && L.fuente?.gamepad?.buttons[i]?.pressed); }
  vibra(L, f, ms = 30) { const g = L?.fuente?.gamepad, a = g?.hapticActuators?.[0] ?? g?.vibrationActuator; if (f > 0.02) a?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); }
}
