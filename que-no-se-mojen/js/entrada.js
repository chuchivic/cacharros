// De dónde salen las manos: los dedos que siguen las gafas, los mandos (mano abierta; el gatillo la vuelve palma arriba) o, en pantalla, el ratón y el dedo.
// Todo acaba en lo mismo: { P, Q }, 25 articulaciones en coordenadas del pueblo.
import * as THREE from 'three';
import { HUESOS, postura } from './mano.js';
import { deMano } from '../../virtual/siguiente.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), veinticinco = () => ({ P: HUESOS.map(() => V()), Q: HUESOS.map(() => new THREE.Quaternion()) });
/** Pone una mano de `postura` en un sitio: la palma en `en`, girada con `q`. */
const CENTRO = V(0.004, -0.004, -0.066); function coloca(F, izquierda, op, en, q, c = CENTRO) { postura(F.P, F.Q, izquierda, op); const k = V(izquierda ? -c.x : c.x, c.y, c.z); for (let j = 0; j < 25; j++) { F.P[j].sub(k).applyQuaternion(q).add(en); F.Q[j].premultiply(q); } return F; }

export class Gafas {
  constructor(renderer, escena, puesto) {
    this.r = renderer; this.puesto = puesto; this.q = new THREE.Quaternion(); this.g = new THREE.Quaternion(); this.v = V(); this.inv = new THREE.Matrix4(); this.antesA = false;
    this.lados = [0, 1].map((i) => { const L = { rayo: renderer.xr.getController(i), dedos: renderer.xr.getHand(i), fuente: null, F: veinticinco(), gira: 0, junta: 0, viva: false }; escena.add(L.rayo, L.dedos); L.rayo.addEventListener('connected', (e) => { L.fuente = e.data; }); L.rayo.addEventListener('disconnected', () => { L.fuente = null; L.viva = false; }); return L; });
  }
  boton(i) { return this.lados.some((L) => L.fuente?.gamepad?.buttons[i]?.pressed); }
  get conDedos() { return this.lados.some((L) => L.fuente?.hand); }
  vibra(lado, f, ms = 30) { const g = this.lados.find((L) => L.fuente?.handedness === lado)?.fuente.gamepad, m = g?.hapticActuators?.[0] ?? g?.vibrationActuator; if (f > 0.02) m?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); }
  /** { left, right }: la mano de cada lado, o null si no se ve. */
  lee(dt) {
    const s = { left: null, right: null }; this.puesto.updateWorldMatrix(true, false); this.inv.copy(this.puesto.matrixWorld).invert(); this.g.setFromRotationMatrix(this.inv);
    for (const L of this.lados) {
      const f = L.fuente; L.viva = false; if (!f || !(f.handedness in s)) continue;
      if (f.hand) { const J = L.dedos.joints ?? {}; if (!L.dedos.visible || !HUESOS.every((h) => J[h])) continue; if (!J.wrist.visible) continue; HUESOS.forEach((h, j) => { L.F.P[j].copy(J[h].position).applyMatrix4(this.inv); L.F.Q[j].copy(J[h].quaternion).premultiply(this.g); }); }
      else { if (!L.rayo.visible) continue; const b = f.gamepad?.buttons ?? [], k = 1 - Math.exp(-dt * 9); L.gira += ((b[0]?.value ?? 0) - L.gira) * k; L.junta += ((b[1]?.value ?? 0) - L.junta) * k; this.q.copy(this.g).multiply(L.rayo.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.12)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), (f.handedness === 'left' ? 1 : -1) * Math.PI * L.gira)); coloca(L.F, f.handedness === 'left', { abre: 0.75 * (1 - L.junta), hueco: 0.4 * L.gira + 0.12 }, this.v.copy(L.rayo.position).applyMatrix4(this.inv), this.q); }
      L.viva = true; s[f.handedness] = L.F;
    } return s;
  }
  /** Las manos, como las quiere el paso de una experiencia a otra. */
  paraSiguiente(camara) { return this.lados.flatMap((L, i) => { const f = L.fuente; if (!f || !L.viva) return []; if (f.hand) { const o = this.lados[1 - i], m = deMano(f.handedness, L.dedos, o.fuente?.hand && o.viva ? o.dedos : null, camara); return m ? [m] : []; } const b = f.gamepad?.buttons ?? []; return [{ id: f.handedness, agarre: L.rayo, punto: [0, -0.012, -0.05], aprieta: (b[0]?.value ?? 0) > 0.5 || (b[1]?.value ?? 0) > 0.5, boton: !!b[5]?.pressed }]; }); }
}

