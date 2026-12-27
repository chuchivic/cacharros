// Quien va en el glóbulo. `montura` es el glóbulo, que está siempre en el origen: lo que se mueve es el mundo. Dentro va `rig`, que
// lleva la cabeza real al sitio. Regla: la vista no gira ni se inclina jamás por su cuenta.
import * as THREE from 'three';
import { acota } from './ruta.js';

const ALTURA = [0.95, 1.42], NORMAL = 1.2;

class Velo { // fundido a negro y viñeta de comodidad
  constructor() {
    this.a = 1; this.meta = 0; this.vel = 1; const base = { transparent: true, depthTest: false, depthWrite: false };
    this.negro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...base, uniforms: { uA: { value: 1 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(0.10, 0.01, 0.03, uA); }' })); this.negro.frustumCulled = false; this.negro.renderOrder = 999;
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(0.18, 2.2, 48, 6), new THREE.ShaderMaterial({ ...base, uniforms: { uV: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uV; varying vec2 vP; void main(){ gl_FragColor = vec4(0.07, 0.008, 0.02, smoothstep(1.02 - 0.38 * uV, 1.5 - 0.40 * uV, length(vP) / 0.5) * uV); }' })); this.anillo.position.z = -0.5; this.anillo.frustumCulled = false; this.anillo.renderOrder = 998; this.anillo.visible = false;
  }
  hacia(meta, seg) { this.meta = meta; this.vel = 1 / seg; }
  actualiza(dt, v) { const d = this.meta - this.a; this.a += Math.sign(d) * Math.min(Math.abs(d), dt * this.vel); this.negro.material.uniforms.uA.value = this.a; this.negro.visible = this.a > 0.002; const u = this.anillo.material.uniforms.uV; u.value += (v - u.value) * Math.min(1, dt * 3); this.anillo.visible = u.value > 0.02; }
}

export class Jugador {
  constructor(renderer, camara) {
    this.renderer = renderer; this.camara = camara; this.montura = new THREE.Group(); this.rig = new THREE.Group(); this.montura.add(this.rig); this.rig.add(camara); this.velo = new Velo(); camara.add(this.velo.anillo); this.cabeza = new THREE.Vector3(0, NORMAL, 0); this.frente = new THREE.Vector3(0, 0, -1); this.pendiente = 0; this.pulsado = false;
    renderer.xr.addEventListener('sessionstart', () => { this.pendiente = 0.5; this.velo.a = this.velo.meta = 1; renderer.xr.getReferenceSpace().addEventListener('reset', () => { this.pendiente = Math.max(this.pendiente, 0.05); }); }); renderer.xr.addEventListener('sessionend', () => this.coloca());
  }
  get enVR() { return this.renderer.xr.isPresenting; }
  coloca() { this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.camara.position.set(0, NORMAL, 0); this.camara.rotation.set(-0.16, 0, 0, 'YXZ'); this.camara.scale.set(1, 1, 1); this.camara.updateProjectionMatrix(); this.cabeza.set(0, NORMAL, 0); }
  postura() { const f = this.renderer.xr.getFrame(), r = this.renderer.xr.getReferenceSpace(), v = f && r && f.getViewerPose(r); if (!v) return null; const { position: p, orientation: q } = v.transform, Q = new THREE.Quaternion(q.x, q.y, q.z, q.w), d = new THREE.Vector3(0, 0, -1).applyQuaternion(Q); if (Math.abs(d.y) > 0.9) d.copy(new THREE.Vector3(0, -Math.sign(d.y), 0).applyQuaternion(Q)); return { x: p.x, y: p.y, z: p.z, Q, giro: Math.atan2(-d.x, -d.z) }; }
  /** Lleva la cabeza real, esté donde esté, encima del glóbulo y mirando al frente. */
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
}

/** Inclinarse: cuánto se aparta el cuello del sitio (no los ojos: así mirar no cuenta). A los lados, y adelante y atrás para bajar y subir. */
export class Cuerpo {
  constructor() { this.x = this.y = 0; }
  mide(dt, j, manos) {
    const s = (v, m, t) => Math.sign(v) * acota((Math.abs(v) - m) / (t - m)), nx = j.cabeza.x - j.frente.x * 0.10, nz = j.cabeza.z - j.frente.z * 0.10 - 0.10; let x = s(nx, 0.03, 0.20), y = s(nz, 0.035, 0.17);
    for (const L of manos.lados) { const a = L.fuente?.gamepad?.axes; if (!a) continue; const px = a[2] ?? 0, py = -(a[3] ?? 0); if (Math.hypot(px, py) > 0.2) { x = px; y = py; } }
    const k = Math.min(1, dt * 10); this.x += (x - this.x) * k; this.y += (y - this.y) * k; return this;
  }
}

/** Sin gafas: ratón para mirar; las flechas o A, S, D, W inclinan el cuerpo. */
export class Escritorio {
  constructor(lienzo, j) {
    this.teclas = new Set(); this.activo = false; this.x = this.y = 0; let ult = null; const C = j.camara;
    lienzo.addEventListener('pointerdown', (e) => { if (this.activo) { ult = [e.clientX, e.clientY]; lienzo.setPointerCapture(e.pointerId); } }); lienzo.addEventListener('pointermove', (e) => { if (!ult || !this.activo || j.enVR) return; C.rotation.order = 'YXZ'; C.rotation.y += (e.clientX - ult[0]) * 0.0032; C.rotation.x = acota(C.rotation.x + (e.clientY - ult[1]) * 0.0032, -1.45, 1.45); ult = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, () => { ult = null; });
    addEventListener('keydown', (e) => { if (!this.activo || e.ctrlKey || e.metaKey) return; if (/^(Key[ADWS]|Arrow|Space)/.test(e.code)) { if (e.code !== 'Space') this.teclas.add(e.code); e.preventDefault(); } }); addEventListener('keyup', (e) => this.teclas.delete(e.code)); addEventListener('blur', () => this.teclas.clear());
  }
  mide(dt) { const p = (...c) => +c.some((x) => this.teclas.has(x)), k = Math.min(1, dt * 8); this.x += (p('ArrowRight', 'KeyD') - p('ArrowLeft', 'KeyA') - this.x) * k; this.y += (p('ArrowUp', 'KeyW') - p('ArrowDown', 'KeyS') - this.y) * k; return this; }
}
