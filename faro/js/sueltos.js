// Lo que se coge, se lleva y se deja: la taza y el cuaderno. No hay motor de física: lo suelto cae recto, se endereza y se posa en lo que tenga debajo.
// Si acaba donde no se alcanza, vuelve a su sitio cuando nadie mira.
import * as THREE from 'three';
import { material, U } from './mundo.js';
import { SALA, MESA, RADIO, MECANISMO, LAMPARA, PUESTO } from './sala.js';

const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), Y = new THREE.Vector3(0, 1, 0), CAJA = [RADIO.lugar[0] - 0.1, RADIO.lugar[2] - 0.185, RADIO.lugar[0] + 0.1, RADIO.lugar[2] + 0.185];
// donde algo se queda si se deja encima: x0, z0, x1, z1, altura
const APOYOS = [
  [-9, -9, 9, 9, 0], [MESA.x[0], MESA.z[0], MESA.x[1], MESA.z[1], MESA.y], [...CAJA, MESA.y + RADIO.alto], [-0.9, 0.92, 0.9, 1.57, 0.488], // suelo, mesa, radio, cama
  [PUESTO.silla[0] - 0.18, -0.97, PUESTO.silla[0] + 0.18, -0.62, 0.452], [-0.26, -1.64, 1.06, -1.53, 0.421], [1.53, -0.99, 1.64, -0.12, 1.001], [-0.31, 1.53, 0.31, 1.64, 1.351], [-1.64, -0.61, -1.53, 0.41, 0.951], // silla y repisas de las ventanas
];
const BULTOS = [[...CAJA, MESA.y, MESA.y + RADIO.alto], [MECANISMO[0] - 0.19, MECANISMO[2] - 0.19, MECANISMO[0] + 0.19, MECANISMO[2] + 0.19, 0, 2.4]]; // lo que no se atraviesa

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();

