// Dónde está quien mira. Los dos modos comparten todo salvo sitio inicial, altura y forma de moverse.
// Regla: la vista sólo cambia por la cabeza real o porque el jugador lo pide, y entonces siempre con un fundido a negro.
import * as THREE from 'three';
import { PUESTO, SALA, cercano, dentro } from './sala.js';

const acota = (x, a, b) => Math.min(b, Math.max(a, x));
export const MODOS = {
  sentado: { sitio: PUESTO.sentado, altura: [0.95, 1.42], normal: 1.2, anda: false },
  pie: { sitio: PUESTO.de_pie, altura: [1.25, 2.05], normal: 1.62, anda: true },
};

export class Fundido { // tapa los dos ojos; con alfa 0 no se dibuja
  constructor() {
    this.a = 0; this.meta = 0; this.vel = 1; this.fuera = 0; this.cola = [];
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(0.012, 0.016, 0.022, uA); }' }));
    this.malla.frustumCulled = false; this.malla.renderOrder = 999; this.malla.name = 'fundido';
  }
  a_(meta, seg) { this.meta = meta; this.vel = 1 / Math.max(seg, 1e-3); return new Promise((r) => this.cola.push(r)); }
  /** Se oscurece, hace lo que sea y vuelve. */
  async por(fn, seg = 0.13) { if (this.ocupado) return; this.ocupado = true; try { await this.a_(1, seg); fn(); await this.a_(0, seg * 1.4); } finally { this.ocupado = false; } }
  actualiza(dt) { const d = this.meta - this.a; this.a += Math.sign(d) * Math.min(Math.abs(d), dt * this.vel); if (this.a === this.meta && this.cola.length) this.cola.splice(0).forEach((r) => r()); const v = Math.max(this.a, this.fuera); this.malla.material.uniforms.uA.value = v; this.malla.visible = v > 0.002; }
}

