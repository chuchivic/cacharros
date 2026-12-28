// Quien pasea: con gafas (mandos o manos) o en pantalla (ratón, teclado o dedos). La vista sólo se mueve si lo pide él.
import * as THREE from 'three';

const acota = (x, a, b) => Math.min(b, Math.max(a, x)), GIGANTE = 45, OJOS = 1.65;
export class Fundido { // tapa los dos ojos; también cierra los bordes al andar con la palanca, que marea menos
  constructor() {
    this.a = 0; this.meta = 0; this.vel = 1; this.fuera = 0; this.tunel = 0; this.cola = [];
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: 0 }, uV: { value: 0 } }, vertexShader: 'varying vec2 vQ; void main(){ vQ = (position.xy + projectionMatrix[2].xy) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]) / 1.1; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uA, uV; varying vec2 vQ; void main(){ float r = length(vQ); gl_FragColor = vec4(0.01, 0.012, 0.018, max(uA, uV * smoothstep(1.05 - uV * 0.4, 1.3 - uV * 0.3, r))); }' }));
    this.malla.frustumCulled = false; this.malla.renderOrder = 999; this.malla.name = 'fundido';
  }
  // vQ se mide desde donde mira cada ojo y no desde el centro de su imagen, que en las gafas está corrido: así los dos ven el mismo borde
  a_(meta, seg) { this.meta = meta; this.vel = 1 / Math.max(seg, 1e-3); return new Promise((r) => this.cola.push(r)); }
  async por(fn, seg = 0.13) { if (this.ocupado) return false; this.ocupado = true; try { await this.a_(1, seg); fn(); await this.a_(0, seg * 1.6); } finally { this.ocupado = false; } return true; }
  actualiza(dt) { const d = this.meta - this.a; this.a += Math.sign(d) * Math.min(Math.abs(d), dt * this.vel); if (this.a === this.meta && this.cola.length) this.cola.splice(0).forEach((r) => r()); const u = this.malla.material.uniforms; u.uA.value = Math.max(this.a, this.fuera); u.uV.value += (this.tunel - u.uV.value) * Math.min(1, dt * 7); this.malla.visible = u.uA.value > 0.002 || u.uV.value > 0.02; }
}