export class Suelto {
  /** op.puntos: esquinas de abajo (y, si importa, de arriba), en la pieza; op.radio: lo que ocupa a lo ancho; op.cierre: cómo se cierra la mano al cogerlo. */
  constructor(malla, manos, op) {
    this.malla = malla; this.manos = manos; this.op = op; this.p = malla.position.clone(); this.q = new THREE.Quaternion(); this.casa = this.p.clone(); this.vel = new THREE.Vector3(); this.ant = this.p.clone(); this.estado = 'quieto'; this.lado = null; this.suelo = this.p.y; this.lejos = 0; this.resto = new THREE.Vector3(); this.toca = false; this.otros = []; // otros: apoyos que se mueven
    this.alSonar = () => {}; this.alTocar = () => {};
  }
  /** Altura de lo más alto que hay bajo un punto sin pasar de `techo`. */
  apoyo(x, z, techo) { let y = 0; for (let i = 0; i < APOYOS.length; i++) { const o = APOYOS[i], h = o[4]; if (h > y && h <= techo && x > o[0] && x < o[2] && z > o[1] && z < o[3]) y = h; } for (const o of this.otros) { const h = o.encima(x, z); if (h > y && h <= techo) y = h; } return y; }
  arriba(v) { return v.set(0, 1, 0).applyQuaternion(this.q); }
  coge(L, a) {
    this.lado = L; this.estado = 'cogido'; this.toca = false; L.agarre.getWorldQuaternion(q1); this.rel = q1.clone().invert().multiply(this.q); this.asa = a.asa; this.mano = a.mano; this.#ideal(v1); this.resto.subVectors(this.p, v1);
    a.cierre = this.op.cierre; a.punto = (v) => this.manos.puño(L, v).add(this.desvio); this.desvio = new THREE.Vector3(); this.alSonar('coge', 1); this.alTocar(L, 0.3, 0.04);
  }
  /** Dónde lo pondría la mano, sin nada que estorbe. */
  #ideal(v) { this.lado.agarre.localToWorld(v2.copy(this.mano)); return v.copy(this.asa).applyQuaternion(this.q).negate().add(v2); }
  suelta() { this.lado = null; this.estado = 'cae'; this.vel.clampLength(0, 1.6); this.asienta?.(); }
  perdida() { return this.desvio.length() > 0.4; }
  #mete(p) { // dentro de la sala y fuera de los bultos
    const m = this.op.radio, A = SALA.medio - m, S = SALA.medio + SALA.lado - m * Math.SQRT2; p.x = lim(p.x, -A, A); p.z = lim(p.z, -A, A); const e = Math.abs(p.x) + Math.abs(p.z) - S; if (e > 0) { p.x -= Math.sign(p.x) * e / 2; p.z -= Math.sign(p.z) * e / 2; }
    for (const [a, b, c, d, y0, y1] of BULTOS) if (p.y > y0 - 0.05 && p.y < y1 - 0.03 && p.x > a - m && p.x < c + m && p.z > b - m && p.z < d + m) { // sale por la cara por la que venía, no por la más cercana: si no, la mano lo pasaría al otro lado
      const o = this.ant, E = 0.002, caras = [[p.x - a + m, -1, 0, o.x < a - m + E], [c + m - p.x, 1, 0, o.x > c + m - E], [p.z - b + m, 0, -1, o.z < b - m + E], [d + m - p.z, 0, 1, o.z > d + m - E]].sort((i, j) => i[0] - j[0]), f = caras.find((k) => k[3]) ?? caras[0]; p.x += f[0] * f[1]; p.z += f[0] * f[2];
    }
  }
  #endereza(k) { q2.setFromUnitVectors(this.arriba(v1), Y).multiply(this.q); this.q.slerp(q2, k); }

  /** baila: el tembleque del golpe; mira: { cabeza, frente, sentado }, para no moverlo a la vista. */
  actualiza(dt, baila, mira) {
    const p = this.p; if (dt > 0) {
      if (this.estado === 'cogido') {
        this.lado.agarre.getWorldQuaternion(q1); this.q.copy(q1).multiply(this.rel); this.resto.multiplyScalar(Math.exp(-dt * 12)); this.#ideal(v3).add(this.resto); p.copy(v3); this.#mete(p);
        let pen = 0; const techo = this.ant.y + 0.07; for (const e of this.op.puntos) { v1.copy(e).applyQuaternion(this.q).add(p); pen = Math.max(pen, this.apoyo(v1.x, v1.z, techo) - v1.y); } // apretado contra la mesa, no la atraviesa y se pone derecho
        if (pen > 0) { this.#endereza(lim(pen / 0.05)); p.y += pen; this.#ideal(v3); if (!this.toca) { this.toca = true; const f = lim(this.vel.length() * 1.2, 0.12); this.alSonar('posa', f); this.alTocar(this.lado, 0.25 + 0.4 * f, 0.04); } } else if (this.toca && this.apoyo(p.x, p.z, p.y + 0.02) < p.y - 0.012) this.toca = false;
        this.desvio.subVectors(p, v3).sub(this.resto); this.suelo = this.apoyo(p.x, p.z, p.y + 0.03); v1.subVectors(p, this.ant).divideScalar(dt); this.vel.lerp(v1, 1 - Math.exp(-dt * 18));
      } else if (this.estado === 'cae') {
        this.vel.y -= 9.8 * dt; this.vel.x *= Math.exp(-dt * 1.5); this.vel.z *= Math.exp(-dt * 1.5); const techo = Math.max(p.y, this.ant.y) + 0.02; p.addScaledVector(this.vel, dt); this.#mete(p); this.#endereza(1 - Math.exp(-dt * 13)); this.suelo = this.apoyo(p.x, p.z, techo);
        if (p.y <= this.suelo) { const f = -this.vel.y; p.y = this.suelo; if (!this.toca || f > 0.5) this.alSonar('posa', lim(f / 3, 0.1)); this.toca = true; this.vel.y = f > 1.2 ? f * 0.18 : 0; this.vel.x *= 0.3; this.vel.z *= 0.3; if (this.vel.length() < 0.06 && this.arriba(v1).y > 0.9995) { this.estado = 'quieto'; this.#endereza(1); this.vel.set(0, 0, 0); } }
      } else {
        this.suelo = this.apoyo(p.x, p.z, p.y + 0.02); if (this.suelo < p.y - 0.004) { this.estado = 'cae'; this.toca = false; } else this.aparta?.(dt);
        const h = Math.hypot(p.x - mira.cabeza.x, p.z - mira.cabeza.z), malo = p.y < 0.1 || (mira.sentado && h > 1.15); this.lejos = malo ? this.lejos + dt : 0; if (this.lejos > 12 && this.#oculto(p, mira) && this.#oculto(this.casa, mira)) this.recoge();
      }
      this.ant.copy(p);
    }
    this.malla.position.copy(p); this.malla.quaternion.copy(this.q);
    if (baila && this.estado === 'quieto') { this.malla.position.x += baila.x; this.malla.position.y += baila.y; this.malla.position.z += baila.z; this.malla.quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), baila.rx)).multiply(q1.setFromAxisAngle(v1.set(0, 0, 1), baila.rz)); }
  }
  #oculto(p, { cabeza, frente }) { return v1.subVectors(p, cabeza).normalize().dot(frente) < 0.35; }
  recoge() { this.p.copy(this.casa); this.ant.copy(this.casa); this.q.identity(); this.vel.set(0, 0, 0); this.estado = 'quieto'; this.lejos = 0; }
}

