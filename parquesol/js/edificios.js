// Los edificios de OpenStreetMap, levantados con su número de plantas. Las fachadas son inventadas: los datos no dicen cómo son.
// Todo va en un material: muros, cubiertas y balcones salen en una llamada por sector.
import * as THREE from 'three';
import { material } from './horas.js';
import { CAPA, CON_BALCON } from './texturas.js';

const lin = (c) => c.map((v) => Math.pow(v / 255, 2.2));
const TONOS = { ladrillo: [[156, 96, 78], [144, 84, 70], [168, 110, 86], [136, 88, 78]], ocre: [[200, 172, 136], [190, 154, 120], [206, 184, 152]], claro: [[228, 218, 198], [236, 230, 218], [218, 196, 172]], zigzag: [[226, 226, 208]], adosado: [[176, 116, 90], [190, 136, 106], [164, 104, 84]], publico: [[168, 108, 86], [182, 124, 98], [198, 178, 154]], nave: [[206, 212, 216]], moderno: [[222, 214, 200]], liso: [[214, 204, 188]], cubierta: [[196, 200, 202]] };
const ALTA = { ladrillo: ['ladrillo', 'bandas'], ocre: ['ladrillo', 'bandas', 'terraza'], claro: ['terraza', 'bandas'], zigzag: ['zigzag'], adosado: ['adosado'], publico: ['publico'], nave: ['nave'], moderno: ['moderno'], liso: ['liso'], cubierta: ['liso'] };
const MOD = 3.2;