export class Jugador {
  constructor(renderer, camara, silla) {
    this.renderer = renderer; this.camara = camara; this.silla = silla; this.rig = new THREE.Group(); this.rig.name = 'jugador'; this.rig.add(camara); this.fundido = new Fundido(); this.modo = 'sentado';
    this.cabeza = new THREE.Vector3(); this.frente = new THREE.Vector3(0, 0, -1); this.pendiente = 0; this.giro = this.apunta = false; this.pulsado = [false, false]; this.destino = null; this.asoma = () => 0;
    // marca del teletransporte: un cerco en el suelo y unos puntos por el camino
    const mat = new THREE.MeshBasicMaterial({ color: 0xd8c39a, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false });
    this.marca = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.155, 40).rotateX(-Math.PI / 2), mat); this.marca.renderOrder = 45; this.marca.visible = false; this.marca.frustumCulled = false; // se dibuja una vez a oscuras, al entrar: así no hay tirón la primera vez que se señala
    this.arco = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 6, 4), mat, 14); this.arco.renderOrder = 45; this.arco.frustumCulled = false; this.arco.visible = false;
    renderer.xr.addEventListener('sessionstart', () => { this.pendiente = 0.5; this.ultima = null; this.fundido.a = this.fundido.meta = 1; this.fundido.cola.length = 0; this.fundido.ocupado = false; this.base = renderer.xr.getReferenceSpace(); this.base.addEventListener('reset', () => { this.pendiente = Math.max(this.pendiente, 0.05); }); });
    renderer.xr.addEventListener('sessionend', () => { this.fundido.a = 1; this.fundido.a_(0, 0.5); this.marca.visible = this.arco.visible = false; this.coloca(); });
  }
  get enVR() { return this.renderer.xr.isPresenting; }
  ponModo(m) { this.modo = m; this.silla.scale.y = 1; if (this.enVR) this.pendiente = 0.05; else this.coloca(); }

  /** Sin gafas: cabeza en el sitio del modo, mirando al norte. */
  coloca() { const M = MODOS[this.modo]; this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.camara.position.set(M.sitio[0], M.normal, M.sitio[1]); this.camara.rotation.set(-0.06, 0, 0, 'YXZ'); this.rig.updateMatrixWorld(true); }

  /** Con gafas: lleva la cabeza real, esté donde esté, al sitio del modo y mirando al norte. La altura es la real salvo que sea imposible para el modo. */
  recentra() {
    const p = this.postura(); if (!p) return false; const M = MODOS[this.modo], alto = p.y < 0.5 ? M.normal : acota(p.y, ...M.altura);
    this.rig.rotation.y = -p.giro; const c = Math.cos(-p.giro), s = Math.sin(-p.giro); this.rig.position.set(M.sitio[0] - (c * p.x + s * p.z), alto - p.y, M.sitio[1] - (-s * p.x + c * p.z)); this.rig.updateMatrixWorld(true);
    this.silla.scale.y = this.modo === 'sentado' ? acota((alto - 0.75) / 0.45, 0.82, 1.18) : 1; // el asiento virtual, a la altura del de verdad (los ojos van unos 75 cm por encima)
    this.medido = { real: p.y, virtual: alto }; return true;
  }
  postura() { // cabeza en el espacio de referencia. Fuera del fotograma (tras un fundido) WebXR no deja leerla: vale la última
    const f = this.renderer.xr.getFrame(), r = this.renderer.xr.getReferenceSpace(), v = f && r && f.getViewerPose(r); if (!v) { if (f) this.vistas = null; return f ? null : this.ultima; } this.vistas = v.views; const { position: p, orientation: q } = v.transform, d = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w));
    if (Math.abs(d.y) > 0.9) { const u = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w)); d.copy(u).multiplyScalar(-Math.sign(d.y)); d.negate().multiplyScalar(-1); } // mirando al suelo o al techo manda la coronilla
    return this.ultima = { x: p.x, y: p.y, z: p.z, q: { x: q.x, y: q.y, z: q.z, w: q.w }, giro: Math.atan2(-d.x, -d.z) };
  }
  muevePara(x, z) { this.rig.position.x += x - this.cabeza.x; this.rig.position.z += z - this.cabeza.z; }
  gira(a) { const h = this.cabeza, p = this.rig.position, c = Math.cos(a), s = Math.sin(a), dx = p.x - h.x, dz = p.z - h.z; p.x = h.x + c * dx + s * dz; p.z = h.z - s * dx + c * dz; this.rig.rotation.y += a; }

  actualiza(dt, manos) {
    if (this.enVR && this.pendiente > 0) { // al empezar se espera medio segundo a que el seguimiento se asiente, a oscuras
      const p = this.postura(); if (p) this.pendiente -= dt; if (this.pendiente <= 0) { this.pendiente = 0; this.recentra(); this.fundido.a = 1; this.fundido.a_(0, 0.9); }
    }
    if (this.enVR) { const p = this.postura(); if (p) { this.rig.updateMatrixWorld(); this.cabeza.set(p.x, p.y, p.z).applyMatrix4(this.rig.matrixWorld); this.frente.set(0, 0, -1).applyQuaternion(new THREE.Quaternion(p.q.x, p.q.y, p.q.z, p.q.w)).transformDirection(this.rig.matrixWorld); } this.mandos(manos); } else this.cabeza.setFromMatrixPosition(this.camara.matrixWorld);
    // la cabeza que atraviesa un muro se queda a oscuras en vez de ver el mundo por detrás
    const { x, z } = this.cabeza, sale = Math.max(Math.abs(x) - SALA.medio, Math.abs(z) - SALA.medio, (Math.abs(x) + Math.abs(z) - SALA.medio - SALA.lado) / Math.SQRT2); this.fundido.fuera = acota((sale + 0.02) / 0.1, 0, 1) * (1 - this.asoma(this.cabeza)); // salvo si se asoma por la ventana abierta
    this.fundido.actualiza(dt);
  }
  mandos(manos) {
    let apunta = null;
    manos.lados.forEach((L, i) => {
      const g = L.fuente?.gamepad; if (!g || !L.malla || L.fuente.hand) { this.pulsado[i] = false; return; } const x = g.axes[2] ?? 0, y = g.axes[3] ?? 0, a = !!g.buttons[4]?.pressed;
      if (a && !this.pulsado[i]) this.fundido.por(() => this.recentra()); this.pulsado[i] = a;
      if (Math.abs(x) > 0.75 && Math.abs(y) < 0.5) { if (!L.girado && !L.apunta) { L.girado = true; this.fundido.por(() => this.gira(-Math.sign(x) * Math.PI / 6), 0.08); } } else if (Math.abs(x) < 0.4) L.girado = false;
      if (MODOS[this.modo].anda) { if (y < -0.7) L.apunta = true; else if (L.apunta && Math.hypot(x, y) < 0.4) { L.apunta = false; if (this.destino) { const [a, b] = this.destino; this.fundido.por(() => this.muevePara(a, b)); } } if (L.apunta) apunta = L; } else L.apunta = false;
    });
    this.marca.visible = this.arco.visible = !!apunta || this.pendiente > 0; if (!apunta) { this.destino = null; return; }
    const o = new THREE.Vector3().setFromMatrixPosition(apunta.rayo.matrixWorld), d = new THREE.Vector3(0, 0, -1).transformDirection(apunta.rayo.matrixWorld).multiplyScalar(3.2), G = 9.8, t = (d.y + Math.sqrt(d.y * d.y + 2 * G * Math.max(o.y, 0.05))) / G, x = o.x + d.x * t, z = o.z + d.z * t;
    this.destino = cercano(acota(x, -1.6, 1.6), acota(z, -1.6, 1.6), 0.2); if (!this.destino) return; this.marca.position.set(this.destino[0], 0.014, this.destino[1]);
    const m = new THREE.Matrix4(), ex = this.destino[0] - x, ez = this.destino[1] - z; for (let i = 0; i < 14; i++) { const u = (i + 1) / 15, s = u * t; m.makeTranslation(o.x + d.x * s + ex * u * u, o.y + d.y * s - G * s * s / 2, o.z + d.z * s + ez * u * u); this.arco.setMatrixAt(i, m); } this.arco.instanceMatrix.needsUpdate = true;
  }
}

