// Quien va en la silla. `montura` es la silla: siempre derecha y mirando al frente. Dentro va `rig`, que lleva la cabeza real
// a su sitio. Regla: la vista no gira ni se inclina jamás por su cuenta; sólo se desplaza.
import * as THREE from 'three';
import { acota } from './ritmo.js';

const ALTURA = [0.95, 1.42], NORMAL = 1.2;

class Velo { // fundido, destello del reventón y viñeta de comodidad
  constructor() {
    this.a = 1; this.meta = 0; this.vel = 1; this.d = 9; const base = { transparent: true, depthTest: false, depthWrite: false };
    this.negro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...base, uniforms: { uA: { value: 1 }, uC: { value: new THREE.Vector3() } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA; uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, uA); }' })); this.negro.frustumCulled = false; this.negro.renderOrder = 999; this.negro.name = 'velo';
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(0.18, 2.2, 48, 6), new THREE.ShaderMaterial({ ...base, uniforms: { uV: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uV; varying vec2 vP; void main(){ gl_FragColor = vec4(0.01, 0.012, 0.03, smoothstep(1.02 - 0.38 * uV, 1.5 - 0.40 * uV, length(vP) / 0.5) * uV); }' })); this.anillo.position.z = -0.5; this.anillo.frustumCulled = false; this.anillo.renderOrder = 998; this.anillo.visible = false; this.anillo.name = 'vineta';
  }
  hacia(meta, seg) { this.meta = meta; this.vel = 1 / seg; }
  /** Un solo resplandor, cálido y sin llegar a blanco: sube en 0,15 s y se va en 1,2. */
  destello() { this.d = 0; }
  actualiza(dt, v) {
    const e = this.meta - this.a; this.a += Math.sign(e) * Math.min(Math.abs(e), dt * this.vel); this.d += dt; const f = this.d < 1.4 ? 0.55 * Math.min(1, this.d / 0.15) * (1 - Math.max(0, (this.d - 0.15) / 1.25)) ** 2 : 0, u = this.negro.material.uniforms; u.uA.value = Math.max(this.a, f); if (f > this.a) u.uC.value.set(1.0, 0.80, 0.50); else u.uC.value.set(0.008, 0.01, 0.03);
    this.negro.visible = u.uA.value > 0.002; const w = this.anillo.material.uniforms.uV; w.value += (v - w.value) * Math.min(1, dt * 3); this.anillo.visible = w.value > 0.02;
  }
}

export class Jugador {
  constructor(renderer, camara) {
    this.renderer = renderer; this.camara = camara; this.montura = new THREE.Group(); this.rig = new THREE.Group(); this.montura.add(this.rig); this.rig.add(camara); this.velo = new Velo(); camara.add(this.velo.anillo); this.cabeza = new THREE.Vector3(0, NORMAL, 0); this.frente = new THREE.Vector3(0, 0, -1); this.pendiente = 0; this.pulsado = false;
    renderer.xr.addEventListener('sessionstart', () => { this.pendiente = 0.5; this.velo.a = this.velo.meta = 1; renderer.xr.getReferenceSpace().addEventListener('reset', () => { this.pendiente = Math.max(this.pendiente, 0.05); }); }); renderer.xr.addEventListener('sessionend', () => this.coloca());
  }
  get enVR() { return this.renderer.xr.isPresenting; }
  coloca() { this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.camara.position.set(0, NORMAL, 0); this.camara.rotation.set(-0.12, 0, 0, 'YXZ'); this.camara.scale.set(1, 1, 1); this.camara.updateProjectionMatrix(); this.cabeza.set(0, NORMAL, 0); }
  postura() { const f = this.renderer.xr.getFrame(), r = this.renderer.xr.getReferenceSpace(), v = f && r && f.getViewerPose(r); if (!v) return null; const { position: p, orientation: q } = v.transform, Q = new THREE.Quaternion(q.x, q.y, q.z, q.w), d = new THREE.Vector3(0, 0, -1).applyQuaternion(Q); if (Math.abs(d.y) > 0.9) d.copy(new THREE.Vector3(0, -Math.sign(d.y), 0).applyQuaternion(Q)); return { x: p.x, y: p.y, z: p.z, Q, giro: Math.atan2(-d.x, -d.z) }; }
  /** Lleva la cabeza real, esté donde esté, encima de la silla y mirando al frente. */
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
  situa(p) { this.montura.position.set(p.x, p.y, p.z); this.montura.updateMatrixWorld(true); }
}

/** Sin gafas: arrastrar para mirar; un toque o un clic sin arrastrar hace lo mismo que el espacio (`toque`). */
export class Escritorio {
  constructor(lienzo, j) {
    this.activo = false; this.toque = () => {}; let ult = null, movido = 0; const C = j.camara;
    lienzo.addEventListener('pointerdown', (e) => { if (this.activo) { ult = [e.clientX, e.clientY]; movido = 0; lienzo.setPointerCapture(e.pointerId); } }); lienzo.addEventListener('pointercancel', () => { ult = null; }); lienzo.addEventListener('pointerup', () => { if (ult && movido < 8) this.toque(); ult = null; });
    lienzo.addEventListener('pointermove', (e) => { if (!ult || !this.activo || j.enVR) return; const dx = e.clientX - ult[0], dy = e.clientY - ult[1]; movido += Math.abs(dx) + Math.abs(dy); C.rotation.order = 'YXZ'; C.rotation.y += dx * 0.0032; C.rotation.x = acota(C.rotation.x + dy * 0.0032, -1.45, 1.45); ult = [e.clientX, e.clientY]; });
  }
}