class Trozo { // un sector en construcción
  constructor() { this.p = []; this.n = []; this.uv = []; this.d = []; this.t = []; this.i = []; }
  v(x, y, z, n, u, w, capa, alto, sem, t) { this.p.push(x, y, z); this.n.push(n[0] * 127, n[1] * 127, n[2] * 127); this.uv.push(u, w); this.d.push(capa, alto, sem); this.t.push(t[0] * 255, t[1] * 255, t[2] * 255); return this.p.length / 3 - 1; }
  /** Cara vertical de a (izquierda, vista de fuera) a b. */
  muro(a, b, y0, y1, n, u0, u1, w0, w1, capa, base, sem, t) { const g = (y) => [y - base[0], y - base[1]], [p, q] = g(y0), [r, s] = g(y1), k = this.v(a[0], y0, a[1], n, u0, w0, capa, p, sem, t); this.v(b[0], y0, b[1], n, u1, w0, capa, q, sem, t); this.v(b[0], y1, b[1], n, u1, w1, capa, s, sem, t); this.v(a[0], y1, a[1], n, u0, w1, capa, r, sem, t); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  cuad(P, n, alto, t) { const k = this.p.length / 3; for (const [x, y, z] of P) this.v(x, y, z, n, x / 12.8, z / 12.8, 0, alto, 0, t); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  malla(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.n), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('dato', new THREE.Float32BufferAttribute(this.d, 3)); g.setAttribute('tono', new THREE.BufferAttribute(Uint8Array.from(this.t), 3, true)); g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.renderOrder = 1; return m;
  }
}

export function edificios(B, R, tex) {
  const mat = material({
    uniforms: { tFach: { value: tex.fach }, tHueco: { value: tex.hueco } },
    vertexShader: 'attribute vec3 dato, tono; varying vec3 vP, vN, vDato, vTono; varying vec2 vUv; void main(){ vP = position; vN = normal; vUv = uv; vDato = dato; vTono = tono; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
uniform sampler2DArray tFach, tHueco; varying vec3 vP, vN, vDato, vTono; varying vec2 vUv;
void main() {
  float capa = floor(vDato.x + 0.5); vec3 N = normalize(vN), V = vP - cameraPosition; float d = length(V); V /= d; vec2 uv = vUv; vec2 h = vec2(0.0); float canto = 0.0; vec2 dx = dFdx(vUv), dy = dFdy(vUv);
  if (capa > 0.5 && capa < 10.5) {
    h = textureGrad(tHueco, vec3(uv, capa), dx, dy).rg;
    if (d < 45.0 && h.r > 0.5) { // el hueco se hunde de verdad en el muro: se nota con dos ojos
      vec3 T = vec3(N.z, 0.0, -N.x); vec2 e = vec2(dot(V, T), V.y) / max(-dot(V, N), 0.15) * 0.17 * smoothstep(45.0, 28.0, d) / vec2(12.8, 12.0), q = uv + e; vec2 h2 = textureGrad(tHueco, vec3(q, capa), dx, dy).rg; if (h2.r > 0.5) { uv = q; h = h2; } else canto = 1.0; }
  }
  vec4 f = textureGrad(tFach, vec3(uv, capa), dx, dy); vec3 c = f.rgb * mix(vec3(1.0), vTono, f.a); if (canto > 0.5) { c = vTono * 0.62; h.g = 0.0; } bool pared = abs(N.y) < 0.5;
  vec4 r1 = texture2D(tRuido, vec2(vP.x + vP.z, vP.y) * 0.02), r2 = texture2D(tRuido, pared ? vec2((vP.x + vP.z) * 0.13, vP.y * 0.012) : vP.xz * 0.21); c *= 0.9 + 0.2 * r1.b;
  if (pared) { c *= 0.72 + 0.28 * smoothstep(0.0, 1.3, vDato.y); c *= 1.0 - 0.17 * smoothstep(0.45, 0.8, r2.g) * smoothstep(0.35, 0.6, r1.b + 0.1) * (1.0 - h.g); } // chorretones y salpicaduras
  else if (capa < 0.5) c *= 0.72 + 0.3 * r2.g + 0.26 * texture2D(tRuido, vP.xz * 0.9).r;
  vec4 L = luzEn(vP, N); float nl = dot(N, uSol), da = nl > 0.0 ? soleado(vP, N, vDato.y, L) : 0.0;
  if (nl > 0.03 && canto < 0.5 && h.r > 0.5 && d < 220.0) { vec3 T = vec3(N.z, 0.0, -N.x); vec2 e = vec2(dot(uSol, T), uSol.y) / max(nl, 0.16) * 0.17; da *= smoothstep(0.3, 0.7, textureGrad(tHueco, vec3(uv + e / vec2(12.8, 12.0), capa), dx, dy).r); } // la mocheta y el dintel dan sombra dentro del hueco
  vec3 l = iluminaCon(c, vP, N, vDato.y, L, da);
  if (h.g > 0.02) { // vidrio: refleja el cielo; de noche, unas casas con luz y otras no
    vec2 hoja = floor(uv * vec2(8.0, 4.0)); vec3 r = normalize(reflect(V, N) + vec3(fract(hoja.x * 0.37 + hoja.y * 0.61) - 0.5, fract(hoja.x * 0.73 + hoja.y * 0.29) - 0.5, fract(hoja.x * 0.17 + hoja.y * 0.83) - 0.5) * 0.045); float fr = 0.13 + 0.75 * pow(1.0 - max(-dot(V, N), 0.0), 3.5); l = mix(l, entorno(vec3(r.x, max(r.y, -0.02), r.z)), clamp(fr, 0.0, 0.95) * h.g) + uSolCol * da * h.g * pow(max(dot(r, uSol), 0.0), 900.0) * 6.0; // cada hoja, un pelo torcida
    vec2 id = floor(vUv * 4.0); float a = fract(vDato.z * 0.37 + dot(id, vec2(0.7548, 0.5698)) + id.x * id.y * 0.317), k = step(capa > 9.5 ? 0.3 : 0.58, a); vec3 lz = mix(vec3(1.5, 0.86, 0.38), vec3(1.15, 1.05, 0.85), fract(a * 7.3)); l += lz * k * h.g * uVentana * (0.55 + 0.6 * fract(a * 13.7)); }
  gl_FragColor = vec4(acaba(l, vP), 1.0);
  #include <colorspace_fragment>
}` });
  const G = new THREE.Group(); G.name = 'edificios'; const muros = new Map(), balcones = new Map(), saca = (m, x, z, l) => { const k = Math.floor(x / l) + ',' + Math.floor(z / l); if (!m.has(k)) m.set(k, new Trozo()); return m.get(k); };
  for (const e of B.edificios) {
    const lee = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / 100, a[i + 1] / 100]); return o; }, P = lee(e.p), H = (e.i ?? []).map(lee), cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, T = saca(muros, cx, cz, 300);
    const alto = e.a / 100, techo = alto + e.h / 100, sue = e.s / 100, ele = e.m / 100, base = ele ? alto + ele : sue - 0.6, tj = lin(e.c).map((v) => v * 0.68), pal = TONOS[e.e], tono = lin(pal[e.id % pal.length]), op = ALTA[e.e], capa = CAPA[op[(e.id >> 2) % op.length]], ladr = [1, 2, 5, 6].includes(capa), ciega = ladr ? CAPA.ciego : capa === 7 ? 7 : 0, tiendas = new Set(e.t ?? []);
    if (e.e === 'cubierta') { // marquesinas y porches: una losa sobre postes
      const y = techo, t = 0.22; losa(T, P, H, y, [0, 1, 0], tj, e.h / 100); losa(T, P, H, y - t, [0, -1, 0], tj, e.h / 100 - t); P.forEach((a, k) => { const b = P[(k + 1) % P.length], n = fuera(a, b); T.muro(b, a, y - t, y, n, 0, 1, 0, 0.1, 0, [alto, alto], 0, tono); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1.5) poste(T, a[0] - n[0] * 0.4, a[1] - n[2] * 0.4, R.en(a[0], a[1]) - 0.2, y - t, tono); }); continue;
    }
    const n = Math.max(1, e.n), vivienda = ['ladrillo', 'ocre', 'claro', 'zigzag', 'liso'].includes(e.e), plBaja = ele ? 0 : vivienda && n > 1 ? Math.min(4.2, Math.max(3, e.h / 100 - (n - 1) * 3 - 0.5)) : 0, pretil = e.j || n < 3 ? 0 : 0.95;
    for (const [ani, L] of [P, ...H].entries()) L.forEach((a, k) => {
      const b = L[(k + 1) % L.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) return; const N = fuera(a, b), ba = [R.en(b[0], b[1]), R.en(a[0], a[1])], m = Math.round(l / MOD), sem = (e.id * 7 + k * 3 + ani * 31) % 997, sal = (e.id + k) % 4; let y = base;
      const ciego = m < 1 || l < 2, u1 = l / 12.8; if (!ele) { // cuesta abajo asoman plantas bajo la de entrada; lo que sobra, zócalo
        const hueco = alto + 0.35 - Math.max(...ba), k = ciego ? 0 : Math.floor((hueco + 0.5) / 3), z = alto + 0.35 - k * 3; T.muro(b, a, base, z, N, 0, u1, 0, (z - base) / 12, CAPA.zocalo, ba, sem, [0.33, 0.305, 0.27]);
        for (let q = 0; q < k; q++) { const f = (e.id + q) % 4, bajo = q === 0 && vivienda; T.muro(b, a, z + q * 3, z + q * 3 + 3, N, sal / 4, (sal + m) / 4, f / 4 + 0.001, (f + 1) / 4 - 0.002, bajo ? CAPA.bajo : capa, ba, sem + q, tono); } y = alto + 0.35; }
      if (plBaja) { const s = tiendas.has(k) && ani === 0, q = ciego ? ciega : s ? CAPA.tienda : CAPA.bajo, f = (e.id + k * (s ? 1 : 2)) % 4; if (ciego) T.muro(b, a, y, alto + plBaja, N, 0, u1, 0, plBaja / 12, q, ba, sem, tono); else T.muro(b, a, y, alto + plBaja, N, sal / 4, (sal + m) / 4, f / 4 + 0.001, (f + 1) / 4 - 0.002, q, ba, sem, tono); y = alto + plBaja; }
      const pl = Math.max(1, plBaja ? n - 1 : n), arriba = techo, w0 = plBaja || ele ? 0 : (0.35 / 12); if (ciego) T.muro(b, a, y, arriba, N, 0, u1, 0, (arriba - y) / 12, ciega, ba, sem, tono); else T.muro(b, a, y, arriba, N, sal / 4, (sal + m) / 4, w0, pl / 4, capa, ba, sem, tono);
      if (pretil) { T.muro(b, a, arriba, arriba + pretil, N, 0, u1, 0, pretil / 12, ciega, ba, sem, tono); T.muro(a, b, arriba, arriba + pretil, N.map((v) => -v), 0, u1, 0, pretil / 12, ciega, ba, sem, tono); }
      const col = CON_BALCON[capa]; if (!ciego && col !== undefined && vivienda && l > 5) { // balcones de verdad delante de sus puertas
        const an = l / m, hp = (arriba - y) / pl, ux = (a[0] - b[0]) / l, uz = (a[1] - b[1]) / l, D = saca(balcones, cx, cz, 100);
        for (let q = 0; q < m; q++) if ((q + sal) % 4 === col && (q > 0 || m < 3) && (q < m - 1 || m < 3)) { const c = (q + 0.5) * an, w = Math.min(an * 0.98, 3.1) / 2, s = 1.05; for (let f = 0; f < pl; f++) balcon(D, b[0] + ux * c, b[1] + uz * c, y + f * hp, ux, uz, N, w, s, y + f * hp - ba[0], capa === 4 ? [0.33, 0.5, 0.4] : capa === 3 ? [0.62, 0.6, 0.56] : tono); }
      }
    });
    if (e.j) { for (let i = 0; i < e.j.length; i += 9) { const V = [0, 3, 6].map((q) => [e.j[i + q] / 100, techo + e.j[i + q + 2] / 100, e.j[i + q + 1] / 100]), u = V[1].map((v, q) => v - V[0][q]), w = V[2].map((v, q) => v - V[0][q]), nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...nn) || 1, k = T.p.length / 3, g = Math.hypot(nn[0], nn[2]) / l, [px, pz] = g > 0.02 ? [nn[0] / l / g, nn[2] / l / g] : [1, 0]; for (const v of V) T.v(...v, nn.map((x) => x / l), (v[0] * -pz + v[2] * px) / 7.5, -(v[0] * px + v[2] * pz) / 9, CAPA.teja, v[1] - alto, 0, tj); T.i.push(k, k + 1, k + 2); } }
    else { losa(T, P, H, techo, [0, 1, 0], tj, e.h / 100); if (n > 4 && !ele) caseta(T, cx, cz, P, techo, e.h / 100, tono); }
    if (ele) losa(T, P, H, base, [0, -1, 0], tono, ele);
  }
  for (const t of muros.values()) G.add(t.malla(mat)); const B2 = []; for (const [k, t] of balcones) { const m = t.malla(mat), c = m.geometry.boundingSphere.center; m.visible = false; m.userData.balcon = true; m.renderOrder = 0; m.name = 'balcones ' + k; G.add(m); B2.push({ m, x: c.x, z: c.z, r: m.geometry.boundingSphere.radius }); }
  return { grupo: G, cerca(x, z, gigante) { for (const b of B2) b.m.visible = !gigante && Math.hypot(b.x - x, b.z - z) - Math.min(b.r, 60) < 75; }, tris: [...muros.values(), ...balcones.values()].reduce((s, t) => s + t.i.length / 3, 0) };
}
const fuera = (a, b) => { const x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; };
function losa(T, P, H, y, n, t, alto) {
  const c = P.map((p) => new THREE.Vector2(...p)), h = H.map((q) => q.map((p) => new THREE.Vector2(...p))), F = THREE.ShapeUtils.triangulateShape(c, h), V = [...P, ...H.flat()], k = T.p.length / 3; for (const [x, z] of V) T.v(x, y, z, n, x / 12.8, z / 12.8, 0, alto, 0, t);
  for (const [p, q, r] of F) { const s = (V[q][0] - V[p][0]) * (V[r][1] - V[p][1]) - (V[q][1] - V[p][1]) * (V[r][0] - V[p][0]); if ((s > 0) === (n[1] > 0)) T.i.push(k + p, k + r, k + q); else T.i.push(k + p, k + q, k + r); }
}
function poste(T, x, z, y0, y1, t) { const r = 0.07; for (const [a, b] of [[[-r, -r], [r, -r]], [[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]]]) T.muro([x + b[0], z + b[1]], [x + a[0], z + a[1]], y0, y1, fuera(a, b), 0, 0.1, 0, 0.3, 0, [y0, y0], 0, t); }
function caseta(T, x, z, P, y, alto, t) { // la del ascensor, si cae dentro del contorno
  let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; if (!d || P.some((p) => Math.hypot(p[0] - x, p[1] - z) < 3.4)) return;
  const L = [[x - 2, z - 1.6], [x + 2, z - 1.6], [x + 2, z + 1.6], [x - 2, z + 1.6]], g = y - alto; L.forEach((a, k) => { const b = L[(k + 1) % 4]; T.muro(b, a, y, y + 2.6, fuera(a, b), 0, 0.3, 0, 0.2, CAPA.ciego, [g, g], 0, t); }); T.cuad([[L[0][0], y + 2.6, L[0][1]], [L[3][0], y + 2.6, L[3][1]], [L[2][0], y + 2.6, L[2][1]], [L[1][0], y + 2.6, L[1][1]]], [0, 1, 0], alto + 2.6, [0.4, 0.38, 0.35]);
}
function balcon(T, x, z, y, ux, uz, N, w, s, alto, t) { // u: a lo largo de la fachada, de izquierda a derecha visto de fuera
  const Q = (a, b, h) => [x + ux * a + N[0] * b, y + h, z + uz * a + N[2] * b], A = 1, g = 0.09, ld = [ux, 0, uz], li = [-ux, 0, -uz], NI = [-N[0], 0, -N[2]], c = t.map((v) => v * 0.95), e = [0.62, 0.59, 0.54]; // antepecho, con su cara de dentro
  T.cuad([Q(-w, s, -0.16), Q(w, s, -0.16), Q(w, s, A), Q(-w, s, A)], N, alto + 0.4, c); T.cuad([Q(w, s, -0.16), Q(w, 0, -0.16), Q(w, 0, A), Q(w, s, A)], ld, alto + 0.4, c); T.cuad([Q(-w, 0, -0.16), Q(-w, s, -0.16), Q(-w, s, A), Q(-w, 0, A)], li, alto + 0.4, c);
  T.cuad([Q(-w, 0, -0.16), Q(w, 0, -0.16), Q(w, s, -0.16), Q(-w, s, -0.16)], [0, -1, 0], alto, e); T.cuad([Q(-w, s, 0.02), Q(w, s, 0.02), Q(w, 0, 0.02), Q(-w, 0, 0.02)], [0, 1, 0], alto, e); T.cuad([Q(-w, s, A), Q(w, s, A), Q(w, s - g, A), Q(-w, s - g, A)], [0, 1, 0], alto + 1, e); T.cuad([Q(w, s - g, 0), Q(-w, s - g, 0), Q(-w, s - g, A), Q(w, s - g, A)], NI, alto + 0.5, c);
}
