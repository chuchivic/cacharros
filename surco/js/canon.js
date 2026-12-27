// El surco por fuera: el cañón propio, los vecinos, la cara del disco y su etiqueta.
// Nada se mueve de verdad: la persona está siempre en z = 0 y lo que avanza es el metro del surco (uS) que lee cada fila de la malla.
// Las filas van clavadas a metros enteros del surco; si no, el relieve herviría al pasar.
import * as THREE from 'three';
import { material, U, SOL, hacia } from './mundo.js'; import { Relieve, MUESTRAS, ONDA } from './relieve.js'; import { CALLE } from './surco.js'; import { acota } from './util.js';

export const RADIO = 2600, VISTA = 800, COLA = 60; // m: curva del disco, hasta dónde hay cañón por delante y por detrás
export const P = { tRel: { value: null }, tOnda: { value: null }, uBorde: { value: 150 }, uRaya: { value: new THREE.Vector3(1e9, 1, 0) } }; // uRaya: metro donde empieza el arañazo, metros que dura y cuánto ha llevado ya de lado a la persona

/** La sección del surco, igual que en js/surco.js. d: metros por delante; q: 0 fondo, 1 borde; y: 0 centro del fondo, 1 pared, de 1 a 2 la cara del disco. */
export const GLSL_SURCO = /* glsl */`
uniform sampler2D tRel; uniform float uS, uSr, uX; uniform vec3 uRaya;
vec4 rel(int fila, float s){ float k = s * 2.0, i = floor(k); int a = int(mod(i, ${MUESTRAS}.0)), b = int(mod(i + 1.0, ${MUESTRAS}.0)); return mix(texelFetch(tRel, ivec2(a, fila), 0), texelFetch(tRel, ivec2(b, fila), 0), k - i); }
float ancho(float h){ return h < 1.2 ? 0.45 + 0.55 * h : 1.11 + 0.95 * (h - 1.2); }
float bulto(float h){ return 2.1 * smoothstep(1.0, 4.4, h); }
float eje(float s){ return 2.6 * sin(s / 70.0) + 1.4 * sin(s / 31.0 + 1.0); }
float cruza(float s){ return 0.5 - 0.5 * cos(3.14159265 * clamp((s - uRaya.x) / uRaya.y, 0.0, 1.0)); }
float desvio(float d){ return (eje(uSr + d) - uX + uRaya.z) * (1.0 - smoothstep(350.0, 700.0, abs(d))) - (${RADIO}.0 - sqrt(max(${RADIO * RADIO}.0 - d * d, 0.0))); }
// calle: metros de lado y metros de adelanto del relieve. En la raya el fondo queda por encima del disco (alza) y la cara se encoge a una rebaba.
float suelo(float f){
#ifdef VARIOS
  return min(f, -0.3);
#else
  return f;
#endif
}
vec3 enSurco(float d, float q, float y, float lado, vec2 calle){ vec4 r = rel(0, uS + d + calle.y); float f = suelo(r.x), prof = max(-f, 0.3), alza = f + prof, h = q * prof, e = lado < 0.0 ? r.y : r.z, x = (ancho(h) - bulto(h) * e) * min(y, 1.0); if (y > 1.0) { x = mix(x, mix(${CALLE / 2}.0, x + 0.55, smoothstep(0.0, 0.22, alza)), y - 1.0); h = prof - alza * (y - 1.0); } return vec3(lado * x + calle.x + desvio(d), f + h, -d); }
/* el surco propio, que es el que se sale por la raya */ vec3 enMio(float d, float q, float y, float lado){ return enSurco(d, q, y, lado, vec2(-${CALLE}.0 * cruza(uSr + d) - uRaya.z, 0.0)); }
`;
/** El vinilo: negro, brillante y con la luz estirada a través de los surcos, que es lo que hace el abanico de luz de los discos. */
const GLSL_VINILO = /* glsl */`
vec3 vinilo(vec3 p, vec3 n, vec3 T, float hondo, float borroso){
  vec3 v = normalize(p - cameraPosition), r = reflect(v, n); float nv = max(-dot(v, n), 0.0), f = 0.075 + 0.80 * pow(1.0 - nv, 5.0); vec3 env = sala(normalize(vec3(r.x, abs(r.y) + 0.02, r.z)), borroso) * smoothstep(-0.25, 0.25, r.y) * mix(0.35, 1.0, hondo);
  vec3 H = normalize(uSol - v); float th = dot(H, T), nh = max(dot(H, n), 0.0), ab = exp(-th * th * 60.0) * pow(nh, 5.0), pu = pow(nh, 220.0); return vec3(0.010, 0.008, 0.009) + env * f + SOLC * (ab * 0.085 + pu * 0.8) * mix(0.25, 1.0, hondo) * smoothstep(-0.05, 0.25, dot(n, uSol));
}`;

