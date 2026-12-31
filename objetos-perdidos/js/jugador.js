// Quien atiende la ventanilla. La sala no se mueve nunca: `rig` lleva los ojos reales a 1,15 m, estén como estén, y a partir de ahí dar un paso, inclinarse o agacharse es moverse de verdad.
import * as THREE from 'three';
import { OJOS } from './medidas.js';
const V = THREE.Vector3, Q = THREE.Quaternion, lim = (x, a, b) => Math.min(b, Math.max(a, x));
// De pie a sentado (o al revés) sí se recoloca la altura. Agacharse a la balda de abajo no: por eso hacia abajo tarda y pide estarse quieto.
const SUBE = { m: 0.25, s: 1.5 }, BAJA = { m: 0.28, s: 4 };

export class Velo { // fundido a negro
  constructor() { this.a = 1; this.meta = 0; this.vel = 1; this.malla = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: 1 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(0.012, 0.008, 0.006, uA); }' })); this.malla.frustumCulled = false; this.malla.renderOrder = 9500; this.malla.name = 'velo'; }
  hacia(meta, seg) { this.meta = meta; this.vel = 1 / seg; }
  actualiza(dt) { const d = this.meta - this.a; this.a += Math.sign(d) * Math.min(Math.abs(d), dt * this.vel); this.malla.material.uniforms.uA.value = this.a; this.malla.visible = this.a > 0.002; }
}

export class Jugador {
  constructor(renderer, camara) {
    this.renderer = renderer; this.camara = camara; this.rig = new THREE.Group(); this.rig.name = 'rig'; this.rig.add(camara); this.velo = new Velo(); this.cabeza = new V(0, OJOS, 0); this.frente = new V(0, 0, -1); this.giro = new Q(); this.pendiente = 0; this.pulsado = false; this.fueraT = 0; this.ajusta = 0;
    renderer.xr.addEventListener('sessionstart', () => { this.pendiente = 0.5; this.velo.a = this.velo.meta = 1; renderer.xr.getReferenceSpace().addEventListener('reset', () => { this.pendiente = Math.max(this.pendiente, 0.05); }); }); renderer.xr.addEventListener('sessionend', () => this.coloca());
  }
  get enVR() { return this.renderer.xr.isPresenting; }
  /** En pantalla se mira desde algo más atrás, para que quepan los estantes. */
  coloca() { const C = this.camara; this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); C.position.set(0, 1.20, 0.34); C.rotation.set(-0.13, 0, 0, 'YXZ'); C.scale.set(1, 1, 1); C.updateProjectionMatrix(); }
  postura() { const f = this.renderer.xr.getFrame(), r = this.renderer.xr.getReferenceSpace(), v = f && r && f.getViewerPose(r); if (!v) return null; const { position: p, orientation: q } = v.transform, G = new Q(q.x, q.y, q.z, q.w), d = new V(0, 0, -1).applyQuaternion(G); if (Math.abs(d.y) > 0.9) d.copy(new V(0, -Math.sign(d.y), 0).applyQuaternion(G)); return { x: p.x, y: p.y, z: p.z, Q: G, giro: Math.atan2(-d.x, -d.z) }; }
  /** La cabeza real, esté donde esté, pasa a su sitio detrás del mostrador, mirando a la ventanilla. */
  recentra() { const p = this.postura(); if (!p) return; const c = Math.cos(-p.giro), s = Math.sin(-p.giro); this.rig.rotation.set(0, -p.giro, 0); this.rig.position.set(-(c * p.x + s * p.z), OJOS - p.y, -(-s * p.x + c * p.z)); this.rig.updateMatrix(); this.fueraT = 0; }
  #altura(dt, p) { // ¿se ha sentado o levantado?
    const y = p.y + this.rig.position.y, d = y - OJOS, v = Math.abs(p.y - (this.antes ?? p.y)) / Math.max(dt, 1e-3); this.antes = p.y; const M = d > 0 ? SUBE : BAJA; if (this.ajusta > 0) { this.ajusta -= dt; if (this.ajusta <= 0) { this.rig.position.y -= d; this.velo.hacia(0, 0.35); this.fueraT = 0; } return; }
    if (Math.abs(d) > M.m && v < 0.35) this.fueraT += dt; else if (Math.abs(d) <= M.m) this.fueraT = 0; if (this.fueraT > M.s) { this.ajusta = 0.22; this.velo.hacia(1, 0.2); }
  }
  actualiza(dt, manos) {
    if (this.enVR) {
      const p = this.postura(); if (p) {
        if (this.pendiente > 0) { this.pendiente -= dt; if (this.pendiente <= 0) { this.recentra(); this.velo.a = 1; this.velo.hacia(0, 0.9); } }
        const a = manos.boton(4); if (a && !this.pulsado) this.recentra(); this.pulsado = a; if (this.pendiente <= 0) this.#altura(dt, p); this.rig.updateMatrix(); this.rig.updateMatrixWorld(true); this.cabeza.set(p.x, p.y, p.z).applyMatrix4(this.rig.matrix); this.giro.copy(this.rig.quaternion).multiply(p.Q); this.frente.set(0, 0, -1).applyQuaternion(this.giro);
      }
    } else { this.camara.updateMatrixWorld(true); this.camara.getWorldPosition(this.cabeza); this.camara.getWorldQuaternion(this.giro); this.frente.set(0, 0, -1).applyQuaternion(this.giro); }
    this.velo.actualiza(dt);
  }
}

