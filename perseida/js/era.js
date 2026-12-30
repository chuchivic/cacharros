// El final: una era en lo alto de una loma, de noche, con el pueblo abajo. Tú en una silla de camping; a tu izquierda, una niña en una
// manta con un farol. En el cielo queda tu estela, el «tren» que deja un meteoro grande, y siguen cayendo Perseidas: se señalan.
import * as THREE from 'three';
import { U, material, brilla } from './mundo.js';
import { Obra, solido } from './obra.js';
import { RADIANTE, RADIANTE_ERA } from './tierra.js';
import { letrero } from '../../virtual/siguiente.js';

const sm = THREE.MathUtils.smoothstep, CIELO = 3000, ARRIBA = new THREE.Vector3(0, 1, 0);
function ruido1(x) { const i = Math.floor(x), f = x - i, h = (n) => { let v = Math.imul(n + 99, 374761393); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }; return h(i) + (h(i + 1) - h(i)) * f * f * (3 - 2 * f); }
/** La altura del terreno: llano en la era, que está al borde de la loma (su centro, ERA, queda detrás de ti), cuesta abajo hacia el pueblo y montes lejos todo alrededor. */
export const ERA = 3.5;
export function alto(x, z) {
  const d = Math.hypot(x, z), a = Math.atan2(x, -z), b = (a / Math.PI + 1) * 8, e = Math.hypot(x, z - ERA);
  return -(1 - Math.exp(-Math.max(e - 6.2, 0) / 90)) * (58 + 26 * Math.cos(a)) + sm(d, 650, 1900) * (120 + 120 * ruido1(b * 1.7) + 70 * ruido1(b * 5.1 + 3)) + 1.2 * ruido1(x * 0.08 + 7) * sm(d, 6, 30) + 3 * ruido1(z * 0.03 + 2) * sm(d, 40, 200) - 0.02;
}
export const PUEBLO = new THREE.Vector3(30, 0, -470);