const COLUMNAS = [[0, 0], [0, 1], [0.06, 1], [0.13, 1], [0.21, 1], [0.3, 1], [0.4, 1], [0.52, 1], [0.65, 1], [0.78, 1], [0.9, 1], [1, 1], [1, 1.05], [1, 1.5], [1, 2]], POCAS = [[0, 0], [0.1, 1], [0.35, 1], [0.7, 1], [1, 1], [1, 1.08], [1, 2]];
/** Tira de filas cada `paso` metros. Cada vértice lleva (metros por delante, q, ±y). */
function tira(desde, hasta, paso, col) {
  const L = [...col.slice(1).reverse().map(([q, y]) => [q, -y]), ...col], n = Math.round((hasta - desde) / paso) + 1, m = L.length, p = new Float32Array(n * m * 3), ix = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { p.set([desde + i * paso, L[j][0], L[j][1]], (i * m + j) * 3); if (i && j) { const a = (i - 1) * m + j - 1, b = a + 1, c = a + m, d = c + 1; ix.push(a, b, d, a, d, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
const surcoMat = (paso, varios) => material({ propios: { ...P, uPaso: { value: paso } }, defines: varios ? { VARIOS: 1 } : {},
  vert: /* glsl */`${GLSL_SURCO} uniform float uPaso; varying vec3 vN, vW; varying vec4 vA, vB;
    #ifdef VARIOS
      attribute vec3 aCalle; // qué surco es, contando desde el del principio, y el adelanto de su relieve antes y después del arañazo
      #define EN(d, q, y, l) enSurco(d, q, y, l, calle)
    #else
      #define EN(d, q, y, l) enMio(d, q, y, l)
    #endif
    void main(){
      float d = position.x - mod(uS, uPaso), q = position.y, y = abs(position.z), lado = position.z < 0.0 ? -1.0 : 1.0, e = uPaso * 0.5; vec2 calle = vec2(0.0);
      #ifdef VARIOS // el surco que se deja sólo se ve desde la raya, y al que se llega, sólo hasta ella: el resto es el propio. Junto a la raya los dos llevan su mismo relieve, para que empalmen
        float ini = uRaya.x - uSr, fin = ini + uRaya.y, k = aCalle.x, dos = step(-1.5, k) * step(k, 0.5); if (k == 0.0) d = max(d, ini); if (k == -1.0) d = min(d, fin); calle = vec2(k * ${CALLE}.0 - uRaya.z, mix(aCalle.y, aCalle.z, cruza(uSr + d)) * (1.0 - dos * smoothstep(ini - 150.0, ini - 10.0, d) * smoothstep(fin + 150.0, fin + 10.0, d)));
      #endif
      vec3 p = EN(d, q, y, lado);
      vec3 ds = EN(d + e, q, y, lado) - EN(d - e, q, y, lado), dq = y > 1.0 ? vec3(lado, 0.0, 0.0) : y < 0.5 ? vec3(lado, 0.0, 0.0) : EN(d, min(q + 0.03, 1.0), 1.0, lado) - EN(d, max(q - 0.03, 0.0), 1.0, lado);
      vN = normalize(cross(dq, ds)) * lado; if (vN.y < 0.0) vN = -vN; vec4 r = rel(0, uS + d + calle.y), r1 = rel(1, uS + d + calle.y); vW = p; vA = vec4(uS + d + calle.y, p.y - suelo(r.x), y, lado);
      #ifdef VARIOS
        p.y -= 0.02; // lo justo para que la raya y la cara propia queden encima
      #endif
      vB = vec4(lado < 0.0 ? r.y : r.z, r.w, r1.y, r1.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  frag: /* glsl */`uniform sampler2D tOnda; varying vec3 vN, vW; varying vec4 vA, vB; ${GLSL_VINILO}
    void main(){
      vec3 n = normalize(vN), T = vec3(0.0, 0.0, -1.0), B = normalize(cross(T, n)); float s = vA.x, h = vA.y, y = vA.z, lado = vA.w, dist = -vW.z, pared = smoothstep(0.75, 1.0, y) * smoothstep(1.02, 1.0, y), prof = max(h - vW.y, 0.5), hondo = clamp(h / prof, 0.0, 1.0);
      // rayas a lo largo: no parpadean nunca, porque no cambian al avanzar
      vec2 u = vec2(s / 512.0, pared > 0.5 ? h * 0.23 + lado * 0.31 : (vW.x * 0.05)); float ra = texture2D(tRuido, u * vec2(1.0, 1.0)).r + 0.6 * texture2D(tRuido, u * vec2(2.0, 3.7)).g - 0.8; n = normalize(n + B * ra * 0.42);
      // la onda de la canción, grabada en la pared: a toda velocidad es un borrón, y al frenar aparece
      float cerca = smoothstep(46.0, 12.0, abs(dist)) * pared * smoothstep(0.15, 0.9, h);
      #ifndef VARIOS
        if (cerca > 0.01) { float nit = nitido(0.5), a = s / 256.0, g = 0.35 / 256.0; vec4 o1 = textureLod(tOnda, vec2(a + g, 0.5), 0.0), o0 = textureLod(tOnda, vec2(a - g, 0.5), 0.0); float o = lado < 0.0 ? o1.r - o0.r : o1.g - o0.g; n = normalize(n + T * o * 2.6 * cerca * nit * (1.0 - smoothstep(0.12, 0.45, fwidth(s)))); }
      #endif
      vec3 c = vinilo(vW, n, T, hondo, 1.5);
      // la cresta deja pasar algo de luz
      float cresta = vB.z * vB.z * smoothstep(0.2, 0.9, hondo) * pared, canto = smoothstep(0.80, 1.0, hondo) * pared; c += vec3(1.0, 0.20, 0.05) * (0.12 * vB.x * vB.x * hondo * pared + 0.55 * cresta) + vec3(1.0, 0.42, 0.14) * canto * (0.10 + 0.80 * vB.z); c += vec3(1.0, 0.75, 0.45) * vB.w * 0.35; // la raya del surco final, la que hace clic
      #ifndef VARIOS // la raya: vinilo recién arrancado, claro y con hebras
        float raya = smoothstep(-0.07, 0.03, vW.y - h); if (raya > 0.0) { float he = texture2D(tRuido, vec2(s / 256.0, h * 2.3 + lado * 0.37)).r, filo = smoothstep(0.17, 0.33, h) * smoothstep(1.7, 1.0, y); c = mix(c, vec3(0.40, 0.38, 0.40) * (AMB + SOLC * 0.42 * max(dot(n, uSol), 0.0)) * (0.25 + 1.1 * smoothstep(0.35, 0.65, he) + 0.9 * filo), raya * smoothstep(2.0, 1.25, y) * (0.45 + 0.5 * filo)); }
      #endif
      // polvo: manchas grandes, y la gravilla fina de los platillos
      float m = texture2D(tRuido, vec2(s / 64.0, h * 0.09 + vW.x * 0.02 * (1.0 - pared) + lado * 0.2)).g, m2 = texture2D(tRuido, vec2(s / 8.0, h * 0.5 + vW.x * 0.11 * (1.0 - pared))).b; float po = smoothstep(0.56, 0.78, m) * mix(0.5, smoothstep(0.42, 0.66, m2), nitido(1.2)) * mix(0.4, 1.0, nitido(9.0)) + 0.35 * vB.y * smoothstep(0.5, 0.75, m2) * nitido(2.0);
      c = mix(c, vec3(0.34, 0.29, 0.25) * (SOLC * max(dot(n, uSol), 0.0) * 0.45 + AMB * mix(0.3, 1.0, hondo)), clamp(po, 0.0, 1.0) * 0.5 * (0.4 + 0.6 * n.y));
      gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });

/** La cara del disco más allá de los vecinos: un plano con los surcos dibujados. */
function cara() {
  const g = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, material({ propios: P,
    vert: 'varying vec3 vW; void main(){ vW = vec3(position.x * 5600.0, 0.0, position.z * 5000.0); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    frag: /* glsl */`#define uS_ uS
      uniform float uSr, uX, uBorde; uniform vec3 uRaya; varying vec3 vW; ${GLSL_VINILO}
      void main(){ vec2 c0 = vec2(vW.x + ${RADIO}.0 + 0.0, vW.z); float R = length(c0), x = R - ${RADIO}.0, d = -vW.z; if (x > uBorde || R < 60.0) discard; if (d > -${COLA - 4}.0 && d < ${VISTA - 8}.0 && abs(x) < ${CALLE * 2.5 + 3}.0 && abs(vW.x + (${RADIO}.0 - sqrt(${RADIO * RADIO}.0 - d * d)) - 0.0) < ${CALLE * 2.5 - 4}.0) discard;
        vec3 T = normalize(vec3(-c0.y, 0.0, c0.x)); T *= -1.0; vec3 B = vec3(T.z, 0.0, -T.x), n = vec3(0.0, 1.0, 0.0); float xd = x + uRaya.z, k = xd / ${CALLE}.0, a = fwidth(k), f = abs(fract(k) - 0.5), surco = mix(smoothstep(0.26 - a, 0.26 + a, f), 0.5, smoothstep(0.25, 0.7, a)), lado = sign(fract(k) - 0.5), w = smoothstep(0.7, 0.1, a); float ra = texture2D(tRuido, vec2(xd * 0.021, 0.3)).r - 0.5;
        vec3 na = normalize(n + B * ra * 0.25), ns = normalize(n + B * lado * 0.95 * w); vec3 c = mix(vinilo(vW, na, T, 1.0, 2.0), vinilo(vW, ns, T, 0.4, 3.0) * 0.8, surco); c += vec3(0.5, 0.25, 0.12) * smoothstep(4.0, 1.0, uBorde - x) * 0.3;
        gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` })); m.frustumCulled = false; m.name = 'cara'; m.renderOrder = 60; return m;
}

/** La etiqueta, como un sol a medio poner en el horizonte. Crece según se acerca el centro del disco. */
class Etiqueta {
  constructor() { this.c = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }); this.tex = new THREE.CanvasTexture(this.c); this.tex.anisotropy = 4; this.malla = new THREE.Mesh(new THREE.CircleGeometry(1, 96), material({ propios: { tImg: { value: this.tex } }, vert: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', frag: 'uniform sampler2D tImg; varying vec2 vU; void main(){ vec3 c = texture2D(tImg, vU).rgb; c *= c; gl_FragColor = vec4(revela(c * vec3(1.45, 1.30, 1.25) * (0.94 + 0.08 * uGol)), 1.0); }' })); this.malla.name = 'etiqueta'; this.malla.renderOrder = 70; this.malla.frustumCulled = false; this.malla.position.copy(hacia(SOL.az, SOL.el)).multiplyScalar(2450); this.malla.lookAt(0, 0, 0); this.giro = this.malla.quaternion.clone(); this.pon('Surco', ''); }
  pon(nombre, pie) {
    const x = this.c.getContext('2d'), C = 512; x.fillStyle = '#ff6a34'; x.fillRect(0, 0, 1024, 1024); const g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#ff9a3d'); g.addColorStop(0.5, '#f7562a'); g.addColorStop(1, '#c62f20'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
    const aro = (r, w, s) => { x.lineWidth = w; x.strokeStyle = s; x.beginPath(); x.arc(C, C, r, 0, 7); x.stroke(); }; aro(498, 22, '#fff0d2'); aro(468, 5, '#fff0d2'); aro(120, 4, '#8f2312'); x.fillStyle = '#1a1012'; x.beginPath(); x.arc(C, C, 34, 0, 7); x.fill();
    x.textAlign = 'center'; x.fillStyle = '#fff4dc'; const cabe = (t, alto, max, peso) => { let a = alto; do { x.font = `${peso} ${a}px "Barlow Condensed", sans-serif`; a -= 4; } while (x.measureText(t).width > max && a > 30); return t; };
    x.fillText(cabe('SURCO', 150, 560, 700), C, 208); const pal = nombre.split(/\s+/), L = ['']; x.font = '700 104px "Barlow Condensed", sans-serif'; for (const p of pal) { if (L.length < 2 && L.at(-1) && x.measureText(L.at(-1) + ' ' + p).width > 760) L.push(p); else L[L.length - 1] = (L.at(-1) + ' ' + p).trim(); } x.fillStyle = '#4a130b'; L.forEach((l, i) => x.fillText(cabe(l, L.length > 1 ? 92 : 112, 790, 700), C, L.length > 1 ? 298 + i * 82 : 340)); x.fillStyle = '#fff4dc'; x.font = '500 58px "Barlow Condensed", sans-serif'; x.fillText('CARA A', 250, 540); x.fillText('33⅓ rpm', 770, 540); x.fillText(pie, C, 730); this.tex.needsUpdate = true;
  }
  actualiza(avance, dentro, t) { const r = 480 + 330 * avance + 420 * dentro; this.malla.scale.setScalar(r); this.malla.quaternion.copy(this.giro).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.05 * Math.sin(t * 0.8))); }
}

/** Una huella dactilar de grasa, puesta sobre el disco donde se ve desde el primer salto. */
function huella() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, propios: { uD: { value: 0 }, uXh: { value: 0 } },
    vert: `uniform float uD, uXh, uX, uSr; varying vec2 vU; varying vec3 vW; void main(){ vU = uv * 2.0 - 1.0; vW = vec3(position.x * 74.0 + uXh, 0.06, position.z * 112.0 - uD); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    frag: /* glsl */`varying vec2 vU; varying vec3 vW; void main(){ float borde = length(vU * vec2(1.0, 0.98)); if (borde > 1.0 || vW.z > -1.0) discard; vec2 p = vU * vec2(0.66, 1.0); float w1 = texture2D(tRuido, p * 0.22).r - 0.5, w2 = texture2D(tRuido, p * 0.6 + 0.4).g - 0.5; vec2 q = p - vec2(0.05, 0.12); float r = length(q * vec2(1.25, 0.86)) + 0.16 * w1 + 0.03 * w2 + 0.10 * q.x * q.y, k = r * 19.0, a = fwidth(k), l = smoothstep(0.30 - a, 0.30 + a, abs(fract(k) - 0.5)) * smoothstep(0.9, 0.4, a) + 0.4 * smoothstep(0.4, 0.9, a);
      float poros = smoothstep(0.35, 0.6, texture2D(tRuido, p * 2.7).b), e = smoothstep(1.0, 0.72, borde + 0.25 * w2); vec3 v = normalize(vW - cameraPosition), R = reflect(v, vec3(0.0, 1.0, 0.0)); vec3 c = sala(R, 4.5) * 0.8 + vec3(0.40, 0.34, 0.30); float al = e * (0.10 + 0.72 * l * mix(0.55, 1.0, poros)); gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), al); }` })); m.frustumCulled = false; m.name = 'huella'; m.renderOrder = 75; m.visible = false; return m;
}

/** Los surcos de al lado, por su número desde el del principio (el 0): [número, adelanto del relieve antes y después del arañazo]. Hay cuatro, y dos más mientras se ve la raya. */
const CALLES = { [-3]: [-3, 24, 24], [-2]: [-2, 24, 60], [-1]: [-1, 60, 60], 0: [0, 110, 110], 1: [1, 110, 84], 2: [2, 84, 84] }, ANTES = [-2, -1, 1, 2], CRUZANDO = [-3, -2, -1, 0, 1, 2], LUEGO = [-3, -2, 0, 1];

export class Canon {
  constructor() {
    this.grupo = new THREE.Group(); this.rel = new Relieve(); const F = (d, w, h, f, t) => { const x = new THREE.DataTexture(d, w, h, f, t); x.wrapS = THREE.RepeatWrapping; x.minFilter = x.magFilter = THREE.NearestFilter; return x; };
    this.tRel = P.tRel.value = F(this.rel.datos, MUESTRAS, 2, THREE.RGBAFormat, THREE.FloatType); this.tOnda = P.tOnda.value = F(this.rel.onda, ONDA.n, 1, THREE.RGFormat, THREE.UnsignedByteType); this.tOnda.minFilter = this.tOnda.magFilter = THREE.LinearFilter;
    const pon = (g, m, n) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.name = n; this.grupo.add(x); return x; };
    pon(tira(-28, 140, 1, COLUMNAS), surcoMat(1), 'cañón cerca'); const lejos = surcoMat(4); pon(tira(136, VISTA, 4, COLUMNAS), lejos, 'cañón lejos'); pon(tira(-COLA, -24, 4, COLUMNAS), lejos, 'cañón detrás');
    const v = tira(-COLA, VISTA, 4, POCAS), g = new THREE.InstancedBufferGeometry(); g.index = v.index; g.setAttribute('position', v.attributes.position); g.setAttribute('aCalle', this.calles = new THREE.InstancedBufferAttribute(new Float32Array(18), 3)); this.gv = g; this.#vecinos(ANTES); pon(g, surcoMat(4, true), 'vecinos');
    this.cara = cara(); this.etiqueta = new Etiqueta(); this.huella = huella(); this.grupo.add(this.cara, this.etiqueta.malla, this.huella);
  }
  get lado() { return P.uRaya.value.z; }
  #vecinos(l) { if (this.cuales === l) return; this.cuales = l; this.calles.array.set(l.flatMap((k) => CALLES[k])); this.calles.needsUpdate = true; this.gv.instanceCount = l.length; }
  /** s: metro por el que va la aguja · avance: 0..1 de la canción · dentro: 0..1 del surco final */
  actualiza(surco, s, avance, dentro, t) {
    U.uS.value = ((s % 1024) + 1024) % 1024; U.uSr.value = s; U.uX.value = surco.eje(s); const r = surco.raya, z = surco.cruce(s); P.uRaya.value.set(r?.s0 ?? 1e9, r ? r.s1 - r.s0 : 1, z); this.#vecinos(!r || r.s0 - s > VISTA ? ANTES : r.s1 - s > -COLA ? CRUZANDO : LUEGO); P.uBorde.value = 118 + 900 * avance - z; this.rel.rellena(surco, s); this.tRel.needsUpdate = this.tOnda.needsUpdate = true; this.etiqueta.actualiza(acota(avance), dentro, t);
    const q = surco.saltos[0]; if (q) { const m = (q.s0 + q.s1) / 2 + 92, d = m - s, u = this.huella.material.uniforms; u.uD.value = d; const c = Math.min(Math.abs(d), 700); u.uXh.value = -34 + (surco.eje(m) - surco.eje(s)) - (RADIO - Math.sqrt(RADIO * RADIO - c * c)); this.huella.visible = d < 520 && d > -60; } else this.huella.visible = false;
  }
}