/** Sin gafas. Apretar sobre una cosa la coge; arrastrar la lleva; un toque hace lo suyo. Arrastrar lo demás mira alrededor. */
export class Pantalla {
  constructor(lienzo, j, { agarre, manos, cosas, E, alTocar = () => {} }) {
    Object.assign(this, { j, agarre, manos, cosas, E, activo: true, p: null, sobre: null, yaw: 0, pit: -0.13, yv: 0, pv: -0.13, D: 0.6, rayo: new THREE.Ray(), usado: false }); this.L = manos.lados[1]; this.x = this.y = 0; this.lienzo = lienzo;
    const pon = (e) => { const r = lienzo.getBoundingClientRect(); this.x = ((e.clientX - r.left) / r.width) * 2 - 1; this.y = -((e.clientY - r.top) / r.height) * 2 + 1; };
    lienzo.addEventListener('pointerdown', (e) => { if (!this.activo || j.enVR || this.p) return; pon(e); alTocar(); lienzo.setPointerCapture(e.pointerId); this.p = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: 0, movido: 0, c: this.busca(e.pointerType === 'touch' ? 0.022 : 0.010) }; if (this.p.c) this.p.en = this.tocado.clone(); });
    lienzo.addEventListener('pointermove', (e) => { if (!this.activo || j.enVR) return; if (!this.p) { if (e.pointerType !== 'touch') { pon(e); this.pasa = true; } return; } if (e.pointerId !== this.p.id) return; pon(e); const P = this.p, dx = e.clientX - P.x, dy = e.clientY - P.y; P.x = e.clientX; P.y = e.clientY; P.movido = Math.max(P.movido, Math.hypot(P.x - P.x0, P.y - P.y0)); if (!P.c) { const k = 2.0 / Math.max(500, Math.min(innerWidth, innerHeight)); this.yaw = lim(this.yaw + dx * k, -1.45, 1.45); this.pit = lim(this.pit + dy * k, -0.95, 0.55); this.usado = true; } });
    const fin = (e) => { const P = this.p; if (!P || e.pointerId !== P.id) return; this.p = null; if (P.cogida) { this.agarre.suelta(this.L); this.usado = true; } else if (e.type === 'pointerup' && P.movido < 9) { if (P.c) { P.c.accion?.(this.E); if (P.c.id === 'gafas') P.c.cara = true; this.usado = true; } else { const g = this.cosas.find((c) => c.cara); if (g) { g.cara = false; g.vuelve(); } } } };
    lienzo.addEventListener('pointerup', fin); lienzo.addEventListener('pointercancel', fin);
  }
  /** La cosa que hay bajo el puntero. Deja en `tocado` el punto. */
  busca(holgura) { const C = this.j.camara, R = this.rayo; R.origin.setFromMatrixPosition(C.matrixWorld); R.direction.set(this.x, this.y, 0.5).unproject(C).sub(R.origin).normalize(); let mejor = null, d = 9; for (const c of this.cosas) { const B = c.cuerpo; if (B.estado === 'fuera' || c.veda || c.cara || R.distanceToPoint(B.p) > B.radio + holgura) continue; let t = Math.max(0.05, B.p.distanceTo(R.origin) - B.radio - 0.03); for (let i = 0; i < 48 && t < d; i++) { R.at(t, w); const e = B.dista(w); if (e < holgura) { d = t; mejor = c; (this.tocado ??= new V()).copy(w); break; } t += Math.max(e * 0.9, 0.004); if (t > B.p.distanceTo(R.origin) + B.radio + 0.05) break; } } return mejor; }
  actualiza(dt) {
    const j = this.j, L = this.L; if (j.enVR || !this.activo) { if (L.es === 'raton') { if (L.tiene) this.agarre.suelta(L, true); L.es = null; L.ve = false; } return; }
    const P = this.p; if (P?.c && !P.cogida) { P.t += dt; if (P.movido > 6 || P.t > 0.17) this.#coge(P); }
    if (P?.cogida) { if (!L.tiene) { P.cogida = false; P.c = null; L.es = null; L.ve = false; } else { if (Math.abs(this.x) > 0.72) this.yaw = lim(this.yaw - Math.sign(this.x) * dt * 1.5 * (Math.abs(this.x) - 0.72) / 0.28, -1.45, 1.45); if (Math.abs(this.y) > 0.80) this.pit = lim(this.pit + Math.sign(this.y) * dt * 0.8 * (Math.abs(this.y) - 0.8) / 0.2, -0.95, 0.55); this.#lleva(dt, P); } }
    else if (L.es === 'raton' && !L.tiene && L.malla.ve.value < 0.05) { L.es = null; L.ve = false; }
    if (this.arriba && !P) { this.pit += (0.17 - this.pit) * Math.min(1, dt * 1.2); this.yaw += (0 - this.yaw) * Math.min(1, dt * 1.2); } // el cielo del paraguas queda por encima
    this.yv += (this.yaw - this.yv) * (1 - Math.exp(-dt * 18)); this.pv += (this.pit - this.pv) * (1 - Math.exp(-dt * 18)); j.camara.rotation.set(this.pv, this.yv, 0, 'YXZ');
    if (!P && this.pasa) { this.pasa = false; const c = this.busca(0.010); if (c !== this.sobre) { this.sobre = c; this.lienzo.style.cursor = c ? 'grab' : ''; } } this.brilla = P ? null : this.sobre;
  }
  #coge(P) { const L = this.L, c = P.c; if (c.veda || c.cuerpo.estado === 'fuera') { P.c = null; return; } P.cogida = true; L.es = 'raton'; L.ve = true; L.sinVer = 0; const g = c.id === 'paraguas', B = c.cuerpo; L.gatillo = 0; L.apreton = g ? 0.9 : 0.42; L.E.q.setFromEuler(g ? new THREE.Euler(0.95, this.yv, 0, 'YXZ') : new THREE.Euler(0.12, this.yv, Math.PI, 'YXZ')); this.manos.actualiza(0.2); this.des = L.palma.clone().sub(L.E.p); if (!g) this.des.add(P.en).sub(w.copy(B.p)).add(w.set(0, bajoDe(B) + 0.022, 0)); /* la mano va por debajo, con la palma hacia arriba, y no tapa lo que lleva */ this.D = P.en.distanceTo(this.rayo.origin); this.punto = P.en.clone(); L.E.p.copy(this.punto).sub(this.des); this.manos.actualiza(0.2); this.agarre.toma(L, c); this.lienzo.style.cursor = 'grabbing'; }
  /** El punto por el que se lleva: delante de quien mira; sobre el mostrador, a su altura; hacia la ventanilla, tan lejos como la mano de quien espera. */
  #lleva(dt, P) {
    const C = this.j.camara, R = this.rayo, L = this.L; R.origin.setFromMatrixPosition(C.matrixWorld); R.direction.set(this.x, this.y, 0.5).unproject(C).sub(R.origin).normalize(); let D = 0.66; const d = R.direction; if (d.z < -0.2) { const t = (-0.74 - R.origin.z) / d.z, x = R.origin.x + d.x * t, y = R.origin.y + d.y * t; if (Math.abs(x) < 0.40 && y > 0.86) D = t; } if (d.y < -0.05) { const alto = 0.76 + Math.min(0.14, P.c.bajo + 0.052), t = (alto - R.origin.y) / d.y, x = R.origin.x + d.x * t, z = R.origin.z + d.z * t; if (Math.abs(x) < 0.42 && z > -0.9 && z < -0.3) D = Math.min(D < 0.7 ? 9 : D, t); if (D === 9) D = t; }
    this.D += (lim(D, 0.35, 1.25) - this.D) * (1 - Math.exp(-dt * 9)); R.at(this.D, w); this.punto.lerp(w, 1 - Math.exp(-dt * 26)); L.E.p.copy(this.punto).sub(this.des); L.sinVer = 0; L.ve = true;
  }
}
const w = new V();
/** Lo que baja una cosa desde su centro, tal como está puesta. */
const bajoDe = (B) => { B.gira(); let m = 0; for (const p of B.puntos) m = Math.min(m, B.R[3] * p[0] + B.R[4] * p[1] + B.R[5] * p[2] - p[3]); return -m; };
