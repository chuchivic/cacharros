// Lo que hay al otro lado del cristal además del mar: la roca con sus peñas, el muro de la torre y el haz.
import * as THREE from 'three';
import { Malla, fbm3, ruido3 } from './geometria.js';
import { CIELO, SALIDA } from './glsl.js';
import { material } from './mundo.js';
import { geometria } from './interior.js';
import { GLSL_OLAS, GLSL_ESPUMA, uOla, radioRoca, R0, PENAS } from './mar.js';
import { SALA, MUROS, VENTANAS, LINTERNA } from './sala.js';
import { ROCA, SILLAR } from './texturas.js';
import { trocea, prisma } from './vista.js';
const MAR = SALA.mar, CIMA = 4.4;

function altura(x, z) { // terreno sobre el nivel medio del mar
  const r = Math.hypot(x, z), R = radioRoca(Math.atan2(z, x)), q = r / R; let h = q < 1 ? CIMA * Math.pow(1 - Math.min(1, Math.max(0, (q - 0.28) / 0.72)), 0.85) : -(q - 1) * R * 0.75;
  const f = Math.min(1, Math.max(0, (q - 0.26) * 5)), gri = 1 - Math.abs(2 * fbm3(x * 0.22, 1.7, z * 0.22, 4) - 1); h += f * ((gri - 0.62) * 4.2 + (fbm3(x * 0.8, 4, z * 0.8, 3) - 0.5) * 1.5);
  const paso = 0.85, e = h / paso + 0.35 * ruido3(x * 0.3, 2, z * 0.3), b = Math.floor(e), t = e - b; return h * 0.45 + 0.55 * (b + Math.min(1, t * t * 3)) * paso - 0.15; // bancos de roca
}
const FALDA = -8; // el borde de cada roca baja hasta aquí: en el seno de una ola grande, el mar no puede quedar por debajo de ella
export function roca() {
  const m = new Malla('roca', 5);
  const disco = (nr, na, fn, rm, plano = false) => { const ids = []; for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) { const a = 2 * Math.PI * j / na, p = fn(i / nr, a), e = 0.12, H = (x, z) => p.h(x, z), n = [H(p.x - e, p.z) - H(p.x + e, p.z), 2 * e, H(p.x, p.z - e) - H(p.x, p.z + e)], l = Math.hypot(...n); const y = i < nr ? H(p.x, p.z) : FALDA, hu = (H(p.x + 1, p.z) + H(p.x - 1, p.z) + H(p.x, p.z + 1) + H(p.x, p.z - 1)) / 4 - H(p.x, p.z); ids.push(m.v([p.x, MAR + y, p.z], n.map((k) => k / l), [-Math.sin(a), 0, Math.cos(a)], -1, plano ? p.x + y * 0.7 : a * rm, plano ? p.z - y * 0.7 : (i / nr) * rm * 1.7 - y, Math.max(0.35, Math.min(1.5, 1 - hu * 0.9)))); } for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const k = i * (na + 1) + j; m.cuad(ids[k], ids[k + 1], ids[k + na + 2], ids[k + na + 1]); } };
  m.capa = 0; disco(38, 120, (u, a) => { const r = 2 + (radioRoca(a) * 1.28 - 2) * Math.pow(u, 0.9); return { x: Math.cos(a) * r, z: Math.sin(a) * r, h: altura }; }, R0 * 0.8); const disco_ = m.vertices;
  PENAS.forEach(([cx, cz, R, H], q) => { const h = (x, z) => { const d = Math.hypot(x - cx, z - cz) / R; return H * (1 - Math.pow(d, 1.7) * 1.25) + (fbm3(x * 0.5, q * 5, z * 0.5, 4) - 0.5) * 3; }; disco(12, 36, (u, a) => ({ x: cx + Math.cos(a) * R * 1.35 * u, z: cz + Math.sin(a) * R * 1.35 * u, h }), R, true); });
  const d = m.datos(); for (let i = 0; i < d.uv.length; i++) d.uv[i] *= 2 / 5; d.col.forEach((_, i) => { if (i % 4 === 3) d.col[i] = ROCA; }); d.disco = disco_; const I = d.ind, X = (i, k) => d.pos[i * 3 + k]; d.vueltas = 0;
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]]; if ((X(b, 2) - X(a, 2)) * (X(c, 0) - X(a, 0)) - (X(b, 0) - X(a, 0)) * (X(c, 2) - X(a, 2)) < 0) { I[i + 1] = c; I[i + 2] = b; d.vueltas++; } } // es un relieve: todas las caras miran hacia arriba. `Malla.tri` las orienta con la normal suave y, donde la roca se quiebra, dejaba agujeros
  return d;
}
export function torre() {
  const m = new Malla('torre', 6), G = SALA.muro, ext = G * Math.tan(Math.PI / 8), P = (k, u, y, f) => [k.p[0] + k.U[0] * u - k.n[0] * f, y, k.p[2] + k.U[2] * u - k.n[2] * f];
  for (const k of MUROS) {
    const O = k.n.map((x) => -x), hu = VENTANAS.filter((w) => w.muro === k.nombre).map((w) => [k.l + ext - w.u[1], w.v[0] + 0.3, k.l + ext - w.u[0], w.v[1] + 0.3]);
    m.pano(P(k, k.l + ext, -0.3, G), k.U.map((x) => -x), [0, 1, 0], k.l + 2 * ext, 3.4, { seg: 0.6, huecos: hu });
    // cuerpo que se ensancha hasta la roca
    const alto = 9.2, abre = (v) => 1.15 * v * v; m.tela(6, 24, (u, v) => { const f = G + abre(v), e = f * Math.tan(Math.PI / 8); return P(k, -e + u * (k.l + 2 * e), -0.3 - alto * v, f); }, { ancho: k.l + 0.6, alto, inv: false, brillo: (u, v) => 1 - 0.35 * v });
    // cordón de piedra bajo las ventanas
    m.tela(2, 6, (u, v) => { const a = Math.PI * (v - 0.5), f = G - 0.01 + 0.07 * Math.cos(a), e = f * Math.tan(Math.PI / 8); return P(k, -e + u * (k.l + 2 * e), -0.32 + 0.07 * Math.sin(a), f); }, { ancho: k.l, alto: 0.2, inv: true });
  }
  const d = m.datos(); d.col.forEach((_, i) => { if (i % 4 === 3) d.col[i] = SILLAR; }); return d;
}
/** Roca y torre: los mismos vértices y el mismo material, en trozos que sólo se dibujan si se ven. */
export function piedra() {
  const a = roca(), b = torre(), une = (k, T) => { const r = new T(a[k].length + b[k].length); r.set(a[k]); r.set(b[k], a[k].length); return r; }, ind = new Uint32Array(a.ind.length + b.ind.length); ind.set(a.ind); b.ind.forEach((x, i) => { ind[a.ind.length + i] = x + a.n; });
  const g = geometria({ n: a.n + b.n, pos: une('pos', Float32Array), nor: une('nor', Int8Array), tan: une('tan', Int8Array), uv: une('uv', Float32Array), col: une('col', Uint8Array), ind });
  const mat = material({
    vertexShader: `attribute vec4 aTan, aCol; varying vec3 vP, vN, vT, vB; varying vec2 vUv; varying float vA, vCapa, vMar, vSube, vJ, vR; varying vec2 vG, vS; ${GLSL_OLAS}
    void main(){ vP = position; vN = normal; vT = aTan.xyz; vB = cross(vN, vT) * sign(aTan.w); vUv = uv; vA = aCol.r * aCol.r * 2.0; vCapa = floor(aCol.a * 255.0 + 0.5); vec2 g = position.xz; float paso = max(0.5, length(g) * 0.036); vec3 o = aguaEn(g, paso, vS, vJ, vR); vG = g - o.xz; o = aguaEn(vG, paso, vS, vJ, vR); vMar = ${MAR.toFixed(2)} + o.y; /* el agua que hay aquí ha venido de vG */ vSube = uSubida * barlovento(position.xz) * 5.5; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float; precision highp sampler2DArray; uniform sampler2DArray tA, tB; uniform sampler2D tAgua; varying vec3 vP, vN, vT, vB; varying vec2 vUv; varying float vA, vCapa, vMar, vSube, vJ, vR; varying vec2 vG, vS; ${CIELO} ${SALIDA} ${GLSL_ESPUMA}
    void main(){
      vec3 V = cameraPosition - vP; float dist = length(V); V /= dist; float capa = floor(vCapa + 0.5); vec4 a = texture(tA, vec3(vUv, capa)), b = texture(tB, vec3(vUv, capa)); vec2 n = b.xy * 2.0 - 1.0; vec3 lisa = normalize(vN); if (capa < 9.5) { vec3 plana = normalize(cross(dFdx(vP), dFdy(vP))); plana *= sign(dot(plana, V)); lisa = normalize(mix(lisa, plana, 0.72)); } // roca partida, no tela. Lo que se ve mira siempre a quien mira: orientada con la normal suave, alguna cara salía del revés y se encendía entera
      vec3 N = normalize(lisa + vT * n.x + vB * n.y);
      vec3 alb = a.rgb * a.rgb; float moj = 1.0 - smoothstep(${(MAR + 2.5).toFixed(2)}, ${(MAR + 6.5).toFixed(2)}, vP.y + 1.5 * n.x); alb *= mix(1.0, 0.42, moj);
      vec3 luz = mix(uHorizonte, uClaro, 0.3) * (1.0 + uDestello); float cara = 0.62 + 0.38 * N.y + 0.32 * dot(N.xz, uOcaso); vec3 col = alb * luz * cara * vA * 1.7;
      vec3 R = reflect(-V, N); R.y = max(R.y, 0.0); float F = 0.03 + 0.6 * pow(1.0 - max(dot(N, V), 0.0), 5.0); col += cieloLiso(normalize(R + vec3(0.0, 0.02, 0.0))) * F * (0.25 + 0.75 * moj) * vA;
      // agua que escurre: blanca justo encima de la ola
      float sobre = vP.y - vMar; float hil = texture2D(tAgua, vec2(vUv.x * 1.3, vUv.y * 0.9 - uT * 0.05)).b; float esp = (1.0 - smoothstep(-0.3, 2.2 + vSube, sobre)) * smoothstep(0.5, 0.9, hil + 0.24 * (1.0 - smoothstep(-0.4, 0.9 + vSube * 0.8, sobre))) * step(capa, 9.5); col = mix(col, luz * (1.1 + 0.5 * N.y), esp * 0.85);
      // y en la línea del agua, la misma espuma que lleva el mar en ese punto, que se deshace roca arriba: no se ve dónde se cortan las dos mallas
      if (sobre < 1.5 && capa < 9.5) { vec4 a, b, e; aguas(vG, a, b, e); vec2 riz, est; float man, red, cerca = exp(-dist / 130.0); vec3 Na = rizo(vS, a, b, e, cerca, riz); float es = espumaDe(vG, vJ, vMar - ${MAR.toFixed(2)}, vR, cerca, a, e, est, man, red); es *= 1.0 - smoothstep(0.0, 0.25 + 1.2 * smoothstep(0.25, 0.85, red), sobre); col = conEspuma(col, luz, es, Na, a, e, man); }
      col = mix(col, bruma(normalize(-V.xz + 1e-4)), niebla(dist)); gl_FragColor = vec4(salida(col), 1.0); }`,
  }, { uOla });
  // trozos: ocho gajos de roca, las cuatro peñas, la torre por encima del suelo de la sala (sólo la ve quien se asoma) y su pie
  const PIE = 13, pena = (a.n - a.disco) / PENAS.length, anillo = [[-0.2, SALA.muro + 0.07], [-9.6, SALA.muro + 1.16]].flatMap(([y, f]) => MUROS.flatMap((k) => { const e = f * Math.tan(Math.PI / 8); return [-e, k.l + e].flatMap((u) => [k.p[0] + k.U[0] * u - k.n[0] * f, y, k.p[2] + k.U[2] * u - k.n[2] * f]); }));
  return trocea(g, mat, (x, y, z, i) => (i >= a.n ? (y > -0.2 ? 12 : PIE) : i >= a.disco ? 8 + Math.floor((i - a.disco) / pena) : Math.floor(((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * 8)), (puntos, k) => (k === PIE ? { puntos: new Float32Array(anillo) } : k === 12 ? { puntos, asomado: true } : prisma(puntos)), { orden: 8, nombre: 'piedra' });
}

/** Dos haces opuestos. Conos abiertos que suman luz; los bordes se deshacen y la bruma los rompe. */
export function haz() {
  const L = 330, na = 20, nl = 24, pos = [], nor = [], ind = [], r = (u) => 0.42 + 0.034 * L * u;
  for (const s of [1, -1]) { const o = pos.length / 3; for (let i = 0; i <= nl; i++) for (let j = 0; j <= na; j++) { const u = Math.pow(i / nl, 1.8), a = 2 * Math.PI * j / na; pos.push(s * (1.2 + L * u), Math.sin(a) * r(u), Math.cos(a) * r(u)); nor.push(0, Math.sin(a), Math.cos(a)); } for (let i = 0; i < nl; i++) for (let j = 0; j < na; j++) { const k = o + i * (na + 1) + j; ind.push(k, k + 1, k + na + 2, k, k + na + 2, k + na + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ind);
  const m = new THREE.Mesh(g, material({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'varying vec3 vP, vN; varying float vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; vL = abs(position.x); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; uniform vec3 uHazC; varying vec3 vP, vN; varying float vL; ${CIELO}
    void main(){ vec3 V = normalize(cameraPosition - vP); float c = abs(dot(normalize(vN), V)); float b = texture2D(tRuido, vec2(vL * 0.011 - uT * 0.02, vP.y * 0.03 + uT * 0.013)).r * 0.75 + texture2D(tRuido, vP.xz * 0.03 + uT * 0.03).g * 0.5;
      float i = c * c * (0.35 + 0.9 * b) * exp(-vL * 0.0105) * smoothstep(1.2, 5.0, vL); vec3 col = uHazC * i * 0.17; gl_FragColor = vec4(col, 0.0); }`,
  })); m.position.y = LINTERNA; m.renderOrder = 30; m.frustumCulled = false; m.name = 'haz'; return m;
}
