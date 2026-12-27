// Quien va en el carrito. `montura` es el carrito: avanza siempre derecho y mirando al frente. Dentro va `rig`, que lleva la cabeza
// real al sitio. Regla: la vista no gira ni se inclina jamás por su cuenta; sólo se desplaza.
import * as THREE from 'three';
import { acota, suave } from './pista.js';

const ALTURA = [0.95, 1.42], NORMAL = 1.2;

class Velo { // fundido y viñeta de comodidad
  constructor() {
    this.a = 1; this.meta = 0; this.vel = 1; const base = { transparent: true, depthTest: false, depthWrite: false };
    this.paño = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...base, uniforms: { uA: { value: 1 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(0.86, 0.87, 0.88, uA); }' })); this.paño.name = 'velo'; this.paño.frustumCulled = false; this.paño.renderOrder = 999;
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(0.18, 2.2, 48, 6), new THREE.ShaderMaterial({ ...base, uniforms: { uV: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uV; varying vec2 vP; void main(){ gl_FragColor = vec4(0.05, 0.055, 0.06, smoothstep(1.02 - 0.38 * uV, 1.5 - 0.40 * uV, length(vP) / 0.5) * uV); }' })); this.anillo.name = 'viñeta'; this.anillo.position.z = -0.5; this.anillo.frustumCulled = false; this.anillo.renderOrder = 998; this.anillo.visible = false;
  }
  hacia(meta, seg) { this.meta = meta; this.vel = 1 / seg; }
  actualiza(dt, v) { const d = this.meta - this.a; this.a += Math.sign(d) * Math.min(Math.abs(d), dt * this.vel); this.paño.material.uniforms.uA.value = this.a; this.paño.visible = this.a > 0.002; const u = this.anillo.material.uniforms.uV; u.value += (v - u.value) * Math.min(1, dt * 3); this.anillo.visible = u.value > 0.02; }
}

export class Jugador {
  constructor(renderer, camara) {
    this.renderer = renderer; this.camara = camara; this.montura = new THREE.Group(); this.rig = new THREE.Group(); this.montura.add(this.rig); this.rig.add(camara); this.velo = new Velo(); camara.add(this.velo.anillo); this.cabeza = new THREE.Vector3(0, NORMAL, 0); this.ojo = new THREE.Vector3(); this.frente = new THREE.Vector3(0, 0, -1); this.pendiente = 0; this.pulsado = false;
    renderer.xr.addEventListener('sessionstart', () => { this.pendiente = 0.5; this.velo.a = this.velo.meta = 1; renderer.xr.getReferenceSpace().addEventListener('reset', () => { this.pendiente = Math.max(this.pendiente, 0.05); }); }); renderer.xr.addEventListener('sessionend', () => this.coloca());
  }
  get enVR() { return this.renderer.xr.isPresenting; }
  coloca() { this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.camara.position.set(0, NORMAL, 0); this.camara.rotation.set(-0.16, 0, 0, 'YXZ'); this.camara.scale.set(1, 1, 1); this.camara.updateProjectionMatrix(); this.cabeza.set(0, NORMAL, 0); }
  postura() { const f = this.renderer.xr.getFrame(), r = this.renderer.xr.getReferenceSpace(), v = f && r && f.getViewerPose(r); if (!v) return null; const { position: p, orientation: q } = v.transform, Q = new THREE.Quaternion(q.x, q.y, q.z, q.w), d = new THREE.Vector3(0, 0, -1).applyQuaternion(Q); if (Math.abs(d.y) > 0.9) d.copy(new THREE.Vector3(0, -Math.sign(d.y), 0).applyQuaternion(Q)); return { x: p.x, y: p.y, z: p.z, Q, giro: Math.atan2(-d.x, -d.z) }; }
  /** Lleva la cabeza real, esté donde esté, encima del carrito y mirando al frente. */
  recentra() { const p = this.postura(); if (!p) return; const alto = p.y < 0.5 ? NORMAL : acota(p.y, ...ALTURA), c = Math.cos(-p.giro), s = Math.sin(-p.giro); this.rig.rotation.y = -p.giro; this.rig.position.set(-(c * p.x + s * p.z), alto - p.y, -(-s * p.x + c * p.z)); this.rig.updateMatrix(); }
  actualiza(dt, manos, viñeta) {
    if (this.enVR) {
      const p = this.postura(); if (p) {
        if (this.pendiente > 0) { this.pendiente -= dt; if (this.pendiente <= 0) { this.recentra(); this.velo.a = 1; this.velo.hacia(0, 1.2); } }
        const a = manos.boton(4); if (a && !this.pulsado) this.recentra(); this.pulsado = a; this.rig.updateMatrix(); this.cabeza.set(p.x, p.y, p.z).applyMatrix4(this.rig.matrix); this.frente.set(0, 0, -1).applyQuaternion(p.Q).applyQuaternion(this.rig.quaternion);
      }
    } else { this.cabeza.copy(this.camara.position); this.camara.getWorldDirection(this.frente); }
    this.velo.actualiza(dt, viñeta);
  }
  situa(p) { this.montura.position.set(p.px, p.py, p.pz); this.montura.updateMatrixWorld(true); this.ojo.copy(this.cabeza).add(this.montura.position); }
}

const ZONA = 0.025;
/** Lo que pide el cuerpo: inclinarse gira, bajar las manos frena, abrir los brazos planea y un manotazo aparta lo que venga. */
export function cuerpo(j, manos, pide) {
  const x = j.cabeza.x, lean = Math.sign(x) * acota((Math.abs(x) - ZONA) / 0.17, 0, 1); pide.gira = acota(lean + manos.palanca(), -1, 1); pide.freno = pide.frenoLado = pide.brazos = 0; pide.manos = []; const A = [];
  for (const L of manos.lados) { L.frena = 0; if (!L.viva) continue; const l = L.fuente.handedness === 'left' ? -1 : 1; pide.manos.push({ lado: l, x: L.q.x, y: L.q.y, z: L.q.z, vx: L.v.x, v: L.v.length() }); L.frena = Math.max(suave(0.50, 0.38, L.q.y), L.fuente.gamepad.buttons[1]?.value ?? 0); pide.freno = Math.max(pide.freno, L.frena); pide.frenoLado += l * L.frena; A.push(L); }
  if (A.length === 2) { const d = A[0].q.distanceTo(A[1].q), y = Math.min(A[0].q.y, A[1].q.y); pide.brazos = suave(0.95, 1.25, d) * suave(0.65, 0.85, y); if (pide.brazos > 0.3 && y > 0.6) pide.freno *= 0.2; } return pide;
}

const MANOTAZO = 0.26, REPOSO = [0.27, 0.70, -0.42];
/** Sin gafas: ratón para mirar y teclas para todo lo demás. Las manos se ven y hacen lo mismo que en las gafas. */
export class Escritorio {
  constructor(lienzo, j, manos) {
    this.j = j; this.manos = manos; this.teclas = new Set(); this.activo = false; this.gira = 0; let ult = null; const C = j.camara; this.lados = [-1, 1].map((l) => ({ l, malla: manos.mallas[l < 0 ? 'left' : 'right'], p: new THREE.Vector3(l * REPOSO[0], REPOSO[1], REPOSO[2]), golpe: 9 }));
    lienzo.addEventListener('pointerdown', (e) => { if (this.activo) { ult = [e.clientX, e.clientY]; lienzo.setPointerCapture(e.pointerId); } }); lienzo.addEventListener('pointermove', (e) => { if (!ult || !this.activo || j.enVR) return; C.rotation.order = 'YXZ'; C.rotation.y += (e.clientX - ult[0]) * 0.0032; C.rotation.x = acota(C.rotation.x + (e.clientY - ult[1]) * 0.0032, -1.45, 1.45); ult = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, () => { ult = null; });
    addEventListener('keydown', (e) => { if (!this.activo || e.ctrlKey || e.metaKey) return; if (!e.repeat && /^Key[QE]$/.test(e.code)) this.golpea(e.code === 'KeyQ' ? -1 : 1); if (/^(Key[ADWS]|Arrow|Space|Shift)/.test(e.code)) { this.teclas.add(e.code); e.preventDefault(); } }); addEventListener('keyup', (e) => this.teclas.delete(e.code)); addEventListener('blur', () => this.teclas.clear());
  }
  golpea(l) { this.lados[l < 0 ? 0 : 1].golpe = 0; }
  /** Saca las manos (en las gafas las lleva cada mando). */
  muestra(si) { for (const L of this.lados) { if (si) { L.malla.rotation.set(Math.PI / 2, 0, 0); this.j.montura.add(L.malla); } else if (L.malla.parent === this.j.montura) this.j.montura.remove(L.malla); } }
  pide(dt, p) {
    const T = (...a) => +a.some((k) => this.teclas.has(k)); this.gira += (T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft') - this.gira) * Math.min(1, dt * 7); p.gira = this.gira; p.freno = T('KeyS', 'ArrowDown'); p.frenoLado = 0; p.brazos = T('KeyW', 'ArrowUp', 'ShiftLeft', 'ShiftRight');
    p.manos = this.lados.map((L) => {
      const u = L.golpe / MANOTAZO, a = L.p.clone(), meta = p.brazos ? [0.68, 1.05, -0.25] : p.freno ? [0.40, 0.34, -0.05] : REPOSO; L.golpe += dt;
      if (u < 1) { const s = Math.sin(u * Math.PI); L.p.set(L.l * (0.20 + 0.62 * Math.sin(u * Math.PI / 2)), 0.72 + 0.20 * s, -0.45 - 0.18 * s); } else L.p.lerp(new THREE.Vector3(L.l * meta[0], meta[1], meta[2]), Math.min(1, dt * 9));
      L.malla.position.copy(L.p); L.malla.rotation.z = u < 1 ? -L.l * 0.5 * Math.sin(u * Math.PI) : 0; const v = dt > 0 ? L.p.distanceTo(a) / dt : 0; return { lado: L.l, x: L.p.x, y: L.p.y, z: L.p.z, vx: (L.p.x - a.x) / (dt || 1), v: u < 1 ? v : 0 };
    }); return p;
  }
}
