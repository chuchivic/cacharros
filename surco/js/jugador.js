// Quien va montado. `montura` es el asiento: sube, baja y va de lado, siempre derecho y mirando al frente. Dentro va `rig`, que
// lleva la cabeza real al sitio. Regla: la vista no gira ni se inclina jamás por su cuenta; sólo se desplaza.
import * as THREE from 'three';
import { acota, suave } from './util.js';

const ALTURA = [0.95, 1.42], NORMAL = 1.2;

class Velo { // fundido a negro y viñeta de comodidad
  constructor() {
    this.a = 1; this.meta = 0; this.vel = 1; const base = { transparent: true, depthTest: false, depthWrite: false };
    this.negro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...base, uniforms: { uA: { value: 1 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(0.07, 0.035, 0.025, uA); }' })); this.negro.frustumCulled = false; this.negro.renderOrder = 999; this.negro.name = 'velo';
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(0.18, 2.2, 48, 6), new THREE.ShaderMaterial({ ...base, uniforms: { uV: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uV; varying vec2 vP; void main(){ gl_FragColor = vec4(0.05, 0.028, 0.022, smoothstep(1.02 - 0.38 * uV, 1.5 - 0.40 * uV, length(vP) / 0.5) * uV); }' })); this.anillo.position.z = -0.5; this.anillo.frustumCulled = false; this.anillo.renderOrder = 998; this.anillo.visible = false;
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
  coloca() { this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.camara.position.set(0, NORMAL, 0); this.camara.rotation.set(-0.03, 0, 0, 'YXZ'); this.camara.scale.set(1, 1, 1); this.camara.updateProjectionMatrix(); this.cabeza.set(0, NORMAL, 0); }
  postura() { const f = this.renderer.xr.getFrame(), r = this.renderer.xr.getReferenceSpace(), v = f && r && f.getViewerPose(r); if (!v) return null; const { position: p, orientation: q } = v.transform, Q = new THREE.Quaternion(q.x, q.y, q.z, q.w), d = new THREE.Vector3(0, 0, -1).applyQuaternion(Q); if (Math.abs(d.y) > 0.9) d.copy(new THREE.Vector3(0, -Math.sign(d.y), 0).applyQuaternion(Q)); return { x: p.x, y: p.y, z: p.z, Q, giro: Math.atan2(-d.x, -d.z) }; }
  /** Lleva la cabeza real, esté donde esté, encima del asiento y mirando al frente. */
  recentra() { const p = this.postura(); if (!p) return; const alto = p.y < 0.5 ? NORMAL : acota(p.y, ...ALTURA), c = Math.cos(-p.giro), s = Math.sin(-p.giro); this.rig.rotation.y = -p.giro; this.rig.position.set(-(c * p.x + s * p.z), alto - p.y, -(-s * p.x + c * p.z)); this.rig.updateMatrix(); }
  actualiza(dt, manos, viñeta) {
    if (this.enVR) {
      const p = this.postura(); if (p) { if (this.pendiente > 0) { this.pendiente -= dt; if (this.pendiente <= 0) { this.recentra(); this.velo.a = 1; this.velo.hacia(0, 1.2); } } const a = manos.boton(4); if (a && !this.pulsado) this.recentra(); this.pulsado = a; this.rig.updateMatrix(); this.cabeza.set(p.x, p.y, p.z).applyMatrix4(this.rig.matrix); this.frente.set(0, 0, -1).applyQuaternion(p.Q).applyQuaternion(this.rig.quaternion); }
    } else this.cabeza.copy(this.camara.position);
    this.velo.actualiza(dt, viñeta);
  }
  situa(x, y) { this.montura.position.set(x, y, 0); this.montura.updateMatrixWorld(true); this.ojo.copy(this.cabeza).add(this.montura.position); }
}

/** Lo que pide el cuerpo: tocar la pared frena el disco, apretar el gatillo o pellizcar lo acelera e inclinarse balancea. */
export function cuerpo(j, manos, pide, surco, s) {
  const x = j.cabeza.x; pide.gira = acota(Math.sign(x) * acota((Math.abs(x) - 0.025) / 0.17) + manos.palanca(), -1, 1); pide.freno = 0; pide.lado = 0; pide.prisa = +manos.aprieta();
  for (const L of manos.lados) {
    const tenia = L.frena > 0.4 ? 0.15 : 0; L.frena = 0; if (!L.viva) continue; // la pared se mueve con cada bombo: una vez tocada, no se suelta por eso
    let cerca = Infinity, lado = 0;
    for (const p of L.puntos) for (const l of [-1, 1]) { const m = s - p.z, d = surco.pared(m, p.y, l) - l * (p.x - (surco.eje(m) - surco.eje(s))); if (d < cerca) { cerca = d; lado = l; } }
    L.lado = lado; L.frena = Math.max(suave(0.09 + tenia, tenia, cerca), L.fuente.gamepad?.buttons[1]?.value ?? 0); if (L.frena > pide.freno) { pide.freno = L.frena; pide.lado = lado; }
  }
  return pide;
}

/** Sin gafas: ratón para mirar y teclas para todo lo demás. */
export class Escritorio {
  constructor(lienzo, j) {
    this.teclas = new Set(); this.activo = false; this.gira = 0; let ult = null; const C = j.camara;
    lienzo.addEventListener('pointerdown', (e) => { if (this.activo) { ult = [e.clientX, e.clientY]; lienzo.setPointerCapture(e.pointerId); } }); lienzo.addEventListener('pointermove', (e) => { if (!ult || !this.activo || j.enVR) return; C.rotation.order = 'YXZ'; C.rotation.y += (e.clientX - ult[0]) * 0.0032; C.rotation.x = acota(C.rotation.x + (e.clientY - ult[1]) * 0.0032, -1.45, 1.45); ult = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, () => { ult = null; });
    addEventListener('keydown', (e) => { if (!this.activo || e.ctrlKey || e.metaKey) return; if (/^(Key[ADWS]|Arrow|Space)/.test(e.code)) { this.teclas.add(e.code); e.preventDefault(); } }); addEventListener('keyup', (e) => this.teclas.delete(e.code)); addEventListener('blur', () => this.teclas.clear());
  }
  pide(dt, p) { const T = (...a) => +a.some((k) => this.teclas.has(k)); this.gira += (T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft') - this.gira) * Math.min(1, dt * 7); p.gira = this.gira; p.freno = T('KeyS', 'ArrowDown', 'Space'); p.lado = p.freno ? -1 : 0; p.prisa = T('KeyW', 'ArrowUp'); return p; }
}