function terreno() {
  const AN = 30, SE = 128, P = [], I = []; for (let i = 0; i <= AN * 2; i++) { const r = i === 0 ? 0 : 0.6 * Math.pow(2600 / 0.6, (i - 1) / (AN * 2 - 1)); for (let j = 0; j < SE; j++) { const a = j / SE * Math.PI * 2, x = Math.sin(a) * r, z = -Math.cos(a) * r; P.push(x, alto(x, z), z); } }
  for (let i = 0; i < AN * 2; i++) for (let j = 0; j < SE; j++) { const a = i * SE + j, b = i * SE + (j + 1) % SE, c = a + SE, d = b + SE; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

function silla() { // de camping, de tela verde: se ve al mirar abajo y a los lados
  const o = new Obra(), T = 0x9aa3a8, V = 0x2f6b4f, r = 0.012;
  for (const x of [-1, 1]) { o.barra([x * 0.27, 0, -0.28], [x * 0.25, 0.42, 0.18], r, { color: T }).barra([x * 0.27, 0, 0.22], [x * 0.25, 0.42, -0.25], r, { color: T }).barra([x * 0.25, 0.62, -0.22], [x * 0.25, 0.62, 0.2], r * 1.4, { color: 0x222a2e }).barra([x * 0.25, 0.42, -0.22], [x * 0.25, 0.62, -0.22], r, { color: T }).barra([x * 0.25, 0.42, 0.2], [x * 0.25, 0.95, 0.27], r, { color: T }); }
  o.blanda(0.5, 0.025, 0.42, 0.01, { en: [0, 0.4, 0], color: V }, 2).blanda(0.5, 0.5, 0.02, 0.01, { en: [0, 0.68, 0.24], giro: [-0.15, 0, 0], color: V }, 2);
  return new THREE.Mesh(o.geometria(), solido({ brillo: 0.2 }));
}
function farol() { // de pilas, con luz cálida
  const o = new Obra(); o.tubo(0.06, 0.07, 0.03, { en: [0, 0.015, 0], color: 0x3a4a3a }).tubo(0.05, 0.05, 0.13, { en: [0, 0.1, 0], color: 0xffd9a0, emite: 1 }).tubo(0.06, 0.06, 0.03, { en: [0, 0.18, 0], color: 0x3a4a3a }).pon(new THREE.TorusGeometry(0.04, 0.005, 6, 20), { en: [0, 0.22, 0], color: 0x3a4a3a });
  return new THREE.Mesh(o.geometria(), solido({ brillo: 0.3 }));
}
function nina() { // sentada con las piernas cruzadas; la cabeza y el brazo derecho van aparte para moverse
  const piel = 0xd9a07a, pijama = 0x6a8fc9, pelo = 0x3a2416, o = new Obra(); o.blanda(0.24, 0.3, 0.15, 0.06, { en: [0, 0.33, 0], color: pijama }, 3).blanda(0.34, 0.09, 0.3, 0.04, { en: [0, 0.07, -0.05], color: pijama }, 3);
  o.barra([-0.13, 0.42, 0], [-0.16, 0.22, -0.06], 0.032, { color: pijama }).barra([-0.16, 0.22, -0.06], [-0.05, 0.15, -0.16], 0.028, { color: pijama }).bola(0.03, { en: [-0.05, 0.15, -0.16], color: piel });
  for (const x of [-1, 1]) o.bola(0.045, { en: [x * 0.12, 0.05, -0.2], color: 0xe8e2d0 }); // los calcetines
  const cuerpo = new THREE.Mesh(o.geometria(), solido({ brillo: 0.1 }));
  const c = new Obra(); c.bola(0.095, { en: [0, 0.1, 0], escala: [1, 1.08, 1], color: piel }, 16).bola(0.1, { en: [0, 0.135, 0.02], escala: [1.05, 1, 1.05], color: pelo }, 16).bola(0.05, { en: [0, 0.1, 0.1], color: pelo }, 10).bola(0.012, { en: [-0.032, 0.11, -0.088], color: 0x1a1210 }).bola(0.012, { en: [0.032, 0.11, -0.088], color: 0x1a1210 });
  const cabeza = new THREE.Mesh(c.geometria(), solido({ brillo: 0.15 })); cabeza.position.set(0, 0.5, 0);
  const b = new Obra(); b.barra([0, 0, 0], [0, 0.2, 0], 0.03, { color: pijama }).barra([0, 0.2, 0], [0, 0.38, 0], 0.026, { color: piel }).bola(0.03, { en: [0, 0.39, 0], color: piel }).barra([0, 0.39, 0], [0, 0.45, 0], 0.009, { color: piel });
  const brazo = new THREE.Mesh(b.geometria(), solido({ brillo: 0.1 })); brazo.position.set(0.13, 0.44, 0);
  const g = new THREE.Group(); g.add(cuerpo, cabeza, brazo); return { g, cabeza, brazo };
}
function pueblo() { // casas bajas con alguna ventana encendida, la iglesia y las farolas
  const o = new Obra(); let s = 3; const az = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; const farolas = [];
  for (let i = 0; i < 170; i++) {
    const a = az() * Math.PI * 2, r = 25 + 150 * Math.sqrt(az()), x = PUEBLO.x + Math.cos(a) * r * 1.3, z = PUEBLO.z + Math.sin(a) * r * 0.8, y = alto(x, z), w = 7 + az() * 8, d = 6 + az() * 6, h = 5 + az() * 4, g = az() * 0.6 + (a > 3 ? 0.5 : 0);
    o.caja(w, h, d, { en: [x, y + h / 2 - 1, z], giro: [0, g, 0], color: 0x6b6258, emite: 0.06 }).pon(new THREE.ConeGeometry(Math.hypot(w, d) * 0.55, 2.6, 4, 1), { en: [x, y + h + 0.3, z], giro: [0, g + Math.PI / 4, 0], escala: [1, 1, d / w], color: 0x5a2e22 });
    const n = az() < 0.6 ? 1 + Math.floor(az() * 2) : 0; for (let k = 0; k < n; k++) { const lx = (az() - 0.5) * w * 0.6, c = Math.cos(g), sn = Math.sin(g), en = [x + c * lx + sn * (d / 2 + 0.1), y + 1.5 + Math.floor(az() * 2) * 2.6, z - sn * lx + c * (d / 2 + 0.1)]; o.caja(1.2, 1.4, 0.3, { en, giro: [0, g, 0], color: az() < 0.7 ? 0xffb860 : 0xbfd4ff, emite: 1 }); farolas.push(...en); } // de lejos, cada ventana es un punto
    if (i % 4 === 0) farolas.push(x + 6, y + 4, z + 5);
  }
  const ix = PUEBLO.x - 10, iz = PUEBLO.z + 10, iy = alto(ix, iz); o.caja(16, 11, 30, { en: [ix, iy + 4.5, iz], color: 0x8a7a64 }).caja(7, 26, 7, { en: [ix, iy + 12, iz + 16], color: 0x8a7a64 }).pon(new THREE.ConeGeometry(5.2, 8, 4, 1), { en: [ix, iy + 29, iz + 16], giro: [0, Math.PI / 4, 0], color: 0x4a3a30 }).caja(1.6, 1.6, 0.4, { en: [ix, iy + 21, iz + 12.4], color: 0xe8b070, emite: 1 });
  for (let i = 0; i < 40; i++) { const t = i / 40, x = PUEBLO.x + 40 - t * 120 + Math.sin(t * 9) * 30, z = PUEBLO.z + 160 - t * 420; farolas.push(x, alto(x, z) + 4, z); } // la carretera que sube a otro pueblo
  for (let i = 0; i < 160; i++) { const a = (az() - 0.5) * 2.6 + (az() < 0.5 ? 0 : Math.PI), r = 1100 + az() * 1200, x = Math.sin(a) * r, z = -Math.cos(a) * r; farolas.push(x, alto(x, z) + 2, z); } // otros pueblos, lejos
  const casas = new THREE.Mesh(o.geometria(), solido()), gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(farolas, 3));
  const luces = new THREE.Points(gp, brilla({ vert: 'void main(){ vec4 m = viewMatrix * vec4(position, 1.0); gl_PointSize = clamp(2600.0 / -m.z, 1.5, 7.0); gl_Position = projectionMatrix * m; }', frag: 'void main(){ vec2 p = gl_PointCoord - 0.5; gl_FragColor = vec4(vec3(1.3, 0.75, 0.32) * smoothstep(0.5, 0.0, length(p)), 1.0); }' }));
  luces.frustumCulled = false; return [casas, luces];
}

// ---- lo que pasa en el cielo ----
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
function arco(a, b, s, out) { return out.copy(a).lerp(b, s).normalize(); }
/** Una dirección del cielo por acimut (0 delante, positivo a la derecha) y altura, en grados. */
const cielo = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };

