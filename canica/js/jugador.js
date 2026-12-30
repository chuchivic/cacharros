// Quien va en la canica. `montura` es el puesto y viaja con ella, siempre derecho; dentro va `rig`, que lleva la cabeza real al sitio.
// Regla: en las gafas la vista no gira ni se inclina jamás por su cuenta. En una pantalla la cabina va con la canica (vuelo.js).
import * as THREE from 'three';
import { acota } from './ruta.js';
import { CENTRO } from './canica.js';

export const NORMAL = 1.2; const ALTURA = [0.95, 1.42];

class Velo { // fundido a negro y viñeta de comodidad
  constructor() {
    this.a = 1; this.meta = 0; this.vel = 1; const base = { transparent: true, depthTest: false, depthWrite: false };
    this.negro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...base, uniforms: { uA: { value: 1 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(0.05, 0.03, 0.02, uA); }' })); this.negro.frustumCulled = false; this.negro.renderOrder = 999;
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(0.18, 2.2, 48, 6), new THREE.ShaderMaterial({ ...base, uniforms: { uV: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uV; varying vec2 vP; void main(){ gl_FragColor = vec4(0.05, 0.03, 0.02, smoothstep(1.02 - 0.38 * uV, 1.5 - 0.40 * uV, length(vP) / 0.5) * uV); }' })); this.anillo.position.z = -0.5; this.anillo.frustumCulled = false; this.anillo.renderOrder = 998; this.anillo.visible = false;
  }
  hacia(meta, seg) { this.meta = meta; this.vel = 1 / seg; }
  actualiza(dt, v) { const d = this.meta - this.a; this.a += Math.sign(d) * Math.min(Math.abs(d), dt * this.vel); this.negro.material.uniforms.uA.value = this.a; this.negro.visible = this.a > 0.002; const u = this.anillo.material.uniforms.uV; u.value += (v - u.value) * Math.min(1, dt * 3); this.anillo.visible = u.value > 0.02; }
}

export class Jugador {
  constructor(renderer, camara) {
    this.renderer = renderer; this.camara = camara; this.montura = new THREE.Group(); this.rig = new THREE.Group(); this.montura.add(this.rig); this.rig.add(camara); this.velo = new Velo(); camara.add(this.velo.anillo); this.cabeza = new THREE.Vector3(0, NORMAL, 0); this.ojo = new THREE.Vector3(); this.frente = new THREE.Vector3(0, 0, -1); this.pendiente = 0; this.pulsado = false;
    renderer.xr.addEventListener('sessionstart', () => { this.pendiente = 0.5; this.velo.a = this.velo.meta = 1; renderer.xr.getReferenceSpace().addEventListener('reset', () => { this.pendiente = Math.max(this.pendiente, 0.05); }); }); renderer.xr.addEventListener('sessionend', () => this.coloca());
  }
  get enVR() { return this.renderer.xr.isPresenting; }
  coloca() { this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.camara.position.set(0, NORMAL, 0); this.camara.rotation.set(-0.12, 0, 0, 'YXZ'); this.camara.scale.set(1, 1, 1); this.camara.updateProjectionMatrix(); this.cabeza.set(0, NORMAL, 0); }
  postura() { const f = this.renderer.xr.getFrame(), r = this.renderer.xr.getReferenceSpace(), v = f && r && f.getViewerPose(r); if (!v) return null; const { position: p, orientation: q } = v.transform, Q = new THREE.Quaternion(q.x, q.y, q.z, q.w), d = new THREE.Vector3(0, 0, -1).applyQuaternion(Q); if (Math.abs(d.y) > 0.9) d.copy(new THREE.Vector3(0, -Math.sign(d.y), 0).applyQuaternion(Q)); return { x: p.x, y: p.y, z: p.z, Q, giro: Math.atan2(-d.x, -d.z) }; }
  /** Lleva la cabeza real, esté donde esté, encima del asiento y mirando al frente. */
  recentra() { const p = this.postura(); if (!p) return; const alto = p.y < 0.5 ? NORMAL : acota(p.y, ...ALTURA), c = Math.cos(-p.giro), s = Math.sin(-p.giro); this.rig.rotation.y = -p.giro; this.rig.position.set(-(c * p.x + s * p.z), alto - p.y, -(-s * p.x + c * p.z)); this.alto = alto; this.rig.updateMatrix(); }
  actualiza(dt, manos, viñeta) {
    if (this.enVR) {
      const p = this.postura(); if (p) {
        if (this.pendiente > 0) { this.pendiente -= dt; if (this.pendiente <= 0) { this.recentra(); this.velo.a = 1; this.velo.hacia(0, 1.2); } }
        const a = manos.boton(4); if (a && !this.pulsado) this.recentra(); this.pulsado = a; this.rig.updateMatrix(); this.cabeza.set(p.x, p.y, p.z).applyMatrix4(this.rig.matrix); this.frente.set(0, 0, -1).applyQuaternion(p.Q).applyQuaternion(this.rig.quaternion);
      }
    } else { this.cabeza.copy(this.camara.position); this.camara.getWorldDirection(this.frente); }
    this.velo.actualiza(dt, viñeta);
  }
  /** p: el centro de la canica. q: el giro de la cabina, que gira alrededor de ese centro. */
  situa(p, q = null) { const m = this.montura; if (q) m.quaternion.copy(q); else m.quaternion.identity(); m.position.set(0, -CENTRO, 0).applyQuaternion(m.quaternion); m.position.x += p.x; m.position.y += p.y; m.position.z += p.z; m.updateMatrixWorld(true); this.ojo.copy(this.cabeza).applyMatrix4(m.matrixWorld); }
}

/** Hacia dónde se lleva la canica, de -1 a 1: echando el cuerpo, con la palanca o empujando el cristal con la mano (con mando o sin él). */
export class Timon {
  constructor() { this.x = 0; this.empujan = [null, null]; this.v = new THREE.Vector3(); this.dir = [new THREE.Vector3(), new THREE.Vector3()]; }
  mide(dt, j, manos, montura) {
    const nx = j.cabeza.x - j.frente.x * 0.10, cuerpo = Math.sign(nx) * acota((Math.abs(nx) - 0.045) / 0.15); let mano = 0; // el cuello y no los ojos: así mirar no cuenta
    manos.lados.forEach((L, i) => { this.empujan[i] = null; if (!L.viva) return; const p = montura.worldToLocal(this.v.copy(L.puntos[1])), dx = p.x - j.cabeza.x * 0.5, dy = p.y - j.cabeza.y, dz = p.z - j.cabeza.z, k = acota((Math.abs(dx) - 0.42) / 0.18); if (k <= 0 || dy < -0.55 || Math.abs(dz) > Math.abs(dx) * 1.5 || dx * cuerpo < -0.05) return; /* al echarse a un lado, la otra mano se queda atrás y no cuenta */ mano += Math.sign(dx) * k; this.empujan[i] = this.dir[i].set(p.x, p.y - CENTRO, p.z); });
    const q = acota(cuerpo + manos.palanca() + mano, -1, 1); this.x += (q - this.x) * Math.min(1, dt * 9); return this.x;
  }
}

/** Sin gafas: el ratón mira y A y D, o las flechas, echan el cuerpo. Con el dedo, arrastrar a un lado lleva la canica hacia él. */
export class Escritorio {
  constructor(lienzo, j) {
    this.teclas = new Set(); this.activo = false; this.x = this.dedo = 0; this.arrastro = false; this.quieto = 0; let ult = null, de = 0; const C = j.camara;
    lienzo.addEventListener('pointerdown', (e) => { if (this.activo) { ult = [e.clientX, e.clientY]; de = e.clientX; this.arrastro = false; lienzo.setPointerCapture(e.pointerId); } }); lienzo.addEventListener('pointermove', (e) => { if (!ult || !this.activo || j.enVR) return; if (Math.hypot(e.clientX - ult[0], e.clientY - ult[1]) > 2) this.arrastro = true; if (e.pointerType !== 'mouse') { this.dedo = acota((e.clientX - de) / (innerWidth * 0.22), -1, 1); ult = [e.clientX, e.clientY]; return; } this.quieto = 0; C.rotation.order = 'YXZ'; C.rotation.y += (e.clientX - ult[0]) * 0.0032; C.rotation.x = acota(C.rotation.x + (e.clientY - ult[1]) * 0.0032, -1.45, 1.45); ult = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, () => { ult = null; this.dedo = 0; });
    addEventListener('keydown', (e) => { if (!this.activo || e.ctrlKey || e.metaKey) return; if (/^(Key[AD]|Arrow|Space)/.test(e.code)) { if (e.code !== 'Space') this.teclas.add(e.code); e.preventDefault(); } }); addEventListener('keyup', (e) => this.teclas.delete(e.code)); addEventListener('blur', () => this.teclas.clear());
  }
  lado(dt) { this.quieto += dt; const T = this.teclas, q = (T.has('KeyD') || T.has('ArrowRight') ? 1 : 0) - (T.has('KeyA') || T.has('ArrowLeft') ? 1 : 0); return (this.x += (acota(q + this.dedo, -1, 1) - this.x) * Math.min(1, dt * 7)); }
}