const RADIO_TAZA = 0.045, ALTO = 0.083, CAFE = 0.046, BORDE = 0.0385;
export class Taza extends Suelto {
  constructor(malla, manos, cuaderno) {
    const pts = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; for (const y of [0, ALTO]) pts.push(new THREE.Vector3(Math.cos(a) * 0.04, y, Math.sin(a) * 0.04)); }
    super(malla, manos, { puntos: pts, radio: RADIO_TAZA, cierre: [0.42, 0.44, 0.46] }); this.cuaderno = cuaderno; this.otros = [cuaderno]; this.nivel = CAFE; this.cafe = { value: new THREE.Vector3() }; this.sx = this.sz = this.vx = this.vz = 0; this.bebe = 0;
  }
  alcance(L) { if (this.lado) return null; this.arriba(v2).multiplyScalar(ALTO / 2).add(this.p); const d = Math.min(this.manos.puño(L, v1).distanceTo(v2) / 0.105, this.manos.punta(L, v1).distanceTo(v2) / 0.075); if (d > 1) return null; const s = L.fuente.handedness === 'left' ? -1 : 1; return { d, asa: new THREE.Vector3(0, ALTO / 2, 0), mano: new THREE.Vector3(-0.036 * s, -0.045, -0.002) }; }
  asienta() { const p = this.p; if (p.y > MESA.y - 0.02 && p.x > MESA.x[0] - 0.03 && p.x < MESA.x[1] && p.z > MESA.z[0] && p.z < MESA.z[1] + 0.03) { p.x = Math.max(p.x, MESA.x[0] + 0.045); p.z = lim(p.z, MESA.z[0] + 0.045, MESA.z[1] - 0.045); } } // al filo de la mesa, no se cae
  aparta(dt) { const e = this.cuaderno.empuja(this.p, RADIO_TAZA, v1); if (e) this.p.addScaledVector(e, Math.min(1, dt * 0.7 / Math.max(e.length(), 1e-4))); } // el cuaderno, al dejarlo, la aparta
  actualiza(dt, baila, mira) {
    super.actualiza(dt, baila, mira); if (!dt) return;
    // el café busca la horizontal con algo de retraso, y se balancea
    v1.set(0, 1, 0).applyQuaternion(q1.copy(this.q).invert()); const y = Math.max(v1.y, 0.05), mx = -v1.x / y, mz = -v1.z / y; let cae = 0; const sub = Math.ceil(dt / 0.008), h = dt / sub, W = 21 * 21;
    for (let i = 0; i < sub; i++) { this.vx += (W * (lim(mx, -3, 3) - this.sx) - 7 * this.vx) * h; this.vz += (W * (lim(mz, -3, 3) - this.sz) - 7 * this.vz) * h; this.sx += this.vx * h; this.sz += this.vz * h; }
    const s = Math.hypot(mx, mz), cabe = v1.y < 0.12 ? 0 : ALTO - 0.002 - s * BORDE; if (cabe < this.nivel) { const n = Math.max(0, cabe, this.nivel - 0.05 * dt); cae = this.nivel - n; this.nivel = n; }
    if (cae && this.nivel > 0.003) { if ((this.bebe -= dt) <= 0) { this.bebe = 0.9; const boca = v2.copy(mira.cabeza).addScaledVector(mira.frente, 0.07).setY(mira.cabeza.y - 0.08); this.alSonar(this.p.distanceTo(boca) < 0.2 ? 'sorbo' : 'derrama', 1); } } else this.bebe = Math.max(0, this.bebe - dt);
    const tope = Math.max(0, Math.min(ALTO - 0.002 - this.nivel, this.nivel - 0.007)) / BORDE, m = Math.hypot(this.sx, this.sz), k = m > tope ? tope / m : 1; this.cafe.value.set(this.sx * k, this.sz * k, this.nivel - CAFE); this.hayCafe = this.nivel > 0.0085;
  }
}
/** Lo que el sombreador del café hace con eso: plano, pero inclinado dentro de la taza. */
export const GLSL_CAFE = 'p.y += uCafe.z + dot(p.xz, uCafe.xy); n = normalize(n + vec3(-uCafe.x, 0.0, -uCafe.y));';