class Tren { // la estela que dejaste: una cinta verde que el viento de arriba retuerce y se va apagando
  constructor() {
    this.A = cielo(-38, 62); this.B = cielo(14, 24); const N = 80, P = [], I = []; for (let i = 0; i <= N; i++) for (const l of [-1, 1]) P.push(i / N, l, 0); for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.uEdad = { value: 0 };
    this.malla = new THREE.Mesh(g, brilla({ propios: { uA: { value: this.A }, uB: { value: this.B }, uEdad: this.uEdad }, side: THREE.DoubleSide,
      vert: /* glsl */`uniform vec3 uA, uB; uniform float uEdad; varying float vS, vL, vB;
      void main(){ float s = position.x; vec3 d = normalize(mix(uA, uB, s)), t = normalize(uB - uA), w = normalize(cross(t, d)), up = cross(d, w); float e = uEdad;
        vec3 p = d * ${CIELO}.0 + (w * (sin(s * 7.0 + e * 0.11) * 70.0 + sin(s * 17.0 - e * 0.05) * 25.0) + up * sin(s * 11.0 - e * 0.07) * 45.0) * min(e / 14.0, 1.8) + w * position.y * (22.0 + e * 4.0);
        vS = s; vL = position.y; vB = exp(-e / 22.0) * smoothstep(0.0, 0.6, e); gl_Position = projectionMatrix * (viewMatrix * vec4(p + cameraPosition, 1.0)); }`,
      frag: /* glsl */`uniform float uEdad; varying float vS, vL, vB; void main(){ float n = texture2D(tRuido, vec2(vS * 4.0, uEdad * 0.01 + vL * 0.1)).r, k = exp(-vL * vL * 2.2) * smoothstep(0.0, 0.08, vS) * (1.0 - smoothstep(0.8, 1.0, vS));
        vec3 c = mix(vec3(0.25, 1.0, 0.45), vec3(0.55, 0.3, 0.25), smoothstep(5.0, 40.0, uEdad)); gl_FragColor = vec4(c * k * vB * (0.25 + 1.1 * n * n) * 0.32, 1.0); }` }));
    this.malla.frustumCulled = false; this.malla.renderOrder = -5;
  }
}