export class Jugador {
  /** mundo: { en(x, z) altura del suelo; choque(x, z) metros dentro (+) o fuera (-) de un edificio; marco } */
  constructor(renderer, camara, mundo) {
    this.renderer = renderer; this.camara = camara; this.mundo = mundo; this.rig = new THREE.Group(); this.rig.name = 'jugador'; this.rig.add(camara); this.fundido = new Fundido(); this.escala = 1; this.sube = 0; this.y = 0; this.pendiente = 0; this.corre = false; this.andado = 0;
    this.cabeza = new THREE.Vector3(0, OJOS, 0); this.frente = new THREE.Vector3(0, 0, -1); camara.position.set(0, OJOS, 0); camara.rotation.order = 'YXZ'; this.teclas = new Set(); this.palo = [0, 0]; this.avisos = {};
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }); this.marca = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.3, 40).rotateX(-Math.PI / 2), mat); this.arco = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 6, 4), mat, 26); for (const o of [this.marca, this.arco]) { o.renderOrder = 45; o.frustumCulled = false; o.visible = false; }
    this.lados = [0, 1].map((i) => { const L = { i, rayo: renderer.xr.getController(i), puño: renderer.xr.getControllerGrip(i), mano: renderer.xr.getHand(i), fuente: null, botones: [] }; this.rig.add(L.rayo, L.puño, L.mano);
      L.rayo.addEventListener('connected', (e) => { L.fuente = e.data; L.lado = e.data.handedness; this.viste(L); this.brillo(this.claro ?? 1); this.avisos.mandos?.(); }); L.rayo.addEventListener('disconnected', () => { L.fuente = null; L.apunta = false; this.avisos.mandos?.(); });
      L.rayo.addEventListener('selectstart', () => { if (this.ocupa?.(L.lado)) return; if (L.lado === 'left') { this.avisos.plano?.(); return; } if (this.avisos.pulsa?.(L)) return; L.gatillo = L.apunta = true; }); L.rayo.addEventListener('selectend', () => { if (L.gatillo) { L.gatillo = false; this.salta(L); } }); return L; });
    renderer.xr.addEventListener('sessionstart', () => { this.guarda = { x: this.cabeza.x, z: this.cabeza.z, g: camara.rotation.y }; this.pendiente = 0.4; this.sube = 0; this.fundido.a = this.fundido.meta = 1; this.fundido.cola.length = 0; this.fundido.ocupado = false; renderer.xr.getReferenceSpace()?.addEventListener('reset', () => { this.pendiente = Math.max(this.pendiente, 0.05); this.guarda = { x: this.cabeza.x, z: this.cabeza.z, g: this.giro }; }); });
    renderer.xr.addEventListener('sessionend', () => { const { x, z } = this.cabeza, g = this.giro; this.marca.visible = this.arco.visible = false; this.rig.rotation.y = 0; camara.position.set(0, OJOS, 0); camara.quaternion.identity(); camara.scale.set(1, 1, 1); camara.rotation.set(0, g, 0, 'YXZ'); this.pon(x, z); this.fundido.a = 1; this.fundido.a_(0, 0.5); });
  }
  get enVR() { return this.renderer.xr.isPresenting; }
  get giro() { return Math.atan2(-this.frente.x, -this.frente.z); }
  get gigante() { return this.escala > 1; }
  viste(L) { // un mando sencillo; con las manos, sus articulaciones
    if (!L.malla) { const m = new THREE.MeshBasicMaterial({ color: 0xd9dde2, toneMapped: false }), o = new THREE.MeshBasicMaterial({ color: 0x2a3038, toneMapped: false }); L.malla = new THREE.Group(); const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.075, 3, 10).rotateX(Math.PI / 2 - 0.35), m), d = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.016, 18), o); d.position.set(0, 0.014, -0.045); L.malla.add(c, d); L.puño.add(L.malla);
      L.dedos = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), m, 25); L.dedos.frustumCulled = false; L.dedos.visible = false; this.rig.add(L.dedos); }
    L.malla.visible = !L.fuente?.hand;
  }
  /** Mandos y manos, más oscuros de noche. */
  brillo(k) { this.claro = k; for (const L of this.lados) if (L.dedos) L.dedos.material.color.setHex(0xd9dde2).multiplyScalar(k); }
  /** Postura de la cabeza dentro del rig, sin escala. */
  postura() { if (!this.enVR) return this.camara.position; const f = this.renderer.xr.getFrame(), r = this.renderer.xr.getReferenceSpace(), v = f && r && f.getViewerPose(r); if (!v) return f ? null : this.ultima; const { position: p, orientation: q } = v.transform, d = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w)); if (Math.abs(d.y) > 0.9) d.set(0, -Math.sign(d.y), 0).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w)).negate(); return this.ultima = { x: p.x, y: p.y, z: p.z, giro: Math.atan2(-d.x, -d.z) }; }
  suelo(x, z) { const e = this.mundo.en; return this.gigante ? (e(x, z) * 2 + e(x + 40, z) + e(x - 40, z) + e(x, z + 40) + e(x, z - 40)) / 6 : e(x, z); }
  /** Lleva la cabeza a un punto del barrio; giro opcional: hacia dónde queda mirando. */
  pon(x, z, giro = null) {
    const p = this.postura() ?? this.ultima ?? { x: 0, y: OJOS, z: 0, giro: 0 }, [mx, mz, mw, mh] = this.mundo.marco; x = acota(x, mx + 25, mx + mw - 25); z = acota(z, mz + 25, mz + mh - 25); if (giro !== null) { if (this.enVR) this.rig.rotation.y = giro - p.giro; else this.camara.rotation.set(-0.02, giro, 0, 'YXZ'); }
    this.rig.scale.setScalar(this.escala); const a = this.rig.rotation.y, c = Math.cos(a), s = Math.sin(a), e = this.escala; this.y = this.suelo(x, z); this.rig.position.set(x - (c * p.x + s * p.z) * e, this.y + this.sube * e, z - (-s * p.x + c * p.z) * e); this.rig.updateMatrixWorld(true); this.cabeza.set(x, this.y + (p.y + this.sube) * e, z); this.avisos.salto?.();
  }
  /** El sitio libre más cercano. */
  libre(x, z, m = 0.6) { for (let r = 0; r < 70; r += 1.5) for (let k = 0, n = Math.max(1, Math.ceil(r * 1.5)); k < n; k++) { const a = k / n * 2 * Math.PI, u = x + Math.cos(a) * r, w = z + Math.sin(a) * r; if (this.mundo.choque(u, w) < -m) return [u, w]; } return [x, z]; }
  viaja(x, z, giro = null) { return this.fundido.por(() => { this.escala = 1; const [a, b] = this.libre(x, z); this.pon(a, b, giro); this.avisos.escala?.(); }, 0.25); }
  cambiaTamaño() { return this.fundido.por(() => { let { x, z } = this.cabeza; if (this.gigante) { this.escala = 1; [x, z] = this.libre(x, z); } else this.escala = GIGANTE; this.pon(x, z); this.avisos.escala?.(); }, 0.3); }
  gira(a) { const { x, z } = this.cabeza, p = this.rig.position, c = Math.cos(a), s = Math.sin(a), dx = p.x - x, dz = p.z - z; p.x = x + c * dx + s * dz; p.z = z - s * dx + c * dz; this.rig.rotation.y += a; }
  /** Anda f hacia delante y l a la derecha; se desliza por las paredes. */
  anda(f, l, dt, giro) {
    const m = Math.hypot(f, l); if (m < 0.12) return 0; const k = Math.min(1, m) / m * (this.corre ? 6.5 : 2.4) * this.escala * (this.gigante ? 0.6 : 1) * dt, dx = (-Math.sin(giro) * f + Math.cos(giro) * l) * k, dz = (-Math.cos(giro) * f - Math.sin(giro) * l) * k; let x = this.cabeza.x + dx, z = this.cabeza.z + dz; const C = this.mundo.choque, [mx, mz, mw, mh] = this.mundo.marco;
    if (!this.gigante) for (let i = 0; i < 3; i++) { const d = C(x, z) + 0.45; if (d <= 0) break; const gx = C(x + 0.5, z) - C(x - 0.5, z), gz = C(x, z + 0.5) - C(x, z - 0.5), g = Math.hypot(gx, gz); if (g < 1e-3) { if (C(x, z) > C(this.cabeza.x, this.cabeza.z)) return 0; break; } x -= gx / g * d; z -= gz / g * d; }
    x = acota(x, mx + 25, mx + mw - 25); z = acota(z, mz + 25, mz + mh - 25); const ax = x - this.cabeza.x, az = z - this.cabeza.z; this.rig.position.x += ax; this.rig.position.z += az; this.cabeza.x = x; this.cabeza.z = z; const d = Math.hypot(ax, az); this.andado += d / this.escala; return d;
  }
  actualiza(dt) {
    let anda = false; if (this.enVR) {
      const p = this.postura(); if (p) {
        if (this.pendiente > 0) { this.pendiente -= dt; if (this.pendiente <= 0) { this.sube = p.y < 1.35 ? OJOS - 0.05 - p.y : 0; this.pon(this.guarda.x, this.guarda.z, this.guarda.g); this.fundido.a_(0, 0.9); } } // sentado se ve a la altura de alguien de pie
        const a = this.rig.rotation.y, c = Math.cos(a), s = Math.sin(a), e = this.escala; this.cabeza.set(this.rig.position.x + (c * p.x + s * p.z) * e, this.rig.position.y + p.y * e, this.rig.position.z + (-s * p.x + c * p.z) * e); const g = p.giro + a; this.frente.set(-Math.sin(g), 0, -Math.cos(g)); anda = this.mandos(dt, g);
      }
    } else { this.camara.getWorldDirection(this.frente); const T = (a, b) => this.teclas.has(a) || this.teclas.has(b), g = this.camara.rotation.y; anda = this.anda(T('KeyW', 'ArrowUp') - T('KeyS', 'ArrowDown') - this.palo[1], T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft') + this.palo[0], dt, g) > 0; }
    const y = this.suelo(this.cabeza.x, this.cabeza.z), d = y - this.y; this.y += Math.abs(d) > 3 * this.escala ? d : d * Math.min(1, dt * 14); this.rig.position.y = this.y + this.sube * this.escala; if (!this.enVR) this.cabeza.y = this.rig.position.y + this.camara.position.y * this.escala;
    this.fundido.fuera = this.gigante || this.pendiente > 0 ? 0 : acota((this.mundo.choque(this.cabeza.x, this.cabeza.z) - 0.1) / 0.25, 0, 1); this.fundido.tunel = this.enVR && anda ? (this.corre ? 1 : 0.75) : 0; this.fundido.actualiza(dt); this.andando = anda;
  }
  mandos(dt, g) {
    let anda = false, apunta = null; for (const L of this.lados) {
      if (L.dedos) { const h = L.fuente?.hand && L.mano.joints; L.dedos.visible = !!h; if (h) { let n = 0; const m = new THREE.Matrix4(); for (const j of Object.values(h)) if (j.visible && n < 25) { const r = Math.max(0.005, j.jointRadius ?? 0.007); L.dedos.setMatrixAt(n++, m.copy(j.matrix).scale(new THREE.Vector3(r, r, r))); } L.dedos.count = n; L.dedos.instanceMatrix.needsUpdate = true; } }
      const p = L.fuente?.gamepad; if (p && !L.fuente.hand) {
        const x = p.axes[2] ?? 0, y = p.axes[3] ?? 0, pulsa = (k) => { const v = !!p.buttons[k]?.pressed, n = v && !L.botones[k]; L.botones[k] = v; return n; };
        // B e Y: un toque corto hace lo suyo al soltar; mantenidos son para ir a otra experiencia (virtual/siguiente.js)
        const toque = () => { if (p.buttons[5]?.pressed) { L.t5 = (L.t5 ?? 0) + dt; if (this.ocupa?.('boton')) L.t5 = 9; return false; } const si = L.t5 > 0 && L.t5 < 0.35; L.t5 = 0; return si; };
        if (L.lado === 'left') { if (pulsa(3)) this.corre = !this.corre; if (pulsa(4) || toque()) this.avisos.plano?.(); if (this.anda(-y, x, dt, g) > 0) anda = true; else if (Math.hypot(x, y) < 0.12) this.corre = false; }
        else { if (pulsa(4)) this.avisos.hora?.(); if (toque()) this.cambiaTamaño(); pulsa(3); if (Math.abs(x) > 0.7 && Math.abs(y) < 0.6 && !L.palanca) { if (!L.girado) { L.girado = true; this.gira(-Math.sign(x) * Math.PI / 6); } } else if (Math.abs(x) < 0.4) L.girado = false; if (y < -0.7 && !L.girado) L.palanca = L.apunta = true; else if (L.palanca && Math.hypot(x, y) < 0.4) { L.palanca = false; this.salta(L); } }
      } if (L.apunta) apunta = L; }
    this.senala(apunta); return anda;
  }
  salta(L) { L.apunta = false; const d = this.destino; if (d) this.fundido.por(() => this.pon(...d)); }
  senala(L) { // parábola hasta el suelo
    this.marca.visible = this.arco.visible = false; this.destino = null; if (!L) return; const e = this.escala, o = new THREE.Vector3().setFromMatrixPosition(L.rayo.matrixWorld), v = new THREE.Vector3(0, 0, -1).transformDirection(L.rayo.matrixWorld).multiplyScalar(11 * e), p = o.clone(), m = new THREE.Matrix4(), h = 1 / 30, gr = 9.8 * e; let n = 0, toca = false;
    for (let i = 0; i < 90; i++) { v.y -= gr * h; p.addScaledVector(v, h); if (i % 3 === 0 && n < 26) this.arco.setMatrixAt(n++, m.makeScale(e, e, e).setPosition(p)); if (!this.gigante && this.mundo.choque(p.x, p.z) > 0 && p.y < this.mundo.en(p.x, p.z) + 6) break; if (p.y < this.suelo(p.x, p.z)) { toca = true; break; } }
    this.arco.count = n; this.arco.instanceMatrix.needsUpdate = true; this.arco.visible = true; const [mx, mz, mw, mh] = this.mundo.marco; toca &&= p.x > mx + 25 && p.x < mx + mw - 25 && p.z > mz + 25 && p.z < mz + mh - 25 && (this.gigante || this.mundo.choque(p.x, p.z) < -0.4); this.marca.material.color.setHex(toca ? 0xffffff : 0xd0604a); if (toca) { this.destino = [p.x, p.z]; this.marca.visible = true; this.marca.scale.setScalar(e); this.marca.position.set(p.x, this.suelo(p.x, p.z) + 0.05 * e, p.z); }
  }
}

/** Ratón, teclado y dedos. */
export class Pantalla {
  constructor(lienzo, j) {
    this.activo = false; const C = j.camara, dedos = new Map();
    lienzo.addEventListener('pointerdown', (e) => { if (!this.activo) return; lienzo.setPointerCapture(e.pointerId); const mueve = e.pointerType === 'touch' && e.clientX < innerWidth * 0.4 && e.clientY > innerHeight * 0.45; dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, mueve, x0: e.clientX, y0: e.clientY }); });
    lienzo.addEventListener('pointermove', (e) => { const d = dedos.get(e.pointerId); if (!d || !this.activo || j.enVR) return; if (d.mueve) j.palo = [acota((e.clientX - d.x0) / 60, -1, 1), acota((e.clientY - d.y0) / 60, -1, 1)]; else { const k = e.pointerType === 'touch' ? 0.005 : 0.0032; C.rotation.y += (e.clientX - d.x) * k; C.rotation.x = acota(C.rotation.x + (e.clientY - d.y) * k, -1.5, 1.5); } d.x = e.clientX; d.y = e.clientY; });
    for (const n of ['pointerup', 'pointercancel']) lienzo.addEventListener(n, (e) => { if (dedos.get(e.pointerId)?.mueve) j.palo = [0, 0]; dedos.delete(e.pointerId); });
    addEventListener('keydown', (e) => { if (!this.activo || e.ctrlKey || e.metaKey || e.altKey) return; if (/^(Key[WASD]|Arrow)/.test(e.code)) { j.teclas.add(e.code); e.preventDefault(); } j.corre = e.shiftKey; if (e.repeat) return; const f = { KeyM: 'plano', KeyH: 'hora' }[e.code]; if (f) j.avisos[f]?.(); if (e.code === 'KeyG') j.cambiaTamaño(); if (e.code === 'Escape') j.avisos.sale?.(); });
    addEventListener('keyup', (e) => { j.teclas.delete(e.code); if (e.key === 'Shift') j.corre = false; }); addEventListener('blur', () => { j.teclas.clear(); j.corre = false; });
  }
}