/** Vista de escritorio: arrastrar para mirar, WASD o flechas para moverse. */
export class Escritorio {
  constructor(lienzo, jugador) {
    this.j = jugador; this.teclas = new Set(); this.activo = false; let ult = null; const C = jugador.camara;
    lienzo.addEventListener('pointerdown', (e) => { if (this.activo) { ult = [e.clientX, e.clientY]; lienzo.setPointerCapture(e.pointerId); } });
    lienzo.addEventListener('pointermove', (e) => { if (!ult || !this.activo || jugador.enVR) return; const k = 0.0032; C.rotation.order = 'YXZ'; C.rotation.y += (e.clientX - ult[0]) * k; C.rotation.x = acota(C.rotation.x + (e.clientY - ult[1]) * k, -1.45, 1.45); ult = [e.clientX, e.clientY]; });
    for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, () => { ult = null; });
    addEventListener('keydown', (e) => { if (!this.activo || e.ctrlKey || e.metaKey) return; if (/^(Key[WASD]|Arrow)/.test(e.code)) { this.teclas.add(e.code); e.preventDefault(); } if (e.repeat) return; if (e.code === 'KeyR') jugador.fundido.por(() => jugador.coloca()); if (e.code === 'Digit1' || e.code === 'Digit2') jugador.fundido.por(() => jugador.ponModo(e.code === 'Digit1' ? 'sentado' : 'pie')); });
    addEventListener('keyup', (e) => this.teclas.delete(e.code)); addEventListener('blur', () => this.teclas.clear());
  }
  actualiza(dt) {
    if (!this.activo || this.j.enVR || !this.teclas.size) return; const T = (a, b) => this.teclas.has(a) || this.teclas.has(b), C = this.j.camara, f = T('KeyW', 'ArrowUp') - T('KeyS', 'ArrowDown'), l = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft'); if (!f && !l) return;
    const a = C.rotation.y, v = (this.j.modo === 'pie' ? 1.3 : 0.6) * dt / Math.hypot(f, l); let x = C.position.x + (-Math.sin(a) * f + Math.cos(a) * l) * v, z = C.position.z + (-Math.cos(a) * f - Math.sin(a) * l) * v;
    if (this.j.modo === 'pie') { const p = cercano(x, z, 0.14); if (p && Math.hypot(p[0] - C.position.x, p[1] - C.position.z) < 0.12) [x, z] = p; else { x = C.position.x; z = C.position.z; } } else { const [sx, sz] = PUESTO.sentado, d = Math.hypot(x - sx, z - sz), m = 0.45; if (d > m) { x = sx + (x - sx) * m / d; z = sz + (z - sz) * m / d; } if (!dentro(x, z, 0.12)) return; }
    C.position.x = x; C.position.z = z;
  }
}
