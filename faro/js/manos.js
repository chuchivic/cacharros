// Manos con guantes de lana, movidas por los mandos o, si las gafas siguen las manos, por las de verdad (entonces no hay vibración). Cada mano es una sola malla con tres posturas (abierta, a medias, puño);
// el sombreador pasa de una a otra dedo a dedo según el gatillo y el agarre.
import * as THREE from 'three';
import { Malla, CAPA, v3 } from './geometria.js';
import { geometria, matInterior } from './interior.js';

// En la mano: f hacia la punta de los dedos, t hacia el pulgar, d hacia el dorso. En WebXR, el espacio de agarre de la mano derecha
// tiene la punta de los dedos en -Y, el pulgar en -Z y el dorso en +X; la izquierda es su espejo en X.
const DEDOS = [ // nudillo [f, t, d], largos, radio, cierre de cada articulación
  { n: [0.047, 0.028, 0.004], l: [0.044, 0.027, 0.02], r: 0.0098 }, { n: [0.051, 0.009, 0.006], l: [0.049, 0.031, 0.021], r: 0.0102 },
  { n: [0.047, -0.011, 0.005], l: [0.045, 0.029, 0.021], r: 0.0098 }, { n: [0.039, -0.029, 0.001], l: [0.035, 0.022, 0.019], r: 0.0088 },
];
function postura(c) { // c: 0 abierta, 1 puño
  const m = new Malla('mano', 3), dedo = [], toca = [], marca = (k) => { while (dedo.length < m.vertices) dedo.push(k); };
  m.mat(CAPA.LANA, 0x7d7a72);
  // palma: sección ovalada que se cierra en los nudillos y sale a la muñeca
  m.tela(26, 18, (u, v) => { const a = 2 * Math.PI * u, f = -0.055 + 0.113 * v, cie = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.8) / 0.2), 2.4))), w = (0.028 + 0.0135 * Math.min(1, v * 1.8)) * cie, h = (0.0195 - 0.005 * v) * cie, x = Math.cos(a), y = Math.sin(a); return [f - 0.007 * x * x * (x < 0 ? 1 : 0) * v, Math.sign(x) * Math.pow(Math.abs(x), 0.8) * w, Math.sign(y) * Math.pow(Math.abs(y), 0.85) * h - (y < 0 ? 0.004 * Math.sin(Math.PI * v) : 0)]; }, { ancho: 0.22, alto: 0.11 });
  marca(0);
  DEDOS.forEach((D, k) => {
    const giro = [0.1 + 1.3 * c, 0.14 + 1.62 * c, 0.08 + 1.0 * c], abre = (1.5 - k) * 0.075 * (1 - c), pts = [[D.n[0] - 0.022, D.n[1], D.n[2] - 0.002]]; let a = 0, p = D.n;
    for (let j = 0; j < 3; j++) { const N = 4; for (let q = 0; q < N; q++) { pts.push(p); a += giro[j] / N; const paso = q < N - 1 ? 0.0032 : D.l[j] - 0.0096; p = v3.add(p, [Math.cos(a) * paso * Math.cos(abre), Math.sin(abre) * Math.cos(a) * paso, -Math.sin(a) * paso]); } }
    pts.push(p); const d = v3.norm(v3.sub(p, pts[pts.length - 2])); for (const q of [0.45, 0.8, 0.98]) pts.push(v3.add(p, v3.por(d, D.r * q * 0.9)));
    toca.push([pts[pts.length - 3], D.r * 0.9, k + 1], [pts[8], D.r, k + 1], [pts[4], D.r, k + 1]); // yema, falange y base
    const M = pts.length - 1; m.tubo(pts, (t) => { const i = t * M; return D.r * (1 - 0.13 * t) * (i > M - 3 ? Math.sqrt(Math.max(0.02, 1 - Math.pow((i - (M - 3)) / 3.02, 2))) : 1); }, { seg: 10 }); marca(k + 2);
  });
  { // pulgar: se cruza sobre el índice al cerrar
    const b = [-0.024, 0.017, -0.006], e = 1 - c, d0 = v3.norm([0.55 + 0.25 * c, 0.75 * e + 0.12 * c, -0.28 - 0.5 * c]), d1 = v3.norm([0.85 - 0.1 * c, 0.42 * e - 0.32 * c, -0.25 - 0.5 * c]), d2 = v3.norm([0.95 - 0.25 * c, 0.2 * e - 0.85 * c, -0.2 - 0.25 * c]), pts = [b]; let p = b;
    for (const [d, l] of [[d0, 0.047], [v3.norm(v3.add(d0, d1)), 0.006], [d1, 0.026], [v3.norm(v3.add(d1, d2)), 0.005], [d2, 0.02], [d2, 0.005], [d2, 0.0035], [d2, 0.0012]]) { p = v3.add(p, v3.por(d, l)); pts.push(p); } toca.push([pts[6], 0.011, 0], [pts[3], 0.012, 0]);
    m.tubo(pts, (t) => { const i = t * 8; return 0.0125 * (1 - 0.16 * t) * (i > 5 ? Math.sqrt(Math.max(0.02, 1 - Math.pow((i - 5) / 3.02, 2))) : 1) - (i < 0.5 ? 0.005 : 0); }, { seg: 10 }); marca(1);
  }
  // puño del guante y manga del jersey
  m.mat(CAPA.LANA, 0x5f5c56).tela(24, 5, (u, v) => { const a = 2 * Math.PI * u, r = 1 + 0.05 * Math.sin(v * 9); return [-0.086 + 0.04 * v, Math.cos(a) * 0.0305 * r, Math.sin(a) * 0.0235 * r]; }, { ancho: 0.17, alto: 0.04 });
  m.mat(CAPA.LANA, 0x2c3a4c).tela(24, 6, (u, v) => { const a = 2 * Math.PI * u, r = 1 + 0.03 * Math.sin(v * 14 + a * 2); return [-0.2 + 0.128 * v, Math.cos(a) * (0.044 - 0.007 * v) * r, Math.sin(a) * (0.037 - 0.007 * v) * r]; }, { ancho: 0.24, alto: 0.13 });
  m.mat(CAPA.LANA, 0x232e3c).tela(24, 1, (u, v) => { const a = 2 * Math.PI * u; return [-0.072 - 0.002 * v, Math.cos(a) * (0.03 + 0.007 * v), Math.sin(a) * (0.0235 + 0.0065 * v)]; }, { inv: true }).tela(24, 1, (u, v) => { const a = 2 * Math.PI * u; return [-0.199, Math.cos(a) * 0.044 * v, Math.sin(a) * 0.037 * v]; }, { inv: false });
  for (const [f, t, r] of [[0.03, 0.022, 0.014], [0.03, 0.0, 0.015], [0.028, -0.022, 0.013], [-0.012, 0.02, 0.017], [-0.02, -0.014, 0.018]]) toca.push([[f, t, -0.004], r, 5]); // palma
  marca(0); return { d: m.datos(), dedo, toca };
}