class Perseidas { // las que siguen cayendo: salen de Perseo y se alejan de él
  constructor() {
    this.N = 8; this.l = Array.from({ length: this.N }, () => ({ vivo: false })); const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.aA = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); this.aB = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); this.aA.setUsage(THREE.DynamicDrawUsage); this.aB.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', this.aA); g.setAttribute('aB', this.aB); g.instanceCount = this.N;
    this.malla = new THREE.Mesh(g, brilla({ side: THREE.DoubleSide,
      vert: /* glsl */`attribute vec4 aA, aB; varying vec2 vU; varying float vB;
      void main(){ vec3 h = aA.xyz * ${CIELO}.0 + cameraPosition, c = aB.xyz * ${CIELO}.0 + cameraPosition, e = h - c, w = normalize(cross(e, h - cameraPosition)); float s = uv.y;
        vec3 p = mix(c, h, s) + w * (uv.x - 0.5) * (9.0 + 16.0 * s) * (0.6 + aB.w); vU = uv; vB = aA.w; gl_Position = projectionMatrix * (viewMatrix * vec4(p, 1.0)); }`,
      frag: 'varying vec2 vU; varying float vB; void main(){ float x = abs(vU.x - 0.5) * 2.0, s = vU.y; vec3 c = mix(vec3(0.55, 0.9, 0.7), vec3(1.4, 1.35, 1.2), s * s) * (s * s * 1.1 + exp(-(1.0 - s) * 12.0) * 2.4); gl_FragColor = vec4(c * vB * (1.0 - smoothstep(0.1, 1.0, x)), 1.0); }' }));
    this.malla.frustumCulled = false; this.malla.renderOrder = -4; this.prox = 4; this.az = 0;
  }
  /** Lanza una: empieza a 15-40° del radiante, hacia el lado que toque, y se aleja de él. */
  lanza() {
    const L = this.l.find((x) => !x.vivo); if (!L) return; const R = RADIANTE_ERA, lados = [cielo(-10, 70), cielo(25, 45), cielo(-55, 25), cielo(5, 30), cielo(-30, 45), cielo(45, 25)], hacia = lados[this.az++ % lados.length];
    const eje = new THREE.Vector3().crossVectors(R, hacia).normalize(), a0 = (15 + Math.random() * 20) * Math.PI / 180, l = (14 + Math.random() * 16) * Math.PI / 180;
    L.ini = R.clone().applyAxisAngle(eje, a0); L.fin = R.clone().applyAxisAngle(eje, a0 + l); if (L.fin.y < 0.12) return; Object.assign(L, { vivo: true, t: 0, dura: 1.3 + Math.random() * 0.9, luce: 0.8 + Math.random() * 0.6, cogida: false, cola: 0.35 + Math.random() * 0.2 });
  }
  actualiza(dt) {
    this.prox -= dt; if (this.prox <= 0) { this.lanza(); this.prox = 2.6 + Math.random() * 3.4; }
    this.l.forEach((L, i) => {
      if (L.vivo) { L.t += dt; if (L.t > L.dura + 0.6) L.vivo = false; }
      const s = L.vivo ? Math.min(1, L.t / L.dura) : 0, apaga = L.vivo ? Math.min(1, L.t / 0.12) * (L.t < L.dura ? 1 : 1 - (L.t - L.dura) / 0.6) : 0; L.s = s; L.ve = apaga;
      if (L.vivo) { arco(L.ini, L.fin, s, v1); arco(L.ini, L.fin, Math.max(0, s - L.cola), v2); L.cabeza = v1.clone(); this.aA.setXYZW(i, v1.x, v1.y, v1.z, apaga * L.luce * (L.cogida ? 1.5 : 1)); this.aB.setXYZW(i, v2.x, v2.y, v2.z, L.luce); } else this.aA.setW(i, 0);
    }); this.aA.needsUpdate = this.aB.needsUpdate = true;
  }
  /** ¿Señala alguna viva este rayo (dirección unitaria)? Devuelve la estrella, o null. */
  señalada(d) { for (const L of this.l) { if (!L.vivo || L.cogida || L.ve < 0.3) continue; for (let k = 0; k <= 4; k++) { arco(L.ini, L.fin, Math.max(0, L.s - L.cola * k / 4), v2); if (v2.dot(d) > 0.9915) return L; } } return null; }
}

