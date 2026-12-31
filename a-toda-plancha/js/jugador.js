// Quien va en la tabla, y las manos. La vista no gira ni se inclina jamás por su cuenta: solo pasa la tela.
// Viene de Viernes, 15:00; las manos con dedos, de Canica.
import * as THREE from 'three';
import { acota } from './viaje.js';
import { Obra, solido } from './obra.js';
import { plancha } from './cosas.js';

const ALTURA = [0.98, 1.40], NORMAL = 1.2;
class Velo { // fundido y viñeta de comodidad
  constructor() {
    this.a = 1; this.meta = 0; this.vel = 1; const base = { transparent: true, depthTest: false, depthWrite: false };
    this.negro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...base, uniforms: { uA: { value: 1 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(0.97, 0.95, 0.90, uA); }' })); this.negro.frustumCulled = false; this.negro.renderOrder = 999;
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(0.18, 2.2, 48, 6), new THREE.ShaderMaterial({ ...base, uniforms: { uV: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uV; varying vec2 vP; void main(){ gl_FragColor = vec4(0.10, 0.07, 0.05, smoothstep(1.02 - 0.38 * uV, 1.5 - 0.40 * uV, length(vP) / 0.5) * uV); }' })); this.anillo.position.z = -0.5; this.anillo.frustumCulled = false; this.anillo.renderOrder = 998; this.anillo.visible = false;
  }
  hacia(meta, seg) { this.meta = meta; this.vel = 1 / seg; }
  actualiza(dt, v) { const d = this.meta - this.a; this.a += Math.sign(d) * Math.min(Math.abs(d), dt * this.vel); this.negro.material.uniforms.uA.value = this.a; this.negro.visible = this.a > 0.002; const u = this.anillo.material.uniforms.uV; u.value += (v - u.value) * Math.min(1, dt * 3); this.anillo.visible = u.value > 0.02; }
}

export class Jugador {
  constructor(renderer, camara) {
    this.renderer = renderer; this.camara = camara; this.rig = new THREE.Group(); this.rig.add(camara); this.velo = new Velo(); camara.add(this.velo.anillo); this.cabeza = new THREE.Vector3(0, NORMAL, 0); this.frente = new THREE.Vector3(0, 0, -1); this.alto = NORMAL; this.pendiente = 0; this.pulsado = false;
    renderer.xr.addEventListener('sessionstart', () => { this.pendiente = 0.5; this.velo.a = this.velo.meta = 1; renderer.xr.getReferenceSpace().addEventListener('reset', () => { this.pendiente = Math.max(this.pendiente, 0.05); }); }); renderer.xr.addEventListener('sessionend', () => this.coloca());
  }
  coloca() { this.alto = NORMAL; this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.camara.position.set(0, NORMAL, 0); this.camara.rotation.set(-0.17, 0, 0, 'YXZ'); this.camara.scale.set(1, 1, 1); this.camara.updateProjectionMatrix(); }
  postura() { const f = this.renderer.xr.getFrame(), r = this.renderer.xr.getReferenceSpace(), v = f && r && f.getViewerPose(r); if (!v) return null; const { position: p, orientation: q } = v.transform, Q = new THREE.Quaternion(q.x, q.y, q.z, q.w), d = new THREE.Vector3(0, 0, -1).applyQuaternion(Q); if (Math.abs(d.y) > 0.9) d.copy(new THREE.Vector3(0, -Math.sign(d.y), 0).applyQuaternion(Q)); return { x: p.x, y: p.y, z: p.z, Q, giro: Math.atan2(-d.x, -d.z) }; }
  /** Lleva la cabeza real, esté donde esté, encima de la tabla y mirando al frente. */
  recentra() { const p = this.postura(); if (!p) return; const alto = p.y < 0.5 ? NORMAL : acota(p.y, ...ALTURA), c = Math.cos(-p.giro), s = Math.sin(-p.giro); this.rig.rotation.y = -p.giro; this.rig.position.set(-(c * p.x + s * p.z), alto - p.y, -(-s * p.x + c * p.z)); this.alto = alto; this.rig.updateMatrix(); }
  actualiza(dt, manos, viñeta) {
    if (this.renderer.xr.isPresenting) { const p = this.postura(); if (p) { if (this.pendiente > 0) { this.pendiente -= dt; if (this.pendiente <= 0) { this.recentra(); this.velo.a = 1; this.velo.hacia(0, 1.2); } } const a = manos.boton(4); if (a && !this.pulsado) this.recentra(); this.pulsado = a; this.rig.updateMatrix(); this.cabeza.set(p.x, p.y, p.z).applyMatrix4(this.rig.matrix); this.frente.set(0, 0, -1).applyQuaternion(p.Q).applyQuaternion(this.rig.quaternion); } }
    else { this.cabeza.copy(this.camara.position); this.camara.getWorldDirection(this.frente); } this.velo.actualiza(dt, viñeta);
  }
}

// Mano derecha: puntas de los dedos en -Y, pulgar en -Z y dorso en +X, que es como la entrega WebXR. La izquierda es su espejo.
function mano(l) {
  const o = new Obra(), P = 0xe0a783, q = (f, t, d) => [l * (d + 0.022), -(f - 0.03), -t]; o.blanda(0.03, 0.09, 0.082, 0.014, { en: q(0.005, 0, 0), color: P }, 3);
  for (const [t, a, b, c, r] of [[0.030, 0.045, 0.030, 0.022, 0.0098], [0.010, 0.050, 0.033, 0.023, 0.0102], [-0.011, 0.046, 0.030, 0.022, 0.0098], [-0.030, 0.037, 0.024, 0.019, 0.0088]]) { let f = 0.044, d = 0.002, g = l > 0 ? 0.75 : 0.35, p = q(f, t, d); for (const x of [a, b, c]) { f += Math.cos(g) * x; d -= Math.sin(g) * x; g += l > 0 ? 0.95 : 0.5; const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.02, { en: n, color: P }, 10); p = n; } o.bola(r * 1.05, { en: q(0.044, t, 0.002), color: P }, 10); }
  { let p = q(-0.022, 0.028, -0.008); o.bola(0.0145, { en: p, color: P }, 10); for (const [f, t, d, r] of [[0.008, 0.056, -0.022, 0.0128], [0.034, 0.066, -0.032, 0.0112]]) { const n = q(f, t, d); o.barra(p, n, r, { color: P }, 10).bola(r * 1.03, { en: n, color: P }, 10); p = n; } }
  return o.pon(new THREE.CylinderGeometry(0.027, 0.029, 0.06, 18), { en: q(-0.062, 0, 0), escala: [0.82, 1, 1.05], color: P }).pon(new THREE.CylinderGeometry(0.041, 0.055, 0.17, 20), { en: q(-0.205, 0, 0), escala: [0.88, 1, 1.02], color: 0x2f6f8f });
}
const PALMA = new THREE.Vector3(0, -0.05, 0);
export class Manos {
  constructor(renderer, rig) {
    const mat = solido({ brillo: 0.12 }); this.mallas = { left: new THREE.Mesh(mano(-1).geometria(), mat), right: new THREE.Mesh(mano(1).geometria(), mat) }; for (const k in this.mallas) { this.mallas[k].name = 'mano'; this.mallas[k].frustumCulled = false; }
    this.plancha = plancha(); this.mallas.right.add(this.plancha); this.plancha.rotation.z = -Math.PI / 2; this.plancha.position.set(-0.012, -0.045, 0); this.rig = rig; this.m = new THREE.Matrix4();
    this.lados = [0, 1].map((i) => {
      const g = renderer.xr.getControllerGrip(i), h = renderer.xr.getHand(i), L = { grupo: g, dedos: h, fuente: null, p: new THREE.Vector3(), malla: null, viva: false, pellizca: false }; rig.add(g, h);
      g.addEventListener('connected', (e) => { L.fuente = e.data; L.malla = this.mallas[e.data.handedness] ?? null; if (L.malla) { rig.add(L.malla); L.malla.visible = false; } }); g.addEventListener('disconnected', () => { if (L.malla) rig.remove(L.malla); L.malla = L.fuente = null; L.viva = L.pellizca = false; }); g.addEventListener('selectstart', (e) => { L.pellizca = !!e.data.hand; }); g.addEventListener('selectend', () => { L.pellizca = false; }); return L;
    });
  }
  actualiza() {
    for (const L of this.lados) {
      L.viva = false; if (!L.malla || !L.fuente) continue; const M = L.malla;
      if (L.fuente.hand) { const w = L.dedos.joints?.wrist; if (w?.visible && L.dedos.visible !== false) { const l = L.fuente.handedness === 'left' ? -1 : 1, X = new THREE.Vector3(0, l, 0).applyQuaternion(w.quaternion), Y = new THREE.Vector3(0, 0, 1).applyQuaternion(w.quaternion), Z = new THREE.Vector3(l, 0, 0).applyQuaternion(w.quaternion); M.quaternion.setFromRotationMatrix(this.m.makeBasis(X, Y, Z)); M.position.copy(w.position).addScaledVector(Y, -0.092); L.viva = true; } }
      else if (L.grupo.visible) { M.position.copy(L.grupo.position); M.quaternion.copy(L.grupo.quaternion); L.viva = true; }
      M.visible = L.viva; if (L.viva) { M.updateWorldMatrix(true, false); L.p.copy(PALMA).applyMatrix4(M.matrixWorld); }
    }
  }
  boton(i) { return this.lados.some((L) => L.fuente?.gamepad?.buttons[i]?.pressed); }
  /** Subir: gatillo de cualquier mando, o pellizco de la derecha. Bajar: el agarre, o pellizco de la izquierda. */
  sube() { return this.lados.some((L) => (L.fuente?.hand ? L.pellizca && L.fuente.handedness === 'right' : L.fuente?.gamepad?.buttons[0]?.pressed)); }
  baja() { return this.lados.some((L) => (L.fuente?.hand ? L.pellizca && L.fuente.handedness === 'left' : L.fuente?.gamepad?.buttons[1]?.pressed)); }
  get dedos() { return this.lados.some((L) => L.fuente?.hand); }
  vibra(L, f, ms = 40) { const m = L.fuente?.gamepad?.hapticActuators?.[0] ?? L.fuente?.gamepad?.vibrationActuator; if (f > 0.02) m?.pulse?.(Math.min(1, f), ms)?.catch?.(() => {}); }
  vibran(f, ms) { for (const L of this.lados) this.vibra(L, f, ms); }
}