/** En pantalla: la mano sigue al ratón o al dedo. Al apretar (con el dedo, al dejarlo quieto) baja despacio, y al soltar sube con quien se haya montado. */
export class Pantalla {
  constructor(lienzo, camara) {
    this.F = veinticinco(); this.camara = camara; this.nd = new THREE.Vector2(); this.rayo = new THREE.Raycaster(); this.plano = new THREE.Plane(V(0, 1, 0), 0); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.activo = false; this.reinicia(); const pon = (e) => { this.nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); this.dentro = true; };
    lienzo.addEventListener('pointermove', (e) => { if (!this.activo) return; if (this.tactil && e.pointerId !== this.id) return; if (this.ult && Math.hypot(e.clientX - this.ult[0], e.clientY - this.ult[1]) > 5) { this.parado = 0; this.ult = [e.clientX, e.clientY]; } pon(e); });
    lienzo.addEventListener('pointerdown', (e) => { if (!this.activo || (this.id !== null && e.pointerId !== this.id)) return; if (e.button === 2) { this.gira = !this.gira; return; } pon(e); this.id = e.pointerId; this.tactil = e.pointerType !== 'mouse'; this.aprieta = !this.tactil; this.parado = 0; this.ult = [e.clientX, e.clientY]; lienzo.setPointerCapture(e.pointerId); }); for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, (e) => { if (e.pointerId !== this.id) return; this.id = null; this.aprieta = false; this.tactil = false; }); lienzo.addEventListener('contextmenu', (e) => { if (this.activo) e.preventDefault(); });
    addEventListener('keydown', (e) => { if (this.activo && e.code === 'Space' && !e.repeat) { this.tecla = true; e.preventDefault(); } }); addEventListener('keyup', (e) => { if (e.code === 'Space') this.tecla = false; });
  }
  reinicia() { this.dentro = false; this.id = null; this.aprieta = this.tecla = this.tactil = this.gira = false; this.parado = 0; this.p = V(0.12, 0.2, 0.2); this.baja = 0; this.g = 0; this.ult = null; }
  /** Una mano puesta en `p` y girada con `e`, sin nadie que la mueva: la de la portada. */
  enseña(F) { return coloca(F, false, { abre: 0.72, hueco: 0.08 }, this.p, this.q.setFromEuler(this.e)); }
  /** pasajero: { x, z } de quien va montado: entonces lo que sigue al ratón es él. */
  lee(dt, inv, pasajero, palma) {
    if (!this.dentro) return null; this.parado += dt; this.rayo.setFromCamera(this.nd, this.camara); this.rayo.ray.applyMatrix4(inv); this.plano.constant = -0.02; const t = this.rayo.ray.intersectPlane(this.plano, V()); if (!t) return coloca(this.F, false, this.op, this.p, this.q);
    const abajo = this.aprieta || this.tecla || (this.tactil && this.parado > 0.55), c = V(lim(t.x, -0.42, 0.42), 0, lim(t.z, -0.24, 0.26)); if (pasajero && palma) { c.x += lim(palma.x - pasajero.x, -0.09, 0.09); c.z += lim(palma.z - pasajero.z, -0.02, 0.1); } else if (abajo) { c.z += 0.03; }
    const d = c.sub(this.p).setY(0), l = d.length(), v = Math.min(l * 6.5, abajo ? 0.16 : 0.5); if (l > 1e-5) this.p.addScaledVector(d, Math.min(1, v * dt / l)); this.baja += ((abajo ? 1 : 0) - this.baja) * (1 - Math.exp(-dt * (abajo ? 2.6 : 3.4))); this.g += ((this.gira ? 1 : 0) - this.g) * (1 - Math.exp(-dt * 5)); this.p.y = 0.128 - 0.112 * this.baja;
    this.e.set(0.02 - 0.05 * this.baja, 0.5 - this.p.x * 1.15, -Math.PI * this.g); this.q.setFromEuler(this.e); return coloca(this.F, false, this.op = { abre: 0.72, hueco: 0.08 + 0.4 * this.g }, this.p, this.q);
  }
}