const VIENE = 0.18, SE_VA = 0.45; // segundos que tarda en aparecer y en desvanecerse una mano a la que siguen las gafas
// Se deshace en un grano fino que cambia en cada fotograma. Transparente de verdad dejaría ver los dedos de detrás y habría que ordenarla. uVe: cuánto se ve
const DESHACE = 'if (uVe < 0.999) { float gr = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * floor(mod(uT * 72.0, 64.0)), vec2(0.06711056, 0.00583715)))); if (gr >= uVe) discard; }';
let POSES = null; const poses = () => (POSES ??= [0, 0.5, 1].map(postura)), X = 0.024, F = 0.03;
export function mano(derecha) {
  poses(); const s = derecha ? 1 : -1;
  const mapa = (a, n, dir) => { const o = new a.constructor(a.length); for (let i = 0; i < a.length; i += n) { const f = a[i], t = a[i + 1], d = a[i + 2]; o[i] = s * (d + (dir ? 0 : X)); o[i + 1] = -(f - (dir ? 0 : F)); o[i + 2] = -t; if (n > 3) o[i + 3] = a[i + 3] * -s; } return o; };
  const [a, b, c] = POSES.map(({ d }) => ({ ...d, pos: mapa(d.pos, 3), nor: mapa(d.nor, 4, true), tan: mapa(d.tan, 4, true) }));
  // f,t,d → -y,-z,x conserva la orientación en la derecha; el espejo de la izquierda la invierte
  const g = geometria(a), v = (i) => new THREE.Vector3(a.pos[i * 3], a.pos[i * 3 + 1], a.pos[i * 3 + 2]), i0 = a.ind[0], cara = v(a.ind[1]).sub(v(i0)).cross(v(a.ind[2]).sub(v(i0))).dot(new THREE.Vector3(a.nor[i0 * 4], a.nor[i0 * 4 + 1], a.nor[i0 * 4 + 2]));
  if (cara < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i + 1]; q[i + 1] = q[i + 2]; q[i + 2] = t; } }
  g.setAttribute('aP1', new THREE.BufferAttribute(b.pos, 3)); g.setAttribute('aP2', new THREE.BufferAttribute(c.pos, 3)); g.setAttribute('aN2', new THREE.BufferAttribute(c.nor, 4, true)); g.setAttribute('aDedo', new THREE.Float32BufferAttribute(POSES[0].dedo, 1));
  const cierre = { value: new THREE.Vector3() }, ve = { value: 1 }, m = new THREE.Mesh(g, matInterior({ fija: true, declara: 'uniform float uVe;', tinta: DESHACE, atributos: 'attribute vec3 aP1, aP2; attribute vec4 aN2; attribute float aDedo; uniform vec3 uCierre;', propios: { uCierre: cierre, uVe: ve, uLuzFija: { value: new THREE.Vector4(1, 0.35, 0.5, 0.4) } },
    deforma: 'float t = aDedo < 0.5 ? 0.0 : aDedo < 1.5 ? uCierre.x : aDedo < 2.5 ? uCierre.y : uCierre.z; p = position * (1.0 - t) * (1.0 - 2.0 * t) + aP1 * 4.0 * t * (1.0 - t) + aP2 * t * (2.0 * t - 1.0); n = normalize(mix(normal, aN2.xyz, t));' }));
  m.userData.cierre = cierre.value; m.userData.ve = ve; m.userData.luz = m.material.uniforms.uLuzFija.value; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.3); m.name = derecha ? 'mano derecha' : 'mano izquierda'; return m;
}