export class Era {
  constructor() {
    this.grupo = new THREE.Group(); this.grupo.name = 'era'; this.grupo.visible = false;
    this.suelo = new THREE.Mesh(terreno(), material({
      vert: 'varying vec3 vN, vW; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = normal; gl_Position = projectionMatrix * (viewMatrix * q); }',
      frag: /* glsl */`varying vec3 vN, vW; void main(){ vec3 n = normalize(vN); float d = length(vW.xz - vec2(0.0, ${ERA.toFixed(1)})), a = texture2D(tRuido, vW.xz * 0.12).r, b = texture2D(tRuido, vW.xz * 0.02).g, cerca = 1.0 - smoothstep(4.0, 14.0, d), fino = mix(0.5, texture2D(tRuido, vW.xz * 0.9).b, cerca);
        float piedra = 1.0 - smoothstep(6.2, 6.6, d), losas = (1.0 - smoothstep(0.03, 0.09, abs(fino - 0.5))) * cerca;
        vec3 c = mix(vec3(0.33, 0.27, 0.16) * (0.55 + 0.6 * a) * (0.8 + 0.4 * fino), vec3(0.08, 0.09, 0.05), smoothstep(30.0, 300.0, d) * (0.6 + 0.4 * b));
        c = mix(c, vec3(0.26, 0.23, 0.19) * (0.75 + 0.4 * a) * (0.85 + 0.3 * fino) * (1.0 - 0.3 * losas), piedra);
        c *= luz(n, vW); float lejos = smoothstep(200.0, 2200.0, d); c = mix(c, vec3(0.012, 0.016, 0.03), lejos * 0.7); gl_FragColor = vec4(revela(c), 1.0); }` }));
    const [casas, luces] = pueblo(); this.silla = silla(); this.farol = farol(); this.farol.position.set(-0.75, 0, -1.25);
    const N = nina(); this.nina = N; N.g.position.set(-1.15, 0.02, -1.55); N.g.rotation.y = 0.35;
    const m = new Obra(); m.blanda(1.3, 0.02, 1.0, 0.008, { color: 0x8a2f2a }, 2); for (let i = -2; i <= 2; i++) m.caja(1.3, 0.022, 0.07, { en: [0, 0.001, i * 0.2], color: 0xd9c9a0 }); const manta = new THREE.Mesh(m.geometria(), solido()); manta.position.set(-1.0, 0.01, -1.55); manta.rotation.y = 0.3;
    this.tren = new Tren(); this.perseidas = new Perseidas();
    this.bocadillo = letrero(0.42, [['¡Una estrella fugaz!', 96, 700], ['¡Pide un deseo!', 80, 500]]); this.bocadillo.position.set(-1.0, 1.25, -1.6); this.bocadillo.visible = false;
    this.cartel = letrero(0.6, [['Señala las que caigan', 90, 700], ['con la mano, mientras duran', 70, 500], ['Cada una es otra piedrecita del cometa', 58, 500]]); this.cartel.position.set(0, 1.55, -1.6); this.cartel.rotation.x = 0.12; this.cartel.visible = false;
    this.grupo.add(this.suelo, casas, luces, this.silla, this.farol, N.g, manta, this.tren.malla, this.perseidas.malla, this.bocadillo, this.cartel);
    this.t = 0; this.giro = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(RADIANTE, RADIANTE_ERA)));
    this.chispa = []; this.v = new THREE.Vector3();
  }
  /** Al llegar a la era: el cielo gira a agosto, la luz es la del farol. */
  entra() { this.grupo.visible = true; this.t = 0; U.uCielo.value.copy(this.giro); U.uEra.value = 1; U.uSolC.value.setRGB(0, 0, 0); U.uAmb.value.setRGB(0.035, 0.04, 0.07); for (const L of this.perseidas.l) L.vivo = false; this.perseidas.prox = 5; }
  sale() { this.grupo.visible = false; U.uEra.value = 0; U.uCielo.value.identity(); }
  /** dt: s; cabeza: dónde está la cabeza de quien mira, para que la niña la mire a ratos. */
  actualiza(dt, cabeza) {
    if (!this.grupo.visible) return; this.t += dt; const t = this.t;
    U.uFuego.value.setRGB(1.0, 0.62, 0.28).multiplyScalar(0.6 + 0.05 * Math.sin(t * 13) + 0.04 * Math.sin(t * 5.3)); this.farol.getWorldPosition(U.uFuegoP.value); U.uFuegoP.value.y += 0.12;
    this.tren.uEdad.value = t + 1.5; this.perseidas.actualiza(t > 6 ? dt : 0);
    // la niña señala tu estela, mira hacia ti y vuelve al cielo
    const N = this.nina, apunta = sm(t, 0.8, 1.6) * (1 - sm(t, 9, 11)), A = this.tren.A.clone().lerp(this.tren.B, 0.6).normalize(), gy = N.g.rotation.y;
    const local = (d) => d.clone().applyAxisAngle(ARRIBA, -gy), brazo = new THREE.Vector3(0.15, -0.95, -0.25).normalize().lerp(local(A), apunta).normalize(); N.brazo.quaternion.setFromUnitVectors(ARRIBA, brazo);
    // la cabeza: al cielo, a ti un momento («¿la has visto?») y otra vez arriba, a las que caigan
    const mira = sm(t, 7, 7.6) * (1 - sm(t, 10, 10.8)), tu = local(this.v.copy(cabeza).sub(N.g.position).normalize()), arriba = local(A).lerp(local(new THREE.Vector3(-0.3, 0.75, -0.6).normalize()), sm(t, 10, 13)), d = arriba.lerp(tu, mira).normalize();
    N.cabeza.rotation.set(Math.asin(Math.max(-0.4, Math.min(0.9, d.y))) * 0.8, Math.atan2(-d.x, -d.z), 0, 'YXZ');
    const b = sm(t, 1.8, 2.3) * (1 - sm(t, 7.5, 8)); this.bocadillo.visible = b > 0.01; this.bocadillo.scale.setScalar(Math.max(0.001, b)); this.bocadillo.lookAt(cabeza);
    const c = sm(t, 11, 11.6) * (1 - sm(t, 19, 20)); this.cartel.visible = c > 0.01; this.cartel.scale.setScalar(Math.max(0.001, c)); this.cartel.lookAt(cabeza);
  }
}