const DOS = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3(), GRUESA = 0.016, CABE = 0.3; // GRUESA: medio grueso de la mano; CABE: a esta altura ya no hay sombra
const LLANOS = APOYOS.map(([a, b, c, d, y]) => ({ x: (a + c) / 2, z: (b + d) / 2, hx: (c - a) / 2, hz: (d - b) / 2, c: 1, s: 0, y })), LIBRE = { x: 0, z: 0, hx: 99, hz: 99, c: 1, s: 0 };
// una mano son tres manchas: palma, dedos juntos y pulgar. Cada una va de la media de unos puntos de `Manos.contactos` a la de otros, con un medio ancho
const MANCHAS = [[[17, 18], [14, 15, 16], 0.04], [[2, 5, 8, 11], [0, 3, 6, 9], 0.036], [[13], [12], 0.012]], CAE = 2; // CAE: en cuántas superficies puede caer a la vez cada mancha: en el canto de la mesa, media en la mesa y media en el suelo
/** Sombras de contacto de lo que se puede llevar, y de las manos: una llamada para todas. Las de las manos se cortan en el canto de lo que las recibe. */
export class Sombras {
  constructor(cosas, manos = null, cuaderno = null) { // [{ s: Suelto, ancho, largo, giro, caja: 1 si es rectangular }]
    this.cosas = cosas; this.manos = manos; this.cuaderno = cuaderno; this.pts = []; this.tapa = {}; const g = new THREE.InstancedBufferGeometry(), n = this.n = cosas.length + (manos ? manos.lados.length * MANCHAS.length * CAE : 0), at = (nombre, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(nombre, a); return a; };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; this.k = at('aK', 4); this.r = at('aR', 4); // aK: fuerza, si es caja, y seno y coseno de lo que la recibe; aR: su centro y sus medios lados
    this.m = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 16), 16).setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 4; i++) g.setAttribute('aM' + i, new THREE.InterleavedBufferAttribute(this.m, 4, i * 4));
    this.malla = new THREE.Mesh(g, material({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 aM0, aM1, aM2, aM3, aK, aR; varying vec2 vQ, vK, vL, vH; void main(){ vQ = position.xz; vK = aK.xy; vec4 w = mat4(aM0, aM1, aM2, aM3) * vec4(position, 1.0); vec2 d = w.xz - aR.xy; vL = vec2(d.x * aK.w - d.y * aK.z, d.x * aK.z + d.y * aK.w); vH = aR.zw; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'precision highp float; varying vec2 vQ, vK, vL, vH; void main(){ vec2 b = smoothstep(vec2(1.0), vec2(0.62), abs(vQ)), c = clamp((vH - abs(vL)) * 400.0, 0.0, 1.0); float d = mix(1.0 - smoothstep(0.42, 1.0, length(vQ)), b.x * b.y, vK.y); gl_FragColor = vec4(0.0, 0.0, 0.0, d * vK.x * c.x * c.y); }' })); this.malla.frustumCulled = false; this.malla.renderOrder = 3; this.malla.name = 'sombras';
  }
  /** Lo que oscurece algo a h metros de donde cae su sombra. */
  #fuerza(h) { return (0.3 + 0.25 * U.uLampI.value) * Math.pow(lim(1 - h / CABE), 2); }
  /** Una sombra más: centro de lo que la da, altura sobre lo que la recibe, medidas, giro, y en qué cae (S). La luz de la lámpara la corre un poco hacia el otro lado. */
  #pon(x, z, h, y, ancho, largo, giro, k, caja, S) {
    if (k < 0.004 || this.i >= this.n) return; const ab = 1 + h * 2.2, c = (0.02 + h * 0.6) * 0.5, i = this.i++;
    DOS.makeRotationY(giro).scale(v1.set(ancho * ab, 1, largo * ab)); DOS.setPosition(x + (x - LAMPARA.gancho[0]) * c, y + 0.0012, z + (z - LAMPARA.gancho[2]) * c); DOS.toArray(this.m.array, i * 16); this.k.setXYZW(i, k, caja, S.s, S.c); this.r.setXYZW(i, S.x, S.z, S.hx, S.hz);
  }
  /** P: los contactos de la mano; ve: cuánto se ve; v3: lo que el guante se ha apartado de ella. */
  #mano(P, ve) {
    const tapa = this.cuaderno?.tapa(this.tapa);
    const media = (v, l) => { v.set(0, 0, 0); for (const j of l) v.add(P[j].v); return v.divideScalar(l.length).add(v3); };
    for (const [a, b, r] of MANCHAS) {
      media(A, a); media(B, b); const x = (A.x + B.x) / 2, z = (A.z + B.z) / 2, y = (A.y + B.y) / 2, dx = B.x - A.x, dz = B.z - A.z, m = Math.hypot(dx, dz) / 2 + r, bajo = Math.min(A.y, B.y) - GRUESA; let k0 = 0, k1 = 0, S0 = null, S1 = null;
      for (let j = -1; j < LLANOS.length; j++) { // las dos superficies en las que más se nota
        const S = j < 0 ? (tapa ? this.tapa : null) : LLANOS[j]; if (!S || S.y > y + 0.02 || bajo - S.y > CABE) continue; const ex = x - S.x, ez = z - S.z; if (Math.abs(ex * S.c - ez * S.s) > S.hx + m * 1.6 || Math.abs(ex * S.s + ez * S.c) > S.hz + m * 1.6) continue;
        const k = ve * this.#fuerza(Math.max(0, bajo - S.y)) * lim((y + 0.02 - S.y) / 0.02); if (k > k0) { k1 = k0; S1 = S0; k0 = k; S0 = S; } else if (k > k1) { k1 = k; S1 = S; }
      }
      const giro = Math.atan2(-dz, dx); if (S0) this.#pon(x, z, Math.max(0, bajo - S0.y), S0.y, m * 1.25, r * 1.45, giro, k0, 0, S0); if (S1) this.#pon(x, z, Math.max(0, bajo - S1.y), S1.y, m * 1.25, r * 1.45, giro, k1, 0, S1);
    }
  }
  actualiza() {
    this.i = 0; for (const { s, ancho, largo, giro = 0, caja = 0 } of this.cosas) { const h = Math.max(0, s.p.y - s.suelo); v2.set(1, 0, 0).applyQuaternion(s.q); this.#pon(s.p.x, s.p.z, h, s.suelo, ancho, largo, giro + Math.atan2(-v2.z, v2.x), this.#fuerza(h), caja, LIBRE); }
    if (this.manos) {
      for (const L of this.manos.lados) if (L.malla?.visible) { const P = this.manos.contactos(L, this.pts); L.agarre.localToWorld(v2.set(0, 0, 0)); L.malla.getWorldPosition(v3).sub(v2); this.#mano(P, L.malla.userData.ve.value); }
      for (const m of this.manos.van) { v3.set(0, 0, 0); this.#mano(m.userData.pts, m.userData.ve.value); }
    }
    this.malla.geometry.instanceCount = this.i; this.m.needsUpdate = this.k.needsUpdate = this.r.needsUpdate = true; this.malla.visible = this.i > 0;
  }
}