const HUECO = [-0.012, -0.045, -0.004], PINZA = [-0.03, -0.082, -0.03]; // en el espacio de agarre de la mano derecha: el hueco del puño, y donde se juntan pulgar e índice
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sig = (L) => (L.fuente?.handedness === 'left' ? -1 : 1);
const j0 = new THREE.Vector3(), j1 = new THREE.Vector3(), antes = new THREE.Vector3(), ejes = [0, 1, 2].map(() => new THREE.Vector3()), base = new THREE.Matrix4();

export class Manos {
  constructor(renderer, rig) {
    this.rig = rig; this.van = []; /* las que se han quedado sin su fuente y aún se desvanecen */ this.guantes = [mano(false), mano(true)]; // se hacen una vez: cambiar de mandos a manos a media sesión no puede compilar nada
    // agarre: el espacio de la mano, venga del mando o de los dedos. aprieta: está cogiendo; pinza: sólo con pulgar e índice (el gatillo). empuje: lo que la aparta el vidrio que toca
    this.lados = [0, 1].map((i) => {
      const mando = renderer.xr.getControllerGrip(i), rayo = renderer.xr.getController(i), dedos = renderer.xr.getHand(i), palma = new THREE.Group(), L = { agarre: mando, mando, palma, dedos, rayo, fuente: null, malla: null, cogida: null, cosa: null, aprieta: false, pinza: false, abre: 0, empuje: new THREE.Vector3() }; rig.add(mando, rayo, dedos, palma);
      mando.addEventListener('connected', (e) => { this.quita(L); L.fuente = e.data; if (!e.data.gamepad && !e.data.hand) return; L.agarre = e.data.hand ? palma : mando; const g = this.guantes[+(e.data.handedness !== 'left')]; if (this.van.includes(g)) this.#fuera(g); L.malla = g.parent ? mano(e.data.handedness !== 'left') : g; L.malla.position.set(0, 0, 0); L.malla.quaternion.identity(); L.malla.scale.set(1, 1, 1); L.malla.visible = !e.data.hand; L.malla.userData.ve.value = e.data.hand ? 0 : 1; L.agarre.add(L.malla); });
      mando.addEventListener('disconnected', () => { if (L.fuente?.hand && L.malla?.visible) { L.malla.userData.pts = this.contactos(L, []); this.rig.attach(L.malla); this.van.push(L.malla); L.malla = null; } /* pts: para que su sombra se vaya con ella */ this.quita(L); }); return L;
    });
  }
  #fuera(m) { m.removeFromParent(); this.van = this.van.filter((x) => x !== m); if (!this.guantes.includes(m)) { m.geometry.dispose(); m.material.dispose(); } }
  quita(L) { if (L.malla) { this.#fuera(L.malla); L.malla = null; } L.fuente = null; L.aprieta = L.pinza = false; L.empuje.set(0, 0, 0); }
  hueco(L, v) { return v.set(HUECO[0] * sig(L), HUECO[1], HUECO[2]); }
  /** El hueco del puño y la punta de la pinza, en el mundo. No cuentan lo que el guante se haya apartado de la mano. */
  puño(L, v) { return L.agarre.localToWorld(this.hueco(L, v)); }
  punta(L, v) { return L.agarre.localToWorld(v.set(PINZA[0] * sig(L), PINZA[1], PINZA[2])); }
  /** Lo que puede tocar un vidrio: 19 bolitas de la mano, en el mundo, cada una con su radio y su dedo (5: la palma). */
  contactos(L, sal) {
    const P = poses(), c = L.malla.userData.cierre, s = sig(L); P[0].toca.forEach(([, r, dedo], i) => {
      const t = dedo === 5 ? 0 : dedo === 0 ? c.x : dedo === 1 ? c.y : c.z, k0 = (1 - t) * (1 - 2 * t), k1 = 4 * t * (1 - t), k2 = t * (2 * t - 1), a = P[0].toca[i][0], b = P[1].toca[i][0], d = P[2].toca[i][0], q = (n) => a[n] * k0 + b[n] * k1 + d[n] * k2;
      const o = (sal[i] ??= { v: new THREE.Vector3(), r, dedo }); L.agarre.localToWorld(o.v.set(s * (q(2) + X), F - q(0), -q(1)));
    }); sal.length = P[0].toca.length; return sal;
  }
  /** Mano sin mando: coloca la palma con los nudillos y la muñeca, y saca lo cerrado que está cada dedo. Devuelve los tres cierres, o null si no se la ve. */
  #sigue(L) {
    const J = L.dedos.joints, p = (n) => J[n]?.position, W = J.wrist, I = p('index-finger-phalanx-proximal'), M = p('middle-finger-phalanx-proximal'), Q = p('pinky-finger-phalanx-proximal'); if (!W?.visible || !I || !M || !Q) return null;
    const s = sig(L), [x, y, z] = ejes; y.subVectors(W.position, M).normalize(); z.subVectors(Q, I); z.addScaledVector(y, -z.dot(y)).normalize(); x.crossVectors(y, z); // dedos en -Y, pulgar en -Z
    base.makeBasis(x, y, z); L.palma.quaternion.setFromRotationMatrix(base); L.palma.position.copy(M).addScaledVector(x, -0.03 * s).addScaledVector(y, 0.021).addScaledVector(z, 0.009);
    const dobla = (...n) => { let a = 0; for (let i = 0; i < n.length - 2; i++) a += j0.subVectors(p(n[i + 1]), p(n[i])).angleTo(j1.subVectors(p(n[i + 2]), p(n[i + 1]))); return a; }, dedo = (n) => lim((dobla(`${n}-finger-metacarpal`, `${n}-finger-phalanx-proximal`, `${n}-finger-phalanx-intermediate`, `${n}-finger-phalanx-distal`, `${n}-finger-tip`) - 0.35) / 3.7);
    const c = [lim((dobla('thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip') - 0.25) / 1.3), dedo('index'), (dedo('middle') + dedo('ring') + dedo('pinky')) / 3], junta = p('thumb-tip').distanceTo(p('index-finger-tip')), puño = c[2] > (L.puñoCerrado ? 0.42 : 0.55);
    L.puñoCerrado = puño; L.pinza = !puño && junta < (L.pinza ? 0.038 : 0.02); L.aprieta = puño || L.pinza; return c;
  }
  lado(mano) { return this.lados.find((l) => l.fuente?.handedness === mano); }
  actualiza(dt) {
    const p = j0; for (const m of this.van) { const v = m.userData.ve; v.value -= dt / SE_VA; if (v.value <= 0) this.#fuera(m); }
    for (const L of this.lados) if (L.malla) {
      const c = L.malla.userData.cierre, k = 1 - Math.exp(-dt * 22); let meta;
      if (L.fuente?.hand) { // si se deja de ver la mano, el guante se queda donde estaba y se desvanece; si vuelve en otro sitio, aparece allí de nuevo
        const ve = L.malla.userData.ve; antes.copy(L.palma.position); meta = this.#sigue(L); if (meta && antes.distanceTo(L.palma.position) > 0.12 && ve.value < 1) ve.value = 0;
        ve.value = lim(ve.value + (meta ? dt / VIENE : -dt / SE_VA)); L.malla.visible = ve.value > 0; if (!meta) { L.aprieta = L.pinza = false; continue; }
      }
      else {
        const b = L.fuente?.gamepad?.buttons ?? [], gat = b[0]?.value ?? 0, agarra = b[1]?.value ?? 0, pulgar = [3, 4, 5, 6].some((i) => b[i]?.touched) ? 0.55 : 0.12, tope = L.aprieta ? 0.4 : 0.55;
        L.aprieta = agarra > tope || gat > tope; if (L.aprieta) { if (!L.cogida) L.pinza = gat > agarra; } else L.pinza = false;
        const a = L.abre * (1 - agarra); meta = [Math.max(pulgar, agarra * 0.9) * (1 - a), ((b[0]?.touched ? 0.3 : 0.12) + gat * 0.62) * (1 - L.abre * (1 - gat)), (0.3 + agarra * 0.62) * (1 - a)]; // en reposo, medio cerrada, como la mano que sujeta el mando; contra un vidrio, abierta
      }
      const t = L.cogida?.cierre; if (t) meta = meta.map((x, i) => (L.fuente?.hand ? Math.min(x, t[i]) : t[i])); c.x += (meta[0] - c.x) * k; c.y += (meta[1] - c.y) * k; c.z += (meta[2] - c.z) * k;
      // luz aproximada: más cielo cerca de la ventana norte, y menos en el fondo de la sala
      L.agarre.getWorldPosition(p); const v = Math.min(1, Math.max(0, (p.z + 1.7) / 3)); L.malla.userData.luz.set(1, 0.36, 0.72 - 0.42 * v, 0.42);
    }
  }
}
